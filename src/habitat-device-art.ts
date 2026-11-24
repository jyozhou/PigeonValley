import { curtainClosed, curtainPhase, iceArmed, iceImpact, icePosition, iceRest, iceWarning, type HabitatDevice } from './habitat-devices.ts'
import { clamp, type Point } from './math.ts'

type Context = CanvasRenderingContext2D
function polygon(ctx: Context, color: string, ...xy: number[]) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(xy[0], xy[1])
  for (let i = 2; i < xy.length; i += 2) ctx.lineTo(xy[i], xy[i + 1])
  ctx.closePath()
  ctx.fill()
}
function stem(ctx: Context, color: string, width: number, ...xy: number[]) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(xy[0], xy[1])
  for (let i = 2; i < xy.length; i += 2) ctx.lineTo(xy[i], xy[i + 1])
  ctx.stroke()
}
function post(ctx: Context, lamp: Point, side: number, active: boolean) {
  ctx.save()
  ctx.translate(lamp.x, lamp.y)
  ctx.scale(side, 1)
  stem(ctx, '#687787', 3, -4, 38, -4, 15, 0, 11)
  polygon(ctx, '#5d577a', -14, 36, 8, 36, 12, 40, -17, 40)
  polygon(ctx, '#807d9a', -8, 31, 3, 31, 7, 36, -11, 36)
  polygon(ctx, '#515477', -14,-9, -3,-15, 7,-11, 14,-3, 11,6, 2,11, -7,9, -13,2)
  stem(ctx, '#aca3bc', 1.4, -11,-9, -3,-13, 7,-9, 12,-2)
  polygon(ctx, active ? '#f7fff0' : '#a7e2d9', -10,1, -4,-1, -7,-7, 0,-3, 4,-6, 7,-5, 10,-3, 6,-2, 3,2, -2,4, -8,7, -5,3)
  stem(ctx, '#e9dec0', 1.5, -7,11, 1,14, 9,9)
  ctx.restore()
}

export function paintDevice(ctx: Context, device: HabitatDevice, tick: number, reduced: boolean) {
  ctx.save()
  if (device.kind === 'reed') {
    const { x, y, halfWidth: w } = device
    const rebound = clamp(1 - (tick - device.lastBounce) / 30, 0, 1)
    const curl = reduced ? 0 : 4 * rebound * Math.sin((tick - device.lastBounce) * .3)
    polygon(ctx, '#4f705a', x-w-3,y+1, x-w*.45,y+9, x+2,y+8, x+w*.64,y+5, x+w+3,y)
    polygon(ctx, '#94b660', x-w,y, x-w*.57,y-3, x-w*.19,y-1, x+w*.35,y-2, x+w,y, x+w*.4,y+3, x-w*.5,y+3)
    stem(ctx, '#efe5a2', 1.8, x-w+3,y, x,y, x+w-2,y)
    for (const side of [-1,1]) {
      stem(ctx,'#baac67',1.7,x+side*w*.74,y+2,x+side*(w+4),y-6,x+side*(w+8),y-16+curl)
      polygon(ctx,'#eac576',x+side*(w+8),y-9+curl,x+side*(w+5),y-15+curl,x+side*(w+9),y-22+curl,x+side*(w+11),y-16+curl)
    }
    if (rebound) for (let i = 0; i < 5; i++) {
      const lift = (1 - rebound) * (14 + i % 3 * 8)
      ctx.fillStyle = '#f5daa1'
      ctx.fillRect(x + (i-2)*8, y-5-lift, 2, 3)
    }
  } else if (device.kind === 'ice') {
    const { x, y, floor } = device
    const age = tick - device.struck
    const ready = iceArmed(device, tick), warning = age < iceWarning && !ready
    const impact = iceImpact(device)
    ctx.fillStyle = '#69879e'
    ctx.fillRect(x - 10,y - 18,20,4)
    stem(ctx,'#acc6d6',1.5,x-7,y-14,x-3,y-8,x+5,y-14)
    if (warning || age >= iceWarning && tick < impact) {
      const blink = warning && age%11 < 5
      for (let dy = 8; dy < floor - y - 8; dy += 17) {
        ctx.fillStyle = blink ? '#fae3a5b5' : '#afebf175'
        ctx.fillRect(x - 1, y+dy, 2, 5)
      }
      stem(ctx, '#e4eacb', 2, x-14,floor-2,x-4,floor-2,x,floor-6,x+4,floor-2,x+14,floor-2)
    }
    const grow = ready || tick <= impact ? 1 : clamp((tick-impact-iceRest+34)/34,0,1)
    if (grow > 0) {
      const p = ready || tick > impact ? device : icePosition(device,tick)
      ctx.translate(p.x + (warning && !reduced ? 1.3*Math.sin(age*1.6) : 0),p.y)
      ctx.scale(grow,grow)
      polygon(ctx,'#658ba8',-8,-7, 2,-11, 9,-5, 5,7, 0,15, -4,5)
      polygon(ctx,warning && age%11<5 ? '#fff1be' : '#c0e9f3',-8,-7, 2,-11, 1,4, 0,15, -4,5)
      stem(ctx,'#f2ffff',1.4,-6,-5,-2,-7,-2,2)
    }
  } else if (device.kind === 'curtain') {
    const { x, y, w, h } = device
    const phase = curtainPhase(device,tick), closed = curtainClosed(device,tick)
    const warning = phase >= 177 || (phase >= 88 && phase < 111)
    const light = warning && phase%12 < 6 ? '#fff1bd' : closed ? '#dfb478' : '#8f817e'
    polygon(ctx,'#84694e',x-12,y-5,x+w+12,y-5,x+w+7,y+3,x-7,y+3)
    stem(ctx,'#e3c58e',1.6,x-10,y-3,x+w+10,y-3)
    if (closed) {
      ctx.fillStyle='#d4a26730'
      ctx.fillRect(x,y,w,h)
      for (const dx of [1,5,9]) stem(ctx,dx===5?light:'#ae916f',dx===5?1.8:1,x+dx,y,x+dx,y+h)
      for(let dy=9;dy<h-3;dy+=17){
        polygon(ctx,light,x-1,y+dy,x+w/2,y+dy+4,x+w+1,y+dy,x+w/2,y+dy+7)
      }
      stem(ctx,'#cfab75',2,x-2,y+h,x+w+2,y+h)
    } else {
      for (const dx of [0,5,10]) stem(ctx,light,1.5,x+dx,y,x+dx,y+8+dx%4)
      if (warning) for(let dy=20;dy<h;dy+=18){ctx.fillStyle=light;ctx.fillRect(x+w/2,y+dy,2,3)}
    }
  } else {
    const active = tick - device.lastPass < 13
    if (active) {
      ctx.globalAlpha = reduced ? .22 : .4 * (1 - (tick - device.lastPass) / 13)
      const a = device.first, b = device.second
      ctx.setLineDash([3,9])
      stem(ctx,'#c3f3de',1.3,a.x,a.y,b.x,b.y)
      ctx.setLineDash([])
      ctx.globalAlpha = 1
    }
    post(ctx,device.first, device.first.x < device.second.x ? 1 : -1,active)
    post(ctx,device.second,device.first.x < device.second.x ? -1 : 1,active)
  }
  ctx.restore()
}
