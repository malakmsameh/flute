<?php

namespace Database\Seeders;

class GroupNotes
{
    private const EXERCISES = [
        'Piano Foundations' => [
            ['Find two black keys together. Tap the white key just to their left. That is C! Play C, D, E, then walk back to C.', 'Play C D E F G and back. Try the same pattern twice, first slowly and then in time with your favourite song.'],
            ['Play a little echo. Tap E D C, sing it, then play it again. Can you make it sound the same?', 'Play E D C D, then E E E and a rest. Loop it four times. Change the last note on the final repeat.'],
            ['Play C, E and G like three steps. Now try them together. Listen to how the three sounds blend.', 'Loop C major and F major for four beats each. Add a short pause on beat four and switch chords in the gap.'],
        ],
        'Guitar for Beginners' => [
            ['Choose D. Tap strings 4, 3, 2 and 1 like a countdown. Now tap Strum. Can you hear the notes together?', 'Select D. Pick strings 4, 3, 2, 1 and then strum twice. Repeat the pattern without losing the beat.'],
            ['Choose A. Find string 5 and play it. Walk down to string 1, then give the chord a big strum!', 'Try A with a steady bass note on string 5. Alternate one bass note and one strum for eight beats.'],
            ['Choose D and strum twice. Choose A and strum twice. Play the same game one more time.', 'Set a one-minute timer. Alternate D and A with four beats per chord. Count smooth changes and try to beat your score.'],
        ],
        'Modern Guitar Techniques' => [
            ['Choose Open and Pick. Tap string 1. Now choose Hammer-on and tap it again. Did you hear the note jump?', 'Compare Pick and Hammer-on on string 1. Copy the two pitches on a guitar using the open string and fret 2.'],
            ['Choose Bend and tap string 2. Sing along as the sound slides up like a kite.', 'Use Bend on string 2. Sing the target note before the pitch reaches it, then check against C♯.'],
            ['Tap string 3 with Pick. Try Vibrato next. Which sound wiggles?', 'Switch between Pick and Vibrato on string 3. Play a four-note phrase and add vibrato only to the ending.'],
        ],
        'Drums for Beginners' => [
            ['Tap Kick and say “boom”. Tap Snare and say “tap”. Play boom, tap, boom, tap!', 'Make a four-beat loop. Play kick on 1 and 3, snare on 2 and 4. Add an extra kick just before beat 3.'],
            ['Tap Snare L with your left hand, then Snare R with your right. Go left, right, left, right. Now freeze!', 'Alternate S and D for sixteen strokes. Make the first hit in each group of four stand out.'],
            ['Play Kick, Snare, Kick, Tom. Repeat it twice and end with a big Kick!', 'Play a four-beat hi-hat pulse over alternating kick and snare. Replace beat four with two tom hits every fourth bar.'],
        ],
    ];

    public static function forLesson(string $course, int $order): ?array
    {
        $pair = self::EXERCISES[$course][$order - 1] ?? null;

        return $pair ? ['kids' => $pair[0], 'teen' => $pair[1]] : null;
    }
}
