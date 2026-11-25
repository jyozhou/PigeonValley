import { chordWaves,deckSounds,echoBeat,moveColors,pendulumPoint,tideFootprint,tideReturnOpen,twinPosition,valveOpen,windLane,type EncounterMove } from './encounter-motion.ts'
import { clamp, type Rect } from './math.ts'

export function paintManeuver(ctx: CanvasRenderingContext2D, move: EncounterMove, tick: number, walls: readonly Rect[], bounds: Rect) {
  if (tick >= move.end) return
  const live = tick >= move.release, color = moveColors[move.kind]
  const t = clamp((tick - move.release) / (move.end - move.release),0,1)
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
  if (kind === 'dive') {
    if (!live) {
      const dx = Math.cos(move.heading), dy = Math.sin(move.heading)
      for (let step = 16; step <= move.reach; step += 22) {
        const x = origin.x + dx * step, y = origin.y + dy * step
        trace(x - dx * 5 - dy * 3,y - dy * 5 + dx * 3,x,y)
        trace(x - dx * 5 + dy * 3,y - dy * 5 - dx * 3,x,y)
      }
    }
  } else if (kind === 'pendulum') {
    const end = pendulumPoint(move,t,walls)
    if (!live) {
      for (let i = 0; i <= 12; i++) {
        const p = pendulumPoint(move,i/12,walls)
        ctx.fillRect(p.x - 1,p.y - 1,3,3)
      }
    }
    if(move.mount){
      trace(move.mount.x,move.mount.y,origin.x,origin.y)
      ctx.fillRect(move.mount.x-8,move.mount.y-2,16,4)
      ctx.fillRect(origin.x-4,origin.y-2,8,4)
    }
    trace(origin.x,origin.y,end.x,end.y)
    ring(end.x,end.y,move.powerful ? 17 : 11)
    if(move.mount){
      ctx.beginPath();ctx.moveTo(end.x,end.y-12);ctx.lineTo(end.x+10,end.y)
      ctx.lineTo(end.x,end.y+13);ctx.lineTo(end.x-10,end.y);ctx.closePath();ctx.fill()
      ctx.strokeStyle='#6f4d51';trace(end.x-4,end.y+2,end.x+2,end.y-4);trace(end.x+2,end.y-4,end.x+1,end.y+2)
    }else ctx.fillRect(end.x - 4,end.y - 4,8,8)
  } else if (kind === 'shadow' || kind === 'tide') {
    move.marks.forEach((p,index) => {
      const beat = echoBeat(move,index,tick)
      if (tick >= beat.at + 9) return
      ctx.globalAlpha = beat.live ? .85 : .53
      if (kind === 'tide' && index === 0) ctx.globalAlpha = .24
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
    if(move.twinPath && tick<=move.release+34){
      const {from,to}=move.twinPath
      ctx.globalAlpha=.48;ctx.setLineDash([4,7]);trace(from.x,from.y,to.x,to.y);ctx.setLineDash([])
      const p=twinPosition(move,tick)
      if(p){
        ctx.globalAlpha=.92
        ctx.beginPath();ctx.moveTo(p.x-15,p.y-5);ctx.lineTo(p.x-3,p.y-2);ctx.lineTo(p.x+2,p.y-7)
        ctx.lineTo(p.x+7,p.y-4);ctx.lineTo(p.x+13,p.y-5);ctx.lineTo(p.x+6,p.y+3)
        ctx.lineTo(p.x-1,p.y+7);ctx.closePath();ctx.fill()
        ctx.strokeStyle='#ffefca';ctx.lineWidth=2;trace(p.x-4,p.y-7,p.x+2,p.y-9);trace(p.x+2,p.y-9,p.x+6,p.y-7)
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
  } else if (kind === 'undertow') {
    const lane=windLane(move,tick)
    if (move.returnLane!==undefined && tick<move.release+55) {
      ctx.globalAlpha=.38;ctx.setLineDash([3,10])
      trace(bounds.x,move.returnLane-33,bounds.x+bounds.w,move.returnLane-33)
      trace(bounds.x,move.returnLane+33,bounds.x+bounds.w,move.returnLane+33)
      ctx.setLineDash([])
    }
    for (const x of lane.columns ?? []) {
      ctx.globalAlpha=live?.14:.065
      ctx.fillRect(x,lane.y-40,Math.min(39,bounds.x+bounds.w-x),80)
      ctx.globalAlpha=live?.85:.55
      const tip=x+18+lane.side*(live ? tick%15 : 4)
      trace(tip-7*lane.side,lane.y-36,tip,lane.y-32)
      trace(tip-7*lane.side,lane.y+36,tip,lane.y+32)
    }
  } else {
    for (const deck of move.decks) {
      if(deck.delay===move.ventedDelay)continue
      trace(deck.x,deck.y-1,deck.x+deck.w,deck.y-1)
      const height = kind === 'forge' ? 34 : 22
      for (let x=deck.x+Math.min(3,deck.w/2);x<deck.x+deck.w;x+=10) {
        const crest = deckSounds(move,deck,x,tick) ? height * (.76 + .22*Math.sin(tick*.38+x)) : 4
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
