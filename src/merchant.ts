import { gearById, type Room } from './content.ts'
import { regionalInstruments } from './counterpoint-gear.ts'
import { localWayfarerGear } from './wayfarer-gear.ts'
import {localTempoGear} from './tempo-gear.ts'
import {ENSEMBLE_LAYOUT,MARGIN_LAYOUT,TEMPO_LAYOUT} from './room-cards.ts'
import {localMargins} from './margin-gear.ts'
import {localEnsembles} from './ensemble-gear.ts'
import { randomSource } from './math.ts'
import type { Offer } from './save.ts'

const stalls = {
  wind:   {name:'山风小摊',weapon:'recovery',charm:'uplift'},
  hollow: {name:'炉边贸易所',weapon:'keen',charm:'rebuke'},
  tidal:  {name:'退潮货亭',weapon:'bright',charm:'afterglow'},
  canopy: {name:'苇巢花市',weapon:'recovery',charm:'stock'},
  rime:   {name:'冰上渡市',weapon:'haste',charm:'afterglow'},
  belfry: {name:'报时柜台',weapon:'keen',charm:'frugal'},
  aurora: {name:'末班邮亭',weapon:'bright',charm:'recovery'},
} as const
export const marketName = (region: Room['region']) => stalls[region ?? 'wind'].name

/** Both wares belong to the stall. Dropping equipment or re-entering never rerolls them. */
export function merchantWares(room: Room, seed: number, depth: number,layout=0): readonly [Offer, Offer] {
  const region = room.region ?? 'wind'
  let salt = 0
  for (const c of room.id) salt = Math.imul(salt,31) + c.charCodeAt(0)
  const rng = randomSource(seed ^ salt ^ Math.imul(depth+1,0x632be59b))
  const repertoire = [...regionalInstruments[region], ...localWayfarerGear[region], ...(layout>=TEMPO_LAYOUT?localTempoGear[region]:[]),
    ...(layout>=ENSEMBLE_LAYOUT?localEnsembles[region]:[]),...(layout>=MARGIN_LAYOUT?localMargins[region]:[])]
  const weapons: Offer[] = [], trinkets: Offer[] = []
  for (const id of repertoire) {
    for (const slot of ['tap','charge','accessory'] as const) {
      const piece = gearById(slot,id)
      if (!piece || piece.chestOnly) continue
      const charm = slot === 'accessory'
      const affixes = [charm ? stalls[region].charm : stalls[region].weapon]
      const shelf = charm ? trinkets : weapons
      shelf.push({slot,id,affixes})
    }
  }
  return [weapons[Math.floor(rng()*weapons.length)],trinkets[Math.floor(rng()*trinkets.length)]]
}
