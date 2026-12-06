import {tapAttacks,accessories,type Room} from './content.ts'
import { randomSource } from './math.ts'
import type { Offer } from './save.ts'

const stalls = {
  wind:   {name:'山风小摊',charm:'uplift'},
  hollow: {name:'炉边贸易所',charm:'rebuke'},
  tidal:  {name:'退潮货亭',charm:'afterglow'},
  canopy: {name:'苇巢花市',charm:'stock'},
  rime:   {name:'冰上渡市',charm:'afterglow'},
  belfry: {name:'报时柜台',charm:'frugal'},
  aurora: {name:'末班邮亭',charm:'recovery'},
} as const
export const marketName = (region: Room['region']) => stalls[region ?? 'wind'].name

/** Both wares belong to the stall. Dropping equipment or re-entering never rerolls them. */
export function merchantWares(room: Room, seed: number, depth: number,_layout=0): readonly Offer[] {
  const region = room.region ?? 'wind'
  let salt = 0
  for (const c of room.id) salt = Math.imul(salt,31) + c.charCodeAt(0)
  const rng = randomSource(seed ^ salt ^ Math.imul(depth+1,0x632be59b))
  const catalog={weapon:tapAttacks,accessory:accessories}
  const weapons:Offer[]=[], charms:Offer[]=[]
  for(const slot of ['weapon','accessory'] as const){
    const shelf=slot==='accessory'?charms:weapons
    for(const item of catalog[slot])if(!item.chestOnly)shelf.push({slot,id:item.id,
      ...(slot==='accessory'?{affixes:[stalls[region].charm]}:{weaponRoll:Math.floor(rng()*20)})})
  }
  return [weapons,charms].filter(shelf=>shelf.length).map(shelf=>shelf[Math.floor(rng()*shelf.length)])
}
