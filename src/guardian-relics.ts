import type {GearSlot} from './content.ts'
import type {Point} from './math.ts'

export function wallReplyAngles(voice:'rim'|'icicle',normal:Point){
  if(voice==='icicle')return normal.y>0?[Math.PI/2-.36,Math.PI/2,Math.PI/2+.36]:[]
  const axis=Math.atan2(normal.y,normal.x)
  return [axis-1.50,axis+1.50]
}

export const guardianGifts:Readonly<Partial<Record<string,{slot:GearSlot;id:string}>>> = {}
export const relicSource=new Map<string,string>()
