import { chordWaves,deckSounds,echoBeat,moveColors,tideFootprint,tideReturnOpen,valveOpen,type EncounterMove } from './encounter-motion.ts'
import { clamp } from './math.ts'

export function paintManeuver(ctx: CanvasRenderingContext2D, move: EncounterMove, tick: number) {
  if (tick >= move.end) return
  const live = tick >= move.release, color = moveColors[move.kind]
  const trace = (x: number, y: number, ex: number, ey: number) => {
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(ex,ey); ctx.stroke()
  }
  const ring = (x: number, y: number, r: number) => {
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI * 2); ctx.stroke()
  }
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = live ? 3 : 1.5
  ctx.globalAlpha = live ? .9 : .39 + .38 * (tick - move.start) / (move.release - move.start)
  const { origin, kind } = move
  if (kind === 'tide') {
    move.marks.forEach((p,index) => {
      const beat = echoBeat(move,index,tick)
      if (tick >= beat.at + 9) return
      ctx.globalAlpha = beat.live ? .85 : .53
      if (index === 0) ctx.globalAlpha = .24
      ring(p.x,p.y,beat.radius)
      ring(p.x,p.y,beat.live ? beat.radius * .76 : Math.max(3,beat.radius * (1 - clamp((beat.at-tick)/50,0,1))))
      trace(p.x-4,p.y,p.x+4,p.y)
    })
    const foot=tideFootprint(move)
    if(foot){
      const window=tideReturnOpen(move,tick)
      if(tick<echoBeat(move,1,tick).at+9){
        ctx.strokeStyle='#b4ffdf';ctx.lineWidth=2;ctx.globalAlpha=window?.96:.46
        for(const side of [-1,1]){
          const x=foot.x+side*5,y=foot.y+side*3
          trace(x-2,y+5,x,y);trace(x,y,x-3,y-4);trace(x,y,x+2,y-5)
        }
        if(window)ring(foot.x,foot.y,23)
      }
    }
  } else if (kind === 'chord') {
    if (live) for(const radius of chordWaves(move,tick)){
      const limits=move.waveLimits!
      ctx.beginPath()
      for(let i=0;i<limits.length;i++){
        if(limits[i]<radius)continue
        const a=(i-.5)*Math.PI/32
        ctx.moveTo(origin.x+Math.cos(a)*radius,origin.y+Math.sin(a)*radius)
        ctx.arc(origin.x,origin.y,radius,a,a+Math.PI/32)
      }
      ctx.stroke()
    } else {
      ring(origin.x,origin.y,18)
      if(move.climax)ring(origin.x,origin.y,26)
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4
        trace(origin.x+Math.cos(a)*28,origin.y+Math.sin(a)*28,origin.x+Math.cos(a)*36,origin.y+Math.sin(a)*36)
      }
    }
    if(move.caughtEcho){
      const p=move.caughtEcho
      ctx.strokeStyle='#f1e8b7';ctx.globalAlpha=.8;ctx.lineWidth=2
      for(let i=0;i<3;i++){
        const off=i*6
        trace(p.x-5,p.y-15-off,p.x,p.y-18-off);trace(p.x,p.y-18-off,p.x+5,p.y-15-off)
      }
    }
  } else {
    for (const deck of move.decks) {
      if(deck.delay===move.ventedDelay)continue
      trace(deck.x,deck.y-1,deck.x+deck.w,deck.y-1)
      for (let x=deck.x+Math.min(3,deck.w/2);x<deck.x+deck.w;x+=10) {
        const crest = deckSounds(move,deck,tick) ? 34 * (.76 + .22*Math.sin(tick*.38+x)) : 4
        trace(x,deck.y,x+3,deck.y-crest)
      }
    }
    for(const valve of move.valves??[]){
      const open=valveOpen(move,valve.delay,tick),vented=move.ventedDelay===valve.delay
      ctx.globalAlpha=open?.98:vented?.72:.4
      ctx.lineWidth=2.5
      ctx.strokeStyle=vented?'#86e9de':open?'#fff1b0':'#cc896d'
      trace(valve.x,valve.y+7,valve.x,valve.y+22)
      ring(valve.x,valve.y,8)
      const rotation=vented?1:0
      for(let i=0;i<3;i++){
        const a=i*Math.PI*2/3+rotation
        trace(valve.x,valve.y,valve.x+Math.cos(a)*8,valve.y+Math.sin(a)*8)
      }
      if(vented)for(let i=0;i<3;i++){
        const dy=(tick*1.2+i*6)%22
        trace(valve.x-2, valve.y-12-dy,valve.x+2,valve.y-15-dy)
      }
    }
  }
  ctx.restore()
}
