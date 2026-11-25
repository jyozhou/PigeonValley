// Fragments of the eight guardian themes. A shared pulse and a quiet fifth in the
// bass let a hidden detour join the next phrase without a cut or an extra rest.
type Note=readonly [pulse:number,midi:number,length:number]
const seal=(voice:string,beat:number,pulses:number,bass:number,notes:readonly Note[])=>({voice,beat,pulses,bass,notes})
export const flightSeals={
  bell:seal('bronze',.17,7,50,[[0,62,.95],[1.8,69,.8],[3,74,1.8],[5,72,1.25]]),
  heart:seal('bellows',.165,7,52,[[0,64,1.4],[2.3,71,.85],[3.45,74,.85],[4.55,76,1.8]]),
  'tide-court':seal('goblet',.195,7,54,[[.45,73,.85],[1.65,78,2.1],[4.05,76,.85],[5.15,73,1.35]]),
  'apiary-crown':seal('plectrum',.16,7,47,[[0,71,.75],[1,78,.72],[2.65,74,.78],[3.65,78,.72],[4.8,83,1.38]]),
  'glacier-keel':seal('bow',.19,8,53,[[0,53,2.3],[2.5,60,1.3],[4.45,68,.8],[5.55,67,.75],[6.55,65,1]]),
  'zero-bell':seal('tine',.17,7,48,[[0,60,1.35],[1.7,67,1],[3.05,75,1.1],[4.45,74,.85],[5.5,72,.95]]),
  'black-hour':seal('goblet',.195,6,49,[[0,80,1.25],[2.1,76,1],[3.75,73,1.6]]),
  'return-beacon':seal('syrinx',.19,8,50,[[0,62,.75],[1,69,.75],[2.05,74,1.4],[4,78,.85],[5.25,81,2.3]]),
} as const
type SealRoom=keyof typeof flightSeals
export type SealCue=`seal-${SealRoom}`
export const sealCues=(Object.keys(flightSeals) as SealRoom[]).map(id=>`seal-${id}` as const)
export const isSealCue=(id:string)=>id.startsWith('seal-')
export interface FlightBar {room:SealRoom;depth:number;cue:SealCue;ms:number}

export function flightBars(trail:readonly string[],depth:number,clearedLast:boolean):FlightBar[]{
  const bars:FlightBar[]=[]
  trail.forEach((id,i)=>{
    if(!Object.prototype.hasOwnProperty.call(flightSeals,id) || i===trail.length-1 && !clearedLast)return
    const room=id as SealRoom,score=flightSeals[room]
    bars.push({room,depth:depth+1-trail.length+i,cue:`seal-${room}`,ms:Math.round(score.beat*score.pulses*1000)})
  })
  return bars
}
