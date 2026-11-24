import type {Shot} from './content.ts'

export interface TimedPhrase {
  gaps:readonly number[]
  leeway:number
  reply:Partial<Shot>
  gain:number
}
export interface BeatNotice {last:number;step:number;answered:boolean}
export const evenSteps:TimedPhrase={gaps:[30,30],leeway:8,reply:{},gain:1}

/** The first played note sets the tempo. An early or late note becomes a fresh first beat. */
export function playBeat(phrase:TimedPhrase,previous:BeatNotice|undefined,tick:number):BeatNotice {
  const step=previous?.step??0
  const matched=previous!==undefined && Math.abs(tick-previous.last-phrase.gaps[step])<=phrase.leeway
  const next=matched?step+1:0
  const answered=next===phrase.gaps.length
  return {last:tick,step:answered?0:next,answered}
}
export function beatWindow(phrase:TimedPhrase,mark:BeatNotice,tick:number){
  const gap=phrase.gaps[mark.step],age=tick-mark.last
  return {position:Math.min(1,age/gap),open:Math.abs(age-gap)<=phrase.leeway,visible:age<=gap+phrase.leeway,
    answered:mark.answered && age<11}
}
