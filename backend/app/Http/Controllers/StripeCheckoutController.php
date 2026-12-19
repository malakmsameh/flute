<?php

namespace App\Http\Controllers;

use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Payment;
use App\Support\AccountContext;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Stripe\Exception\ApiErrorException;
use Stripe\Exception\InvalidRequestException;
use Stripe\Exception\SignatureVerificationException;
use Stripe\StripeClient;
use Stripe\Webhook;

class StripeCheckoutController extends Controller
{
    public function checkout(Course $course)
    {
        $student = AccountContext::requireAccount();
        abort_unless(AccountContext::type() === 'student' && $student->status === 'active', 403);
        abort_unless($course->status === 'published' && $course->price > 0, 422);
        // The catalogue uses USD. Reject other currencies instead of guessing their minor units.
        abort_unless($course->currency === 'USD', 422, 'Unsupported checkout currency.');
        $key = config('services.stripe.secret');
        abort_unless(str_starts_with((string) $key, 'sk_test_') && config('services.stripe.webhook'), 503, 'Test checkout is unavailable.');

        $payment = DB::transaction(function () use ($student, $course) {
            // Acquire the SQLite write lock before checking for an existing attempt.
            DB::table('courses')->where('id', $course->id)->update(['id' => DB::raw('id')]);
            $course->refresh();
            abort_unless($course->status === 'published' && $course->price > 0 && $course->currency === 'USD', 422);
            $enrollment = Enrollment::firstOrCreate(['user_id' => $student->id, 'course_id' => $course->id], [
                'price_at_enrollment' => $course->price, 'currency' => $course->currency,
                'enrolled_at' => now(), 'status' => 'pending',
            ]);
            abort_unless($enrollment->status === 'pending', 409, 'Enrollment is not available for checkout.');
            $pending = $enrollment->payments()->where('payment_method', 'stripe')->where('status', 'pending')->first();
            if ($pending) {
                return $pending;
            }
            $enrollment->update(['price_at_enrollment' => $course->price, 'currency' => $course->currency]);

            return $enrollment->payments()->create([
                'amount' => $course->price, 'currency' => $course->currency,
                'payment_method' => 'stripe', 'status' => 'pending',
            ]);
        }, 3);

        $result = rtrim(config('services.stripe.frontend'), '/').'/student/payments/'.$payment->id;
        $stripe = new StripeClient($key);
        try {
            if ($payment->gateway_reference) {
                $session = $stripe->checkout->sessions->retrieve($payment->gateway_reference);
            } else {
                // Do not reuse an uncertain creation key beyond Stripe's retention window.
                abort_if($payment->created_at->lt(now()->subHours(23)), 409, 'Checkout requires reconciliation.');
                $session = $stripe->checkout->sessions->create([
                    'mode' => 'payment', 'allowed_payment_method_types' => ['card'],
                    'client_reference_id' => (string) $payment->id,
                    'metadata' => ['payment_id' => $payment->id, 'course_id' => $course->id, 'student_id' => $student->id],
                    'line_items' => [['quantity' => 1, 'price_data' => [
                        'currency' => 'usd', 'unit_amount' => (int) str_replace('.', '', $payment->amount),
                        'product_data' => ['name' => 'Watter course #'.$course->id],
                    ]]],
                    'success_url' => $result, 'cancel_url' => $result.'?cancelled=1',
                ], ['idempotency_key' => 'watter-checkout-'.$payment->id.'-'.$payment->created_at->timestamp]);
                $payment->update(['gateway_reference' => $session->id]);
            }
        } catch (InvalidRequestException $error) {
            if (! $payment->gateway_reference) {
                Payment::whereKey($payment->id)->whereNull('gateway_reference')->where('status', 'pending')->update(['status' => 'failed']);
            }
            abort(422, 'Stripe could not start this checkout.');
        } catch (ApiErrorException $error) {
            abort(503, 'Stripe checkout is temporarily unavailable.');
        }
        if ($session->status === 'expired') {
            Payment::whereKey($payment->id)->where('status', 'pending')->update(['status' => 'expired']);
        }

        return ApiResponse::success(['url' => $session->url ?: $result]);
    }

    public function webhook(Request $request)
    {
        $secret = config('services.stripe.webhook');
        abort_unless($secret, 503);
        try {
            $event = Webhook::constructEvent($request->getContent(), (string) $request->header('Stripe-Signature'), $secret);
        } catch (SignatureVerificationException|\UnexpectedValueException $error) {
            abort(400, 'Invalid Stripe event.');
        }
        if ($event->livemode !== false || ! in_array($event->type, ['checkout.session.completed', 'checkout.session.expired'], true)) {
            return response()->noContent();
        }
        $session = $event->data->object;
        abort_unless($session->object === 'checkout.session' && is_string($session->id) && $session->id !== '', 400);
        DB::transaction(function () use ($event, $session) {
            $query = Payment::where('payment_method', 'stripe')->where('gateway_reference', $session->id);
            $query->update(['id' => DB::raw('id')]);
            $payment = $query->first();
            if (! $payment) {
                // A webhook can arrive before checkout has saved the Stripe session ID.
                $waiting = Payment::whereKey($session->client_reference_id)->where('payment_method', 'stripe')->whereNull('gateway_reference')->exists();
                abort_if($waiting, 503);

                return;
            }
            if ($payment->status === 'completed' || (string) $payment->id !== $session->client_reference_id
                || $session->mode !== 'payment' || $session->currency !== strtolower($payment->currency)
                || $session->amount_total !== (int) str_replace('.', '', $payment->amount)) {
                return;
            }
            if ($event->type === 'checkout.session.expired') {
                $payment->update(['status' => 'expired']);
            } elseif ($session->payment_status === 'paid' && $session->status === 'complete' && $session->payment_intent) {
                $payment->update(['status' => 'completed', 'paid_at' => now(), 'transaction_id' => $session->payment_intent]);
                $payment->enrollment()->where('status', 'pending')->update(['status' => 'active']);
            }
        }, 3);

        return response()->noContent();
    }
}
