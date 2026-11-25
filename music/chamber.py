"""Chamber scores use two independently written lines above a rhythm section.

Bars may change length mid-phrase. A lower-case section letter thins the
instrumentation. Both voices keep their own rests when they play together.
"""
import math
from dataclasses import dataclass

from arrange import Note, chord, melody


@dataclass(frozen=True)
class ChamberScore:
    cue: str
    bpm: int
    meters: tuple
    groove: str
    voices: tuple
    form: str
    bars: tuple


def chamber(cue, bpm, meters, groove, voices, form, verse):
    bars = tuple(tuple(part.strip() for part in row.split('|')) for row in verse.strip().splitlines())
    if len(bars) != 12 or any(len(row) != 3 for row in bars):
        raise ValueError(f'{cue} needs twelve bars of harmony, first and second player')
    return ChamberScore(cue,bpm,meters,groove,tuple(voices.split()),form,bars)


# Bass is in semitones above its root. Negative accompaniment degrees indicate
# a voiced chord; positive degrees pick a single note. Timings are eighths.
RHYTHMS = {
    'letter-flight': ([(0,0,1.65),(3,7,1.1),(6,12,.8)],[(.5,0,.7),(2,2,.55),(3.5,-1,.75),(5,1,.56),(7,2,.52)],[(0,'brush'),(3,'paper'),(6,'heel')]),
    'bank-whistle': ([(0,0,1.8),(3,7,1)],[(1,1,.48),(2,-1,.6),(4,2,.55),(5,1,.7)],[(3,'paper')]),
    'shift-stamp': ([(0,0,1.25),(2,7,.8),(4,10,.84)],[(1,-1,.48),(3.5,1,.53),(5.5,-1,.54)],[(0,'forge'),(2,'rim'),(4,'heel'),(6,'chain')]),
    'braid': ([(0,0,1.1),(3,7,.9),(6,9,1)],[(1,1,.75),(2,2,.65),(4,0,.93),(5.5,2,.64),(7,1,.55)],[(0,'seedpod'),(3,'paper'),(6,'seedpod')]),
    'ferry-stroke': ([(0,0,3.6)],[(1,1,1.75),(3.5,2,1.32)],[(3,'water')]),
    'loft-invention': ([(0,0,1.8),(3,7,1.1)],[(.5,2,.63),(2,0,.6),(3.5,1,.72),(5,2,.7)],[(1,'keytap'),(4,'rim')]),
    'beacon-duet': ([(0,0,2.8),(4,7,1.05),(6.5,12,.75)],[(0,1,2.1),(3,2,1.75),(5.5,-1,1.45)],[(0,'subkick'),(2,'paper'),(4,'subkick'),(7,'clap')]),
    'last-stoke': ([(0,0,1.16),(3,0,.82),(5,7,1.12),(7,10,.83)],[(.5,-1,.61),(2,1,.58),(3.5,0,.91),(5.5,-1,.49),(7,2,.68)],[(0,'forge'),(2,'chain'),(3.5,'hide'),(5,'heel'),(7,'rim')]),
    'folded-map': ([(0,0,3.6)],[(1.5,1,1.75),(3,2,1.7)],[]),
    'sea-letter': ([(0,0,2.65),(3,7,1.85)],[(1,0,1.2),(2,1,.95),(4,2,1.1),(5,3,.78)],[(3,'water')]),
    'late-train': ([(0,0,1.6),(4,7,1.4)],[(1.5,0,.58),(2.5,-1,.62),(5,1,1.18),(6.5,-1,.60)],[(0,'keytap'),(3,'brush'),(6,'keytap')]),
    'home-canon': ([(0,0,3.3),(6,7,1.5)],[(1,0,2.1),(3,1,2.05),(5.5,2,1.8)],[(4,'paper')]),
    'hopscotch': ([(0,0,.9),(2.5,7,.62)],[(.5,0,.45),(1.5,2,.6),(3,-1,.54),(4.5,1,.55)],[(0,'seedpod'),(2.5,'paper')]),
    'winter-oar': ([(0,0,3.9),(6,7,2.6)],[(1,0,2.5),(4,2,2.3),(7,1,2.4)],[(5,'water')]),
    'post-stamp': ([(0,0,1.55),(3.5,7,.93),(5.5,12,.66)],[(1,1,.9),(2.5,2,.83),(4.5,0,1.4),(6,3,.8)],[(0,'subkick'),(2,'paper'),(4,'keytap'),(6,'paper')]),
    'open-air': ([(0,0,2.6)],[(0,0,1.1),(2.5,2,1.2),(4,1,1.2)],[]),
    'banked-coal': ([(0,0,5.2)],[(1.5,1,2.5),(5,-1,1.6)],[(6,'brush')]),
    'woven-round': ([(0,0,1.4),(3,7,1.1),(6,12,1.2)],[(1,2,.7),(2,1,.75),(4,0,1),(7,2,1.3)],[(0,'seedpod'),(4,'paper')]),
    'still-ice': ([(0,0,5.5)],[(2,2,2.3),(5.5,1,1.1)],[]),
    'small-tower': ([(0,0,2.1),(3,7,1.1)],[(1,-1,1.1),(3.5,2,.7),(5.5,1,.85)],[(0,'keytap'),(4,'rim')]),
    'radio-silence': ([(0,0,5.8)],[(0,0,2.6),(3.5,2,2.2),(6,1,1.8)],[(5,'paper')]),
    'clawhammer': ([(0,0,1.8),(4,7,1.1),(6,12,.7)],[(.5,0,.7),(2,-1,.6),(3,2,.42),(5.5,1,.7),(7,-1,.5)],[(0,'heel'),(4,'paper')]),
    'foundry-shuffle': ([(0,0,1.55),(2,7,.95),(4,9,1.2),(6,10,1.1)],[(1.34,-1,.61),(3.34,1,.77),(5.34,-1,.62),(7.34,2,.49)],[(0,'hide'),(2.6,'brush'),(4,'heel'),(6.6,'brush')]),
    'shell-mirror': ([(0,0,3.8)],[(.5,0,2.1),(3,2,2.6),(5,1,1.5)],[(3,'water')]),
    'seed-pan': ([(0,0,1.25),(2.5,7,1.35),(5.5,12,1)],[(1,-1,.63),(3.5,2,.6),(4.5,-1,.69),(7,1,.62)],[(0,'seedpod'),(2.5,'rim'),(4,'seedpod'),(6.5,'clap')]),
    'sled-song': ([(0,0,4.8)],[(0,0,2.4),(2.1,2,1.9),(4,1,1.5)],[]),
    'counter-rag': ([(0,0,1.25),(4,7,1.38)],[(2,-1,.76),(3.5,2,.46),(6,-1,.85),(7.5,1,.42)],[(0,'keytap'),(4,'heel'),(6.5,'rim')]),
    'post-wave': ([(0,0,3.7),(5.5,7,1.2)],[(0,0,2.3),(2.5,2,1.8),(5,3,2.4),(7,1,.75)],[(0,'subkick'),(4,'paper')]),
    'peal': ([(0,0,3.4),(5,7,2)],[(0,0,3),(3,2,1),(5,-1,1.8),(8,1,.8)],[(0,'low'),(5,'metalhit'),(8,'paper')]),
    'tongs': ([(0,0,1),(2.5,0,.7),(4,7,1.2),(6.5,12,.7)],[(0,0,.55),(1.5,2,.7),(3,-1,.8),(5,1,.7),(6,-1,.65)],[(0,'forge'),(2,'heel'),(3,'chain'),(5.5,'rim'),(7,'forge')]),
    'undertow': ([(0,0,4.4),(6,7,1.5)],[(0,0,2),(2,1,2.1),(4.5,2,2.1)],[(1,'water'),(6,'paper')]),
    'waggle': ([(0,0,.9),(2,7,.7),(3.5,12,1),(6,7,1)],[(.5,0,.58),(1.5,2,.55),(3,-1,.6),(4.5,1,.55),(6.5,2,.58)],[(0,'seedpod'),(2,'hide'),(3,'clap'),(5,'seedpod'),(7,'clap')]),
    'calve': ([(0,0,4.5),(7,7,1.4)],[(0,0,3),(4,1,1),(7,2,2)],[(0,'subkick'),(4,'icechip'),(8,'low')]),
    'escapement-run': ([(0,0,.8),(2,7,.7),(4.5,12,1)],[(1,0,.7),(2.5,2,.45),(3.5,1,.5),(5,-1,.65),(6.5,2,.4)],[(0,'keytap'),(2,'rim'),(4,'tick'),(6,'keytap')]),
    'shadowstep': ([(0,0,3.1)],[(.5,0,2),(3.5,2,1.7)],[(2,'paper'),(4.5,'tick')]),
    'wingbeat': ([(0,0,2.8),(3,7,2.1),(6,12,2.2)],[(0,0,1.6),(1,1,1.5),(2,2,1.5),(3,-1,2),(6,1,1.5),(7,2,1.6)],[(0,'low'),(3,'hide'),(6,'frame'),(8,'paper')]),
    'yard': ([(0,0,1.4),(3.5,7,.8),(6,12,1)],[(1,2,.7),(2.5,-1,.9),(5,1,.9),(7,-1,.5)],[(0,'heel'),(3,'rim'),(5.5,'seedpod')]),
    'musette': ([(0,0,2.4),(3,7,1.1)],[(2,-1,.95),(4,-1,.95)],[(0,'heel'),(4,'paper')]),
    'hammer': ([(0,0,2.6),(4,0,1),(6,7,2.4),(10,10,1.4)],[(0,0,1.4),(2,2,.6),(4,-1,1.2),(7,1,1),(9,-1,1.4),(11,2,.7)],[(0,'hide'),(3,'chain'),(6,'hide'),(10,'rim')]),
    'tea': ([(0,0,4.8),(6,7,1.2)],[(.5,1,2.5),(3.5,3,2.3),(6,2,1.7)],[]),
    'estuary': ([(0,0,3.5)],[(0,0,1.6),(2,2,1.8),(4,1,1.7),(6,3,.9)],[(0,'water')]),
    'porcelain': ([(0,0,1.5),(3,7,.95)],[(0,0,1.2),(1.5,2,.7),(3,-1,.68),(4.5,1,.45)],[(1,'icechip'),(3.5,'rim')]),
    'market': ([(0,0,1.4),(3,7,.9),(5.5,12,.95)],[(.5,0,1),(2,-1,.7),(4.5,2,.85),(6.5,-1,.8)],[(0,'hide'),(2,'seedpod'),(3,'clap'),(5,'seedpod'),(6,'clap')]),
    'cradle': ([(0,0,4.6),(6,7,2.2)],[(0,0,2),(2,1,1.4),(3,2,2.2),(5,3,1.6),(7,2,2.1)],[(6,'paper')]),
    'underice': ([(0,0,5.4),(7,7,2.3)],[(0,0,3.7),(3,2,2.4),(6.5,1,2.8)],[]),
    'hourglass': ([(0,0,1),(2.5,7,1),(5,12,1)],[(1,1,.67),(2,2,.6),(4,-1,.8),(6,0,.8)],[(0,'icechip'),(2,'rim'),(4.5,'paper'),(6,'icechip')]),
    'repair': ([(0,0,2.2),(4,7,1.25)],[(0,0,.85),(1.5,2,.72),(2.5,1,.85),(4,3,.75),(5,1,.75)],[(1,'keytap'),(4,'rim')]),
    'milonga': ([(0,0,2.15),(3,7,.8),(4,12,1.34),(6.5,7,.9)],[(1.5,-1,.85),(3,-1,.65),(4.5,1,.82),(6,-1,.7)],[(0,'heel'),(3,'rim'),(4,'heel'),(7,'paper')]),
    'airmail': ([(0,0,3.3),(4,7,2.45)],[(0,0,2.8),(2,2,2.3),(4,1,2.6),(6,3,1.8)],[(0,'heel'),(4,'paper')]),
    'satellite': ([(0,0,1.35),(2.5,0,.85),(4,12,.9),(6.5,7,.92)],[(0,0,.75),(1,2,.65),(2,1,.72),(3,3,.68),(4,2,.85),(5,1,.72),(6,3,.75),(7,2,.55)],[(0,'subkick'),(2,'paper'),(4,'subkick'),(6,'clap')]),
}


def orchestra(score):
    notes = []
    birth = 0
    lead, reply, comp, bass = score.voices
    foot, hands, taps = RHYTHMS[score.groove]
    sections = {'a':0,'b':4,'c':8}
    held = score.groove in ('tea','cradle','estuary','underice','airmail','sled-song','shell-mirror','post-wave',
                            'open-air','banked-coal','still-ice','radio-silence','winter-oar','folded-map','home-canon','sea-letter','ferry-stroke')
    for section_no,letter in enumerate(score.form):
        quiet = letter.islower()
        for within in range(4):
            idx = sections[letter.lower()]+within
            beats = score.meters[idx%len(score.meters)]
            chordname, first, second = score.bars[idx]
            root, tones = chord(chordname)
            # A breath at the end of a phrase is accounted for in the loop length.
            breath = 1.035 if held and within == 3 else 1
            eighth = 30/score.bpm*breath
            final = section_no == len(score.form)-1 and within == 3
            body = .86 if quiet else 1
            def sound(voice,key,pos,duration,gain,pan):
                if not 0 <= pos < beats:
                    return
                if score.groove=='foundry-shuffle' and pos%2==1:pos+=.29
                notes.append(Note(voice,key,birth+pos*eighth,max(.045,duration*eighth),gain*body,pan))
            for part, voice, pan in [(first,lead,-.16),(second,reply,.28)]:
                for ordinal,(pos,key,dur) in enumerate(melody(part,beats)):
                    # During a thin statement, let each soloist finish speaking
                    # before the other enters. The last section restores their duet.
                    if quiet and voice == reply and (within%2 == 0 or pos < beats*.50):
                        continue
                    attack = .83 if pos == 0 else .72 if dur >= 2 else .65
                    if voice == reply:
                        attack *= .80 if pos < beats*.5 else .94
                    dur *= .95 if held or dur>=2 else .79
                    offset = .024*math.sin(idx*3.7+ordinal*1.3) if pos else 0
                    sound(voice,key,pos+offset,dur,attack,pan)
            for j,(pos,interval,dur) in enumerate(foot):
                if quiet and j%2 or final and pos > beats*.65:continue
                sound(bass,root+interval,pos,dur,.57 if j==0 else .43,-.035)
            for j,(pos,degree,duration) in enumerate(hands):
                if quiet and (j+within)%2 or final and pos >= beats-1:continue
                keys = tones[1:4] if degree<0 else [tones[degree%len(tones)]]
                for h,key in enumerate(keys):
                    sound(comp,key,pos+.029*h,duration,.26 if len(keys)>1 else .35,-.34+.08*h)
            if not quiet or within==3:
                for j,(pos,voice) in enumerate(taps):
                    if final and pos>beats/2 or quiet and j:continue
                    sound(voice,45,pos,.6,.45 if j==0 else .30,.03 if j==0 else -.21+j*.08)
            birth += beats*eighth
    return notes,birth
