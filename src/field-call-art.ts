import { callPosition, shardTips, type FieldCall } from './field-calls.ts'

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
  if(call.kind==='pod') {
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
