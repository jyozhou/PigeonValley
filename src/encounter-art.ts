import { echoBeat, moveColors, pendulumPoint, waveRadius, type EncounterMove } from './encounter-motion.ts'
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
  const { origin, aim, kind } = move
  if (kind === 'dive') {
    if (!live) {
      const dx = Math.cos(move.heading), dy = Math.sin(move.heading)
      for (let i = 1; i <= 6; i++) {
        const x = origin.x + i * dx * 20, y = origin.y + i * dy * 20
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
    trace(origin.x,origin.y,end.x,end.y)
    ring(end.x,end.y,move.powerful ? 17 : 11)
    ctx.fillRect(end.x - 4,end.y - 4,8,8)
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
  } else if (kind === 'chord') {
    ring(origin.x,origin.y,waveRadius(move,t))
    if (live) ring(origin.x,origin.y,Math.max(3,waveRadius(move,t)-6))
    else for (let i=0;i<8;i++) {
      const a=i*Math.PI/4
      trace(origin.x+Math.cos(a)*23,origin.y+Math.sin(a)*23,origin.x+Math.cos(a)*32,origin.y+Math.sin(a)*32)
    }
  } else if (kind === 'undertow') {
    ctx.globalAlpha = live ? .15 : .07
    ctx.fillRect(bounds.x,aim.y-40,bounds.w,80)
    ctx.globalAlpha = live ? .85 : .55
    for (let x=bounds.x; x<bounds.x+bounds.w; x+=39) {
      const tip=x+move.side*(live ? tick%21 : 4)
      trace(tip-7*move.side,aim.y-36,tip,aim.y-32)
      trace(tip-7*move.side,aim.y+36,tip,aim.y+32)
    }
  } else {
    for (const deck of move.decks) {
      trace(deck.x,deck.y-1,deck.x+deck.w,deck.y-1)
      const height = kind === 'forge' ? 34 : 22
      for (let x=deck.x+3;x<deck.x+deck.w-2;x+=10) {
        const crest = live ? height * (.68 + .28*Math.sin(tick*.38+x)) : 4
        trace(x,deck.y,x+3,deck.y-crest)
      }
    }
  }
  ctx.restore()
}
