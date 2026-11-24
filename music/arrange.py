"""Arrange the hand-written bars into phrases, with distinct meter and articulation per dance."""

import math
import re
from dataclasses import dataclass

from scorebook import Score


@dataclass(frozen=True)
class Note:
    voice: str
    pitch: int
    start: float
    length: float
    gain: float
    pan: float


PITCH = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
CHORD = {'': [0,4,7], 'm':[0,3,7], '7':[0,4,7,10], 'm7':[0,3,7,10], 'maj7':[0,4,7,11],
         '6':[0,4,7,9], 'm9':[0,3,7,10,14], 'maj9':[0,4,7,11,14], 'add9':[0,4,7,14],
         'm7b5':[0,3,6,10], 'sus4':[0,5,7]}


def accidental(sign):
    return 1 if sign == '#' else -1 if sign == 'b' else 0


def pitch(name):
    match = re.fullmatch(r'([A-G])([b#]?)([2-7])', name)
    if not match:
        raise ValueError(f'Unknown pitch {name}')
    letter, sign, octave = match.groups()
    return PITCH[letter] + accidental(sign) + (int(octave) + 1) * 12


def chord(name):
    match = re.fullmatch(r'([A-G])([b#]?)(.*)', name.strip())
    letter, sign, quality = match.groups()
    root = 36 + (PITCH[letter] + accidental(sign)) % 12
    intervals = CHORD[quality]
    # Keep upper voices in the middle register even when the root is close to B.
    tones = sorted(root + v + (12 if root + v < 53 else 0) for v in [12 + i for i in intervals])
    return root, tones


def melody(line, meter):
    cursor = 0
    for token in line.split():
        name, _, value = token.partition(':')
        length = float(value or 1)
        if name != '_':
            yield cursor, pitch(name), length
        cursor += length
    if cursor > meter:
        raise ValueError(f'Overfull bar ({cursor}/{meter}): {line}')


# Each group accent and accompaniment is expressed in eighth-note units.
# Tuples are onset, chord degree, and gate; a negative degree plays a chord.
GROOVES = {
    'jig': ([0,3], [(0,0,.8),(1,2,.7),(2,1,.65),(3,0,.9),(4,2,.7),(5,1,.7)], 'frame'),
    'waltz': ([0], [(2,-1,1.1),(4,-1,1.2)], 'brush'),
    'five': ([0,4,6], [(0,0,1.2),(3,2,.65),(4,-1,.8),(6,1,1.3),(8,-1,.8)], 'low'),
    'seven': ([0,2,4], [(0,0,.9),(1,2,.6),(2,1,.85),(3,2,.62),(4,0,1.2),(6,-1,.72)], 'metalhit'),
    'hymn': ([0], [(0,-1,3.7),(4,1,1.6)], 'none'),
    'forge': ([0,3,6], [(0,0,.55),(1,0,.45),(2,2,.48),(3,-1,.98),(5,1,.55),(6,-1,.85)], 'forge'),
    'boat': ([0,3], [(0,0,1.5),(1,1,1.5),(2,2,1.8),(3,1,1.5),(4,2,1.7),(5,1,1.5)], 'water'),
    'tide': ([0], [(0,0,2.8),(2,2,2.4),(4,1,2.8),(6,3,2.4)], 'water'),
    'bossa': ([0,3.5,5.5], [(0,-1,.9),(1.5,-1,.7),(3,-1,1.1),(5,-1,.72),(6.5,-1,.8)], 'shaker'),
    'swarm': ([0,3], [(0,0,.5),(1,1,.5),(2,2,.5),(3,1,.5),(4,2,.5),(5,3,.55)], 'frame'),
    'drift': ([0], [(0,0,2.2),(2.5,2,2.5),(5.5,1,2.2)], 'none'),
    'tango': ([0,3,4,6], [(0,-1,1.15),(3,-1,.65),(4,0,.95),(6,-1,.65),(7,2,.5)], 'brush'),
    'fissure': ([0,3,6,8], [(0,0,2),(3,2,1.5),(5,1,.6),(6,-1,.9),(8,1,1.4)], 'low'),
    'swing': ([0,2,4,6], [(1.35,-1,.6),(3.3,-1,.55),(5.3,-1,.6),(7.32,-1,.5)], 'brush'),
    'invention': ([0,3], [(0,0,.75),(1,2,.72),(2,1,.72),(3,3,.77),(4,2,.72),(5,1,.72)], 'tick'),
    'shadow': ([0], [(1.5,2,1.1),(3,1,1.4),(5,3,.85)], 'tick'),
    'electro': ([0,3,4,7], [(0,-1,3.6),(4,-1,3.5)], 'electric'),
    'anthem': ([0,4,6], [(0,0,1.5),(2,2,1.6),(4,-1,1.65),(6,1,1.5)], 'low'),
}


def arrange(score: Score):
    notes = []
    unit = 30 / score.bpm
    total_bars = len(score.form) * 4
    length = total_bars * score.meter * unit
    melody_voice, answer_voice, backing, bass_voice = score.voices
    pulse, chords, drum = GROOVES[score.groove]
    for bar in range(total_bars):
        section = score.form[bar // 4]
        local = bar % 4
        source = local + (4 if section in 'BC' else 0)
        symbol, line = score.bars[source]
        root, tones = chord(symbol)
        next_symbol = score.bars[(source + 1) % len(score.bars)][0]
        next_root, _ = chord(next_symbol)
        start = bar * score.meter * unit
        mellow, full = section in 'IL', section in 'BV'
        master = .79 if section == 'I' else .82 if section == 'C' else 1
        final = bar == total_bars - 1

        def put(voice, key, pos, dur, volume, pan):
            # Only the walking-jazz melody swings; off-beat accompaniment already has its own placement.
            if score.groove == 'swing' and pos.is_integer() and int(pos) % 2 and voice in (melody_voice, answer_voice):
                pos += .30
                dur = max(.42, dur - .25)
            notes.append(Note(voice,key,start + pos * unit,max(.048,dur * unit),volume * master,pan))

        phrase = list(melody(line, score.meter))
        for index, (pos,key,dur) in enumerate(phrase):
            if section == 'I' and local < 2 and index > 1:
                continue
            if section == 'C' and final and index > 1:
                break
            voice = answer_voice if section == 'L' and local in (1,3) else melody_voice
            gate = .86 if score.groove in ('jig','seven','swing','invention','swarm') else .96
            if final and index == 1:
                dur = score.meter - pos - .15
            gain = .79 if index == 0 else .70 + .08 * math.sin(index + local)
            put(voice,key,float(pos),dur*gate,gain,-.13 if voice == melody_voice else .22)
            if section == 'V' and local in (1,3) and dur >= 2:
                lower = min((a + octv for a in tones for octv in (0,12)), key=lambda n: abs(n - key + 5))
                put(answer_voice,lower,float(pos)+.035,dur*.75,.31,.36)
        if section == 'B' and phrase and local in (1,3):
            # A second player finishes the line after the protagonist takes a breath.
            p, k, d = phrase[-1]
            if p + d < score.meter - .3:
                put(answer_voice,tones[(local+1)%len(tones)]+12,float(p+d),.82,.33,.35)
        for idx, pos in enumerate(pulse):
            if mellow and idx or final and idx:
                continue
            key = root if idx == 0 else root + (7 if idx%2 else 12)
            if score.groove=='swing' and idx==len(pulse)-1:
                key = next_root + (1 if next_root < root else -1)
            hold = 1.45 if len(pulse)>1 else score.meter*.84
            put(bass_voice,key,float(pos),hold,.64 if idx==0 else .48,-.015)
        for idx,(pos,degree,dur) in enumerate(chords):
            if mellow and idx%2 or final and pos>score.meter*.50:
                continue
            keys = tones[1:4] if degree<0 else [tones[degree%len(tones)]]
            for i,key in enumerate(keys):
                put(backing,key,float(pos)+i*.038,dur,.30 if len(keys)>1 else .37,-.32+i*.12)
        if drum!='none' and not (section=='I' and local<3) and not final:
            for idx,pos in enumerate(pulse):
                if mellow and idx:
                    continue
                put('kick' if idx==0 else drum,38+idx*2,float(pos),.65,.58 if idx==0 else .35,.02 if idx==0 else -.28)
            if full:
                for i in range(1,score.meter,2):
                    put('brush' if drum!='metalhit' else 'tick',74,float(i)+.03,.48,.23,.41)
    return notes, length
