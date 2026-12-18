<?php

namespace Database\Seeders;

class PianoFoundations
{
    public const LESSONS = [
        1 => [
            'title' => 'Find middle C and play five notes',
            'description' => 'Learn the pattern of black keys, then use it to find your starting note.',
            'youtube_id' => '4__cIAvrWHw',
            'content' => "Watch for the group of two black keys at 1:46. The white key just to their left is C. On the practice piano, the first white key at octave 4 is middle C.\n\nTry it • Play C, D, E, F, G slowly with A S D F G. Come back down with G F D S A. Repeat twice without looking at the letters.",
        ],
        2 => [
            'title' => 'Build a steady right-hand melody',
            'description' => 'Use finger numbers to play a short melody without moving your whole hand.',
            'youtube_id' => 'uxzhPg5sRhM',
            'content' => "Pause at 3:19 for finger numbers. On a piano, your thumb is 1 and your little finger is 5. Rest your right thumb on C and let the other fingers line up over D, E, F and G.\n\nTry it • Count four even beats. Play E D C D, then E E E and rest for one beat. On the practice keyboard use D S A S, then D D D. Can you repeat it at the same speed?",
        ],
        3 => [
            'title' => 'Turn notes into chords',
            'description' => 'Hear how a chord supports a melody and practise changing chords in time.',
            'youtube_id' => '5yJCM0nheL0',
            'content' => "Listen for the chord changes in the video. A C major chord combines C, E and G. An F major chord combines F, A and C.\n\nTry it • Hold A D G together for four beats, then switch to F H K for four beats. Repeat slowly. If your keyboard limits simultaneous notes, play each chord one note at a time.",
        ],
    ];
}
