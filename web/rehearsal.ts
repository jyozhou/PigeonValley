import { hasRoomAt, isFinal, SHOWCASE_CAMPAIGN } from '../src/campaign.ts'
import { enemyById,gearById, roomById, STARTER_LOADOUT, type GearSlot, type Loadout } from '../src/content.ts'
import { parseRunSeed } from '../src/math.ts'
import { propsIn, ROOM_LAYOUT, seededRoom } from '../src/room-world.ts'
import { gearSlots } from '../src/save.ts'
import { trialRoom } from '../src/trial-room.ts'
import type { Room } from '../src/content.ts'
import {recitalById} from './recital-rooms.ts'

export function verseCount(room:Room){
  if(room.kind!=='boss')return 1
  return Math.max(1,...room.spawns.map(s=>enemyById(s.enemy)?.phases.length??1))
}

export function rehearsalSelection(params: URLSearchParams) {
  const loadout: Loadout = { ...STARTER_LOADOUT }
  for (const slot of gearSlots) {
    const id = params.get(slot)
    if (id && gearById(slot, id)) loadout[slot] = id
  }
  const id=params.get('room') ?? ''
  const selected = recitalById(id) ?? roomById(id)
  const room = selected && selected.kind !== 'training' ? selected : trialRoom
  const seed = parseRunSeed(params.get('seed')) ?? 350
  const slot: GearSlot = gearSlots.find(slot => slot === params.get('slot')) ?? 'tap'
  const requested=Number(params.get('verse'))
  const openingVerse=Number.isInteger(requested)&&requested>=1&&requested<=verseCount(room)?requested:1
  return { room, seed, slot, loadout,openingVerse }
}

export function rehearsalDepth(room:Room,seed:number) {
  const position = { campaign: SHOWCASE_CAMPAIGN, depth: 0, layout: ROOM_LAYOUT, seed } as const
  let depth = 0
  while (!hasRoomAt({ ...position, depth }, room.id) && !isFinal({ ...position, depth })) depth++
  return depth
}

export function rehearsalArena({ room, seed }:Pick<ReturnType<typeof rehearsalSelection>,'room'|'seed'>) {
  return recitalById(room.id) ? room : seededRoom(room,seed,rehearsalDepth(room,seed))
}

export function canVisitMarket(room:Room,seed:number) {
  if(recitalById(room.id))return false
  const depth=rehearsalDepth(room,seed)
  const stage={campaign:SHOWCASE_CAMPAIGN,depth,layout:ROOM_LAYOUT,seed} as const
  if(isFinal(stage) || !hasRoomAt(stage,room.id))return false
  return propsIn(seededRoom(room,seed,depth),seed,depth,false).some(prop=>prop.kind==='shop')
}
