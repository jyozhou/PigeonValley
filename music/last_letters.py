"""Two guardian finales and four pieces for putting an instrument down after a flight."""
from chamber import chamber


last_letters = [
    # A whistle takes the northern horn's rising fifth. The viola turns toward home before the whistle does.
    chamber('carry-the-last-letter',123,(6,6,8,6),'letter-flight','whistle viola mandolin upright','aBCa', '''
Dadd9|A4 D5:2 E5 F#5 _|_:2 D4 F#4 A4:2
G6|G5:2 E5 D5 B4 _|B4:2 A4 G4 D4:2
Bm7|F#5:2 A5 B5 A5 F#5 E5 _|D5:2 B4:2 F#4 A4 B4 D5
Asus4|E5 D5 A4:3 _|A4:2 _ E4 F#4 A4
Gmaj7|B4 D5 G5:2 A5 G5|G4:2 _ B4 A4 G4
Dmaj9|F#5:2 E5 D5 A4 B4|A4 D5:2 C#5 B4 A4
Em9|E5 G5 B5:2 A5 G5 E5 D5|G4:2 B4 D5 E5:2 _ B4
A7|C#5 E5:2 G5 F#5 _|A4:3 _ E4 G4
Bm7|D5:3 B4 A4 F#4|F#5:2 E5 D5 B4 _
Gmaj9|B4 D5 G5 E5:2 _|D5:2 B4 A4 G4 _
Em7|G5 F#5 E5:2 D5 B4 G4 _|E4 G4 B4:2 D5:2 B4 G4
A7|A4 E5 C#5:2 B4 _|G4:2 E4 C#4 A3 _'''),
    chamber('all-the-pipes',143,(7,7,8,6),'last-stoke','mutedcornet spinet metal rubberbass','aBCACB', '''
Dm|D5 A4 D5 F5 E5 D5 A4|_ F4 A4 _ D4:2 _
Ebmaj7|Eb5 G5 Bb5:2 A5 G5 _|G4:2 _ Bb4 G4 Eb4 _
Gm7|D5:2 Bb4 A4 G4 D5 G5 _|_ D4 G4 Bb4 D5:2 Bb4 _
A7|E5 F5 E5 C#5 A4 _|C#4 E4 _ G4 A4 _
Dm|D5 F5 A5:2 _ G5 F5|_ A4 D5 A4 F4 _ A4
F7|Eb5 C5 A4 C5 F5:2 _|A4:2 _ Eb4 F4 A4 _
Bbmaj7|F5 A5 Bb5 F5 D5:2 C5 _|D4 F4 _ A4 Bb4 A4 F4 _
A7|C#5:2 E5 G5 A5 _|G4 _ E4 C#4 A3 _
Gm|G5:2 D5 G5 Bb5 A5 G5|_ G4 Bb4 A4 G4 D4 _
Dm|F5 E5 D5 A4 D5 F5 A5|A4:2 _ F4 A4 D5 _
Ebmaj7|Bb5 G5 Eb5:2 D5 G5 F5 _|G4 Bb4:2 _ G4 Eb4 D4 _
A7|E5 G5 F5 E5 C#5 _|A3 C#4 E4 _ A4 _
'''),
    chamber('fold-the-map',76,(5,6,5,6),'folded-map','felt harmonica nylon gamba','aBcA', '''
Fadd9|A4:2 _ G4 F4|_ C4 _ A3 _
Dm7|F4:2 A4:2 G4 _|D4:3 _ F4 _
Bbmaj7|F4:3 _ D4|_ D4 F4:2 _
C6|E4:2 G4 A4:2 _|C4:3 _ G3 _
Am7|C5:2 B4 A4 _|E4:2 _ G4 _
Dm9|A4:2 F4:2 E4 _|F4:2 A4 G4 F4 _
Gm7|G4:3 _ F4|D4:2 Bb3:2 _
C7|E4 G4:2 Bb4 A4 _|C4:2 _ E4 G4 _
Bbmaj7|D5:2 C5 A4 _|F4:3 D4 _
F6|A4:2 G4 F4:2 _|C4:2 _ D4:2 _
Gm7|G4 Bb4 A4 G4 _|Bb3:2 D4:2 _
Fadd9|F4:4 _ _|A3:2 C4 F4:2 _
'''),
    chamber('water-in-the-envelope',86,(6,),'sea-letter','ocarina cello harp upright','abCAB', '''
G6|D5:2 B4 A4 B4 _|_ G4:2 _ D4 _
Cmaj9|E5 G5:2 E5 D5 _|C4:2 _ G4:2 _
Am7|C5:3 B4 A4 _|_ E4 G4 A4:2 _
D7|F#4:2 A4 D5:2 _|D4 _ F#4 A4:2 _
Em9|B5:2 G5 E5 F#5 _|B3:3 E4 G4 _
Bm7|D5 F#5:2 E5 D5 _|F#4:2 D4 B3:2 _
Cmaj7|G5:3 E5 D5 _|E4 G4 A4:2 G4 _
D6|A4 D5:2 F#5 A5 _|D4:3 _ A4 _
Cmaj9|G5:2 E5 D5 C5 _|C4:2 E4 G4:2 _
Am9|B4 C5:2 E5 A4 _|A3:2 _ C4 E4 _
D7|A4 C5 B4 A4 F#4 _|F#4:3 E4 D4 _
Gadd9|G4:3 B4 A4 _|D4 G4:2 _ D4 _
'''),
    chamber('a-minute-for-home',103,(8,8,7,8),'late-train','bandoneon mandolin spinet pizz','aBCbA', '''
Bb6|_ D5:2 F5 G5:2 F5 _|Bb3:2 _ D4 F4:2 _ _
Gm7|Bb4:2 G4 _ D5:2 F5 _|_ G4 A4 Bb4 D5:2 _ _
Cm9|Eb5 G5:2 D5 C5 _ G4|C4:2 _ Eb4 G4 _ D4
F7|A4:2 C5 Eb5:2 D5 C5 _|_ F4 A4 _ Eb4:2 _ _
Dm7|A4 D5:2 _ F5 E5 D5 _|F4:2 _ A4 C5 A4 _ _
G7|B4:2 D5 _ F5 A5 G5 _|D4:2 _ F4:2 D4 B3 _
Cm7|G5 Eb5:2 C5 _ G4 Bb4|Eb4:2 _ G4 Bb4 G4 _
F7|A4 C5 Eb5:2 _ F5 C5 _|F4:2 C4 F4 A4 _ G4 _
Ebmaj7|Bb5:2 G5 F5 Eb5:2 D5 _|G4:2 Bb4 D5 _ Bb4 G4 _
Bb6|F5:2 D5 Bb4 _ G4 F4 _|D4:2 F4 _ Bb4:2 _ _
F7|C5:2 A4 Eb5 D5 C5 _|A3 C4:2 F4 Eb4 C4 _
Bb6|Bb4:3 _ D5 F5:2 _|D4 F4:2 _ Bb3:3 _
'''),
    chamber('the-valley-writes-back',81,(8,),'home-canon','flute gamba vibraphone bowed','abCBA', '''
Dadd9|_ A4 D5:2 F#5 E5 D5 _|_:4 _ A3 D4:2
Gmaj7|B4:2 G4 _ D5:3 _|F#4 E4 D4 _ B3:2 G3 _
Bm7|F#5:2 A5 F#5 E5:2 D5 _|D4:2 F#4 A4 _ F#4:2 _
A7|C#5:2 A4 B4 C#5 D5 E5 _|E4:2 _ C#4 B3 A3 E4 _
Gmaj9|D5 G5:2 A5 B5:2 A5 _|_ D4 G4:2 A4 B4:2 _
D6|F#5:2 E5 D5 A4:2 F#4 _|A4:2 F#4 D4 _ A3 D4 _
Em7|G4 B4:2 D5 E5:2 G5 _|B3 E4 G4:2 _ B4 D5 _
A7|F#5 E5:2 C#5 E5 A5:2 _|G4:2 E4:2 _ C#4 A3 _
Bm7|B5:3 A5 F#5:2 E5 _|D4 F#4 A4:2 _ D5:2 _
G6|D5 B4 G4:2 B4 D5:2 _|B3 D4 G4:2 A4 G4 D4 _
A7|E5:2 C#5 B4 A4:2 G4 _|E4:2 G4 A4 _ C#4 E4 _
Dadd9|F#4 A4 D5:3 _ A4 _|D4:2 _ F#4 A4:3 _
'''),
]
