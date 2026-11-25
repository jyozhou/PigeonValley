import queen from '../art/gallery/flight-comb-queen.png'
import crane from '../art/gallery/flight-keel-crane.png'
import heron from '../art/gallery/flight-dial-heron.png'
import twins from '../art/gallery/flight-eclipse-twin.png'
import albatross from '../art/gallery/flight-north-albatross.png'
import sower from '../art/gallery/flight-basket-sower.png'
import gull from '../art/gallery/flight-shear-gull.png'
import luthier from '../art/gallery/flight-brass-luthier.png'
import swift from '../art/gallery/flight-lantern-swift.png'
import bee from '../art/gallery/flight-wax-bee.png'
import wren from '../art/gallery/flight-seed-wren.png'
import moth from '../art/gallery/flight-gall-moth.png'
import piper from '../art/gallery/flight-sleet-piper.png'
import skate from '../art/gallery/flight-ice-skate.png'
import shard from '../art/gallery/flight-shard-fly.png'
import escapement from '../art/gallery/flight-escapement.png'
import martin from '../art/gallery/flight-wheel-martin.png'
import gauge from '../art/gallery/flight-reed-gauge.png'
import pipit from '../art/gallery/flight-prism-pipit.png'
import kite from '../art/gallery/flight-ribbon-kite.png'
import ray from '../art/gallery/flight-dusk-ray.png'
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

export const flightSheets = { 'comb-queen':queen, 'keel-crane':crane, 'dial-heron':heron, 'eclipse-twin':twins, 'north-albatross':albatross,
  sentry,skimmer,drummer,lantern,needle,weaver,
  keeper,chorus:organ,'tide-owl':owl,
  'wind-knot':knot,'sail-ray':sail,'cinder-moth':emberMoth,'tide-mirror':mirror,'porcelain-ray':porcelain,
  'spool-shrike':shrike,'ember-redstart':redstart,'china-sandpiper':sandpiper,
  'basket-sower':sower, 'shear-gull':gull, 'brass-luthier':luthier, 'lantern-swift':swift,
  'wax-bee':bee, 'seed-wren':wren, 'gall-moth':moth, 'sleet-piper':piper, 'ice-skate':skate, 'shard-fly':shard,
  escapement, 'wheel-martin':martin, 'reed-gauge':gauge, 'prism-pipit':pipit, 'ribbon-kite':kite, 'dusk-ray':ray }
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
  else if(target.firePlan?.next || tick-(target.lastShotAt??-Infinity)<8)cel=2
  if(tick<(target.exposedUntil??0))cel=0
  const aim=tell??(cel===2?target.firePlan?.telegraph:undefined)
  const locked=aim && !['cross','ring'].includes(aim.kind) && aim.directions.length
    ? Math.cos(aim.directions[Math.floor(aim.directions.length/2)]) : undefined
  const pose=registration[id],side=target.call?.kind==='cinders' ? target.call.destination.x-target.call.dock.x :
    move?.kind==='dive' ? Math.cos(move.heading) :
    target.call?.kind==='letter' ? target.call.destination.x-target.call.origin.x :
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
