"""Six duets for the inscriptions. The score leaves space for the player's answering note."""
from chamber import chamber


echo_book = [
    chamber('where-the-tit-calls',91,(6,),'open-air','whistle nylon harp upright','abCBa', '''
Gadd9|_ D5 G5:2 _ A5|G4:2 _ _ D4 _
Cmaj7|E5:2 _ G5 E5 _|_:3 C4 E4 G4
Em7|B4 D5:2 _ G5 _|B3:3 _ D4 _
D6|F#5:2 E5 D5 _ _|_ A4 F#4 _ D4 _
G6|_ B4 D5:2 G5 A5|D4:3 _ G4 _
Am7|C6 B5:2 A5 _ E5|A3:2 _ E4 G4 _
Cmaj7|G5:2 _ E5:2 D5|_:2 B4 G4 E4 _
D7|A4:3 _ D5 _|F#4 _ A4 C5:2 _
Em7|B4:2 D5 _ B5 A5|G4 _ B4 D5:2 _
C6|G5:3 E5 D5 _|E4:2 _ A4 G4 _
Dsus4|A4 D5 G5:2 F#5 _|_:2 D4 A4 C5 _
Gadd9|G5:2 D5 B4 _ _|G4:3 _ A3 _
'''),
    chamber('the-last-bellows',64,(8,),'banked-coal','cello harmonica felt gamba','aBCb', '''
Dm9|D4:3 _ F4 A4:2 _|_:4 E4:2 D4 _
Bbmaj7|F4:2 D4 _ A3:3 _|A4:3 _ F4 D4 _ _
Gm7|Bb3 D4:2 _ F4:2 G4 _|_:2 G3 _ D4 F4:2 _
A7|E4:3 C#4 _ A3 _ _|G4:2 _ E4 _ C#4 A3 _
Dm7|D4 _ A4:3 G4 F4 _|F3:2 _ A3 D4 _ F4 _
Fmaj7|C5:2 A4 F4:2 _ E4 _|_:2 A3 C4 E4:2 _ _
Bb6|D4:2 F4 G4 Bb4:2 A4 _|F4:2 _ D4 _ G3:2 _
A7|G4:3 E4 C#4:2 _ _|A3:3 _ E4 A4 _ _
Gm9|G3 Bb3 D4:2 A4:3 _|D5:2 _ Bb4 A4:2 _ _
Dm7|F4:4 _ A4 D5 _|A3:2 _ D4 F4 _ A4 _
A7|E5:2 C#5 _ A4 G4 E4 _|_:2 C#4 E4 G4:2 E4 _
Dm9|D4:4 _ A3 _ _|F4:2 E4 D4:3 _ _
'''),
    chamber('one-nest-then-two',108,(6,9,6,9),'woven-round','mbira ocarina marimba nylon','aBbCA', '''
F6|F4 A4 C5 _ A4 _|_:3 F4 A4 C5
Gm7|D5:2 _ Bb4 D5 F5:2 _ _|G4 Bb4 D5 _ Bb4 _ A4 _ _
C7|E5 G5 E5 _ C5 _|_:3 E4 G4 Bb4
Fadd9|A4:3 G4 _ F4:3 _|C5:2 A4 _ G4 F4 _ C4 _
Bb6|Bb4 D5 F5 _ D5 _|_:2 F4 G4 Bb4 _
Am7|C5:2 _ E5 G5 C6:2 A5 _|_ A4 C5 E5 _ C5 A4 _ _
Gm7|D5 _ F5 G5:2 _|Bb4 D5 _ F4 _ _
C7|G5:2 E5 C5 _ Bb4 G4:2 _|E4 G4 Bb4 C5:2 _ E5 _ _
Dm7|A4 D5 F5 _ C6 _|_:2 A4 D5:2 _
Bbmaj7|Bb5 A5 F5 D5:2 _ A4:2 _|D4 F4 A4 _ F4 _ D4:2 _
C7|G4 C5 E5 G5 E5 _|Bb4 _ G4 E4 _ _
F6|F5:3 C5 _ A4 F4:2 _|A4 C5:2 A4 _ F4:2 _ _
'''),
    chamber('two-stars-under-ice',59,(7,),'still-ice','bowglass felt celesta bowed','abCa', '''
Bbm9|F5:3 _ C5:2 _|_:3 Db4 F4:2 _
Gbmaj7|Bb4:2 Db5:3 _ _|F4:2 _ Db4:3 _
Ebm9|F4:2 Gb4 _ Bb4:2 _|_:2 Bb3 _ F4:2 _
F7|C5:3 A4 _ _ _|Eb4:2 _ C4:2 _ _
Dbmaj9|F5:2 Ab5 Eb5:3 _|Ab4:3 _ C5:2 _
Ab6|C5:4 _ Bb4 Ab4|Eb4:2 _ F4 _ C4 _
Gbmaj7|Bb4 Db5 F5:3 _ _|Gb4:3 _ F4:2 _
F7|A4:3 C5 _ Eb5 _|_:2 C4 A3:2 _ _
Ebm7|Gb5:3 F5 Eb5 _ _|Bb3:3 _ Db4:2 _
Bbm7|Db5:2 F5 Bb4:3 _|F4:2 _ Ab4:2 _ _
F7|C5 Eb5:2 A4:2 _ _|F4:3 _ C4:2 _
Bbm9|Bb4:4 _ _ _|Db5:2 C5 Bb4:3 _
'''),
    chamber('vespers-without-hands',84,(5,5,7,7),'small-tower','spinet mutedcornet vibraphone cello','aBCac', '''
Ebmaj7|G4 Bb4:2 _ D5|_:2 Eb4 G4 _
Ab6|Eb5:2 C5 _ Bb4|C4:2 _ Eb4 _
Fm7|Ab4 C5:2 _ Eb5 F5 _|_:3 Ab3 C4 Eb4 _
Bb7|D5:2 F4 Bb4:2 _ _|F4:2 _ Ab4 D4:2 _
Gm7|G4 Bb4 D5 _ F5|_:2 Bb3 D4 _
Cm9|Eb5:2 G5 D5 _|C4:2 _ G4 _
F7|C5:2 A4 C5 Eb5:2 _|_:2 F4 A4 _ C5 _
Bb7|Bb4:3 _ Ab4 D5 _|F4 _ D4 Bb3:2 _ _
Abmaj7|Eb5 G5 C5:2 _|C4:2 Eb4 _ G4
Eb6|Bb4:2 G4 _ C5|G3:2 _ Bb3 _
Bb7|F5:2 D5 _ Bb4 Ab4 _|D4:2 F4 Ab4:2 _ _
Ebmaj9|G4:2 F4 Eb4:3 _|Bb4:2 G4 _ Eb4:2 _
'''),
    chamber('postmark-in-daylight',73,(8,),'radio-silence','hum softlead harp airpad','aBcCA', '''
Aadd9|E4:3 _ A4 B4:2 _|_:4 E5:2 B4 _
Dmaj9|F#4:2 E4 D4:3 _ _|A4:3 _ E5:2 _ _
Bm7|D4 F#4:2 A4 _ B4:2 _|_:2 F#5:2 D5 B4 _ _
E7|G#4:4 F#4 E4 _ _|B4:2 _ D5 B4:2 _ _
Amaj7|E4 _ C#5:2 B4 A4:2 _|_:3 E5 G#5:2 _ _
C#m7|G#4:2 B4 E5:3 _ _|B4:2 _ G#4 E4:2 _ _
F#m9|F#4:2 A4 C#5 G#5:2 _ _|_:2 C#5 E5 A4:2 _ _
Dmaj7|F#5:3 E5 D5 A4 _ _|A4:4 _ F#4 E4 _
Bm9|D4:2 B4 C#5 D5:2 _ _|F#5:2 _ A4 B4:2 _ _
A6|E5:3 C#5 B4 A4 _ _|C#4:2 _ F#4 A4:2 _ _
E7|B4:2 E5 D5 G#4:2 _ _|_:3 B3 D4 E4:2 _
Aadd9|A4:4 _ E4 _ _|E5:2 B4 A4:3 _ _
'''),
]
