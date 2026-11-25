"""Render the authored scorebook. The game ships the recordings and does not require Python or FFmpeg."""

import argparse
import json
import math
from pathlib import Path
import subprocess
import tempfile
import wave
import zlib

import numpy as np
from scipy.signal import butter, sosfilt

from arrange import arrange
from chamber import ChamberScore, orchestra
from flyway_book import flyway_scores
from night_flights import second_movements
from stall_songs import stall_songs
from echo_book import echo_book
from nest_songs import nest_songs
from last_letters import last_letters
from second_flocks import second_flocks
from scorebook import scores

RATE = 32000
TAU = math.tau
PERCUSSION = {'kick','frame','brush','metalhit','forge','water','shaker','tick','electric','low',
              'hide','heel','rim','clap','icechip','paper','chain','seedpod','keytap','subkick'}
PLUCK = {
    'nylon': (.009,.58,[1,.45,.21,.09,.07]), 'mandolin': (.005,.47,[1,.61,.35,.25,.21,.12]),
    'dulcimer': (.003,.69,[1,.69,.49,.38,.26,.17,.13]), 'harp': (.012,.95,[1,.45,.20,.16,.09]),
    'pluck': (.006,.41,[1,.44,.26,.20,.08]), 'bass': (.013,.71,[1,.60,.25,.11,.06]),
    'upright': (.015,.73,[1,.62,.19,.16,.06]), 'felt': (.012,.99,[1,.57,.25,.14,.06]),
    'wire': (.004,.65,[1,.28,.59,.17,.29,.10,.11]), 'rubberbass': (.019,.37,[1,.48,.13,.052]),
    'spinet': (.004,.58,[1,.71,.47,.18,.27,.12,.14,.06]), 'pizz': (.01,.39,[1,.76,.18,.075,.09]),
    'banjo': (.003,.38,[1,.52,.84,.19,.38,.12,.15,.06]), 'slideguitar': (.015,.86,[1,.58,.33,.24,.10,.17,.08]),
}
MALLETS = {
    'glass': ([1,2.004,3.99,6.74],[1,.26,.17,.08],1.3),
    'celesta': ([1,2,3.005,5.27],[1,.38,.17,.06],.88),
    'musicbox': ([1,2.012,3.80,6.21],[1,.41,.13,.09],.96),
    'mallet': ([1,3.97,8.93],[1,.34,.11],.57), 'marimba': ([1,4,9.12],[1,.50,.14],.46),
    'metal': ([1,2.72,4.15,6.84],[1,.39,.24,.15],.58),
    'mbira': ([1,2.02,4.83,6.19],[1,.20,.35,.10],.83),
    'vibraphone': ([1,3.99,10.06],[1,.22,.09],1.65),
    'steelpan': ([1,2.012,2.98,4.13,4.85],[1,.39,.35,.12,.16],.93),
}
SUSTAIN = {
    'flute': (.087,.17,[1,.17,.12,.03],.005), 'whistle': (.045,.11,[1,.11,.05,.03],.0033),
    'bassclar': (.054,.11,[1,.16,.61,.10,.22,.06,.12],.0027),
    'horn': (.103,.23,[1,.63,.35,.18,.06,.04],.0027),
    'accordion': (.052,.11,[1,.69,.40,.32,.24,.12],.0019),
    'viola': (.083,.17,[1,.65,.52,.40,.28,.19,.17,.12],.004),
    'cello': (.079,.20,[1,.83,.63,.35,.26,.20,.12,.10],.0032),
    'bowed': (.21,.44,[1,.61,.39,.25,.14,.10],.003),
    'softlead': (.038,.18,[1,.46,.12,.16,.08],.0021),
    'synthbass': (.014,.13,[1,.49,.25,.10],.001),
    'pad': (.24,.52,[1,.41,.24,.16,.09],.002),
    'hum': (.14,.25,[1,.31,.51,.20,.16,.06,.06],.0042),
    'bandoneon': (.064,.13,[1,.49,.56,.25,.31,.14,.15,.09],.0013),
    'ocarina': (.067,.14,[1,.085,.045,.014],.0028),
    'gamba': (.11,.22,[1,.47,.59,.25,.33,.12,.13,.09,.06],.0036),
    'mutedcornet': (.089,.18,[.75,1,.62,.29,.15,.08,.06],.0029),
    'bowglass': (.23,.45,[1,.13,.035,.007],.0019),
    'harmonica': (.09,.17,[1,.4,.72,.2,.35,.08,.14],.0031),
    'airpad': (.28,.47,[1,.29,.14,.23,.07],.002),
}


def envelope(t, attack, gate, release):
    return np.minimum(1,t/attack) * np.exp(-np.maximum(0,t-gate)/release*4)


def oscillator(note, rng):
    voice, gate = note.voice, note.length
    if voice in PERCUSSION:
        span=.31 if voice in ('kick','low','forge','subkick','hide','heel') else .14
        t=np.arange(math.ceil(span*RATE))/RATE
        noise=rng.standard_normal(t.size)
        if voice in ('hide','heel','subkick'):
            freq={'hide':115,'heel':76,'subkick':47}[voice]
            phase=TAU*(freq*t+1.8*(1-np.exp(-29*t)))
            sound=(np.sin(phase)+.31*np.sin(phase*1.46))*np.exp(-t*(16 if voice=='subkick' else 27))
            sound+=noise*np.exp(-t*155)*(.22 if voice=='heel' else .12)
        elif voice in ('clap','paper','seedpod','chain'):
            band={'clap':(780,3600),'paper':(3200,6500),'seedpod':(1900,7800),'chain':(1200,8100)}[voice]
            grit=sosfilt(butter(2,band,btype='bandpass',fs=RATE,output='sos'),noise)
            taps={'clap':[0,.013,.027],'paper':[0,.035],'seedpod':[0,.018,.041,.067],'chain':[0,.021,.047]}[voice]
            sound=np.zeros_like(t)
            for i,offset in enumerate(taps):
                travel=np.maximum(0,t-offset)
                sound+=grit*(t>=offset)*np.exp(-travel*(73 if voice!='paper' else 46))*(.85-i*.14)
            if voice=='chain':sound+=.29*np.sin(TAU*1580*t)*np.exp(-t*45)
        elif voice in ('rim','icechip','keytap'):
            freq={'rim':610,'icechip':1480,'keytap':265}[voice]
            sound=(np.sin(TAU*freq*t)+.62*np.sin(TAU*freq*2.47*t))*np.exp(-t*(91 if voice=='rim' else 59))*.56
            sound+=noise*np.exp(-t*230)*.15
        elif voice in ('kick','low','frame','forge','electric'):
            freq={'kick':49,'low':66,'frame':158,'forge':104,'electric':90}[voice]
            phase=TAU*(freq*t+2*(1-np.exp(-35*t)))
            sound=(np.sin(phase)+.19*np.sin(phase*1.57))*np.exp(-t*(15 if voice=='kick' else 23))
            sound+=.10*noise*np.exp(-t*160)
        elif voice in ('metalhit','tick','water'):
            freq={'metalhit':890,'tick':1470,'water':1100}[voice]
            phase=TAU*freq*t
            sound=(np.sin(phase)+.34*np.sin(phase*2.65))*np.exp(-t*(45 if voice=='water' else 78))*.46
        else:
            sound=sosfilt(butter(2,[2100,6800],btype='bandpass',fs=RATE,output='sos'),noise)*np.exp(-t*39)*.57
        return sound * np.minimum(1,t/.002) * np.minimum(1,(span-t)/.015)
    f=440*2**((note.pitch-69)/12)
    release=.30 if voice in PLUCK else MALLETS[voice][2] if voice in MALLETS else SUSTAIN[voice][1]
    span=gate+release
    t=np.arange(math.ceil(span*RATE))/RATE
    base=TAU*f*t
    if voice in PLUCK:
        attack,decay,partials=PLUCK[voice]
        sound=np.zeros_like(t)
        if voice=='slideguitar':
            # The bottleneck approaches the fret from below, then begins a narrow vibrato.
            base=base-TAU*f*.018*(1-np.exp(-t*13))+.006*f/4.7*np.minimum(1,t/.23)*np.sin(TAU*4.7*t)
        for k,amp in enumerate(partials,1):
            if f*k>RATE*.46: break
            stiff=1+.00009*k*k if voice in ('felt','dulcimer') else 1
            sound+=amp*np.sin(base*k*stiff)*np.exp(-t*(.85+.72*k)/decay)
        if voice in ('mandolin','dulcimer','felt','harp'):
            sound=.82*sound+.22*np.sin(base*1.0017)*np.exp(-t/decay)
        if voice in ('pizz','spinet','wire','banjo'):
            click=sosfilt(butter(2,min(8000,f*6),fs=RATE,output='sos'),rng.standard_normal(t.size))
            sound+=click*.11*np.exp(-t*75)
        if voice in ('upright','bass','rubberbass','pizz'):
            sound+=.14*np.sin(base*(1+.022*np.exp(-35*t)))*np.exp(-t*8)
        return sound*envelope(t,attack,gate,release)*.69
    if voice in MALLETS:
        ratios,amps,decay=MALLETS[voice]
        sound=np.zeros_like(t)
        for i,(ratio,amp) in enumerate(zip(ratios,amps)):
            if f*ratio>RATE*.46: continue
            sound+=amp*np.sin(base*ratio)*np.exp(-t*(1.5+.95*i)/decay)
        if voice=='vibraphone':sound*=.86+.14*np.cos(TAU*4.2*t)
        return sound*envelope(t,.006,gate,release)*.83
    attack,release,partials,vibrato=SUSTAIN[voice]
    # Integrate a small pitch oscillation. Modulating radians directly by t would widen the vibrato on held notes.
    vib_hz=4.8+rng.uniform(-.35,.35)
    phase=base+vibrato*f/vib_hz*np.minimum(1,t/.22)*np.sin(TAU*vib_hz*t)
    sound=np.zeros_like(t)
    for k,amp in enumerate(partials,1):
        if f*k>RATE*.44: break
        sound+=amp*np.sin(phase*k)*(.87+.13*np.exp(-t*k*3))
    if voice in ('accordion','bowed','pad','bandoneon','airpad'):
        sound=.75*sound+.21*np.sin(base*.9978)+.11*np.sin(base*2.0035)
    if voice=='bowglass':
        sound+=.19*np.sin(base*2.709)*np.minimum(1,t/.31)+.082*np.sin(base*4.16)
    if voice in ('flute','whistle','bassclar','viola','cello','gamba','ocarina','harmonica','mutedcornet'):
        air=sosfilt(butter(2,min(5800,f*5),fs=RATE,output='sos'),rng.standard_normal(t.size))
        sound+=air*(.11 if voice=='flute' else .045)*(.45+np.exp(-t*11))
    swell=.85+.15*np.sin(np.pi*np.minimum(1,t/max(.18,gate)))
    return sound*swell*envelope(t,attack,gate,release)*.62


def render(score):
    notes,length=orchestra(score) if isinstance(score,ChamberScore) else arrange(score)
    rng=np.random.default_rng(zlib.crc32(score.cue.encode()))
    frames=round(length*RATE)
    mix=np.zeros((frames,2),np.float64)
    for note in notes:
        mono=oscillator(note,rng)*note.gain*rng.uniform(.965,1.025)
        pan=np.clip(note.pan+rng.uniform(-.035,.035),-1,1)
        angle=(pan+1)*np.pi/4
        stereo=mono[:,None]*np.array([np.cos(angle),np.sin(angle)])
        start=round(note.start*RATE)%frames
        chunk=min(frames-start,len(mono))
        mix[start:start+chunk]+=stereo[:chunk]
        if chunk<len(mono):mix[:len(mono)-chunk]+=stereo[chunk:]
    # Early reflections cross the loop boundary. The right and left filters share an impulse train but not a delay.
    wetness=.17 if score.groove in ('drift','shadow','boat','tide','underice','estuary','airmail') else .083
    for channel in range(2):
        dry=mix[:,channel].copy()
        for delay,gain in [(37,.65),(67,.43),(107,.31),(157,.23),(229,.15),(311,.09)]:
            mix[:,channel]+=np.roll(dry,round((delay+channel*9)*RATE/1000))*wetness*gain
    mix-=mix.mean(axis=0)
    rms=np.sqrt(np.mean(mix*mix))
    normalized=np.tanh(mix*min(.147/max(.001,rms),1.2))
    if score in echo_book:
        normalized *= .79
    if score in nest_songs:
        normalized *= .88
    return (normalized*np.minimum(1,.88/np.max(np.abs(normalized)))*32767).astype('<i2')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--encoder',default='ffmpeg')
    parser.add_argument('--core',action='store_true',help='Also encode the main-package themes and longer musical cues')
    parser.add_argument('--out',type=Path,default=Path(__file__).resolve().parents[1]/'art'/'music')
    parser.add_argument('cues',nargs='*')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    if args.core:
        root=Path(__file__).resolve().parents[1]
        dest=root/'art'/'music-core'
        dest.mkdir(parents=True,exist_ok=True)
        with tempfile.TemporaryDirectory() as work:
            subprocess.run(['node',str(root/'scripts'/'sounds.mjs'),work],check=True)
            files=json.loads(subprocess.check_output(['node','--input-type=module','-e',
                "import {nativeAudioFiles} from './src/sound-cues.ts';console.log(JSON.stringify(nativeAudioFiles))"],cwd=root))
            for name in files:
                subprocess.run([args.encoder,'-hide_banner','-loglevel','error','-y','-i',str(Path(work)/(name+'.wav')),
                                '-map_metadata','-1','-codec:a','libmp3lame','-b:a','56k',str(dest/(name+'.mp3'))],check=True)
    catalog=[*scores,*flyway_scores,*second_movements,*stall_songs,*echo_book,*nest_songs,*last_letters,*second_flocks]
    if set(args.cues)-{s.cue for s in catalog}:parser.error('Unknown recording')
    for score in catalog:
        if args.cues and score.cue not in args.cues:continue
        audio=render(score)
        with tempfile.TemporaryDirectory() as work:
            wav=Path(work)/'loop.wav'
            with wave.open(str(wav),'wb') as stream:
                stream.setparams((2,2,RATE,0,'NONE','not compressed'));stream.writeframes(audio.tobytes())
            target=args.out/(score.cue+'.mp3')
            subprocess.run([args.encoder,'-hide_banner','-loglevel','error','-y','-i',str(wav),'-map_metadata','-1',
                '-codec:a','libmp3lame','-b:a','56k' if score in second_flocks else '64k','-ar',str(RATE),str(target)],check=True)
            print(f'{score.cue:18} {len(audio)/RATE:5.1f}s  {target.stat().st_size//1024} KiB',flush=True)


if __name__=='__main__':
    main()
