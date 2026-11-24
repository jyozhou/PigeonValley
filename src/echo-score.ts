import type { Room } from './content.ts'
import { distance, inside, pad, segmentCircle, segmentRect, type Point, type Rect } from './math.ts'
import type { Offer } from './save.ts'
import type {RecordingId} from './music-library.ts'

type Figure = 'solo' | 'chord' | 'answer'
interface Study {
  title:string
  line:string
  color:string
  figure:Figure
  tilt:number
  prize:Offer
  song:RecordingId
}
export const echoStudies: Readonly<Partial<Record<string,Study>>> = {
  'side-bells': {title:'山雀的第一声',line:'风把一枚小铜铃系在通向山外的路上。',color:'#f6d69a',figure:'solo',tilt:-.3,
    song:'where-the-tit-calls',prize:{slot:'tap',id:'feather-rebec',affixes:['distance']}},
  'cool-flue': {title:'拉风箱的人',line:'两只铜口要吃进同一股风，旧炉才肯回答。',color:'#ffa77e',figure:'chord',tilt:-.12,
    song:'the-last-bellows',prize:{slot:'charge',id:'copper-gondola',affixes:['keen']}},
  'lullaby-swale': {title:'摇篮轮唱',line:'大巢先叫一声，小巢才从芦苇里探出头。',color:'#c3e69c',figure:'answer',tilt:-.65,
    song:'one-nest-then-two',prize:{slot:'accessory',id:'needle-apron',affixes:['stock']}},
  'seal-archive': {title:'冰下双星',line:'一封冬信封在两枚浮冰里，要一声穿过它们。',color:'#a4eaff',figure:'chord',tilt:-1.25,
    song:'two-stars-under-ice',prize:{slot:'tap',id:'dunlin-rattle',affixes:['recovery']}},
  'brass-vespers': {title:'失针的晚祷',line:'先替老钟报时，再从另一侧唤醒小钟。',color:'#f8c798',figure:'answer',tilt:-1.13,
    song:'vespers-without-hands',prize:{slot:'accessory',id:'listening-loupe',affixes:['recovery']}},
  'pilgrim-pier': {title:'白昼签收',line:'先寄向海面，等远灯亮起，再寄回屋檐。',color:'#bceadb',figure:'answer',tilt:-.36,
    song:'postmark-in-daylight',prize:{slot:'charge',id:'swallow-bellows',affixes:['haste']}},
}
export const echoParcel = 'echo-parcel'
export const figureInstructions:Record<Figure,string> = {
  solo:'让回声穿过一只铃。',
  chord:'用同一道回声穿过两只铃。',
  answer:'先穿过一羽铃，再从另一方向穿过二羽铃。',
}
interface Lane { from:Point; to:Point; angle:number; length:number }
export interface EchoScore {
  study:Study
  bells:Point[]
  progress:number
  mark?:Point
  stroke?:{from:Point;to:Point;tick:number;hit:boolean}
}
export function createEchoScore(room:Room, anchor:Point,walls:readonly Rect[]):EchoScore|undefined {
  const study=room.echoStudy && echoStudies[room.id]
  if(!study || !room.bounds)return
  const bounds=pad(room.bounds,-18)
  const shelter=walls.map(w=>pad(w,12))
  const facesRight=anchor.x<bounds.x+bounds.w/2
  const lanes:Lane[]=[]
  // Trace a playable stretch from the lectern before hanging a bell from it.
  // Low shelves can block the preferred inclination, so try nearby clear angles.
  const candidateStart={x:anchor.x,y:anchor.y-12}
  const heading=facesRight?study.tilt:Math.PI-study.tilt
  for (const up of [0,12,24]) {
    const from={x:candidateStart.x,y:candidateStart.y-up}
    if(!inside(from,bounds)||shelter.some(w=>segmentRect(candidateStart,from,w)!==Infinity))continue
    for(let i=0;i<32;i++){
      const shift=(i%2?1:-1)*Math.ceil(i/2)*Math.PI/16
      const angle=heading+shift,dx=Math.cos(angle),dy=Math.sin(angle)
      const tip={x:from.x+dx*162,y:from.y+dy*162}
      const limit=Math.min(1,...shelter.map(w=>segmentRect(from,tip,w)))
      const toSide=dx>0?(bounds.x+bounds.w-from.x)/dx:dx<0?(bounds.x-from.x)/dx:Infinity
      const toLedge=dy>0?(bounds.y+bounds.h-from.y)/dy:dy<0?(bounds.y-from.y)/dy:Infinity
      const length=Math.min(162*limit,toSide,toLedge)-4
      if(length>=63)lanes.push({from,to:{x:from.x+dx*length,y:from.y+dy*length},angle,length})
    }
  }
  if(!lanes.length)return
  const best=lanes.find(l=>l.length>=117)??lanes.reduce((a,b)=>a.length>=b.length?a:b)
  const along=(l:Lane,ratio:number)=>({x:l.from.x+(l.to.x-l.from.x)*ratio,y:l.from.y+(l.to.y-l.from.y)*ratio})
  const bells=study.figure==='chord'?[along(best,.35),along(best,.72)]:[along(best,.54)]
  if(study.figure==='answer'){
    const others=lanes.filter(l=>distance(along(l,.67),bells[0])>=42)
    const next=others.find(l=>Math.cos(l.angle-best.angle)<.5 && l.length>=90)??others[0]
    if(!next)return
    bells.push(along(next,.67))
  }
  return {study,bells,progress:0}
}

export function echoEnd(from:Point,here:Point,walls:readonly Rect[]):Point {
  const stop=Math.min(1,...walls.map(w=>segmentRect(from,here,pad(w,1))))
  return {x:from.x+(here.x-from.x)*stop,y:from.y+(here.y-from.y)*stop}
}

/** Respond to a played note at the musician's current position; walls cut off both sound and drawing. */
export function answerEcho(score:EchoScore, here:Point, tick:number, walls:readonly Rect[]):'miss'|'answered'|'complete'|undefined {
  const from=score.mark
  if(!from || distance(from,here)<24 || score.progress>=score.bells.length)return
  const to=echoEnd(from,here,walls)
  const crossings=score.bells.map(p=>segmentCircle(from,to,p,13))
  const before=score.progress
  if(score.study.figure==='chord'){
    if(crossings.every(Number.isFinite))score.progress=score.bells.length
  } else if(Number.isFinite(crossings[score.progress]))score.progress++
  score.stroke={from,to,tick,hit:score.progress>before}
  // Keep the original note until the next stationary charge, allowing a missed answer to be tried again.
  return score.progress===score.bells.length?'complete':score.progress>before?'answered':'miss'
}
