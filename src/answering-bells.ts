import {angleTo,clamp,distance,segmentCircle,type Point} from './math.ts'

export type AnswerVoice='beam'|'crossing'|'peal'
export interface BellSpec {voice:AnswerVoice;reach:number;duration:number;power:number}
export interface HangingBell extends Point {
  spec:BellSpec
  slot:'tap'|'charge'
  heading:number
  color:string
  damage:number
  expires:number
  armed:number
  clasp:boolean
}
export const emptyClasp:BellSpec={voice:'crossing',reach:57,duration:185,power:.9}
export interface Conduct {way:'forward'|'home';range:number;count:number}
export const ribbonConduct:Conduct={way:'forward',range:195,count:2}
export const bellTerms:Record<AnswerVoice,string>={beam:'顺向回击',crossing:'向人应声',peal:'近身鸣圈'}

export function hangBell(from:Point,angle:number,spec:BellSpec,wall:number){
  const reach=wall>=1?spec.reach:Math.max(0,spec.reach*wall-7)
  if(reach<16)return
  return {x:from.x+Math.cos(angle)*reach,y:from.y+Math.sin(angle)*reach}
}
export function caughtByBell<T extends HangingBell>(bells:readonly T[],a:Point,b:Point,radius:number,tick:number,barrier:number){
  let at=barrier,found:T|undefined
  for(const bell of bells){
    if(tick<bell.armed||tick>=bell.expires)continue
    const contact=segmentCircle(a,b,bell,11+radius)
    if(contact<at){found=bell;at=contact}
  }
  return found?{bell:found,at}:undefined
}
export function bellAnswers(bell:HangingBell,player:Point){
  const angle=bell.spec.voice==='crossing' && distance(bell,player)>1 ? angleTo(bell,player):bell.heading
  return bell.spec.voice==='peal' ? Array.from({length:6},(_,i)=>angle+i*Math.PI/3) : [angle]
}
/** Direct an already flying note without renewing its lifespan or forgetting who it has hit. */
export function turnInFlight(note:Point&{vx:number;vy:number},player:Point,angle:number,way:Conduct['way']){
  const heading=way==='home'&&distance(note,player)>1?angleTo(note,player):angle
  const speed=clamp(Math.hypot(note.vx,note.vy),220,860)
  note.vx=Math.cos(heading)*speed
  note.vy=Math.sin(heading)*speed
}
