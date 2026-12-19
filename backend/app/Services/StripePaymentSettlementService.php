<?php

namespace App\Services;

use App\Models\Commission;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;

class StripePaymentSettlementService
{
    public function handle(object $session, string $eventType): void
    {
        if (! in_array($eventType, ['checkout.session.completed', 'checkout.session.expired'], true)
            || ($session->object ?? null) !== 'checkout.session'
            || ! is_string($session->id ?? null)
            || $session->id === '') {
            return;
        }

        DB::transaction(function () use ($session, $eventType): void {
            $query = Payment::where('payment_method', 'stripe')->where('gateway_reference', $session->id);
            // A no-op update serializes webhook and browser confirmation on SQLite too.
            $query->update(['id' => DB::raw('id')]);
            $payment = $query->first();

            if (! $payment) {
                // Stripe can call the webhook before checkout saves its session ID.
                $paymentId = $session->client_reference_id ?? null;
                $waiting = is_numeric($paymentId)
                    && Payment::whereKey($paymentId)
                        ->where('payment_method', 'stripe')
                        ->whereNull('gateway_reference')
                        ->exists();
                abort_if($waiting, 503);

                return;
            }

            if ($payment->status === 'completed'
                || (string) $payment->id !== (string) ($session->client_reference_id ?? '')
                || ($session->mode ?? null) !== 'payment'
                || strtolower((string) ($session->currency ?? '')) !== strtolower($payment->currency)
                || ($session->amount_total ?? null) !== (int) str_replace('.', '', $payment->amount)) {
                return;
            }

            if ($eventType === 'checkout.session.expired') {
                $payment->update(['status' => 'expired']);

                return;
            }

            if (($session->payment_status ?? null) !== 'paid'
                || ($session->status ?? null) !== 'complete'
                || empty($session->payment_intent)) {
                return;
            }

            $payment->update([
                'status' => 'completed',
                'paid_at' => now(),
                'transaction_id' => $session->payment_intent,
            ]);

            $enrollment = $payment->enrollment()->with('course')->firstOrFail();
            $enrollment->newQuery()->whereKey($enrollment->id)->where('status', 'pending')->update(['status' => 'active']);

            $grossMinor = (int) round((float) $payment->amount * 100);
            $commissionMinor = (int) round($grossMinor * 0.10);
            $money = static fn (int $minor): string => number_format($minor / 100, 2, '.', '');
            Commission::firstOrCreate(
                ['enrollment_id' => $enrollment->id],
                [
                    'instructor_id' => $enrollment->course->instructor_id,
                    'gross_amount' => $money($grossMinor),
                    'commission_rate' => 10,
                    'commission_amount' => $money($commissionMinor),
                    'instructor_amount' => $money($grossMinor - $commissionMinor),
                    'currency' => $payment->currency,
                    'status' => 'pending',
                ],
            );
        }, 3);
    }
}
