import {angleTo,clamp,distance,type Point,type Rect} from './math.ts'
import type {NorthboundLetter} from './northbound-letter.ts'

function envelope(ctx:CanvasRenderingContext2D,x:number,y:number) {
  x=Math.round(x);y=Math.round(y)
  ctx.fillStyle='#bda57f';ctx.fillRect(x-8,y-4,16,10)
  ctx.fillStyle='#fff3ce';ctx.fillRect(x-8,y-5,16,9)
  ctx.strokeStyle='#9c8571';ctx.lineWidth=1.3;ctx.beginPath()
  ctx.moveTo(x-7,y-4);ctx.lineTo(x,y+1);ctx.lineTo(x+7,y-4);ctx.stroke()
  ctx.fillStyle='#b96549';ctx.fillRect(x-1,y-1,3,3)
}

export function paintNorthboundLetter(ctx:CanvasRenderingContext2D,letter:NorthboundLetter,body:Point,
    view:Rect,tick:number,reduced:boolean,sheet?:CanvasImageSource) {
  const {state,from,to,changed}=letter
  if(state==='delivered' && tick-changed>75)return
  ctx.save()
  const lift=reduced?0:Math.sin(tick*.09)*2
  const place=state==='offered'?from:to
  if(state==='offered'){
    if(sheet){
      const cel=reduced?2:tick%19<10?2:1
      ctx.imageSmoothingEnabled=false
      ctx.drawImage(sheet,cel*48,0,48,48,Math.round(from.x)-17,Math.round(from.y+lift)-30,34,34)
    }
    envelope(ctx,from.x+6,from.y+lift+1)
  }else if(state==='carried'){
    envelope(ctx,body.x-17,body.y+8+lift)
  }else{
    ctx.globalAlpha=Math.min(1,(75-tick+changed)/25)
    envelope(ctx,to.x,to.y-14-(reduced?0:(tick-changed)*.28))
  }
  const guide={x:clamp(place.x,view.x+32,view.x+view.w-32),y:clamp(place.y-49,view.y+143,view.y+view.h-111)}
  const label=state==='offered'?'接过回信':state==='carried'?'送到白灯':'回信已到'
  ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle='#203341e6';ctx.fillRect(guide.x-32,guide.y-9,64,19)
  ctx.fillStyle='#eaf4cb';ctx.fillText(label,guide.x,guide.y+1)
  if(state!=='delivered' && distance(guide,place)>75){
    const heading=angleTo(guide,place)
    ctx.translate(guide.x+Math.cos(heading)*37,guide.y+Math.sin(heading)*16);ctx.rotate(heading)
    ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(-4,-4);ctx.lineTo(-2,0);ctx.lineTo(-4,4);ctx.fill()
  }
  ctx.restore()
}
