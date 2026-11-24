"""Original scores. One unit in the notation is an eighth note; underscores are rests."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Score:
    cue: str
    bpm: int
    meter: int
    groove: str
    voices: tuple[str, str, str, str]  # melody, answer, chord accompaniment, bass
    bars: tuple[tuple[str, str], ...]
    form: str


def piece(cue, bpm, meter, groove, voices, form, bars):
    return Score(cue, bpm, meter, groove, tuple(voices.split()), tuple(
        tuple(line.strip().split('|', 1)) for line in bars.strip().splitlines()
    ), form)


# A and B play the two halves of each score. I, L, V and C are arranged intro,
# light verse, lifted verse and coda, using that song's own themes.
scores = [
    piece('rookery-dawn', 102, 6, 'jig', 'flute mandolin nylon bass', 'IALBVC', '''
Dadd9|_ D5 F#5 A5:2 F#5
Gmaj7|E5:2 D5 B4:2 _
Bm7|F#5:2 A5 B5 A5 F#5
A7|E5:3 C#5:2 _
G6|B4 D5 G5:2 F#5 E5
D|F#5:3 A4 D5 E5
Em7|G5 B5 A5 G5:2 E5
A7|C#5:2 E5 D5:2 _
'''),
    piece('kite-letter', 112, 6, 'waltz', 'mandolin accordion felt upright', 'IALBVC', '''
F6|A4 C5 F5:3 E5
Dm7|D5:2 A4 _ F4 A4
Gm7|Bb4:2 D5 G5:2 F5
C7|E5:3 _ G4 Bb4
Bbmaj7|D5 F5 A5:2 G5 F5
Am7|E5:2 C5 A4:2 _
Gm7|G4 Bb4 D5 F5 D5 Bb4
C7|G4:2 E5 F5:2 _
'''),
    piece('bronze-wing', 136, 10, 'five', 'horn mallet pluck cello', 'IABAVC', '''
Dm|D4:2 _ A4 D5:2 C5 A4:2 _
Ebmaj7|Bb4:3 G4 F4 Eb4:2 G4:2 _
Dm7|A4 D5 F5:2 E5 D5 A4:2 C5 D5
A7|C#5:3 A4 E4:2 G4 A4:2 _
Gm|G4:2 D5 Bb5:2 A5 G5 F5 D5:2
Fmaj7|A4:2 C5 E5:2 F5 E5 C5:2 _
Eb|G4 Bb4 G5:2 F5 Eb5 G4:2 Bb4 _
A7|A4:3 E5 C#5 G4:2 E4 A4:2
'''),
    piece('copper-shift', 118, 7, 'seven', 'mallet horn dulcimer bass', 'IABLVC', '''
Am|A4:2 E5 _ G5 E5 C5
G6|B4:2 D5 G4:2 B4 _
Fmaj7|A4 C5:2 E5:2 F5 E5
E7|G#4:2 B4 _ D5 B4 G#4
Dm7|D5:2 F5 A5 G5:2 F5
Cmaj7|E5:2 B4 G4:2 C5 _
F6|F4 A4 C5 D5:2 C5 A4
E7|B4:2 G#4 E4:3 _
'''),
    piece('ember-vigil', 78, 6, 'hymn', 'accordion horn felt cello', 'ILABVC', '''
Bbmaj7|D5:3 _ C5 Bb4
Gm7|A4:2 G4 D4:3
Ebmaj7|G4:3 Bb4:2 D5
F7|C5:4 _ A4
Cm7|Eb5:2 D5 C5:2 Bb4
Gm|D5:3 G4:2 _
Eb6|Bb4 C5 Eb5:2 G5:2
F7|F5:2 C5 A4:3
'''),
    piece('furnace-dance', 144, 8, 'forge', 'bassclar metal pluck synthbass', 'IABVBC', '''
Em|E4:2 _ B4 D5 E5:2 _
C|G4 G4:2 E5 C5:2 G4 _
Em|B4 E5 G5 F#5 E5:2 D5 B4
B7|D#5:2 _ A4 F#4:2 B4 _
Am7|A4 E5:2 G5:2 E5 C5 A4
G|D5:2 G5 B5:2 A5 G5 _
Cmaj7|G4 C5 E5 G5 E5:2 D5 C5
B7|B4:2 F#4 A4 D#5:2 _ B4
'''),
    piece('brackish-glass', 76, 6, 'boat', 'glass flute harp cello', 'ILABVC', '''
Ebm9|Bb4:3 F5:2 _
Abm7|Eb5:2 Cb5 Bb4:3
Gbmaj7|Db5:3 _ Gb5 Ab5
Dbadd9|F5:2 Eb5 Db5:3
Cbmaj7|Gb4 Bb4 Eb5:3 _
Gb|Bb4:3 Ab4 Gb4 Db4
Abm7|Cb5:2 Eb5 Gb5:2 Eb5
Bb7|D5:4 Bb4:2
'''),
    piece('other-shore', 90, 8, 'tide', 'flute glass dulcimer bowed', 'IABLBVC', '''
F#m9|_ C#5 F#5:3 E5 C#5 _
Dmaj7|A4:3 _ E5 D5 A4:2
Aadd9|B4:2 C#5 E5:2 B4 A4 _
C#7|G#4:4 _ E#5 D#5 C#5
Bm7|D5:2 F#5 A5:2 G#5 F#5 _
F#m|C#5:3 A4 _ C#5 E5 F#5
Dmaj7|A5:2 F#5 E5:2 D5 A4 _
C#7|E#5:3 G#4 C#5:2 _ _
'''),
    piece('honey-raft', 114, 8, 'bossa', 'nylon flute marimba upright', 'IABLVC', '''
C6|_ E5 G5:2 A5 G5 _ E5
Am7|C5:2 _ A4 E5:2 G5 _
Dm9|F5 A5:2 G5 F5:2 D5 _
G7|B4:2 _ D5 F5 D5 B4 _
Fmaj7|_ A4 C5 E5:2 G5 A5 _
Em7|G5:2 E5 _ B4 D5 E5:2
Dm7|F5:2 D5 A4:2 C5 D5 _
G7|B4 D5:2 F5 E5:2 _ G4
'''),
    piece('wren-jig', 126, 6, 'jig', 'whistle mandolin pluck upright', 'IABAVC', '''
G|B4 D5 G5 B5:2 A5
D|F#5 D5 A4 F#4 A4 D5
Em7|G5:2 E5 B4 D5 E5
Cadd9|G4 C5 D5 E5:2 _
Am7|A4 C5 E5 G5 A5 G5
G|D5 G5 B5:2 A5 G5
C6|E5 C5 G4 A4 C5 E5
D7|F#5:2 A5 D5:2 _
'''),
    piece('queen-in-gold', 149, 6, 'swarm', 'viola marimba mandolin cello', 'IABVBC', '''
Bm|B4 F#5 _ D5 F#5 B5
Gmaj7|A5 G5 D5 B4:2 D5
Em7|E5 B5 _ G5 B5 E6
F#7|C#6:2 A#5 F#5 E5 _
G|D5:2 G5 B5 A5 G5
Dmaj7|F#5 E5 D5 A4 C#5 D5
Em|B4 E5 G5 E5 B4 G4
F#7|A#4 C#5 F#5:2 C#5 _
'''),
    piece('blue-soundings', 74, 8, 'drift', 'felt glass bowed cello', 'ILABVC', '''
Dmaj9|F#5:4 _ E5 D5 _
Bm7|A4:3 _ _ D5 F#5 _
Gmaj7|B4:3 D5 _ F#5:2 _
Aadd9|E5:5 _ _ A4
Em9|B5:3 G5 F#5:2 _ E5
Bm|D5:4 _ B4 D5 _
G6|G4:2 A4 B4 D5:3 _
A7|C#5:3 E5 D5:3 _
'''),
    piece('floe-tango', 112, 8, 'tango', 'accordion viola nylon upright', 'IABAVC', '''
Gm|G4:3 D5 Eb5 D5 Bb4 _
D7|F#4:2 A4:2 C5 D5 F#5 _
Gm7|G5:2 F5 D5 Bb4:2 G4 _
Ebmaj7|Bb4:3 G4 D5:2 Eb5 _
Cm7|G5:3 Eb5 D5 C5 G4 _
Bb|F4 Bb4 D5:2 F5 D5 Bb4 _
Am7b5|Eb5:2 C5 A4 G4:2 Eb4 _
D7|F#4:2 A4 C5 D5:3 _
'''),
    piece('keel-fracture', 116, 10, 'fissure', 'cello glass felt synthbass', 'IABVBC', '''
Fm|F3:3 C4:2 _ Ab4 G4 F4 _
Gb|Gb3:3 Db4:2 Bb4:2 Ab4 Gb4 _
Fm7|Ab3 C4 Eb4:2 F4:2 C5 Ab4 G4 F4
C7|E4:3 G4:2 Bb4 G4 E4:2 _
Bbm|Bb3:2 F4 Bb4 Db5:3 C5 Bb4 _
Abmaj7|C4:3 Eb4 G4:2 Ab4 C5 Ab4 _
Gbmaj7|Db4 Gb4:2 Bb4:2 F5 Db5 Bb4:2 _
C7|C4:3 E4:2 G4 Bb4 G4:2 _
'''),
    piece('brass-post', 128, 8, 'swing', 'bassclar felt nylon upright', 'IABLVC', '''
Bb6|_ D5 F5 _ G5 F5 D5 Bb4
G7|B4:2 _ D5 F5 E5 D5 _
Cm7|Eb5 G5 Bb5 _ G5 Eb5 D5 C5
F7|A4:3 _ C5 Eb5 C5 _
Dm7|F5:2 A5 C6 _ A5 G5 F5
G7|D5:2 B4 D5 F5:2 E5 _
Cm9|G4 Bb4 D5 Eb5 G5:2 _ Eb5
F7|C5 Eb5:2 D5 C5 A4:2 _
'''),
    piece('escapement', 122, 6, 'invention', 'dulcimer mandolin harp cello', 'IABLBVC', '''
Am|A4 E5 C5 B4 A4 C5
Em|B4 G4 E4 G4 B4 E5
Fmaj7|F4 C5 A4 G4 F4 A4
E7|G#4 B4 D5 E5:2 _
Dm|D5 A5 F5 E5 D5 F5
Am7|E5 C5 A4 G4 A4 C5
F|C5 A4 F4 A4 C5 F5
E7|E5 D5 B4 G#4:2 _
'''),
    piece('clock-noon', 139, 7, 'seven', 'horn dulcimer metal cello', 'IABVBC', '''
Cm|C4:2 G4 Eb5:2 D5 C5
Ab|Eb4:2 Ab4 C5 Eb5 C5 _
Fm7|F4 Ab4:2 C5:2 Eb5 F5
G7|B4:3 D5 F5 D5 _
Ebmaj7|G4 Bb4 D5 Eb5:2 G5 _
Bb|F5:2 D5 Bb4 D5 F5 _
Ab6|C5:2 Eb5 F5:2 C5 Ab4
G7|D5 B4:2 G4:2 F4 D4
'''),
    piece('lost-hour', 89, 6, 'shadow', 'musicbox viola celesta bowed', 'ILABVC', '''
C#m|G#5:2 _ E5 C#5 _
Amaj7|E5:2 G#5 A5:2 _
F#m|C#5 F#5 A5:2 G#5 _
G#7|D#5:3 B#4:2 _
Emaj7|B5:2 G#5 E5 D#5 B4
Bm7|D5:2 F#5 A5 F#5 _
Amaj7|E5 G#5 C#6:2 B5 _
G#7|G#5:3 D#5 B#4 _
'''),
    piece('white-harbor', 94, 8, 'electro', 'softlead felt pad synthbass', 'IALBVC', '''
Emaj7|_ G#4 B4:2 F#5 E5:2 _
C#m7|E5:2 B4 _ G#4 B4 C#5 _
Amaj9|C#5:2 E5 G#5:2 F#5 E5 _
Badd9|F#5:3 C#5 _ D#5 B4 _
F#m7|A4 C#5 E5:2 G#5 E5 C#5 _
C#m|G#4:2 E5 G#5:2 B5 G#5 _
A6|A5:3 F#5 E5 C#5 B4 _
B7|D#5:2 F#5 A5 F#5:2 _ B4
'''),
    piece('polar-thread', 83, 6, 'boat', 'hum harp felt bowed', 'ILABVC', '''
Abmaj7|Eb5:3 C5:2 _
Fm7|Ab4:2 C5 Eb5:3
Dbmaj7|F5:3 Eb5 Db5 _
Ebadd9|Bb4:4 _ G4
Bbm9|Db5:2 F5 Ab5:2 F5
Fm|C5:3 Ab4:2 _
Db6|F4 Ab4 Db5:2 F5 Eb5
Eb7|G4:2 Bb4 Ab4:3
'''),
    piece('return-flock', 123, 8, 'anthem', 'horn flute viola cello', 'IABLVBC', '''
D|D4 A4 D5:2 F#5 A5:2 _
Gmaj7|B5:3 A5 G5 D5 B4 _
Bm7|F#5:2 E5 D5 A4 D5 F#5 _
Asus4|E5:3 D5 A4:2 B4 _
Em7|G4 B4 D5:2 G5 B5 A5 G5
G6|E5:2 D5 B4 D5 E5 G5 _
Dmaj7|A5 F#5 E5 D5 C#5:2 A4 _
A7|E5:2 G5 F#5 E5 C#5 D5:2
'''),
    piece('roost-reprise', 71, 6, 'hymn', 'felt flute harp bowed', 'ILABVC', '''
Dadd9|_ A4 D5 F#5:2 E5
Gmaj7|D5:3 B4:2 _
Bm7|A4:2 D5 F#5:3
Asus4|E5:3 _ D5 A4
Em7|G4:2 B4 D5 E5 G5
G6|B4:3 _ D5 E5
A7|E5:2 C#5 A4 G4 _
D6|F#4:2 A4 D5:3
'''),
]
