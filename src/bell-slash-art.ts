import type { Battle } from './battle.ts'
import { distance, segmentRect, type Point, type Rect } from './math.ts'

// Only nearby terrain can cut a ribbon. Cast to its corners on both sides
// so a blade beside a ledge has the same hard edge as the combat sweep.
function clipCover(ctx: CanvasRenderingContext2D, center: Point, reach: number, walls: readonly Rect[]) {
  const nearby = walls.filter(w => w.x <= center.x + reach && w.x+w.w >= center.x-reach &&
    w.y <= center.y+reach && w.y+w.h >= center.y-reach)
  if (!nearby.length) return
  const angles = Array.from({length:16}, (_,i) => i*Math.PI/8 - Math.PI)
  for (const w of nearby) for (const x of [w.x,w.x+w.w]) for (const y of [w.y,w.y+w.h]) {
    const angle = Math.atan2(y-center.y,x-center.x)
    angles.push(angle-.0001, angle, angle+.0001)
  }
  ctx.beginPath()
  for (const angle of angles.sort((a,b)=>a-b)) {
    const dx = Math.cos(angle)*reach, dy = Math.sin(angle)*reach
    const tip = {x:center.x+dx,y:center.y+dy}
    let fraction = 1
    for (const wall of nearby) fraction = Math.min(fraction,segmentRect(center,tip,wall))
    ctx.lineTo(center.x+dx*fraction,center.y+dy*fraction)
  }
  ctx.closePath()
  ctx.clip()
}

function featherBlade(ctx: CanvasRenderingContext2D, radius: number, angle: number, broad: boolean, gold: boolean) {
  ctx.save()
  ctx.rotate(angle)
  ctx.scale(radius,radius)
  const ink = ctx.createLinearGradient(-1,-.6,1,0)
  ink.addColorStop(0,gold?'#efa26034':'#66c8cb22')
  ink.addColorStop(.58,gold?'#edb97acc':'#87e5d5ce')
  ink.addColorStop(1,gold?'#fff6cb':'#eaffec')
  ctx.fillStyle = ink
  ctx.beginPath()
  ctx.arc(0,0,1,-2.52,0)
  ctx.quadraticCurveTo(.81,-.25,.59,broad?-.45:-.58)
  ctx.lineTo(.68,-.39)
  ctx.quadraticCurveTo(.06,broad?-.75:-.91,-.46,-.73)
  ctx.quadraticCurveTo(-.66,-.7,Math.cos(-2.52),Math.sin(-2.52))
  ctx.fill()
  ctx.beginPath()
  ctx.arc(0,0,.977,-1.25,-.05)
  ctx.lineWidth=.032
  ctx.strokeStyle=gold?'#fff5bc':'#ecfff5'
  ctx.stroke()
  ctx.restore()
}

export function paintBellSweep(ctx: CanvasRenderingContext2D, sweep: NonNullable<Battle['bellSweep']>,
    walls: readonly Rect[], bounds: Rect, reduced: boolean) {
  const {from,to,form,angle,age} = sweep
  const radius = form.radius, travel = distance(from,to), full = form.kind === 'super'
  ctx.save()
  ctx.beginPath()
  ctx.rect(bounds.x,bounds.y,bounds.w,bounds.h)
  ctx.clip()
  clipCover(ctx,to,(radius+travel+2)*1.04,walls)
  ctx.translate(to.x,to.y)
  ctx.rotate(travel ? Math.atan2(to.y-from.y,to.x-from.x) : angle)
  // The same two centers and radius as the damage sweep form this capsule.
  ctx.beginPath()
  ctx.arc(0,0,radius,-Math.PI/2,Math.PI/2)
  ctx.arc(-travel,0,radius,Math.PI/2,Math.PI*1.5)
  ctx.closePath()
  ctx.clip()
  const wash=ctx.createLinearGradient(-travel-radius,0,radius,0)
  wash.addColorStop(0,full?'#becbc62e':'#8bdfd524')
  wash.addColorStop(.55,'#91dbce0a')
  wash.addColorStop(1,full?'#ffe4934f':'#c4f9e734')
  ctx.fillStyle=wash
  ctx.fill()
  const turn = (reduced ? .65 : 1) * age * (full ? .67 : .54)
  ctx.save()
  ctx.translate(-travel,0)
  featherBlade(ctx,radius,turn+Math.PI,false,false)
  ctx.restore()
  featherBlade(ctx,radius,turn,true,full)
  featherBlade(ctx,radius,turn+Math.PI,true,false)
  if (full) {
    featherBlade(ctx,radius*.78,-turn+.8,false,true)
    for (let i=0;i<3;i++) {
      const a=turn+i*2*Math.PI/3, x=Math.cos(a)*radius*.88, y=Math.sin(a)*radius*.88
      ctx.beginPath()
      ctx.moveTo(x,y-3.5); ctx.lineTo(x+1.4,y); ctx.lineTo(x,y+3.5); ctx.lineTo(x-1.4,y)
      ctx.fillStyle='#fff3bf'
      ctx.fill()
    }
  }
  ctx.restore()
}
