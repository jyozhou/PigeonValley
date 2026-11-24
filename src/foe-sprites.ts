import queen from '../art/gallery/flight-comb-queen.png'
import crane from '../art/gallery/flight-keel-crane.png'
import heron from '../art/gallery/flight-dial-heron.png'
import twins from '../art/gallery/flight-eclipse-twin.png'
import albatross from '../art/gallery/flight-north-albatross.png'
import sower from '../art/gallery/flight-basket-sower.png'
import gull from '../art/gallery/flight-shear-gull.png'
import luthier from '../art/gallery/flight-brass-luthier.png'
import swift from '../art/gallery/flight-lantern-swift.png'
import type { Battle } from './battle.ts'

export const flightSheets = { 'comb-queen':queen, 'keel-crane':crane, 'dial-heron':heron, 'eclipse-twin':twins, 'north-albatross':albatross,
  'basket-sower':sower, 'shear-gull':gull, 'brass-luthier':luthier, 'lantern-swift':swift }
export type FlightId = keyof typeof flightSheets
export function hasFlight(id:string): id is FlightId {
  return Object.prototype.hasOwnProperty.call(flightSheets,id)
}

// Registration stays on the breast in all three cels; the raised wing and hanging weight may travel independently.
const registration = {
  'comb-queen':    { y:[37,36,39], right:[true,true,true],    size:47 },
  'keel-crane':    { y:[37,38,40], right:[false,false,false], size:49 },
  'dial-heron':    { y:[35,35,39], right:[false,true,false],  size:49 },
  'eclipse-twin':  { y:[38,39,36], right:[true,true,true],    size:48 },
  'north-albatross':{y:[40,44,41], right:[false,false,false], size:57 },
  'basket-sower':  { y:[35,35,35], right:[true,true,true],    size:39 },
  'shear-gull':    { y:[37,36,37], right:[true,true,true],    size:42 },
  'brass-luthier': { y:[37,37,37], right:[true,true,true],    size:39 },
  'lantern-swift': { y:[35,36,36], right:[true,true,true],    size:43 },
} as const

export function paintFlight(ctx:CanvasRenderingContext2D,image:CanvasImageSource,id:FlightId,
    target:Battle['targets'][number],tick:number,playerX:number,reduced:boolean) {
  const move=target.move, tell=target.telegraph
  let cel=0
  if(target.call) cel=tick>=target.call.release ? 2 : tick>=target.call.start+4 ? 1 : 0
  else if(move && tick<move.end) cel=tick>=move.release ? 2 : tick>=move.start+7 ? 1 : 0
  else if(tell) cel=tick>=tell.endsAt ? 2 : tick>=tell.startedAt+6 ? 1 : 0
  else if(target.firePlan?.next)cel=2
  if(tick<(target.exposedUntil??0))cel=0
  const pose=registration[id], side=move?.kind==='dive' ? Math.cos(move.heading) :
    target.call?.kind==='letter' ? target.call.destination.x-target.call.origin.x : playerX-target.x
  const mirror=(side>=0)!==pose.right[cel]
  const breath=reduced || cel!==0 ? 0 : Math.sin((tick+target.id*17)/17)*.65
  ctx.save()
  ctx.imageSmoothingEnabled=false
  ctx.scale(mirror ? -1 : 1,1)
  const cell=target.data.behavior==='boss'?72:48
  ctx.drawImage(image,cel*cell,target.flash>tick?cell:0,cell,cell,-pose.size/2,-pose.y[cel]*pose.size/72+breath,pose.size,pose.size)
  ctx.restore()
}
