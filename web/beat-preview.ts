import {resolveLoadout,type GearSlot,type Loadout} from '../src/content.ts'
import {evenSteps} from '../src/playing-beat.ts'
import {shotCue} from '../src/sound-cues.ts'
import {soundPath} from '../src/platform/audio.ts'

/** Play one written phrase on the same sampled instrument heard in battle. */
export function bindBeatPreview(action:HTMLButtonElement,lights:HTMLElement){
  let timer:number|undefined,voice:HTMLAudioElement|undefined,playing=false
  const stop=()=>{
    window.clearTimeout(timer)
    voice?.pause()
    playing=false
    action.textContent='听一遍节拍'
    action.setAttribute('aria-pressed','false')
    for(const p of lights.children)p.removeAttribute('data-sounding')
  }
  window.addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  return (slot:GearSlot,loadout:Loadout)=>{
    stop()
    const stats=resolveLoadout(loadout)
    const item=slot==='charge'?stats.charge:stats.tap
    const rhythmTrinket=stats.accessory.refrain==='beat-ammo'||stats.accessory.refrain==='beat-pierce'
    const phrase=slot==='accessory'&&!rhythmTrinket ? undefined : item.rhythm ?? (slot!=='charge'&&rhythmTrinket?evenSteps:undefined)
    action.hidden=lights.hidden=!phrase
    lights.replaceChildren()
    if(!phrase)return
    for(let i=0;i<=phrase.gaps.length;i++){
      const p=document.createElement('i')
      if(i)p.style.marginInlineStart=Math.max(5,phrase.gaps[i-1]*.36)+'px'
      lights.append(p)
    }
    action.onclick=()=>{
      if(playing){stop();return}
      voice??=new Audio()
      voice.volume=.65
      playing=true
      action.textContent='停止试听'
      action.setAttribute('aria-pressed','true')
      const play=(i:number)=>{
        if(!playing || !voice)return
        const final=i===phrase.gaps.length
        const path=soundPath(shotCue(item.voice,slot==='charge'||final?1:0,i%2===1))
        if(voice.getAttribute('src')!==path)voice.src=path
        else voice.currentTime=0
        void voice.play().catch(()=>{ /* The timing lights work with playback blocked. */ })
        for(const [index,p] of Array.from(lights.children).entries())p.toggleAttribute('data-sounding',index===i)
        timer=window.setTimeout(final?stop:()=>play(i+1),final?520:phrase.gaps[i]*1000/60)
      }
      play(0)
    }
  }
}
