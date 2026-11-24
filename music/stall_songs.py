"""Seven short loops written for the same travelling shopkeeper at different points on her route."""
from chamber import chamber


stall_songs = [
    chamber('pocket-change',112,(8,),'clawhammer','banjo whistle nylon upright','aBCaC', '''
D6|_ A4 D5 E5 F#5:2 E5 D5|D4:2 _ F#4 A4:2 _ _
G6|B4:2 G4 _ B4 D5 E5 _|_:3 D5 _ B4 A4 G4
Bm7|F#5 D5 B4:2 _ A4 B4 D5|D4:3 F#4 _ B4 A4 _
A7|C#5:2 _ A4 E5:2 D5 C#5|_:2 G4 E4 A4:2 _ _
D6|A4 D5:2 F#5 A5:2 F#5 E5|_:4 D5:2 B4 _
Em7|G5 E5 D5 B4 _ G4 B4 D5|E4:2 _ G4 B4:2 G4 _
G6|E5:3 D5 B4:2 A4 G4|B4 D5 _ E5 D5:2 B4 _
A7|A4 E5 C#5:2 _ G4 A4 _|_:2 E4 G4 A4 C#5 E5 _
Bm7|D5:2 F#5 A5 B5:2 A5 _|F#4:3 A4 B4:2 A4 _
G6|G5 D5:2 B4 E5:2 D5 B4|G4 _ A4 B4 D5:2 _ _
A7|A4:2 C#5 _ E5 G5 F#5 E5|_:2 G4 A4 C#5:2 A4 _
D6|D5:3 F#4 A4:2 _ _|F#5:2 E5 D5 A4 _ D4 _
'''),
    chamber('coal-button',86,(8,),'foundry-shuffle','slideguitar harmonica felt upright','aBAC', '''
G7|G4:2 _ Bb4 B4 D5 F5 _|_:3 D4 _ G4 A4 _
C7|E5:2 Eb5 C5 _ G4 Bb4 C5|G4:3 Bb4 _ G4 _ _
G7|D5 Bb4 B4 G4:2 _ G3 _|_:2 B4 D5 _ F5 D5 _
D7|A4:2 C5 D5 _ F#4 A4 _|F#4:3 _ C5:2 A4 _
C7|_ C5 Eb5 E5:2 G5 E5 _|G4:2 Bb4 _ C5:2 _ _
G7|F5 D5:2 B4 G4:2 _ _|B4:2 _ A4 G4 _ D4 _
A7|C#5 E5 G5:2 _ E5 C5 C#5|_:3 G4 A4 C#5 _ _
D7|D5:3 C5 _ A4 F#4 _|A3:3 _ F#4 A4 C5 _
Em7|B4:2 D5 E5 G5:2 E5 D5|E4:4 G4:2 _ _
C7|C5:3 Eb5 E5:2 _ C5|G4:2 Bb4 C5 _ G4 Bb4 _
D7|A4 _ D5 C5 A4:2 F#4 _|_:3 F#4 A4 C5 D5 _
G7|G4:3 _ D4 _ G4 _|B4:3 A4 G4:2 _ _
'''),
    chamber('salt-in-a-cup',72,(7,5,7,6),'shell-mirror','bowglass ocarina mbira gamba','abCA', '''
Am9|E5:3 _ B4:2 C5|_:2 A4 C5:2 _ _
Fmaj7|A4:2 _ G4 A4|E4:3 _ _
Dm9|F4 A4:2 C5 D5:2 _|_:4 A4 F4 _
E7|B4:3 G#4 _ _|D5:2 B4 _ G#4 _
Cmaj7|G4:2 B4 C5 E5:2 _|B4:3 _ E4:2 _
Em7|D5:2 B4 G4 _|_:2 G4 B4 _
Fmaj9|A4:3 G4 E4 F4 _|C5:3 _ A4:2 _
E7|B4 D5:2 E5 _ _|G#4:2 _ B4:2 _
Dm7|D5:2 A4 F4 _ A4 C5|A4:3 _ F4:2 _
Am7|E5:3 C5 _|_:2 E4 G4 _
E7|D5 B4:2 G#4 B4:2 _|E4:3 _ D5 B4 _
Am9|A4:4 _ _|C5:2 B4:2 A4 _
'''),
    chamber('three-seed-packets',118,(8,),'seed-pan','steelpan mbira nylon rubberbass','aCBAC', '''
F6|_ A4 C5:2 _ D5 F5 A5|_:3 F4 G4 _ A4 _
Gm7|G5 _ F5 D5 Bb4:2 D5 _|D4 _ G4 Bb4:2 _ F4 _
C7|G4 C5 E5 _ G5:2 E5 D5|_:2 Bb4 _ E4 G4 Bb4 _
F6|C5:3 A4 _ F4 A4 _|A4 _ C5:2 _ F4 _ _
Bbmaj7|D5 F5 A5:2 _ G5 F5 D5|Bb4:2 _ A4 D5 _ F4 _
Am7|E5:2 C5 A4 _ E4 G4 A4|_:3 G4 C5:2 _ _
G7|B4 D5:2 F5 E5 D5 B4 _|G4:2 _ B4 _ F4 G4 _
C7|C5 _ D5 E5:2 _ G4 _|Bb4 G4 _ C5 _ E4 _ _
Dm7|F5:2 _ E5 D5 C5 A4 _|D4:2 F4 _ A4 D5 _ _
Gm7|G4 Bb4 D5 _ F5 G5:2 _|_:3 F4 D5 _ Bb4 _
C7|G5 E5 _ C5 D5:2 E5 C5|Bb4:2 _ G4 E4 _ G4 _
F6|A4 C5:2 F5:2 _ F4 _|_:2 F4 A4 C5 _ A4 _
'''),
    chamber('mittens-for-two',65,(6,),'sled-song','harmonica cello felt bowed','abcAC', '''
Bbmaj7|F4:3 _ D4 F4|_:3 A3 D4 _
Gm7|G4:2 Bb4 D5:3|D4:3 _ G3 _
Ebmaj7|Bb4:2 G4 _ F4 Eb4|G3:3 Bb3:2 _
F7|A4:4 _ _|_ C4 F4:2 Eb4 _
Dm7|F4:2 A4 C5 D5 _|A3:3 _ C4 _
Gm9|Bb4:3 _ A4 G4|D4:2 F4:2 _ _
Cm7|Eb4 G4:2 Bb4 C5 _|G3:2 _ Eb4:2 _
F7|A4:3 F4 _ _|_:2 C4 Eb4:2 _
Ebmaj9|Bb4:2 D5 F5:2 _|G4:3 Bb3:2 _
Gm7|D5:2 Bb4 G4:3|_:2 D4 F4:2 _
F7|F4 A4:2 C5 Eb5 C5|A3:3 _ F4 _
Bb6|Bb4:3 F4 _ _|D4:2 C4 Bb3:2 _
'''),
    chamber('a-brass-halfpenny',109,(8,),'counter-rag','spinet mutedcornet banjo upright','aBCAc', '''
Ab6|_ C5:1.5 Eb5:.5 F5 Ab5:2 _ Eb5|Ab4:2 _ C5 _ Eb4 Ab4 _
Db6|F5:2 Db5 _ Bb4 Db5 F5 _|_:2 Db4 F4 Ab4:2 F4 _
Bb7|D5 F5 Ab5:2 _ G5 F5 D5|Bb3:2 D4 _ Ab4 _ F4 _
Eb7|Eb5:2 _ Bb4 G4:2 _ _|_:2 G4 Bb4 Db5 _ Bb4 _
Abmaj7|C5 Eb5 G5 Ab5:2 _ G5 Eb5|Ab3:2 Eb4 G4 _ C5 _ _
Cm7|Bb4:2 G4 _ Eb4 G4 Bb4 C5|G4 _ Eb4 _ C5:2 _ _
F7|A4 C5 _ Eb5 F5:2 Eb5 C5|_:2 F4 A4 C5:2 _ _
Bb7|Bb4:3 _ D5 F5 Ab5 _|D4:2 _ F4 Ab4 F4 D4 _
Dbmaj7|F5:2 Ab5 C6 Ab5:2 _ F5|Ab4:2 _ F4 C5 _ F4 _
Ab6|Eb5 C5:2 Ab4 C5:2 Eb5 _|C4:2 _ Eb4 F4 Ab4 _ _
Eb7|Db5 Bb4:2 G4 Bb4 Db5 Eb5 _|_:2 G4 Eb4 Db4 G4 _ _
Ab6|C5:2 Ab4:3 _ Eb4 _|Eb5:2 C5 Ab4 _ C4 _ _
'''),
    chamber('the-open-envelope',81,(8,),'post-wave','softlead hum harp synthbass','aBcaC', '''
Emaj9|B4:3 _ G#4 B4 F#5 _|_:4 E4:2 F#4 _
Amaj7|C#5:2 E5 G#5:3 _ _|E4:3 _ C#4 E4:2 _
F#m7|A5:2 _ E5 C#5:2 B4 A4|_:2 A4:2 C#5:2 _ _
B7|F#4:2 A4 B4 D#5:2 _ _|B3:3 F#4 _ A4 F#4 _
C#m9|G#4:2 B4 E5 D#5:3 _|E4:3 _ G#4:2 B4 _
G#m7|B4:4 _ A#4 B4 D#5|_:2 F#4 D#4 B3:2 _ _
Amaj9|E5:2 C#5 _ B4:2 G#4 A4|C#5:2 E5 _ A4:2 _ _
B7|F#5:3 D#5 C#5:2 B4 _|_:3 B3 F#4 A4 _ _
F#m9|A4 C#5:2 E5 G#5:3 _|E4:2 F#4:2 _ A4 _ _
Amaj7|E5:3 _ C#5 A4:2 _|G#4:3 E4 C#4:2 _ _
B7|B4:2 F#5 E5 D#5:2 A4 _|_:2 D#4 F#4 B4:2 _ _
Eadd9|G#4:2 B4 E5:3 _ _|F#4:2 E4:4 _ _
'''),
]
