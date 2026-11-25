"""Six short antiphons. Each incoming flock finishes a phrase begun by its arrival call."""
from chamber import chamber


second_flocks = [
    chamber('a-whistle-across',138,(6,),'bank-whistle','whistle flute mandolin pizz','aBCb', '''
Dmaj7|F#5 C#6:2 _ A5 F#5|_ A4:2 _ D5 _
Bm7|D5 E5 F#5:2 _ D5|B4:2 _ A4 B4 D5
Gadd9|B4 D5 A5:2 G5 _|G4:2 B4 _ D5 _
A7|E5 C#5 _ A4:2 _|_ A4 C#5 E5 G5 E5
Em7|G5 F#5 E5 _ B4 E5|E4 G4 _ B4 A4 _
A7|A5:2 G5 E5 C#5 _|C#5 E5 _ G4 _ C#5
F#m7|C#5 _ F#5:2 A5 E5|A4 C#5 _ A4 E5 _
Bm7|D5:3 B4 _ _|B3 F#4 B4:2 D5 _
Gmaj7|D5 G5 B5:2 A5 G5|B4 _ G4 A4 B4 _
D6|F#5 E5 D5 A4:2 _|A4:2 D5 _ F#4 A4
Em7|B4 E5 G5 F#5 E5 _|G4 B4 _ E4 G4 A4
A7|C#5 E5 A5:2 C#6 _|A4:2 _ G4 E4 _
'''),
    chamber('the-next-shift',134,(7,5,7,5),'shift-stamp','mutedcornet bassclar spinet upright','ABcA', '''
Cm7|C4:2 G4 _ Bb4 G4 C5|_ Eb4 G4 _ C4:2 _
Fm7|Ab4 F4:2 Eb4 _|C4 _ F4 Ab4 _
Ab6|C5:2 Eb5 C5 Ab4 G4 _|Ab3:2 _ Eb4 F4:2 _
G7|G4 _ B4 D5 F5|G3:2 D4 _ B3
Ebmaj7|G4 Bb4 D5:2 C5 Bb4 _|Eb4:2 G4 _ Bb3 G4 _
Bb7|F4 Ab4:2 F4 _|D4 _ F4 Ab4 _
Fm7|C5:2 Ab4 F4 _ Eb4 F4|F3:2 C4 _ Ab3:2 _
G7|D5:2 B4 G4 _|_ G3 B3 D4 F4
Cm9|Eb5 D5 C5:2 G4 Bb4 _|G3 C4 _ Eb4:2 G4 _
Abmaj7|C5 Eb5:2 G5 _|Eb4:2 C4 Ab3 _
Dm7b5|F5 Ab5 F5 D5:2 C5 _|D4 F4 Ab4 _ C4:2 _
G7|B4 G4 F4 D4 _|G3:2 D4 B3 _
'''),
    chamber('two-woven-voices',166,(8,),'braid','marimba ocarina harp rubberbass','aBcC', '''
D6|D5 _ A5 B5:2 A5 F#5 _|_ F#4 A4 _ B4 A4:2 _
Gmaj7|B4 D5 _ F#5 E5 D5:2 _|D4:2 _ G4 B4:2 A4 _
Em7|G5 _ E5 D5:2 B4 E5 _|_ G4 B4 D5 _ B4 G4 _
A6|C#5 E5 _ F#5 E5 C#5 A4 _|A3:2 E4 _ C#5:2 B4 _
Bm7|F#5 _ D5 A4 B4:2 D5 _|D4 F#4 _ A4 _ F#4 B4 _
F#m7|A5 C#6 A5:2 E5 C#5 _ _|_ A4 C#5 _ E4:2 F#4 _
Gmaj9|B5:2 A5 G5 D5 _ B4 D5|G4 _ B4 D5 _ A4:2 _
A7|E5 C#5 A4 _ G4 A4:2 _|_ E4 G4 _ C#5:2 E5 _
G6|D5 _ B5:2 A5 G5 E5 _|B4 D5 _ E5 _ G4 D5 _
D6|F#5 A5 F#5 D5:2 _ A4 _|_ A4 D5:2 B4 A4 _ _
Em9|G4 B4 D5 F#5 G5:2 E5 _|B3 E4 _ G4:2 A4 B4 _
A7|C#5 E5:2 G5 _ E5 C#5 _|A4 _ C#5 E5 _ G4 A4 _
'''),
    chamber('two-ice-piers',109,(5,5,6,4),'ferry-stroke','bowglass cello felt upright','aBcA', '''
Bm9|D5:2 F#5 _ A5|B3:2 _ D4 _
Gmaj7|B4:3 A4 _|D4:2 G4 _ F#4
Dadd9|A5 F#5:2 E5 D5 _|A3:2 D4 _ E4 _
A7|C#5:2 A4 _|E4 _ G4 _
Em7|B4:2 E5 G5 _|E4:3 B3 _
F#m7|A5:2 G#5 F#5 _|C#4:2 _ A3 _
Gmaj9|D6:2 B5 A5:2 _|G3:2 D4 F#4 _ A4
A6|E5:2 C#5 _|A3 _ F#4 _
Bm7|D5 F#5:2 A5 _|B3:2 D4 _ F#4
Em9|G5:2 F#5 E5 _|E4:2 _ B3 _
Dmaj7|F#5:2 E5 D5 A4 _|A3 D4:2 F#4 _ E4
F#7|A#4:2 C#5 _|F#3:2 E4 _
'''),
    chamber('two-rows-of-reeds',146,(7,6,7,6),'loft-invention','spinet bassclar dulcimer pizz','ABcB', '''
C#m7|C#5 _ G#4 C#5 E5 G#5 _|_ C#4 E4 G#4 _ B4 _
F#m7|A5 G#5 F#5:2 E5 _|C#4 _ F#4 A4 C#5 _
B7|D#5 F#5 A5 _ G#5 F#5 _|B3 D#4 F#4 _ A4:2 _
Emaj7|G#5 E5 B4 G#4:2 _|E4 G#4 _ B4 E5 _
G#m7|B4 D#5 G#5:2 F#5 D#5 _|_ G#3 B3 D#4 _ F#4 _
C#7|E#5 G#5 _ B5 G#5 _|C#4 E#4 G#4:2 B4 _
F#m9|A5 _ G#5 E5 C#5:2 _|F#3 A3 C#4 E4 _ A4 _
B7|F#5 D#5 A4:2 B4 _|B3 _ F#4 D#4 A4 _
Amaj7|C#5 E5 G#5 _ C#6 B5 _|A3 C#4 _ E4 G#4 B4 _
E6|G#5 E5 C#5 B4:2 _|E4 G#4 B4 _ C#5 _
F#m7|A4 C#5 E5 F#5 A5:2 _|_ F#3 A3 C#4 _ E4 _
G#7|B#4:2 D#5 G#5 F#5 _|G#3 _ B#3 D#4 F#4 _
'''),
    chamber('the-lamps-answer',165,(8,),'beacon-duet','softlead harmonica vibraphone synthbass','aBCa', '''
Dadd9|D4 D5:2 _ A5:2 F#5 _|A4:2 _ F#4 _ E4:2 _
A6|C#5:2 E5 A5 _ F#5 E5 _|_ A4 B4 C#5 E5:2 _ _
Bm9|D5 F#5 A5:2 _ C#6 B5 _|B3:3 _ D4 F#4 _ A4
Gmaj7|G5:2 F#5 D5 _ B4 D5 _|_ G4 B4 _ D5:2 B4 _
Em9|E5 _ G5 B5 F#5:2 E5 _|E4:2 _ B4 D5:2 B4 _
Bm7|D5:3 A4 B4 _ D5 _|F#4:2 _ B4 A4 F#4 D4 _
G6|B5 A5 G5 E5:2 D5 B4 _|_ G4 B4 D5 E5:2 _ _
A7|C#5 E5 _ A5 G5 E5:2 _|A3:2 E4 G4 _ C#5 _ _
Gmaj9|D5 _ A5 B5:2 A5 G5 _|_ G4 D5:2 B4 A4 _ _
D6|F#5:2 D5 A4 _ B4 D5 _|A4 D5 _ F#4 B4:2 _ _
Em7|G5:2 E5 B4 D5 E5 G5 _|E4 _ G4 B4 _ D5:2 _
A7|E5 _ C#5 A4 G4 A4:2 _|A3 E4 _ G4 C#5:2 _ _
'''),
]
