interface Voice {volume:number;pause():void}
interface Fader {gain:number;from:number;to:number}
const peak=.55
const overlapMs=460

/** Keep the outgoing cue at its playing level until the incoming one really starts. */
export class MusicMix<T extends Voice> {
  current?:T
  private levels=new Map<T,Fader>()
  private since?:number
  private gain=1

  setGain(gain:number){
    if(this.gain===gain)return
    this.gain=gain
    for(const [voice,level] of this.levels)voice.volume=level.gain*gain
  }

  has(voice:T|undefined){return voice!==undefined && this.levels.has(voice)}

  prepare(voice:T){
    if(!this.has(voice))voice.volume=this.current?0:peak*this.gain
  }

  join(voice:T,now:number) {
    if(voice===this.current)return
    this.step(now)
    const outgoing=this.current
    this.current=voice
    if(!outgoing){
      voice.volume=peak*this.gain
      this.levels.set(voice,{from:peak,to:peak,gain:peak})
      return
    }
    for(const level of this.levels.values()){
      level.from=level.gain
      level.to=0
    }
    const from=this.levels.get(voice)?.gain ?? 0
    voice.volume=from*this.gain
    this.levels.set(voice,{from,to:peak,gain:from})
    this.since=now
  }

  step(now:number) {
    if(this.since===undefined)return
    const p=Math.min(1,Math.max(0,(now-this.since)/overlapMs))
    const t=p*p*(3-2*p)
    for(const [voice,level] of this.levels){
      level.gain=Math.sqrt((1-t)*level.from**2+t*level.to**2)
      voice.volume=level.gain*this.gain
      if(p===1 && level.to===0){
        try{voice.pause()}catch{ /* A platform can reclaim a context on suspend. */ }
        this.levels.delete(voice)
      }
    }
    if(p===1)this.since=undefined
  }

  discard(voice:T,now:number) {
    this.levels.delete(voice)
    if(this.current!==voice)return
    this.current=undefined
    let loudest:T|undefined,level=-1
    for(const [v,state] of this.levels)if(state.gain>level){loudest=v;level=state.gain}
    if(loudest){
      this.current=loudest
      for(const [v,state] of this.levels){state.from=state.gain;state.to=v===loudest?peak:0}
      this.since=now
    }else this.since=undefined
  }

  stop() {
    for(const voice of this.levels.keys()){
      try{voice.pause()}catch{ /* The underlying context may have closed already. */ }
    }
    this.levels.clear()
    this.since=undefined
    this.current=undefined
  }
}
