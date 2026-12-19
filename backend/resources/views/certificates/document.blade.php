<!doctype html>
<html lang="{{ $arabic ? 'ar' : 'en' }}" dir="{{ $arabic ? 'rtl' : 'ltr' }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $arabic ? 'شهادة إنجاز' : 'Certificate of achievement' }} | Watter</title>
    <style>
        * { box-sizing: border-box; }
        body { margin: 0; background: #f4f5f1; color: #20251c; font-family: Arial, Tahoma, sans-serif; padding: 24px; }
        .certificate { background: #fff; margin: 32px auto; max-width: 1000px; padding: 56px 36px; border: 10px solid #c9e86a; outline: 1px solid #24291d; outline-offset: -20px; text-align: center; }
        .brand { font-size: 25px; font-weight: bold; letter-spacing: 2px; }
        h1 { font-size: clamp(28px, 5vw, 48px); margin: 42px 0 22px; }
        h2 { font-size: clamp(26px, 4vw, 40px); margin: 18px 0; overflow-wrap: anywhere; }
        .course { font-size: 24px; font-weight: bold; margin: 16px 0 30px; overflow-wrap: anywhere; }
        .details { display: flex; flex-wrap: wrap; justify-content: center; gap: 28px; margin: 32px 0; }
        .details p { margin: 6px 0; }
        .code { border-top: 1px solid #d8ddd2; padding-top: 24px; overflow-wrap: anywhere; }
        a { color: #344a09; }
        @media (max-width: 600px) { body { padding: 8px; } .certificate { margin: 12px auto; padding: 36px 22px; } }
        @media print { @page { size: A4 landscape; margin: 12mm; } body { background: white; padding: 0; } .certificate { margin: 0; break-inside: avoid; print-color-adjust: exact; } }
    </style>
</head>
<body>
    <main class="certificate">
        <div class="brand">{{ $arabic ? 'وتر' : 'WATTER' }}</div>
        <h1>{{ $arabic ? 'شهادة إنجاز' : 'Certificate of achievement' }}</h1>
        <p>{{ $arabic ? 'تُمنح هذه الشهادة إلى' : 'This certificate is awarded to' }}</p>
        <h2>{{ $certificate->enrollment->user->name }}</h2>
        <p>{{ $arabic ? 'لإتمام دورة' : 'For successfully completing' }}</p>
        <div class="course">{{ $certificate->enrollment->course->title }}</div>
        <div class="details">
            <div><strong>{{ $arabic ? 'المدرب' : 'Instructor' }}</strong><p>{{ $certificate->enrollment->course->instructor->name }}</p></div>
            <div><strong>{{ $arabic ? 'تاريخ الإتمام' : 'Completion date' }}</strong><p>{{ ($certificate->enrollment->completed_at ?? $certificate->issued_at)->format('Y-m-d') }}</p></div>
            <div><strong>{{ $arabic ? 'تاريخ الإصدار' : 'Issue date' }}</strong><p>{{ $certificate->issued_at->format('Y-m-d') }}</p></div>
        </div>
        <div class="code"><strong>{{ $arabic ? 'رقم الشهادة' : 'Certificate number' }}</strong><p dir="ltr">{{ $certificate->certificate_number }}</p>
            <a href="{{ route('certificates.verify', $certificate->certificate_number) }}">{{ $arabic ? 'التحقق من الشهادة' : 'Verify certificate' }}</a>
        </div>
    </main>
</body>
</html>
