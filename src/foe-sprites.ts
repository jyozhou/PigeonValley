import shrike from '../art/gallery/flight-spool-shrike.png'
import redstart from '../art/gallery/flight-ember-redstart.png'
import sandpiper from '../art/gallery/flight-china-sandpiper.png'
import sentry from '../art/gallery/flight-sentry.png'
import skimmer from '../art/gallery/flight-skimmer.png'
import drummer from '../art/gallery/flight-drummer.png'
import lantern from '../art/gallery/flight-lantern.png'
import needle from '../art/gallery/flight-needle.png'
import weaver from '../art/gallery/flight-weaver.png'
import keeper from '../art/gallery/flight-keeper.png'
import organ from '../art/gallery/flight-chorus.png'
import owl from '../art/gallery/flight-tide-owl.png'
import knot from '../art/gallery/flight-wind-knot.png'
import sail from '../art/gallery/flight-sail-ray.png'
import emberMoth from '../art/gallery/flight-cinder-moth.png'
import mirror from '../art/gallery/flight-tide-mirror.png'
import porcelain from '../art/gallery/flight-porcelain-ray.png'
import type { Battle } from './battle.ts'

export const flightSheets = {
  sentry,skimmer,drummer,lantern,needle,weaver,
  keeper,chorus:organ,'tide-owl':owl,
  'wind-knot':knot,'sail-ray':sail,'cinder-moth':emberMoth,'tide-mirror':mirror,'porcelain-ray':porcelain,
  'spool-shrike':shrike,'ember-redstart':redstart,'china-sandpiper':sandpiper,
}
export type FlightId = keyof typeof flightSheets
export function hasFlight(id:string): id is FlightId {
  return Object.prototype.hasOwnProperty.call(flightSheets,id)
}

// Registration stays on the breast in all three cels; the raised wing and hanging weight may travel independently.
type Registration = {y:readonly number[];right:readonly boolean[];size:number}
const registration: Partial<Record<FlightId,Registration>> = {
  keeper:{y:[36,36,36],right:[true,true,true],size:56},
  chorus:{y:[36,36,36],right:[true,true,true],size:56},
  'tide-owl':{y:[36,36,36],right:[true,true,true],size:60},
} as const

export function paintFlight(ctx:CanvasRenderingContext2D,image:CanvasImageSource,id:FlightId,
    target:Battle['targets'][number],tick:number,playerX:number,reduced:boolean) {
  const move=target.move, tell=target.telegraph
  let cel=0
  if(target.call) cel=tick>=target.call.release ? 2 : tick>=target.call.start+4 ? 1 : 0
  else if(move && tick<move.end) cel=tick>=move.release ? 2 : tick>=move.start+7 ? 1 : 0
  else if(tell) cel=tick>=tell.endsAt ? 2 : tick>=tell.startedAt+6 ? 1 : 0
  else if(target.firePlan?.next || tick-(target.lastShotAt??-Infinity)<8)cel=2
  if(tick<(target.exposedUntil??0))cel=0
  const aim=tell??(cel===2?target.firePlan?.telegraph:undefined)
  const locked=aim && !['cross','ring'].includes(aim.kind) && aim.directions.length
    ? Math.cos(aim.directions[Math.floor(aim.directions.length/2)]) : undefined
  const pose=registration[id],side=target.call?.kind==='cinders' ? target.call.destination.x-target.call.dock.x :
    locked ?? (id==='skimmer' && Math.abs(target.x-target.previous.x)>.08 ? target.x-target.previous.x : playerX-target.x)
  const mirror=(side>=0)!==(pose?.right[cel] ?? true)
  const breath=reduced || cel!==0 ? 0 : Math.sin((tick+target.id*17)/17)*.65
  ctx.save()
  ctx.imageSmoothingEnabled=false
  ctx.scale(mirror ? -1 : 1,1)
  const cell=target.data.behavior==='boss'?72:48
  const size=pose?.size ?? 40
  const anchorY=pose ? pose.y[cel]/72 : .5
  const phases=id==='chorus'?3:id==='keeper'||id==='tide-owl'?2:1
  const row=2*Math.max(0,Math.min(phases,target.phase)-1)+Number(target.flash>tick)
  ctx.drawImage(image,cel*cell,row*cell,cell,cell,-size/2,-anchorY*size+breath,size,size)
  ctx.restore()
}
