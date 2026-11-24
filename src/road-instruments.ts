import {clamp,inside,pad,segmentCircle,segmentRect,type Point,type Rect} from './math.ts'
import {crossingById} from './coastal-crossings.ts'

export type RoadInstrument = 'vane'|'bellows'|'basin'
const sites:Record<string,RoadInstrument>={
  'side-bells':'vane','wing-curtain':'vane',bridge:'vane',arch:'vane',
  'cool-flue':'bellows','ember-bridge':'bellows',kiln:'bellows',furnace:'bellows',
  'moon-arcade':'basin','feather-lock':'basin',
}
export const roadInstrumentFor=(id:string):RoadInstrument|undefined=>sites[id]??crossingById.get(id)?.device
export const roadHints:Record<RoadInstrument,string>={
  vane:'击响风舌，顺着风旗的气流会把敌弹吹高。',
  bellows:'点射两次，或蓄射一次，风箱就会吹出一排炉火。',
  basin:'用蓄射唤醒潮钵，水纹里的敌弹会放慢。',
}

export interface RoadStop extends Point {
  kind:RoadInstrument
  side:number
  reach:number
  last:number
  primed:number
  touched:Set<number>
}
export const isRoadStop=(d:{kind:string}|undefined):d is RoadStop=>
  !!d && (d.kind==='vane'||d.kind==='bellows'||d.kind==='basin')

/** Find a bare shelf with enough open space for the instrument's visible working area. */
export function mountRoadStop(kind:RoadInstrument,shelves:readonly Rect[],walls:readonly Rect[],bounds:Rect):RoadStop|undefined{
  const center=bounds.x+bounds.w/2
  let best:RoadStop|undefined,bestScore=-Infinity
  for(const deck of shelves){
    if(deck.w<40)continue
    const x=deck.x+deck.w/2,y=deck.y-23
    if(!inside({x,y},pad(bounds,-18))||walls.some(w=>inside({x,y},pad(w,12))))continue
    for(const side of [1,-1]){
      const desired=kind==='vane'?133:kind==='bellows'?162:90
      let reach=clamp(side>0?bounds.x+bounds.w-x-8:x-bounds.x-8,0,desired)
      for(const offset of kind==='vane'?[-37,-23,-11,0,11]:[-11,0,11]){
        const a={x,y:y+offset},b={x:x+side*desired,y:a.y}
        for(const wall of walls)reach=Math.min(reach,segmentRect(a,b,pad(wall,2))*desired-2)
      }
      if(reach<52)continue
      const score=reach-Math.abs(x-center)*.065-Math.abs(y-bounds.y-bounds.h*.54)*.085
      if(score<=bestScore)continue
      bestScore=score
      best={kind,x,y,side,reach,last:-600,primed:-600,touched:new Set()}
    }
  }
  return best
}

export function roadActive(d:RoadStop,tick:number){
  const age=tick-d.last
  if(d.kind==='bellows')return age>=19&&age<47
  return d.kind==='vane'?age>=6&&age<92:age>=0&&age<132
}
export function roadLane(d:RoadStop):Rect {
  const top=d.kind==='vane'?37:12
  return {x:d.side>0?d.x:d.x-d.reach,y:d.y-top,w:d.reach,h:top+12}
}
export function basinRadius(d:RoadStop){return Math.min(71,d.reach*.64)}
export function tideDrag(d:RoadStop,p:Point,tick:number){
  const radius=basinRadius(d),dx=p.x-d.x-d.side*radius*.66,dy=(p.y-d.y+7)*1.22
  return roadActive(d,tick) && dx*dx+dy*dy<radius*radius ? .24 : 1
}
interface Traveling extends Point {radius:number;hostile:boolean;charged?:boolean;orbit?:unknown;lifted?:true}
export function roadContact(d:RoadStop,n:Traveling,to:Point,tick:number){
  let at=Infinity
  if(n.hostile){
    if(d.kind==='vane' && !n.lifted && roadActive(d,tick))at=segmentRect(n,to,roadLane(d))
  }else if(!n.orbit && (d.kind!=='basin' || n.charged)){
    const age=tick-d.last
    if(age>(d.kind==='basin'?171:d.kind==='vane'?123:99) && tick-d.primed>=12)
      at=segmentCircle(n,to,d,10+n.radius)
  }
  return at<Infinity?{at}:undefined
}
export function soundRoadStop(d:RoadStop,charged:boolean,tick:number){
  if(d.kind==='bellows' && !charged && tick-d.primed>147){d.primed=tick;return false}
  d.last=tick
  d.primed=-600
  d.touched.clear()
  return true
}
