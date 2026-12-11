import {resolveLoadout,type GearSlot,type Loadout} from '../src/content.ts'
import {shotCue,tapReplyTicks} from '../src/sound-cues.ts'
import {soundPath} from '../src/platform/audio.ts'
import {audioLevels} from '../src/audio-levels.ts'
import {openAuditionJournal} from '../src/platform/web-storage.ts'

export function auditionPhrase(slot:GearSlot,loadout:Loadout) {
  if(slot!=='weapon' || !loadout.weapon)return
  const {tap}=resolveLoadout(loadout)
  const gap=Math.max(13,tap.cooldown)
  return {gap,notes:[shotCue(tap.voice,0),shotCue(tap.voice,0,gap<=tapReplyTicks)]}
}

export function bindBeatPreview(action:HTMLButtonElement){
  let timer:number|undefined,sound:HTMLAudioElement|undefined,playing=false
  let gain=.72
  void openAuditionJournal().then(j=>{gain=.72*audioLevels[j.data.profile.effectsLevel].gain})
  const stop=()=>{
    window.clearTimeout(timer)
    sound?.pause()
    playing=false
    action.textContent='试听点射音色'
    action.setAttribute('aria-pressed','false')
  }
  window.addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  return (slot:GearSlot,loadout:Loadout)=>{
    const phrase=auditionPhrase(slot,loadout)
    stop()
    action.hidden=!phrase
    if(!phrase)return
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
        void sound.play().catch(()=>{ /* Playback may be disabled by the browser. */ })
        const final=i===phrase.notes.length-1
        timer=window.setTimeout(final?stop:()=>play(i+1),final?520:phrase.gap*1000/60)
      }
      play(0)
    }
  }
}
