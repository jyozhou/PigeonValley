import { callPosition, shardTips, type FieldCall } from './field-calls.ts'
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
  }else if(call.kind==='pod') {
    for(const d of call.decks) {
      path(ctx,'#f9d18773',[d.x,d.y-1,d.x+d.w,d.y-1],false,2)
      if(live)for(let x=d.x+2;x<d.x+d.w;x+=9) {
        const age=tick-call.release-Math.abs(x-call.anchor.x)/4
        if(age<0)continue
        const h=Math.min(22,4+age*5)
        path(ctx,'#e2ac57',[x,d.y,x+2,d.y-h*.58,x-2,d.y-h],false,2)
        path(ctx,'#f9d98c',[x+2,d.y-h*.44,x+7,d.y-h*.87,x+3,d.y-h*.83],true)
      }
    }
    if(!live) {
      path(ctx,'#826644',[p.x-8,p.y,p.x-3,p.y-6,p.x+3,p.y-7,p.x+7,p.y-2,p.x+6,p.y+5,p.x-3,p.y+6],true)
      path(ctx,'#f8d786',[p.x-5,p.y+1,p.x+2,p.y-6,p.x-1,p.y+3],true)
      path(ctx,'#abd292',[p.x+2,p.y-6,p.x+3,p.y-12,p.x+8,p.y-14],false,2)
    }
  } else if(call.kind==='shard') {
    if(tick<call.impact) {
      if(!live) {
        ctx.setLineDash([4,8]);path(ctx,'#b8f0ff90',[call.top.x,call.top.y,call.anchor.x,call.anchor.y]);ctx.setLineDash([])
        path(ctx,'#c2e8eea0',[call.anchor.x-7,call.anchor.y-1,call.anchor.x,call.anchor.y+4,call.anchor.x+7,call.anchor.y-1])
      }
      path(ctx,'#809cb7',[p.x-6,p.y-6,p.x+1,p.y-10,p.x+6,p.y-4,p.x+1,p.y+9],true)
      path(ctx,'#dafaff',[p.x-4,p.y-5,p.x+1,p.y-8,p.x+1,p.y+9],true)
    }
    for(const tip of shardTips(call,tick)) {
      const side=Math.sign(tip.x-call.anchor.x)||1
      path(ctx,'#c6f1f8',[tip.x-side*9,tip.y+3,tip.x-side*4,tip.y-5,tip.x+side*5,tip.y+3],true)
      path(ctx,'#7193ba',[tip.x-side*8,tip.y+3,tip.x-side*3,tip.y-1,tip.x+side*3,tip.y+3],true)
    }
  } else if(call.kind==='letter') {
    const to=call.destination
    if(!live) {
      ctx.setLineDash([4,9]);path(ctx,'#d8f2d9a0',[p.x,p.y,to.x,to.y]);ctx.setLineDash([])
    }
    ctx.fillStyle='#356769';ctx.fillRect(to.x-6,to.y-4,12,8)
    path(ctx,'#c8e1bd',[to.x-6,to.y-4,to.x,to.y+1,to.x+6,to.y-4,to.x+6,to.y+4,to.x-6,to.y+4,to.x-6,to.y-4])
  } else if(call.kind==='spring') {
    const radius=live ? 10+(tick-call.release)*4 : 18+(tick-call.start)*.11
    ctx.strokeStyle=live?'#fff0b9':'#f4c17d';ctx.lineWidth=live?2.6:1.8
    for(let i=0;i<3;i++) {
      const a=Math.PI*2*i/3+(live?0:tick*.035)
      const arc=live ? 1.8 : call.absorbed ? .9 : 1.55
      ctx.beginPath();ctx.arc(p.x,p.y,radius,a,a+arc);ctx.stroke()
    }
  }
  ctx.restore()
}
