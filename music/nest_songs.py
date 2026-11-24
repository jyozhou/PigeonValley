"""Three travelling songs. Each juvenile has a little call of its own."""
from chamber import chamber


nest_songs = [
    chamber('red-thread-skip',108,(4,4,4,6),'hopscotch','whistle banjo nylon pizz','aABcBA', '''
D6|_ F#5 A5 F#5|D4:2 _ A4
G6|B5:2 G5 _|G4 D5 B4 _
Dadd9|F#5 A5:2 E5|_ A4 F#4 _
A7|C#5:2 E5 B4 A4 _|G4 _ E4 _ C#4 _
Gmaj7|G5:2 _ D5|B4 _ D5 _
Em7|E5 G5 B5 _|G4:2 B4 D5
Bm7|A5 F#5:2 _|_ D5 B4 _
A7|E5 _ C#5 E5 A5 _|E4:2 _ G4 C#5 _
D6|D6 A5 F#5 _|F#4 A4 B4 _
G6|B5:2 G5 E5|_ D5 B4 _
A7|C#5 E5 G5 E5|G4:2 _ C#4
Dadd9|F#5 E5 D5:2 _ _|A4 F#4 D4:2 _ _
'''),
    chamber('the-ferry-waits',70,(10,),'winter-oar','harmonica gamba felt bowed','abcBAC', '''
Em9|B4:3 _ F#4 G4:2 B4:2 _|_:5 E4:3 D4 _
Cmaj7|G4:4 _ E4:2 G4 B4 _|E4:3 G4:2 _ D4:3 _
Am9|A4:3 G4 E4:2 _ B4 A4 _|_:4 C4:3 E4:2 _
B7|F#4:3 D#4 E4 F#4:3 _ _|A3:4 _ B3 D#4 F#4:2 _
Gmaj9|D5:2 G5:3 F#5 D5:2 B4 _|G4:3 _ A4 B4:3 _ _
D6|A4:3 D5:2 F#5:3 E5 _|_:5 F#4 A4 B4:2 _
Cmaj7|E5:4 D5 B4:2 G4:2 _|C4:3 E4:3 _ G4:2 _
B7|A4 B4:3 D#5:2 F#5:2 _ _|F#4:4 _ D#4:2 B3 _ _
Am7|E5:2 C5 A4:3 _ G4 E4 _|C4:2 _ E4:2 A4:2 G4 _ _
Em7|G4:3 B4:3 _ D5:2 _|B3:4 _ G4 E4:3 _
B7|F#5:2 D#5:2 B4:3 A4 F#4 _|A3:3 D#4 F#4:2 _ A4:2 _
Em9|E4:4 _ G4 B4:2 _ _|B3:3 E4:4 _ _ _
'''),
    chamber('stamp-with-a-wing',111,(7,7,8,6),'post-stamp','mbira softlead vibraphone synthbass','abCABc', '''
Fmaj7|C5 _ A4 C5 _ E5 _|_ F4:2 _ A4:2 _
Am7|A4 C5:2 _ E5 G5 _|E4:2 _ G4 C5:2 _
Bbmaj9|F5 E5 D5:2 _ A4 C5 _|Bb3:3 F4 _ A4:2 _
C6|E5:2 C5 _ G4 _|_ G4 A4 C5:2 _
Dm9|D5 F5 _ A5:2 E5 _|A4:2 _ D5:3 _
Gm7|Bb5:2 A5 F5 _ D5 _|G4 _ Bb4:2 _ D5 _
F6|A4 C5 F5 _ D5:2 C5 _|F4:2 _ A4 _ D5:2 _
C7|G5 E5 _ Bb4:2 _|G4:2 _ E4 C4 _
Bbmaj7|D5:2 _ F5 A5 F5 _|Bb4 F4 _ D4:2 _ _
Am7|E5:3 C5 A4 G4 _|A3:2 _ E4 _ G4 _
Gm7|D5 Bb4 G4:2 _ D5 F5 _|Bb3 _ D4:2 F4 _ A4 _
C7|E5:2 D5 C5 _ _|G4 E4:2 C4 _ _
'''),
]
