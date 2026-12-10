import { clamp, type Point } from './math.ts'
import {basinRadius,roadActive,type RoadStop} from './road-instruments.ts'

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

export function paintDevice(ctx: Context, device: RoadStop, tick: number, reduced: boolean) {
  ctx.save()
  roadOrgan(ctx,device,tick,reduced)
  ctx.restore()
}
