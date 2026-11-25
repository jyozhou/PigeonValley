import {gearById} from './content.ts'
import {drawGearGlyph} from './gear-art.ts'
import type {Postcard} from './flight-postcard.ts'

export const cardPaper={w:320,h:448} as const
const marks={
  bell:['钟','回音钟守'],heart:['炉','星窑炉心'],'tide-court':['潮','听潮鸮'],
  'apiary-crown':['蜜','百房蜂后'],'glacier-keel':['冰','龙骨鹤'],'zero-bell':['时','报时鹭'],
  'black-hour':['影','黑刻双影'],'return-beacon':['信','信天翁'],
} as const
type Ctx=CanvasRenderingContext2D
interface CardImage {image:CanvasImageSource;width:number;height:number}
const ink='#283e43',red='#a35842',blue='#476c76',paper='#f1e4c7'
function label(ctx:Ctx,value:string,x:number,y:number,size:number,color:string,max:number,serif=false){
  ctx.fillStyle=color;ctx.font=(serif?'bold ':'')+size+(serif?'px Georgia, "Songti SC", SimSun, serif':'px sans-serif')
  ctx.fillText(value,x,y,max)
}
function line(ctx:Ctx,x:number,y:number,toX:number,toY:number,tone:string,width=1){
  ctx.strokeStyle=tone;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(toX,toY);ctx.stroke()
}
function margin(ctx:Ctx,y:number){
  for(let x=9,i=0;x<308;x+=13,i++){
    ctx.fillStyle=i%2?blue:red;ctx.beginPath();ctx.moveTo(x,y+3);ctx.lineTo(x+4,y);ctx.lineTo(x+11,y);ctx.lineTo(x+7,y+3);ctx.fill()
  }
}
function vignette(ctx:Ctx,image:CardImage|undefined,north:boolean){
  ctx.fillStyle='#75878b';ctx.fillRect(12,39,296,152)
  if(image){
    const {width,height}=image,ratio=296/152,w=Math.min(width,height*ratio),h=w/ratio
    ctx.imageSmoothingEnabled=true
    ctx.drawImage(image.image,(width-w)/2,(height-h)*(north ? 0.12 : 0.37),w,h,12,39,296,152)
  }else{
    for(const [y,color] of [[76,'#97ada3'],[118,'#687c84'],[146,'#496571']] as const){
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(12,191);ctx.lineTo(12,y+19)
      for(let i=0;i<=12;i++)ctx.lineTo(12+i*24.65,y+10*Math.sin(i*1.72+y*.1)+i%3*6)
      ctx.lineTo(308,191);ctx.fill()
    }
  }
}
function postmark(ctx:Ctx,region:string,win:boolean){
  ctx.save();ctx.translate(261,177);ctx.rotate(-.13)
  ctx.fillStyle='#f5e6cba8';ctx.beginPath();ctx.arc(0,0,25,0,2*Math.PI);ctx.fill()
  for(const r of [23,20]){
    ctx.strokeStyle=red;ctx.lineWidth=r===23?1.5:.6;ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.stroke()
  }
  ctx.textAlign='center';label(ctx,region,0,-5,8,red,34,true)
  line(ctx,-15,1,15,1,red,.55);label(ctx,win?'已抵达':'途中寄',0,8,7,red,28)
  ctx.restore()
}
export function paintPostcard(ctx:Ctx,card:Postcard,image?:CardImage){
  ctx.save();ctx.textAlign='left';ctx.textBaseline='middle'
  ctx.fillStyle=paper;ctx.fillRect(0,0,cardPaper.w,cardPaper.h)
  ctx.strokeStyle='#b7a789';ctx.lineWidth=.8;ctx.strokeRect(3.5,3.5,313,441);margin(ctx,7);margin(ctx,438)
  label(ctx,'鸽谷  ·  候鸟邮政',13,25,12,ink,148,true)
  ctx.textAlign='right';label(ctx,'航线种子  '+card.record.seed,306,26,9,blue,139);ctx.textAlign='left'
  vignette(ctx,image,card.picture==='north');postmark(ctx,card.region,card.record.result==='win')
  label(ctx,card.heading,14,217,23,ink,287,true)
  label(ctx,card.message,15,242,11,'#4c5852',287)
  line(ctx,14,258,305,258,'#bcac8d')
  label(ctx,card.last,15,275,13,ink,170,true)
  ctx.textAlign='right'
  label(ctx,card.chapter?'本章第 '+card.record.trail.length+' 房':'第 '+(card.record.depth+1)+' 房',305,276,10,blue,93)
  ctx.textAlign='left';label(ctx,'沿途收下的首领邮印',15,303,10,blue,200)
  if(card.seals.length){
    card.seals.forEach((id,i)=>{
      const x=15+36*i,tone=id==='tide-court'||id==='black-hour'?red:blue
      ctx.save();ctx.translate(x+14,331);ctx.rotate((i%3-1)*.035)
      ctx.strokeStyle=tone;ctx.lineWidth=1.2;ctx.strokeRect(-13,-13,26,26);ctx.lineWidth=.5;ctx.strokeRect(-10.5,-10.5,21,21)
      ctx.textAlign='center';label(ctx,marks[id][0],0,0,16,tone,20,true)
      label(ctx,marks[id][1],0,22,7,ink,33);ctx.restore()
    })
  }else label(ctx,'这一程，还没有收下首领的印记。',15,334,11,'#786f61',281)
  line(ctx,14,371,305,371,'#bcac8d')
  const slots=['tap','charge','accessory'] as const
  slots.forEach((slot,i)=>{
    const item=gearById(slot,card.record.loadout[slot]);if(!item)return
    const x=15+99*i
    drawGearGlyph(ctx,x+11,403,slot,item.id,item.color,22)
    label(ctx,['点射','蓄射','饰品'][i],x+26,393,8,blue,67)
    label(ctx,item.name,x+26,409,11,ink,67,true)
  })
  ctx.restore()
}
