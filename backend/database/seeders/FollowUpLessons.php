<?php

namespace Database\Seeders;

use App\Models\Course;

class FollowUpLessons
{
    private const LESSONS = [
        'Piano Foundations' => ['Your first practice routine', 'bzNKQ2FkEJI', 'piano',
            'Combine five notes and two chords in a short practice routine.',
            'Play C D E, then finish on C. Try it once more with your eyes on the keys.',
            'Build a four-bar loop with C and F chords. Add a different melody on the last bar.',
            'Warm up with the five-note scale, then alternate C and F for eight bars. Repeat at a steady tempo.'],
        'Guitar for Beginners' => ['Build a strumming pattern', 'n45PDizCRLw', 'guitar',
            'Keep your strumming hand moving through a chord change.',
            'Choose D. Strum twice, wait one beat and strum again.',
            'Try four strums on D and four on A. Leave beat three silent on the next round.',
            'Practise continuous down and up motions on D. Switch to A every two bars without interrupting the pulse.'],
        'Modern Guitar Techniques' => ['Shape a blues phrase', 'LcOempNj6_g', 'guitar',
            'Combine bends and vibrato to give a phrase a clear ending.',
            'Choose Bend. Play a note, wait, then answer it with a second note.',
            'Play a two-note call with a bend. Answer it with a sustained note and vibrato.',
            'Learn one short lick from the demonstration. Slow it down, check the bent pitch and vary the ending.'],
        'Drums for Beginners' => ['Finish a bar with a fill', 'qRsvkSJ_27g', 'drums',
            'Use a short fill to lead back into the groove.',
            'Play kick, snare, tom, tom. Start again on kick.',
            'Keep three beats of your groove. Fill the last beat with two tom hits.',
            'Play three bars of groove and one bar ending with a fill. Return to the kick exactly on beat one.'],
    ];

    public static function add(Course $course): void
    {
        $spec = self::LESSONS[$course->title] ?? null;
        if (! $spec) {
            return;
        }
        [$title, $video, $instrument, $description, $kids, $teen, $content] = $spec;
        $course->lessons()->firstOrCreate(['order' => 4], [
            'title' => $title, 'youtube_id' => $video, 'practice_instrument' => $instrument,
            'content_type' => 'video', 'description' => $description, 'content' => $content,
            'group_notes' => compact('kids', 'teen'), 'status' => 'published',
        ]);
    }
}
