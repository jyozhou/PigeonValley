"""Second movements for the eight guardians. Each opens on a gesture heard in its first movement."""
from chamber import chamber


second_movements = [
    # Sound a low fifth across the valley; the piccolo takes the last two notes away.
    chamber('bell-unmoored',134,(10,8,10,8),'peal','horn whistle vibraphone upright','ABCb', '''
Dm|D4:3 A4 D5:3 _ C5 A4|_:4 D5 F5 E5:2 _ A5
Ebmaj9|Bb4:3 _ G4:2 A4 Bb4|G5:2 F5 Eb5 D5:2 _ Bb4
Gm7|D5:2 G5:2 _ F5 D5 Bb4 A4 G4|_:2 Bb4 D5 F5:2 A5:2 G5 D5
A7|C#5:3 A4 E4:2 _ G4|E5:2 _ G5 F5 E5 C#5 A4
F6|A4 C5:2 F5 A5:3 _ G5 F5|C5:4 _ D5 C5 A4 G4 F4
C7|E5:2 G5 _ Bb5 G5 E5 D5|G4 Bb4 C5:3 _ G4 Bb4
Gm9|G4:2 D5 Bb5:2 A5 G5 F5 D5:2|D5:3 F5 _ G5 D5 Bb4 C5 D5
A7|A4:2 E5:2 C#5 G4 A4 _|E5 G5 A5:3 _ E5 G5
Bbmaj7|D5:3 A5 Bb5 A5:2 F5 D5 _|Bb4:2 F5:2 _ D5 F5 G5 A5 F5
Gm7|G5:3 _ F5 D5 Bb4 G4|D5:2 Bb4 A4 G4:3 _
Dm|D5:3 A4 _ F4 A4 D5:2 E5|A5:2 _ F5 E5:2 D5 A4:2 _
A7|C#5:2 E5 G5 _ A4:2 _|E5:3 _ G4 A4 C#5 E5'''),
    # The furnace answers the downstroke with a chain on the fourth eighth.
    chamber('slag-sparks',146,(8,8,7,9),'tongs','bassclar mutedcornet wire synthbass','ABcC', '''
Em|E3:2 _ B3 E4 D4 B3 _|_:3 B4 D5 E5:2 _
C7|G3 G3 E4 C4 _ E4 G4 Bb4|G4:3 _ Bb4 G4 E4 _
Am7|A3 _ E4 G4 A4:2 _|C5 E5:2 _ G4 E4 A4
B7|B3:3 F#4 A4 D#4 F#4 B3 _|_:2 B4 D#5:2 F#5 A5:2 _
G|G3 D4 G4:2 B4 A4 G4 D4|B4:3 _ D5:2 B4 A4
D7|A3:2 F#4 A4 C5 A4 F#4 D4|_:2 A4 C5 F#5:2 E5 D5
Fmaj7|F3:2 C4 E4 A4 G4 _|A4:2 E5 F5:2 C5 _
B7|B3 F#4 A4:2 _ D#4:2 B3 _|F#5:3 _ D#5 B4 A4 F#4 _
Em7|E4:3 _ G4 B4 G4 E4|B4 D5 G5:3 _ E5 D5
Am7|C4 E4 A4:2 G4 E4 C4 _|A4:3 _ C5 E5 G5 _
Cmaj7|C4:2 G4 B4 G4 E4 D4|E5:3 _ B4 G4 E4
B7|B3:3 _ B4 A4 F#4 D#4 _|D#5:2 F#5:2 _ B4 A4 F#4 _'''),
    # The tide's two phrases chase each other across the stereo field, leaving an empty beat.
    chamber('undertow-answer',104,(8,7,8,7),'undertow','ocarina bowglass harp gamba','aBCB', '''
F#m9|_ C#5 F#5:3 E5 C#5 _|_:4 G#4 C#5 E5 _
Dmaj9|A4:3 _ F#4 A4 D5|_:2 C#5 F#5:2 E5 C#5
Amaj7|B4:2 C#5 E5:2 _ A4 B4|E5:3 _ C#5 B4 A4 _
C#7|G#4:2 _ B4 E#5 D#5 _|C#5:3 _ G#4 B4 C#5
Bm7|D5 F#5 A5:3 _ G#5 F#5|F#4:2 A4 D5:2 _ C#5 A4
E7|G#5:2 F#5 E5 B4:2 _|B4:3 _ D5 G#5 E5
Amaj9|C#5:2 E5 G#5:2 B5 A5 _|E5:3 _ C#5 B4:2 _
C#7|E#5:3 D#5 C#5 _ G#4|G#4:2 _ B4 C#5:2 _
Dmaj7|A5:3 G#5 F#5 E5 D5 _|F#4:2 A4 C#5 E5:2 _ D5
Bm9|F#5:2 D5 B4 A4:2 _|D5:3 _ F#5 A5 F#5
F#m|C#5:3 A4 _ C#5 E5 F#5|A4 E5:2 _ F#5:2 E5 _
C#7|G#5:2 E#5 _ C#5:2 _|C#5:3 _ B4 G#4 _'''),
    chamber('wax-on-the-wing',154,(6,6,9,6),'waggle','marimba viola mandolin rubberbass','ABCA', '''
Bm|B4 F#5 D5 _ F#5 B5|_:2 B4 D5 F#5 D5
G6|G5 B5 A5 G5 D5 _|B4:2 D5 G5:2 _
Em7|E5 B5 G5 E5 _ G5 B5 D6 B5|G4:2 B4 D5:2 _ E5 G5 B5
F#7|A#5 F#5 E5 C#5:2 _|C#5:2 _ A#4 C#5 E5
D|F#5 A5 D6 A5 F#5 _|D5:2 A4:2 F#4 A4
A7|E5 G5 A5 B5 A5 G5|C#5:3 _ A4 G4
Em9|G5 F#5 E5 B4 E5 G5 F#5 E5 _|B4:2 D5 E5:2 G5:2 _ B5
F#7|F#5:2 A#5 C#6 A#5 _|F#4:2 E5 C#5:2 _
Gmaj7|D5 G5 B5 A5 G5 F#5|B4:2 _ D5 F#5 D5
Em7|E5 B4 E5 G5 B5 _|G4:2 B4 E5:2 _
Bm7|F#5:2 D5 B4 F#4:2 _ D5 E5|D5 F#5 B5:2 A5 F#5 D5:2 _
F#7|C#5 A#4 F#4:2 _ F#5|E5:2 C#5 A#4 F#4 _'''),
    chamber('glass-falling-in',105,(10,6,10,6),'calve','gamba glass felt synthbass','ABCb', '''
Fm|F3:4 _ C4:2 Ab4 G4 _|_:5 C5:2 _ Ab5 G5
Gbmaj7|Gb3:3 Db4:2 _|Bb4:2 _ F5 Db5 _
Fm7|Ab3 C4:2 Eb4 F4:3 _ C5 Ab4|_:3 Ab5 G5:2 F5 C5:2 _
C7|E4:3 G4:2 _|Bb4:2 E5 _ C5 _
Dbmaj7|Db4:3 Ab4 F5:2 Eb5 Db5 C5 _|F4:4 _ C5:2 Ab5 F5 _
Eb7|G4:2 Bb4 Db5:2 _|Bb4:2 _ G5 Eb5 _
Bbm7|Bb3:3 F4 Ab4 Db5:2 C5 Bb4 _|_:2 F5 Ab5:2 F5:2 Db5 C5 _
C7|G4 E4 C4:3 _|E5:2 Bb4 G4:2 _
Gbmaj9|Db4:4 _ Gb4 Bb4 Db5:2 _|Bb5:3 _ Ab5 F5 Db5:2 _ _
Abmaj7|C4:3 G4:2 _|Eb5:3 _ C5 G4
Fm|F4:3 C4 Ab3 F3:3 _ _|C5:2 _ Ab4 G4:2 F4:2 _ _
C7|C4:2 E4 G4:2 _|_:2 G5 E5 C5 _'''),
    chamber('thirteen-strikes',146,(7,6,7,8),'escapement-run','spinet mutedcornet metal pizz','ABCB', '''
Cm|C5 G4 Eb5 D5 C5 Bb4 G4|_:3 G4 C5 Eb5 _
Abmaj7|C5 Eb5 G5 Ab5:2 _|Ab4:2 Eb5 C5 Bb4 _
Fm7|F5 C5 Ab5 G5 F5 Eb5 C5|_:2 Ab4 C5 Eb5 F5 _
G7|D5 B4 G4 _ D5 F5 B5 _|G4:3 _ B4 D5 F5 D5
Ebmaj9|G5 F5 Eb5 Bb4 D5 F5 _|Bb4:2 G4:2 Eb4 F4 G4
Bb7|D5 F5 Ab5 F5 D5 _|F4:2 D4 Bb3:2 _
Dbmaj7|F5 Ab5 C6 Ab5 F5 Eb5 Db5|Db5:2 _ C5 Ab4 Db5 _
G7|B4 D5 G5 F5 D5 B4 G4 _|_:2 F5 D5 B4 G4:2 _
Ab6|Ab4 C5 Eb5 F5 C6 Bb5 Ab5|C5:2 Eb5:2 _ C5 Ab4
Fm7|F5 Eb5 C5 Ab4 F4 _|Ab4 C5 Eb5 F5:2 _
Cm7|G4 Bb4 Eb5 D5 C5 G4 _|Eb5:2 G5 Bb5 G5:2 _
G7|B4:2 D5 F5 G5 D5 B4 _|G4:3 _ B4 D5 F5 _'''),
    # The second shadow plays yesterday's line in another octave.
    chamber('yesterday-walks',101,(6,6,8,6),'shadowstep','musicbox bassclar celesta gamba','aBCC', '''
C#m|G#5:2 _ E5 C#5 _|_:3 G#4:2 _
Amaj7|E5:2 C#5 A4:2 _|G#4:2 _ E4 C#4 _
F#m9|C#5 F#5 A5:2 _ G#5 E5 C#5|E4:2 C#4 A3:2 _ C#4 F#4
G#7|D#5:2 B#4 G#4:2 _|C#4 F#4 A4:2 _ G#4
Emaj7|B5 G#5 E5:2 _ B4|D#4:2 B#3 G#3:2 _
Dmaj7|F#5:2 A5 D6:2 _|B4 G#4 E4:2 _ B3
Amaj9|C#6:2 B5 A5 G#5:2 E5 _|F#4:2 A4 D5:2 _ A4 F#4
G#7|B#5:2 G#5 D#5:2 _|C#5:2 B4 A4 G#4 _
F#m7|A5:2 F#5 E5 C#5 _|B#4:2 G#4 D#4:2 _
Emaj7|G#5:2 E5 D#5 B4 _|A4:2 F#4 E4 C#4 _
Amaj7|E5 C#5 A4:3 _ C#5 E5|G#4:2 E4 D#4 B3:2 _ B4
G#7|G#5:2 D#5 B#4:2 _|E4 C#4 A3:2 _ G#3'''),
    chamber('north-of-morning',118,(9,9,6,9),'wingbeat','horn flute harp cello','ABCA', '''
Dadd9|D4:2 A4 D5:3 _ E5 F#5|_:3 F#4 A4 D5 E5:2 _
Gmaj9|G5:3 D5 B4:2 _ D5 E5|B4:3 A4 G4 D4 E4:2 _
Bm7|F#5:2 E5 D5 B4 _|D5:2 _ A4 F#4 _
Asus4|E5:3 A4:2 _ D5 C#5 B4|_:2 E4 A4 D5:3 A4 _
Em7|G4 B4 D5 G5:3 B5 A5 G5|D5:3 _ B4 G4 A4:2 B4
G6|E5:2 D5 B4 D5:2 G5 A5 B5|B4:2 G4 E4 D4:3 _ G4
Dmaj7|A5:2 F#5 E5 D5 _|F#4 A4 C#5 D5:2 _
A7|C#5:3 E5 G5 F#5 E5:2 _|A4:3 _ E4 G4 C#5:2 _
Bm7|D5:3 B4 F#4:2 _ A4 B4|F#5:2 A5 D6:3 C#6 B5 A5
Gmaj7|G4:3 D5 E5:2 G5 A5 B5|B4 D5 F#5 G5:3 A5 G5 D5
Em9|G5:2 F#5 E5 D5 B4|B4:2 _ G4 E4 _
A7|E5:3 C#5 A4:2 _ E4 A4|G5:2 E5 C#5 B4:2 A4:2 _'''),
]
