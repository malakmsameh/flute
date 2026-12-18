<?php

namespace Database\Seeders;

class InstrumentLessons
{
    private const COURSES = [
        'Guitar for Beginners' => [
            ['Your first D major chord', 'yh6sPqDEZCY', 'Learn the D shape and hear each note clearly.',
                'Choose D in the practice guitar. Pick strings 4, 3, 2 and 1 in order. Listen for D, A, D and F♯. Now strum all four together. On a real guitar, leave the two thickest strings silent.'],
            ['Play A major', '1X2rW5ATdLQ', 'Build a five-string chord starting from the open A string.',
                'Select A and start on string 5. Pick each string separately, then play a slow downstroke. Compare the lowest note with the D chord from the last lesson.'],
            ['Switch between D and A', 'mAgc7hr44WM', 'Change chord shapes without losing the pulse.',
                'Count four steady beats on D, then four on A. Switch shapes just before the next downbeat. Repeat for one minute and count your clean changes.'],
        ],
        'Modern Guitar Techniques' => [
            ['Hammer-ons with one pick stroke', '7hDdZAjKBjY', 'Connect two notes on one string with a single attack.',
                'Select Open and play the high E string with Hammer-on. Listen for the rise to F♯. On your guitar, pick the open string once and land your fingertip just behind fret 2.'],
            ['Bend to a target pitch', 'xGl0urYSuug', 'Train your ear to hear a whole-step bend.',
                'Try Bend on string 2 and listen for the pitch to rise from B to C♯. On your guitar, play fret 7 as your reference, then bend fret 5 until the pitches match.'],
            ['Control your vibrato', 'WNWqobkgdBA', 'Add expression to a sustained note with an even pulse.',
                'Compare a plain Pick with Vibrato on string 3. On your guitar, sustain a fretted note for four beats. Add a small, even pitch movement on beats three and four.'],
        ],
        'Drums for Beginners' => [
            ['Meet the drum kit', 'et9hU7QMDYU', 'Learn the sounds of the kick, snare and hi-hat.',
                'Play each pad separately. Count 1, 2, 3, 4 out loud. Play the kick on 1 and 3 and the snare on 2 and 4. Repeat four times without speeding up.'],
            ['Alternate hands on the snare', '0_wgVPMRaiM', 'Build an even single-stroke roll.',
                'Use the two snare pads. Alternate left and right for eight strokes. Keep the gap between strokes even, then start the next group with your other hand.'],
            ['Put the groove together', 'ondTlJEmPYA', 'Layer a steady hi-hat over a kick and snare pattern.',
                'Start with the hi-hat on every beat. Add kick on 1 and 3, then snare on 2 and 4. Finish the fourth bar with two tom hits and return to the kick on beat 1.'],
        ],
    ];

    public static function fields(string $course, int $order): array
    {
        $lesson = self::COURSES[$course][$order - 1] ?? null;
        if (! $lesson) {
            return [];
        }

        [$title, $id, $description, $content] = $lesson;

        return [
            'title' => $title, 'description' => $description, 'content' => $content,
            'youtube_id' => $id, 'content_type' => 'video', 'practice_piano' => false,
            'practice_instrument' => $course === 'Drums for Beginners' ? 'drums' : 'guitar',
        ];
    }
}
