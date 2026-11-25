import {resolveLoadout,type GearSlot,type Loadout} from '../src/content.ts'
import {evenSteps} from '../src/playing-beat.ts'
import {instrumentTimbre,shotCue,tapReplyTicks,type EffectSound} from '../src/sound-cues.ts'
import {soundPath} from '../src/platform/audio.ts'
import {audioLevels} from '../src/audio-levels.ts'
import {openAuditionJournal} from '../src/platform/web-storage.ts'

export function auditionPhrase(slot:GearSlot,loadout:Loadout) {
  const stats=resolveLoadout(loadout),charged=slot==='charge'
  const item=charged?stats.charge:stats.tap
  const keepsBeat=stats.accessory.refrain==='beat-ammo'||stats.accessory.refrain==='beat-pierce'
  if(slot==='accessory' && !keepsBeat)return
  const phrase=item.rhythm??(!charged && keepsBeat?evenSteps:undefined)
  if(charged && stats.charge.mode==='guard')return {label:'试听护盾音',written:false,gaps:[],notes:['guard'] as EffectSound[]}
  const count=charged?Math.min(3,stats.chargeTimes.length):Math.max(2,item.accent?.every??0)
  const gaps=phrase?.gaps??Array<number>(count-1).fill(charged?42:Math.max(13,stats.tap.cooldown))
  const notes:EffectSound[]=[]
  let tick=0,lead=-Infinity
  for(let i=0;i<=gaps.length;i++){
    const answer=Boolean(phrase && i===gaps.length) || Boolean(item.accent && (i+1)%item.accent.every===0)
    const level=charged?(phrase?1:i+1):Number(answer)
    const reply=!charged && tick-lead<=tapReplyTicks
    notes.push(shotCue(instrumentTimbre(item),level,reply))
    lead=reply?-Infinity:tick
    tick+=gaps[i]??0
  }
  return {label:phrase?'听一遍节拍':charged?'试听蓄奏音色':'试听点射音色',written:!!phrase,gaps,notes}
}

export function bindBeatPreview(action:HTMLButtonElement,lights:HTMLElement){
  let timer:number|undefined,sound:HTMLAudioElement|undefined,playing=false,label=''
  let gain=.72
  void openAuditionJournal().then(j=>{gain=.72*audioLevels[j.data.profile.effectsLevel].gain})
  const stop=()=>{
    window.clearTimeout(timer)
    sound?.pause()
    playing=false
    action.textContent=label
    action.setAttribute('aria-pressed','false')
    for(const p of lights.children)p.removeAttribute('data-sounding')
  }
  window.addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  return (slot:GearSlot,loadout:Loadout)=>{
    const phrase=auditionPhrase(slot,loadout)
    label=phrase?.label??''
    stop()
    action.hidden=!phrase;lights.hidden=!phrase?.written
    lights.replaceChildren()
    if(!phrase)return
    if(phrase.written)for(let i=0;i<phrase.notes.length;i++){
      const p=document.createElement('i')
      if(i)p.style.marginInlineStart=Math.max(5,phrase.gaps[i-1]*.36)+'px'
      lights.append(p)
    }
    action.onclick=()=>{
      if(playing){stop();return}
      sound??=new Audio()
      sound.volume=gain
      playing=true
      action.textContent='停止试听'
      action.setAttribute('aria-pressed','true')
      const play=(i:number)=>{
        if(!playing || !sound)return
        const path=soundPath(phrase.notes[i])
        if(sound.getAttribute('src')!==path)sound.src=path
        else sound.currentTime=0
        void sound.play().catch(()=>{ /* The timing lights can play silently. */ })
        for(const [index,p] of Array.from(lights.children).entries())p.toggleAttribute('data-sounding',index===i)
        const final=i===phrase.notes.length-1
        timer=window.setTimeout(final?stop:()=>play(i+1),final?520:phrase.gaps[i]*1000/60)
      }
      play(0)
    }
  }
}
