"""The second album: short chamber pieces written for particular places along the flyway."""
from chamber import chamber


flyway_scores = [
    chamber('yard-sparrows',106,(8,),'yard','ocarina mbira wire upright','aABcBA', '''
G6|_ D5 G5:2 A5 B5:2 _|_:4 B4 D5:2 B4
Em7|B5:2 G5 _ E5 D5:2 _|G4:2 _ B4:2 D5 B4 _
Am7|A4 C5:2 E5 _ G5:2 E5|_:3 C5 A4:2 _ E4
D7|F#5:3 E5 D5:2 _ _|A4:2 _ C5 D5 F#4:2 _
Bm7|_ B4 D5 F#5:2 A5 F#5 _|F#4:3 A4 _ D5:2 _
Cmaj7|G5:2 E5 G5 B5:2 A5 G5|_:3 B4 E5 D5 C5 _
Gadd9|D5:2 _ A4 B4 D5:2 _|G4:2 B4 D5 _ B4 A4:2
D7|E5 _ D5:2 C5 A4:2 _|_:2 A4 C5 D5:2 F#4 _
C6|G4:2 A4 C5 E5:3 _|E5:2 _ G5 A5 G5:2 _
Am7|E5:2 D5 C5 _ A4:2 _|C5:3 A4 _ G4 C5 _
D7|A4:2 _ F#4 A4 C5:2 _|F#5 _ E5:2 D5:2 C5 _
G6|B4 D5 G5:3 D5 _ _|_ B4 G4:3 _ D4 _
'''),
    chamber('awning-musette',92,(6,),'musette','bandoneon spinet nylon gamba','aABcBC', '''
D6|F#4 A4 D5:2 _ F#5|D4:3 _ A4 _
Gmaj7|E5:2 D5 B4:3|_ G4 B4 D5:2 _
Em7|G4 B4 E5:2 F#5 G5|B4:2 _ G4 B4 _
A7|E5:3 _ C#5 A4|_ E4 A4 C#5 B4 _
Bm7|D5 F#5 A5:2 G5 F#5|B4:3 _ F#4 A4
G6|E5:2 B4 D5:3|G4 B4 D5 E5:2 _
F#m7|C#5:2 E5 A5:2 _|_ A4 F#4 C#4:2 _
A7|G5 F#5 E5 C#5:2 _|A4:3 E4 G4 A4
Gmaj7|B4:2 _ A4 G4 D4|D5:2 E5 F#5:2 G5
Em7|G4 B4 E5:3 _|B4:2 G4 E4:2 _
A7|C#5 E5 G5:2 E5 C#5|A4:3 _ G4 E4
D6|D5:4 A4 _|F#4:2 A4 D4:2 _
'''),
    chamber('kiln-boots',137,(12,),'hammer','gamba mutedcornet wire rubberbass','aABCBc', '''
Dm|D4:3 _ A4 C5 D5:2 _ A4 F4 _|_:5 F4 A4:3 _ C5 _
Bb6|Bb3:2 D4 _ F4:2 G4 F4 _ D4:2 _|F4:3 _ Bb4:2 D5 C5 Bb4:2 _ _
Gm7|D4 G4 Bb4:2 _ D5 F5:2 Eb5 D5 Bb4 _|G4:3 _ _ Bb4 D5:3 _ Bb4 _
A7|C#5:3 A4:2 _ E4 A4 C#5:2 _ _|E5:2 _ G5 E5 C#5 _ A4:3 _ _
Dm7|D5:2 A4 F4 D4:3 _ F4 A4 D5 _|_:4 A4 C5 F5:2 E5 D5:2 _
Ebmaj7|Eb5:2 D5 Bb4 G4:3 _ Bb4 D5 Eb5 _|G4:3 Bb4 D5:2 _ G4:2 _ _ _
Gm7|G4:2 Bb4 D5 _ F5 G5:2 F5 D5 Bb4 _|_:3 D4 G4 Bb4 D5:3 _ G4 _
A7|E5:3 _ C#5 A4 G4:2 E4:2 _ _|A3:3 _ A4:2 E5 G5 E5:2 _ _
F6|A4:3 _ C5 D5 F5:3 E5 D5 _|F4:3 A4 _ C5 D5:2 _ A4:2 _
Bbmaj7|Bb4:2 F4 _ D4:2 F4 Bb4:3 _ _|D5:3 _ F5 A5 G5 F5:2 _ D5 _
A7|A4 C#5 E5 G5:2 _ E5 D5 C#5:2 A4 _|_:3 A3 E4 A4 C#5:3 _ G4 _
Dm|D5:3 F5:2 E5 D5:3 A4 _ _|F4:2 A4 D4:3 _ _ D5:2 _ _
'''),
    chamber('last-tea',72,(8,),'tea','mutedcornet vibraphone felt gamba','abACBc', '''
Ebmaj9|G4:3 _ _ F4 Eb4 _|_:4 Bb4:2 G4 _
Abmaj7|C5:3 Bb4 G4:2 _ _|Eb4:3 _ Ab4 G4:2 _
Fm9|Ab4:2 C5 Eb5:3 _ _|F4:4 _ G4 Ab4 _
Bb7|D5:4 _ Bb4:2 _|_:2 F4 Ab4:2 F4 D4 _
Cm7|G4:2 Bb4 Eb5:3 _ D5|Eb4:3 G4 _ C5:2 _
Gm7|Bb4:4 _ G4 A4 Bb4|D5:3 _ D4:2 G4 _
Abmaj9|C5:2 Eb5 G5:3 F5 _|Ab4:3 _ C5 Bb4 G4 _
Bb7|F5:3 D5 Bb4:2 _ _|_ Ab4 D4 F4:3 _ _
Eb6|Eb4:2 G4:2 _ Bb4:2 _|G5:3 F5 Eb5:2 _ _
Cm9|G4:3 _ Eb4 G4:2 _|D5:2 Eb5 G5:3 _ _
Fm7|Ab4:3 C5 Eb5:2 _ _|C5:2 _ Ab4 G4 F4:2 _
Bb7|D5:3 F5 Eb5:2 _ _|F4:2 Ab4 Bb4:2 F4 _ _
'''),
    chamber('tide-postcard',80,(6,7,6,8),'estuary','bowglass ocarina mbira bowed','aABcBC', '''
F#m9|C#5:3 _ A4 _|_:3 G#4 A4 _
Dmaj7|F#5:2 E5 D5:2 _ _|A4:3 _ C#5 D5 _
Bm7|B4:2 D5 F#5:2 _|F#4:3 _ D4 _
C#7|E#5:4 _ C#5 G#4 _|_:3 B4 G#4:2 E#4 _
Amaj9|E5:2 C#5 _ B4 A4|C#5:2 _ E4 G#4 _
Eadd9|B4:3 _ F#5 E5 _|G#4:2 _ B4 E5:2 _
D6|F#5:2 E5 D5:2 _|_ A4 D5 B4:2 _
C#7|G#5:2 E#5 B4:3 _ _|_:2 G#4 E#4:2 C#4 _ _
Bm7|D5:3 _ B4 _|F#5:2 _ A5 F#5 _
F#m|A4:2 C#5 F#5:2 _ _|C#5:3 _ A4 F#4 _
Dmaj7|D5:2 F#5 A5:2 _|A4:3 _ D5 _
C#7|G#5:3 E#5 C#5:2 _ _|B4:2 _ G#4 E#4:2 _ _
'''),
    chamber('porcelain-rain',111,(5,5,7,5),'porcelain','mbira glass spinet pizz','aABcABCC', '''
Am9|_ A4 C5:2 E5|E5:2 _ G5 _
G6|B4:2 D5 _ G4|_:2 G5 D5 _
Fmaj7|A4 C5 E5:2 _ C5 A4|F5:2 _ E5 C5:2 _
E7|G#4:2 B4 _ _|_ D5 B4 E4 _
Dm7|D5:2 F5 C5 _|_ A4 C5:2 _
Am7|E5:2 _ C5 A4|G4 C5 E5:2 _
Gadd9|B4 D5 A5:2 G5 D5 _|_ G4 B4 D5:2 B4 _
E7|G#5 E5 B4:2 _|E4:2 G#4 B4 _
F6|A4:2 _ F4 A4|D5 F5 A5:2 _
Dm9|F4:2 A4 D5 _|E5:2 D5 A4 _
E7|B4 D5 G#5:2 E5 B4 _|_ G#4 B4 D5:2 E5 _
Am|A4:3 E5 _|C5 E5 A4:2 _
'''),
    chamber('basket-market',112,(8,),'market','mbira harmonica pizz upright','aABCbC', '''
C6|_ E5 G5 A5:2 _ G5 E5|C4:3 _ G4:2 _ C5
G7|D5:2 _ B4 D5:2 F5 _|G4:2 B4:2 _ G4 F4 _
Am7|C5 E5 _ G5:2 E5 C5 _|E4:3 _ A4 B4 C5 _
Fmaj7|A4:2 C5 E5 D5:2 _ _|F4:2 _ A4 G4 F4:2 _
Dm9|_ F5 A5:2 G5 F5 _ D5|_:3 A4 C5 D5 F5 _
Em7|B4:2 D5 _ G5:2 E5 D5|G4 _ B4 D5 E5:2 _ _
F6|C5 D5 A4 C5 _ F5:2 _|A4:3 _ D5 C5 A4 _
G7|B4 D5 F5:2 D5 _ B4 _|G4:2 _ F4 G4 B4:2 _
Am7|A4:3 _ C5 _ E5 _|_ E5 G5 A5:2 G5 _ E5
Fmaj7|F4 A4 _ C5:2 _ A4 _|C5:2 _ E5 F5:2 E5 _
Dm7|F4:2 A4 C5 D5:3 _|A4 _ C5 D5 F5:2 _ D5
G7|D5 B4 G4:3 _ _ _|F5:2 _ D5 B4 C5:2 _
'''),
    chamber('reed-hammock',91,(9,),'cradle','hum ocarina harp gamba','aABcbC', '''
Fadd9|A4:3 _ G4 F4:3 _|C5:4 _ _ A4 G4 _
Dm7|F4:3 A4 D5:3 C5 _|_:3 F5:3 _ D5 _
Bbmaj7|D5:4 C5 Bb4:3 _|F4:3 _ A4 Bb4 D5:2 _
C7|G4:4 _ E4 G4:2 _|_ Bb4:2 G4 _ E4:3 _
Gm9|Bb4:2 D5 F5:3 A5 G5 _|G4:3 _ Bb4 D5:3 _
Am7|E5:3 C5:2 A4:3 _|_:3 G4 A4 C5 E5:2 _
Bb6|D5:3 F5 G5 F5 D5:2 _|Bb4:3 _ D5 C5 Bb4:2 _
C7|E5:3 _ D5 C5:3 _|G4:3 Bb4 _ G4 E4:2 _
Dm7|A4:3 _ D5 C5 A4:2 _|F5:3 E5:2 D5 _ A4 _
Gm7|G4:2 Bb4 D5:3 _ _ _|D5:2 F5 G5:3 F5 D5 _
C7|G4:3 _ E4 G4 Bb4:2 _|E5:3 D5 _ C5 Bb4:2 _
F6|A4:2 C5 F5:4 _ _|F4:3 A4 _ C5 A4:2 _
'''),
    chamber('lamps-under-ice',77,(10,),'underice','bowglass bassclar vibraphone bowed','aBACbC', '''
Bbm9|F5:4 _ _ Db5 C5:2 _|_:4 Bb3 F4 Ab4:3 _
Gbmaj7|Bb4:3 _ Db5 F5:3 _ _|Db4:4 _ Bb3 Gb3:2 _ _
Ebm9|Gb5:3 F5 Eb5:3 _ Db5 _|Bb3:4 Db4 _ Gb4:3 _
F7|C5:5 _ A4:2 _ _|_:2 Eb4:3 C4 A3:3 _
Dbmaj9|Ab4:3 C5 Eb5:4 Db5 _|F4:3 Ab4 Db5:3 _ Ab4 _
Abadd9|C5:3 _ Bb4 Ab4:3 _ _|Eb4:3 _ Ab3 Bb3 C4:2 _ _
Gb6|Bb4:2 Db5 Gb5:3 Eb5:2 _ _|Db4:4 _ Gb4 Bb4:2 _ _
F7|A5:3 F5 Eb5 C5:3 _ _|C4:3 _ Eb4 F4 A3:3 _
Ebm7|Bb4:4 Gb4 _ Eb4:3 _|Gb4:3 Bb4 Db5:3 _ Bb4 _
Bbm|F4:3 _ Bb4 Db5:3 _ _|Db5:3 C5 Bb4:3 F4 _ _
Gbmaj7|Gb4:2 Bb4 Db5:4 _ _ _|Bb4:3 _ F5 Db5 Bb4:3 _
F7|C5:3 Eb5 F5:3 _ A4 _|A3:3 C4 Eb4:3 C4 _ _
'''),
    chamber('sand-runs-up',117,(7,7,7,6),'hourglass','spinet pizz mbira rubberbass','aABCABc', '''
Em|E5 _ B4 E5:2 G5 _|_ G4 B4:2 _ E4 _
Cmaj7|G5:2 E5 D5 C5 _ B4|E4:2 _ G4 C5:2 _
Am7|A4 C5 E5 _ G5 E5 C5|_ E4 A4:2 _ C5 _
B7|D#5:2 _ B4 F#4 _|A4:2 F#4 _ B3 _
G6|D5 G5 _ B5 A5 G5 _|B4:2 _ D5:2 E5 _
Dadd9|F#5:2 A5 E5 _ D5 A4|A4 D4:2 _ F#4 E4 _
Cmaj7|G4 C5 E5 G5:2 B5 _|_ E4 G4 _ B4 G4 _
B7|F#5 D#5 B4:2 A4 _|B3:2 _ F#4 A4 _
Am7|E4 A4:2 _ C5 E5 _|C5 E5 _ G5 E5:2 _
Em7|G4:2 B4 _ E5 D5 _|B4:2 D5 E5:2 G5 _
B7|B4 D#5 F#5 _ A5 F#5 _|F#4:2 _ A4 B4 D#5 _
Em|E5:3 _ B4 _|G4 B4 E4:2 _ _
'''),
    chamber('last-tuner',106,(6,),'repair','spinet mutedcornet mbira pizz','abCABC', '''
Bbmaj7|D5 F5 _ A5:2 _|_:2 Bb4 C5 D5 _
Eb6|G5:2 Eb5 C5 _ Bb4|Eb4:2 G4 _ Bb4 _
Cm9|C5 Eb5 G5:2 _ D5|_ G4 C5 D5:2 _
F7|A4:2 C5 Eb5 C5 _|F4:2 _ A4 F4 _
Dm7|F5 E5 F5 A5:2 _|A4:2 _ F4 D4 _
G7|B4:2 D5 F5 D5 _|G4 B4 _ D5 B4 _
Cm7|G5:2 Eb5 C5 Bb4 _|_ Eb4 G4 Bb4:2 _
F7|A4 C5 F5:2 Eb5 _|C5:2 _ A4 F4 _
Ebmaj7|Bb4:2 _ G4 Bb4 _|G5:2 F5 Eb5 D5 _
Bb6|D5 F5 G5:2 _ F5|F4:3 D4 _ Bb3
Cm7|Eb5:2 G5 _ C5 Bb4|G4 Bb4 C5:2 G4 _
F7|A4:2 C5 Bb4:2 _|Eb4 F4 D4:2 _ _
'''),
    chamber('mint-after-dark',110,(8,),'milonga','bandoneon mutedcornet wire upright','aABcBC', '''
Cm|G4:2 _ Eb4 G4 C5:2 _|_:3 G3 Eb4:2 _ C4
G7|B4:3 D5 F5 D5 B4 _|D4:2 _ F4 G4:2 _ B3
Cm7|Eb5:2 D5 C5 G4:2 Bb4 _|_ C4 Eb4 G4:2 _ Eb4 _
Abmaj7|C5:3 _ Ab4 G4 Eb4 _|Eb5:2 _ G5 Eb5 C5:2 _
Fm7|Ab4 C5 F5:2 _ Eb5 C5 _|F4:3 _ Ab4 C5:2 _
Ebmaj7|G5:2 Eb5 D5 Bb4:2 G4 _|_ Bb4 D5 Eb5:2 D5 G4 _
Dm7b5|F4 Ab4 C5:2 Ab4 F4 D4 _|Ab4:2 _ D5 F5 C5:2 _
G7|G4 B4 D5 F5:2 _ D5 _|D4:3 G4 _ F4 B3 _
Ab6|C5:3 _ F5 Eb5 C5 _|Eb4 _ Ab4 C5:2 _ Ab4 _
Fm7|Ab4:2 C5 Eb5 _ F5:2 _|C4:3 F4 Ab4 C5:2 _
G7|B4 _ D5 F5:2 D5 B4 _|G4:2 _ F4 G4 D4:2 _
Cm|C5:3 G4:2 _ _ _|Eb4 G4 C4:3 _ _ _
'''),
    chamber('letters-for-north',93,(8,),'airmail','harmonica felt vibraphone gamba','aABcBC', '''
Aadd9|_ E5 C#5:2 B4 A4:2 _|A3:3 E4 _ B4:2 _
E6|G#4:3 B4 C#5 B4:2 _|B3:2 _ E4 G#4 B4:2 _
F#m7|A4 C#5 E5:3 C#5 A4 _|_:3 E4 A4 G#4 F#4 _
Dmaj7|F#4:2 _ A4 D5:3 _|A4:3 _ C#5 A4 F#4 _
Bm9|D5:2 F#5 A5:3 G#5 _|F#4:3 _ A4 D5:2 _
C#m7|E5:3 _ G#5 E5 C#5 _|G#4:2 _ B4 E5 C#5:2 _
D6|F#5 A5:2 B5 A5 F#5:2 _|_:3 D5 E5 F#5:2 _
E7|G#5:3 E5 B4:2 _ _|B4:2 D5 _ G#4 B4:2 _
F#m7|C#5:3 _ A4 G#4 F#4 _|A5:3 G#5 F#5:2 _ _
Dmaj7|F#4 A4:2 D5 F#5:2 _ _|D5:3 _ A4 F#4 D4 _
E7|B4:2 D5 G#5:2 E5 _ _|G#4:2 B4 D5 E5:2 _ _
A6|C#5:2 E5 A5:3 _ _|A4:3 E4 C#4:2 _ _
'''),
    chamber('orbit-post',124,(8,8,6,8),'satellite','softlead mbira airpad synthbass','aABCbAC', '''
Bm9|_ F#4 B4 D5:2 F#5 _ E5|D5:2 _ A4 _ F#4 B4 _
Gmaj9|D5:2 B4 _ A4 D5:2 _|_ G4 B4 D5 _ F#5 D5 _
Em7|E5:2 G5 B5 G5 _|B4:2 _ G4 E4 _
F#7|A#4 C#5 E5 F#5:2 _ C#5 _|F#4:3 _ A#4 C#5:2 _
Dmaj7|_ A4 D5 F#5 A5:2 F#5 E5|F#4:2 _ D5 _ A4:2 _
Aadd9|C#5:3 B4 E5 C#5:2 _|E4 A4 _ B4 C#5:2 _ _
G6|B4 D5 G5:2 E5 _|D5:2 _ B4 G4 _
F#7|C#5 E5 A#5:2 G#5 F#5:2 _|A#4:2 C#5 _ E5 C#5 A#4 _
Em9|G4:2 B4 D5 F#5:2 _ E5|B4:2 D5 _ G5:2 F#5 _
Bm7|F#4:3 _ A4 B4 D5 _|D5 F#5 A5:2 F#5 D5 B4 _
Gmaj7|G4 B4 D5:2 _ F#5|B4:3 _ D5 _
F#7|C#5:2 A#4 F#4 _ E4 F#4 _|E5:2 _ C#5 A#4 B4:2 _
'''),
]
