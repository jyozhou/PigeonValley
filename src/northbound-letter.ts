import { distance, pointAt, segmentCircle, type Point } from './math.ts'

export interface NorthboundLetter {
  from:Point
  to:Point
  state:'offered'|'carried'|'delivered'
  changed:number
}

export function offerLetter(a:Point,b:Point,player:Point,tick:number): NorthboundLetter {
  const [from,to]=distance(player,a)<=distance(player,b)?[a,b]:[b,a]
  return {from,to,state:'offered',changed:tick}
}

export function passLetter(letter:NorthboundLetter,previous:Point,body:Point,tick:number,clear:(a:Point,b:Point)=>boolean){
  if(letter.state==='delivered')return
  const lamp=letter.state==='offered'?letter.from:letter.to
  const at=segmentCircle(previous,body,lamp,25)
  if(at===Infinity || !clear(pointAt(previous,body,at),lamp))return
  letter.state=letter.state==='offered'?'carried':'delivered'
  letter.changed=tick
  return letter.state
}
