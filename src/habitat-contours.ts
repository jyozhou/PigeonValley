import type { MigrationRegion } from './migration-chapters.ts'
import type { RoomForm } from './room-cards.ts'
import type { Rect } from './math.ts'

type Step = readonly [end: number, depth: number]
interface Geography {
  entry: readonly Step[]
  far: readonly Step[]
  floor: readonly Step[]
  roof: readonly Step[]
}

// Profiles are drawn looking into the room from its entrance. The generator mirrors
// them with the platforms. Only the exterior shoulders project into the launch lane.
export function habitatContour(region: MigrationRegion, shape: RoomForm | 'boss'): Geography {
  const tall=shape==='shaft', long=shape==='wide' || shape==='boss'
  if(region==='canopy')return {
    // Reeds lean into the air from opposite banks. In a shaft their root knots alternate.
    entry:tall?[[.12,19],[.24,52],[.41,17],[.56,48],[.76,20],[.88,42],[1,24]]:
      [[.16,35],[.33,16],[.53,26],[.68,46],[.86,18],[1,30]],
    far:[[.12,48],[.26,26],[.42,53],[.61,23],[.75,39],[.90,21],[1,28]],
    floor:long?[[.10,45],[.23,25],[.39,10],[.54,18],[.66,35],[.82,13],[1,30]]:
      [[.12,40],[.31,16],[.56,10],[.74,28],[.86,18],[1,36]],
    roof:[[.08,56],[.16,29],[.24,10],[long ? .69 : .61,0],[.78,16],[.87,35],[.94,20],[1,39]],
  }
  if(region==='rime')return {
    // Glacial faces carry long diagonal fractures; the break in the sea ice moves with the room form.
    entry:[[.13,48],[.25,36],[.37,27],[.53,16],[.67,55],[.78,41],[.88,27],[1,21]],
    far:[[.12,19],[.26,31],[.39,51],[.49,23],[.67,28],[.81,44],[.91,51],[1,26]],
    floor:[[.09,41],[.23,35],[.36,17],[.53,9],[.69,24],[.81,32],[.91,15],[1,38]],
    roof:long?[[.08,58],[.20,37],[.31,15],[.42,0],[.51,0],[.65,29],[.77,53],[.86,26],[1,46]]:
      [[.11,61],[.23,39],[.31,22],[.43,9],[.60,0],[.77,13],[.89,49],[1,36]],
  }
  if(region==='belfry')return {
    // Vertical piers carry a repeated arcade. Short corbels narrow the shaft on alternating floors.
    entry:tall?[[.14,25],[.19,52],[.33,25],[.38,51],[.54,25],[.59,53],[.78,25],[.83,51],[1,29]]:
      [[.18,46],[.25,37],[.56,21],[.62,48],[.70,31],[.86,22],[1,39]],
    far:[[.14,45],[.26,26],[.32,51],[.47,27],[.52,48],[.68,26],[.73,49],[.88,27],[1,42]],
    floor:[[.10,37],[.23,22],[.42,14],[.56,13],[.72,23],[.88,18],[1,38]],
    roof:long?[[.06,76],[.13,37],[.22,16],[.30,26],[.36,52],[.43,27],[.50,15],[.60,22],
      [.67,54],[.75,29],[.83,16],[.92,35],[1,74]]:
      [[.08,82],[.17,46],[.28,23],[.38,17],[.48,32],[.53,46],[.62,27],[.74,17],[.85,29],[.94,54],[1,84]],
  }
  // The last port sits in the open. Both loading booms stay at the edges of the sky;
  // a series of tidal steps runs the full length of the quay below.
  return {
    entry:[[.18,19],[.29,35],[.37,22],[.57,17],[.64,45],[.79,29],[1,20]],
    far:[[.11,46],[.20,31],[.50,17],[.57,44],[.71,27],[.83,22],[1,33]],
    floor:long?[[.09,34],[.21,27],[.38,21],[.56,14],[.72,8],[.84,15],[.94,24],[1,34]]:
      [[.13,34],[.29,24],[.51,13],[.70,8],[.84,20],[1,32]],
    roof:[[.055,tall?59:38],[.115,19],[.19,7],[.82,0],[.89,9],[.96,27],[1,tall?42:33]],
  }
}

export interface HabitatDeck { bounds:Rect; pieces:Rect[] }

export function habitatDeck(bounds:Rect,region:MigrationRegion):HabitatDeck {
  const {x,y,w,h}=bounds
  if(h<9 || w<39 || w<h*1.6)return {bounds,pieces:[bounds]}
  const pieces:Rect[]=[]
  // All four decks keep a continuous landing above. Their undersides have their own collision faces.
  const plank=(left:number,top:number,right:number,base:number)=>{
    const x0=Math.round(left*w),x1=Math.round(right*w),y0=Math.round(top*h),y1=Math.round(base*h)
    if(x1>x0 && y1>y0)pieces.push({x:x+x0,y:y+y0,w:x1-x0,h:y1-y0})
  }
  if(region==='canopy'){
    plank(0,0,1,.31);plank(.035,.31,.965,.57);plank(.10,.57,.90,.80);plank(.21,.80,.79,1)
  }else if(region==='rime'){
    // Ice rafts split along unequal planes. The central keel supports the falling chime.
    const flip=(x+y+w)%2===0
    const slabs=[[0,.15,.46],[.15,.34,.72],[.34,.58,1],[.58,.78,.67],[.78,.92,.83],[.92,1,.38]]
    for(const [left,right,base] of slabs)plank(flip?1-right:left,0,flip?1-left:right,base)
  }else if(region==='belfry'){
    plank(0,0,1,.31);plank(.04,.31,.96,.64);plank(.08,.64,.22,.83);plank(.42,.64,.58,1);plank(.78,.64,.92,.83)
  }else{
    plank(0,0,1,.28);plank(.025,.28,.97,.51);plank(.11,.51,.26,.88);plank(.15,.88,.23,1)
    plank(.73,.51,.89,.83);plank(.77,.83,.86,.96)
  }
  return {bounds,pieces}
}
