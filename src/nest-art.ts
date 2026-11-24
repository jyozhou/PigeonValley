import sparrow from '../art/gallery/nest-sparrow.png'
import tern from '../art/gallery/nest-tern.png'
import starling from '../art/gallery/nest-starling.png'
import type {NestFlight,NestState} from './nest-flight.ts'
import {inside,type Point,type Rect} from './math.ts'

export const nestSheets={'nest-sparrow':sparrow,'nest-tern':tern,'nest-starling':starling}
export type NestArtId=keyof typeof nestSheets

export function paintNest(ctx:CanvasRenderingContext2D,nest:NestFlight,state:NestState|undefined,body:Point,
  tick:number,reduced:boolean,visible:Rect,sheet:CanvasImageSource|undefined){
  const home={x:nest.gate.x+1,y:nest.gate.y-26}
  if(inside(home,visible)){
    ctx.save();ctx.translate(Math.round(home.x),Math.round(home.y))
    ctx.fillStyle='#715345';ctx.fillRect(-10,3,20,3);ctx.fillRect(-7,6,14,3)
    ctx.strokeStyle='#d8b37f';ctx.lineWidth=1.6
    ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(-5,5);ctx.lineTo(4,6);ctx.lineTo(12,1)
    ctx.moveTo(-10,4);ctx.lineTo(-2,2);ctx.lineTo(8,4);ctx.moveTo(1,6);ctx.lineTo(7,1);ctx.stroke()
    ctx.restore()
  }
  const bird=state==='home'?home:nest.bird
  if(!inside(bird,visible))return
  const near=Math.hypot(nest.perch.x-body.x,nest.perch.y-body.y)<64
  const wing=state==='following'
  const phase=reduced?0:tick%113
  const cel=wing ? (reduced || tick%18<10?2:1) : phase>85 && phase<99?1:0
  const lift=state==='home'?-3:wing?(reduced?-4:-4+Math.sin(tick*.28)*1.4):0
  const direction=wing?nest.facing:body.x>=bird.x?1:-1
  ctx.save();ctx.translate(Math.round(bird.x),Math.round(bird.y+lift));ctx.scale(direction,1)
  if(sheet){
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(sheet,cel*48,0,48,48,-16,-16,32,32)
  }else{
    ctx.fillStyle=nest.species.bird==='starling'?'#af98cf':nest.species.bird==='tern'?'#ddd7d7':'#b88d72'
    ctx.fillRect(-6,-3,11,7);ctx.fillRect(1,-6,6,6);ctx.fillRect(-10,-1,6,3)
    ctx.fillStyle='#f1bd7e';ctx.fillRect(7,-4,3,2)
  }
  ctx.restore()
  if(!state && near){
    ctx.save();ctx.font='12px sans-serif';ctx.textBaseline='middle';ctx.textAlign='center'
    ctx.fillStyle='#172b39e6';ctx.fillRect(bird.x-37,bird.y-33,74,17)
    ctx.fillStyle='#fff1ca';ctx.fillText('原地蓄一声',bird.x,bird.y-24);ctx.restore()
  }
}
