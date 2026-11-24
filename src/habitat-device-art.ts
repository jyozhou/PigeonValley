import { curtainClosed, curtainPhase, iceArmed, iceImpact, icePosition, iceRest, iceWarning, type HabitatDevice } from './habitat-devices.ts'
import { clamp, type Point } from './math.ts'
import {basinRadius,isRoadStop,roadActive,type RoadStop} from './road-instruments.ts'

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

function roadOrgan(ctx:Context,d:RoadStop,tick:number,reduced:boolean){
  ctx.translate(d.x,d.y)
  ctx.scale(d.side,1)
  const age=tick-d.last,playing=roadActive(d,tick),clock=reduced?0:tick
  if(d.kind==='vane'){
    if(playing){
      for(let i=0;i<8;i++){
        const u=((clock*.018+i/8)%1),x=u*d.reach,y=-4-24*u*u+(i%3-1)*5
        stem(ctx,'#c0f4d49c',1.3,x-6,y+2,x,y,x+3,y-3)
      }
    }
    polygon(ctx,'#675e55',-11,23,-5,17,5,17,12,23)
    stem(ctx,'#a58c68',3,0,19,0,-5)
    stem(ctx,'#ecdca5',1,-2,18,-2,1)
    polygon(ctx,'#587e79',1,-8,18,-11,13,-3,6,-1)
    stem(ctx,'#d8e6bf',1.3,1,-7,16,-10)
    ctx.save();ctx.rotate((playing?clock*.16:Math.sin(clock*.023)*.09)-.2)
    for(let i=0;i<3;i++){
      polygon(ctx,i===0?'#c9deac':'#93c2aa',2,-2,4,-12,10,-16,11,-8,6,-1)
      stem(ctx,'#eef1c8',1.1,3,-2,9,-13)
      ctx.rotate(Math.PI*2/3)
    }
    ctx.restore()
    polygon(ctx,'#e7be77',-3,-2,0,-4,4,-1,2,3,-2,3)
  }else if(d.kind==='bellows'){
    const hot=age>=0&&age<47,primed=tick-d.primed<=147
    if(hot){
      const warm=playing?'#f8b56f':'#e6a466'
      for(let i=0;i<9;i++){
        const u=(i+.5)/9,x=u*d.reach
        if(playing){
          const size=(1-u*.52)*(6+2*Math.sin(clock*.37+i*2.1))
          polygon(ctx,i%2?'#e88357a9':'#f5b166bc',x-7,5,x-3,0,x+2,-size,x+2,0,x+9,2,x+4,5)
        }else if(i%2===0)stem(ctx,warm,1,x-3,2,x+2,2)
      }
    }
    polygon(ctx,'#735049',-15,20,-12,14,8,14,14,22,-15,22)
    polygon(ctx,'#ae7958',-12,3,-8,-6,3,-8,11,0,7,13,-8,14)
    for(const y of [-4,0,4,8])stem(ctx,'#6e4d49',1.6,-8,y,1,y+3,7,y+1)
    polygon(ctx,'#e0b47d',7,-3,13,-3,17,-6,17,4,12,2,8,4)
    stem(ctx,'#d5ac7a',2,-13,11,-17,-3,-9,-9,3,-9)
    polygon(ctx,primed||hot?'#ffe1a4':'#b58f72',-5,-10,0,-14,5,-10,0,-6)
    if(primed)stem(ctx,'#f8d89e',1.4,-8,-15,-11,-18, -10,-20)
  }else{
    const r=basinRadius(d)
    if(playing){
      ctx.save();ctx.translate(r*.66,-7);ctx.scale(1,1/1.22)
      const strength=Math.min(1,age/9,(132-age)/18)
      ctx.globalAlpha=.73*strength
      ctx.fillStyle='#77cdbf2a';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill()
      ctx.strokeStyle='#aeddd2';ctx.lineWidth=1.1
      for(let i=0;i<3;i++){
        const a=i*2.09+clock*.008
        ctx.beginPath();ctx.arc(0,0,r-1,a,a+.62);ctx.stroke()
      }
      ctx.restore()
    }
    polygon(ctx,'#617a89',-11,22,-6,15,-4,11,4,11,7,16,12,22)
    polygon(ctx,'#769a9d',-16,-2,16,-2,11,7,3,12,-5,11,-13,5)
    polygon(ctx,'#c4d9c7',-16,-2,-9,-5,8,-5,16,-2,9,1,-8,1)
    stem(ctx,playing?'#e2ffee':'#7bbcb9',2,-11,-2,0,-3,11,-2)
    stem(ctx,'#d7c69e',1.3,-9,4,-5,7,1,8,7,5)
    stem(ctx,'#e1c698',1.4,-13,-1,-15,-13,-11,-18)
    polygon(ctx,'#a3d1c6',-13,-16,-10,-21,-6,-21,-9,-15)
  }
}

export function paintDevice(ctx: Context, device: HabitatDevice, tick: number, reduced: boolean) {
  ctx.save()
  if(isRoadStop(device)){
    roadOrgan(ctx,device,tick,reduced)
  }else if (device.kind === 'reed') {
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
