import { callPosition, type FieldCall } from './field-calls.ts'
import {coalsUnderfoot} from './rookery-calls.ts'

type Ctx = CanvasRenderingContext2D
function path(ctx:Ctx,color:string,points:number[],fill=false,width=1.5) {
  ctx.beginPath();ctx.moveTo(points[0],points[1])
  for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
  if(fill){ctx.closePath();ctx.fillStyle=color;ctx.fill()}
  else{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
}
export function paintFieldCall(ctx:Ctx,call:FieldCall,tick:number) {
  const live=tick>=call.release, p=callPosition(call,tick)
  ctx.save()
  if(call.kind==='spool'){
    const from=call.origin
    const sag=live?1:6
    ctx.beginPath();ctx.moveTo(from.x,from.y+2)
    ctx.quadraticCurveTo((from.x+p.x)/2,(from.y+p.y)/2+sag,p.x,p.y)
    ctx.strokeStyle=live?'#e4ab8c':'#c8826d';ctx.lineWidth=1.4;ctx.stroke()
    if(live){
      path(ctx,'#ffce7f',[p.x-6,p.y+3,p.x-4,p.y-4,p.x,p.y-7,p.x+4,p.y-4,p.x+6,p.y+3],true)
      ctx.fillStyle='#fff4cf';ctx.fillRect(p.x-1,p.y+4,3,3)
    }else{
      path(ctx,'#eed7a3',[p.x-9,p.y-2,p.x,p.y-8,p.x+8,p.y-1,p.x+1,p.y+8],true)
      path(ctx,'#a3bd9e',[p.x,p.y-7,p.x+8,p.y-1,p.x+1,p.y+8],true)
      path(ctx,'#e7a581',[p.x+1,p.y+7,p.x+2,p.y+11,p.x+6,p.y+13])
    }
  }else if(call.kind==='cinders'){
    const side=Math.sign(call.destination.x-call.dock.x)
    if(tick<call.settle){
      for(let x=call.dock.x;side*(call.destination.x-x)>0;x+=side*16){
        const y=call.floor-2
        path(ctx,'#ffc5999e',[x-3*side,y-2,x,y,x+3*side,y-2],false,1.4)
      }
    }
    for(const [i,c] of coalsUnderfoot(call,tick).entries()){
      const flicker=(tick+i*4)%10<5?2:0
      path(ctx,'#a84a4c',[c.x-7,c.y+3,c.x-4,c.y-2,c.x-2,c.y-7-flicker,c.x+2,c.y-2,c.x+5,c.y-4,c.x+7,c.y+3],true)
      path(ctx,'#ffcb80',[c.x-4,c.y+2,c.x-1,c.y-3-flicker,c.x+2,c.y+2],true)
    }
  }else if(call.kind==='porcelain'){
    const age=tick-call.release,ghost=call.origin
    if(age>=0){
      ctx.save();ctx.translate(ghost.x,ghost.y)
      const facing=call.destination.x>ghost.x?-1:1
      ctx.scale(facing,1)
      ctx.globalAlpha=Math.min(.82,.25+Math.max(0,age)/40)
      if(tick<call.impact){
        path(ctx,'#b9dee3',[-12,1,-16,-3,-7,-1,-3,-4,2,-5,4,-10,8,-12,11,-10,11,-7,16,-6,10,-4,6,2,1,5,-6,4],true)
        path(ctx,'#76abbd',[-10,0,-4,-1,4,-4,1,0,-2,2],true)
        path(ctx,'#c6e8eb',[-2,4,-1,9,-4,10,0,10,1,5])
      }
      const spread=tick<call.impact?15+(tick%20)/4:9+(tick-call.impact)*2.9
      ctx.strokeStyle=tick<call.impact?'#b2e6e5':'#efffea';ctx.lineWidth=1.5
      ctx.beginPath()
      if(tick<call.impact)ctx.ellipse(0,10,spread,2.5,0,0,Math.PI*2)
      else ctx.arc(0,0,spread,0,Math.PI*2)
      ctx.stroke();ctx.restore()
    }
  }
  ctx.restore()
}
