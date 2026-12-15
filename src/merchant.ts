import { gearCatalog, gearSlots, pickGear, type Room } from './content.ts'
import { randomSource } from './math.ts'
import type { Offer } from './save.ts'

const stalls = {
  wind:   {name:'山风小摊'},
  hollow: {name:'炉边贸易所'},
  tidal:  {name:'退潮货亭'},
} as const
export const marketName = (region: Room['region']) => stalls[region ?? 'wind'].name

/** Re-entering a stall never rerolls its wares. */
export function merchantWares(room: Room, seed: number, depth: number): readonly Offer[] {
  let salt = 0
  for (const c of room.id) salt = Math.imul(salt,31) + c.charCodeAt(0)
  const rng = randomSource(seed ^ salt ^ Math.imul(depth+1,0x632be59b))
  const shelves = gearSlots.map(slot => gearCatalog[slot].map(item => ({
    slot, id: item.id, ...(slot === 'weapon' ? { weaponRoll: Math.floor(rng() * 20) } : {}),
  })))
  return shelves.map(shelf => pickGear(shelf, rng)).filter((offer): offer is Offer => !!offer)
}
