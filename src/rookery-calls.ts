import { clamp, distance, inside, pad, segmentRect, type Point, type Rect } from './math.ts'

interface Flight {
  start:number
  release:number
  end:number
  origin:Point
}
export type RookeryCall =
  | Flight & {kind:'spool'; kite:Point}
  | Flight & {kind:'cinders'; dock:Point; destination:Point; settle:number; floor:number}
  | Flight & {kind:'porcelain'; destination:Point; impact:number}

export const earlyFlocks:Readonly<Partial<Record<string,string>>>={
  'side-bells':'spool-shrike','wing-curtain':'spool-shrike',bridge:'spool-shrike',
  'cool-flue':'ember-redstart','ember-bridge':'ember-redstart',kiln:'ember-redstart',
  'moon-arcade':'china-sandpiper','feather-lock':'china-sandpiper',
}

function travel(a:Point,b:Point,fraction:number):Point{
  const f=clamp(fraction,0,1)
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}
}
export function rookeryCall(kind:RookeryCall['kind'],start:number,from:Point,player:Point,bounds:Rect,walls:readonly Rect[],radius:number):RookeryCall|undefined{
  const origin={x:from.x,y:from.y},room=pad(bounds,-radius)
  const clear=(a:Point,b:Point,r:number)=>inside(b,room)&&walls.every(w=>segmentRect(a,b,pad(w,r))===Infinity)
  const side=player.x>=from.x?1:-1
  if(kind==='spool'){
    const heading=Math.atan2(player.y-from.y,player.x-from.x)
    const length=clamp(distance(player,from)+45,88,214)
    const end={x:clamp(from.x+Math.cos(heading)*length,room.x,room.x+room.w),y:clamp(from.y+Math.sin(heading)*length,room.y,room.y+room.h)}
    const reach=distance(from,end)
    const fraction=Math.min(1,...walls.map(w=>segmentRect(from,end,pad(w,8))))
    const kite=travel(from,end,fraction<1?fraction-2/Math.max(1,reach):1)
    if(distance(from,kite)<57)return
    const release=start+54
    return {kind,start,release,end:release+Math.ceil(distance(kite,from)/4.2),origin,kite}
  }
  if(kind==='porcelain'){
    for(const dx of [-side,side])for(const dy of [-28,25,0]){
      const destination={x:from.x+dx*70,y:from.y+dy}
      if(!clear(from,destination,radius))continue
      const release=start+13,impact=release+65
      return {kind,start,release,impact,end:impact+14,origin,destination}
    }
    return
  }
  const floor={x:bounds.x,w:bounds.w,y:bounds.y+bounds.h,h:1}
  // A redstart can land and run only on a continuous shelf with room for its body above it.
  const shelves=[...walls,floor].filter(w=>w.w>=64&&w.y>from.y+radius&&w.y<from.y+245)
  const paths:{dock:Point;destination:Point;floor:number;score:number}[]=[]
  for(const shelf of shelves){
    const left=shelf.x+radius+2,right=shelf.x+shelf.w-radius-2
    for(const facing of [side,-side]){
      const x=clamp(from.x,left+(facing<0?38:0),right-(facing>0?38:0))
      const dock={x,y:shelf.y-radius-1}
      const destination={x:clamp(x+facing*108,left,right),y:dock.y}
      if(distance(dock,destination)<36||distance(from,dock)>250)continue
      if(!clear(from,dock,radius-.4)||!clear(dock,destination,radius-.4))continue
      paths.push({dock,destination,floor:shelf.y,score:distance(player,destination)*.5+distance(from,dock)-distance(dock,destination)*.3})
    }
  }
  const choice=paths.sort((a,b)=>a.score-b.score)[0]
  if(!choice)return
  const {dock,destination,floor:y}=choice
  const release=start+45,settle=release+Math.max(12,Math.ceil(distance(from,dock)/4.8))
  return {kind,start,release,settle,end:settle+Math.ceil(distance(dock,destination)/2.3)+28,origin,dock,destination,floor:y}
}
export function rookeryPosition(call:RookeryCall,tick:number):Point{
  if(call.kind==='spool'){
    if(tick<=call.release)return travel(call.origin,call.kite,(tick-call.start)/18)
    return travel(call.kite,call.origin,(tick-call.release)/(call.end-call.release))
  }
  if(call.kind==='porcelain')return travel(call.origin,call.destination,(tick-call.release)/22)
  if(tick<call.settle)return travel(call.origin,call.dock,(tick-call.release)/(call.settle-call.release))
  return travel(call.dock,call.destination,(tick-call.settle)/(call.end-28-call.settle))
}
export function coalsUnderfoot(call:Extract<RookeryCall,{kind:'cinders'}>,tick:number){
  if(tick<call.settle||tick>=call.end)return []
  const steps:Point[]=[]
  const finished=call.end-28
  for(let beat=call.settle;beat<=Math.min(tick,finished);beat+=6){
    if(tick-beat>=29)continue
    steps.push({x:rookeryPosition(call,beat).x,y:call.floor-4})
  }
  return steps
}
