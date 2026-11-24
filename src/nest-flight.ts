import {distance,inside,pad,segmentRect,type Point,type Rect} from './math.ts'
import type {Room} from './content.ts'
import type {Offer} from './save.ts'
import type {EffectSound} from './sound-cues.ts'

interface Fledgling {
  bird:'sparrow'|'tern'|'starling'
  name:string
  story:string
  call:EffectSound
  prize:Offer
}
export const nestFlights:Readonly<Partial<Record<string,Fledgling>>>={
  perch:{bird:'sparrow',name:'系红线的麻雀',story:'半截断鸢挂在石沿，小麻雀还在等风停。',
    call:'chick-sparrow',prize:{slot:'accessory',id:'last-arrow-clasp',affixes:['stock']}},
  'tallow-cove':{bird:'tern',name:'错过船的燕鸥',story:'渔人收了船，披黄旗的燕鸥却在冰岸睡过了头。',
    call:'chick-tern',prize:{slot:'tap',id:'bottle-reed',affixes:['distance']}},
  'falling-calendar':{bird:'starling',name:'第一次送信的椋鸟',story:'信封上画的是北方。小椋鸟还没有飞过这条邮路。',
    call:'chick-starling',prize:{slot:'charge',id:'home-viol',affixes:['haste']}},
}
export const nestGift='fledgling-letter'
export const callNest='靠近雏鸟，原地蓄到一级再松手；带它回风门。'
export type NestState='following'|'home'
export interface NestFlight {
  species:Fledgling
  perch:Point
  gate:Point
  bird:Point
  path:Point[]
  facing:number
}

export function placeNest(room:Room,walls:readonly Rect[],facilities:readonly Point[],gate:Point):NestFlight|undefined{
  const species=nestFlights[room.id],bounds=room.bounds
  if(!species||!bounds)return
  let perch:Point|undefined,best=-Infinity
  const floor={x:bounds.x,y:bounds.y+bounds.h,w:bounds.w,h:1}
  for(const deck of [...room.platforms,floor,...(room.attachedPlatforms??[])]){
    for(const pos of [.5,.27,.73]){
      const p={x:Math.round(deck.x+deck.w*pos),y:deck.y-13}
      if(!inside(p,pad(bounds,-12))||walls.some(w=>inside(p,pad(w,10))))continue
      const space=Math.min(...facilities.map(f=>distance(p,f)))
      const span=distance(p,gate)
      if(space<63||span<114)continue
      const score=Math.min(span,277)-Math.abs(span-305)*.32+Math.min(space,150)*.12+Math.min(deck.w,120)*.1
      if(score>best){best=score;perch=p}
    }
  }
  if(perch)return {species,perch,gate:{...gate},bird:{...perch},path:[],facing:1}
}
const delayFrames=13
function near(a:Point,b:Point,radius:number,walls:readonly Rect[]){
  return distance(a,b)<=radius && walls.every(w=>segmentRect(a,b,pad(w,1))===Infinity)
}
/** Follow the path that the player actually flew, including turns around platforms. */
export function flyWithNest(nest:NestFlight,state:NestState|undefined,body:Point,calling:boolean,walls:readonly Rect[]):NestState|undefined{
  if(state==='home')return state
  if(!state){
    if(!calling||!near(body,nest.perch,46,walls))return
    for(let i=1;i<=delayFrames;i++)nest.path.push({x:nest.perch.x+(body.x-nest.perch.x)*i/delayFrames,
      y:nest.perch.y+(body.y-nest.perch.y)*i/delayFrames})
    return 'following'
  }
  if(!nest.path.length){
    nest.bird={...body}
    for(let i=0;i<delayFrames;i++)nest.path.push({...body})
  }
  nest.path.push({x:body.x,y:body.y})
  const next=nest.path.shift()!
  if(Math.abs(next.x-nest.bird.x)>.35)nest.facing=Math.sign(next.x-nest.bird.x)
  nest.bird=next
  return near(nest.bird,nest.gate,41,walls)&&near(body,nest.gate,52,walls)?'home':state
}
