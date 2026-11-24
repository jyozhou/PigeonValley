import { surfaceRun, type ResonantDeck } from './encounter-motion.ts'
import type { HabitatDevice } from './habitat-devices.ts'
import { rookeryCall,rookeryPosition,type RookeryCall } from './rookery-calls.ts'
import { clamp, distance, inside, pad, segmentRect, type Point, type Rect } from './math.ts'

export const fieldSpecies = {
  'spool-shrike':{kind:'spool',name:'牵鸢伯劳',color:'#a0d6b3',hint:'纸鸢停住时可以击落，回收时的铃坠只沿红线飞行。'},
  'ember-redstart':{kind:'cinders',name:'衔炭红尾鸲',color:'#f2a276',hint:'它跑过的炉架会留下炭火。跃过脚印，或用蓄射熄灭炭筐。'},
  'china-sandpiper':{kind:'porcelain',name:'青花矶鹬',color:'#a4e1e5',hint:'白鹬会移步，留在原地的水影可以打碎。水影碎开时，真身短暂露出破绽。'},
  'basket-sower': { kind:'pod', name:'采穗织雀', color:'#f5cd78', hint:'金穗落地后会顺着台面开花。点破花苞，或在花开时跃起。' },
  'shear-gull': { kind:'shard', name:'剪冰鸥', color:'#b0edff', hint:'冰锥先直落，再沿两侧滑出。提前击碎冰锥，或换到另一层。' },
  'brass-luthier': { kind:'spring', name:'拨簧铜雀', color:'#ffc68c', hint:'发条合拢时挡下一发速射，蓄射能震开发条，波及附近敌人。' },
  'lantern-swift': { kind:'letter', name:'衔灯雨燕', color:'#b0efde', hint:'信封标出雨燕的飞行终点。飞出邮路，用羽邮灯转送的音弹截住它。' },
} as const
export type FieldSpecies = keyof typeof fieldSpecies
export type CallKind = typeof fieldSpecies[FieldSpecies]['kind']
export const fieldSpeciesFor = (id:string) => Object.prototype.hasOwnProperty.call(fieldSpecies,id) ? fieldSpecies[id as FieldSpecies] : undefined

export const flywayFlocks: Readonly<Partial<Record<string,FieldSpecies>>> = {
  'reed-estuary':'basket-sower','honey-gallery':'basket-sower','pollen-library':'basket-sower','wasp-borough':'basket-sower',
  'whale-road':'shear-gull','needle-well':'shear-gull','floe-field':'shear-gull','seal-archive':'shear-gull',
  'spring-lane':'brass-luthier','escrow-hall':'brass-luthier','brass-vespers':'brass-luthier','orphan-minute':'brass-luthier',
  'letter-cloud':'lantern-swift','polar-mail':'lantern-swift','pilgrim-pier':'lantern-swift','falling-calendar':'lantern-swift',
}

interface BaseCall { start:number; release:number; end:number; origin:Point }
type GroundCall = BaseCall & {kind:'pod'|'shard'; anchor:Point; top:Point; decks:ResonantDeck[]; impact:number}
type SpringCall = BaseCall & {kind:'spring'; absorbed:boolean}
type MailCall = BaseCall & {kind:'letter'; destination:Point}
export type FieldCall = GroundCall | SpringCall | MailCall | RookeryCall

export function beginCall(kind:CallKind,tick:number,from:Point,player:Point,bounds:Rect,walls:readonly Rect[],
    radius:number,device?:HabitatDevice): FieldCall | undefined {
  const origin={x:from.x,y:from.y}
  if(kind==='spool'||kind==='cinders'||kind==='porcelain')return rookeryCall(kind,tick,from,player,bounds,walls,radius)
  if(kind==='spring')return {kind,start:tick,release:tick+51,end:tick+69,origin,absorbed:false}
  if(kind==='letter') {
    const options:Point[]=device?.kind==='post' ? [device.first,device.second] : []
    for(const side of [1,-1])options.push({x:clamp(player.x+side*38,bounds.x+radius,bounds.x+bounds.w-radius),
      y:clamp(player.y+side*18,bounds.y+radius,bounds.y+bounds.h-radius)})
    const canFly=(end:Point)=>distance(from,end)>=50 && distance(from,end)<=270 && inside(end,pad(bounds,-radius)) &&
      walls.every(w=>segmentRect(from,end,pad(w,radius))===Infinity)
    const destination=options.filter(canFly).sort((a,b)=>distance(a,player)-distance(b,player))[0]
    if(!destination)return
    const release=tick+45
    return {kind,start:tick,release,end:release+Math.ceil(distance(from,destination)/5),origin,destination}
  }
  const floor={x:bounds.x,y:bounds.y+bounds.h,w:bounds.w,h:1}
  const surfaces=[...walls,floor]
  const range=kind==='pod'?104:72
  const aimed=clamp(player.x,from.x-range,from.x+range)
  for (const x of [aimed,from.x]) {
    const top={x,y:from.y}
    if(walls.some(w=>segmentRect(from,top,pad(w,5))<1))continue
    const shelf=surfaces.filter(w=>x>=w.x && x<=w.x+w.w && w.y>top.y+18).sort((a,b)=>a.y-b.y)[0]
    if(!shelf)continue
    const anchor={x,y:shelf.y-7}
    if(walls.some(w=>segmentRect(top,anchor,pad(w,4))<1))continue
    if(kind==='pod' && walls.some(w=>segmentRect(from,anchor,pad(w,4))<1))continue
    const decks=surfaceRun(shelf,x,kind==='pod'?71:104,surfaces,bounds,0)
    if(!decks.length)continue
    const release=tick+(kind==='pod'?68:45)
    const impact=kind==='pod'?release:release+Math.ceil(Math.sqrt((anchor.y-top.y)/.15))
    return {kind,start:tick,release,impact,end:impact+(kind==='pod'?24:38),origin,top,anchor,decks}
  }
}

function between(from:Point,to:Point,t:number) {
  t=clamp(t,0,1)
  return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t}
}
export function callPosition(call:FieldCall,tick:number):Point {
  if(call.kind==='spool'||call.kind==='cinders'||call.kind==='porcelain')return rookeryPosition(call,tick)
  if(call.kind==='spring')return call.origin
  if(call.kind==='letter')return between(call.origin,call.destination,(tick-call.release)/(call.end-call.release))
  if(call.kind==='pod')return between(call.origin,call.anchor,(tick-call.start)/20)
  return {x:call.top.x,y:Math.min(call.anchor.y,call.top.y+.15*Math.max(0,tick-call.release)**2)}
}
export function shardTips(call:GroundCall,tick:number) {
  if(tick<call.impact || tick>=call.end)return []
  const drift=(tick-call.impact)*3.1
  const tips:Point[]=[]
  for(const x of [call.anchor.x-drift,call.anchor.x+drift]){
    const deck=call.decks.find(d=>x>=d.x && x<=d.x+d.w)
    if(deck)tips.push({x,y:deck.y-7})
  }
  return tips
}
export function breakableCall(call:FieldCall,tick:number) {
  if(call.kind==='spool' && tick>=call.start+12 && tick<call.release)return callPosition(call,tick)
  if(call.kind==='porcelain' && tick>=call.release+7 && tick<call.impact)return call.origin
  if(call.kind==='pod' && tick>=call.start+13 && tick<call.release ||
    call.kind==='shard' && tick<call.impact)return callPosition(call,tick)
}
