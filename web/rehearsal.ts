import { hasRoomAt, isFinal, SHOWCASE_CAMPAIGN } from '../src/campaign.ts'
import { activeGearSlots, gearById, roomById, STARTER_LOADOUT, verseCount, type Loadout, type Room } from '../src/content.ts'
import { crossingById } from '../src/coastal-crossings.ts'
import { fieldSpeciesFor } from '../src/field-calls.ts'
import { birdName } from '../src/field-notes.ts'
import { parseRunSeed } from '../src/math.ts'
import { roadHints } from '../src/road-instruments.ts'
import { propsIn, ROOM_LAYOUT, seededRoom } from '../src/room-world.ts'
import { trialRoom } from '../src/trial-room.ts'
import { recitalById } from './recital-rooms.ts'

export function rehearsalSelection(params: URLSearchParams) {
  const loadout: Loadout = { ...STARTER_LOADOUT }
  for (const slot of activeGearSlots) {
    const id = params.get(slot)
    if (id && gearById(slot, id)) loadout[slot] = id
  }
  const id = params.get('room') ?? ''
  const selected = recitalById(id) ?? roomById(id)
  const room = selected && selected.kind !== 'training' ? selected : trialRoom
  const seed = parseRunSeed(params.get('seed')) ?? 350
  const slot = activeGearSlots.find(slot => slot === params.get('slot')) ?? activeGearSlots[0]
  const requested = Number(params.get('verse'))
  const openingVerse = Number.isInteger(requested) && requested >= 1 && requested <= verseCount(room) ? requested : 1
  return { room, seed, slot, loadout, openingVerse }
}

export function rehearsalDepth(room: Room, seed: number) {
  const position = { campaign: SHOWCASE_CAMPAIGN, depth: 0, layout: ROOM_LAYOUT, seed } as const
  let depth = 0
  while (!hasRoomAt({ ...position, depth }, room.id) && !isFinal({ ...position, depth })) depth++
  return depth
}

export function rehearsalArena({ room, seed }: { room: Room; seed: number }) {
  return recitalById(room.id) ? room : seededRoom(room, seed, rehearsalDepth(room, seed))
}

function previewStage(room: Room, seed: number) {
  const depth = rehearsalDepth(room, seed)
  const stage = { campaign: SHOWCASE_CAMPAIGN, depth, layout: ROOM_LAYOUT, seed } as const
  const arena = seededRoom(room, seed, depth)
  const market = !isFinal(stage) && hasRoomAt(stage, room.id) &&
    propsIn(arena, seed, depth, false).some(prop => prop.kind === 'shop')
  return { arena, market }
}

export function canVisitMarket(room: Room, seed: number) {
  return !recitalById(room.id) && previewStage(room, seed).market
}

export function rehearsalPreview(room: Room, seed: number) {
  if (recitalById(room.id)) {
    const hint = room.id === trialRoom.id ? '两座风铃靶和一名哨兵，适合比较弹道。' : room.hint
    return { hint, market: false }
  }
  const { arena, market } = previewStage(room, seed)
  const crossing = crossingById.has(room.id)
  const visitor = crossing ? undefined : arena.spawns.map(spawn => fieldSpeciesFor(spawn.enemy)).find(Boolean)
  const tip = visitor?.hint ?? (arena.roadInstrument && roadHints[arena.roadInstrument])
  let hint = room.hint
  if (room.kind === 'combat' && !crossing && (arena.spawns.length !== room.spawns.length ||
      arena.spawns.some((spawn, i) => spawn.enemy !== room.spawns[i].enemy))) {
    // Generated rooms can replace or add enemies after the template is loaded.
    const counts = new Map<string, number>()
    for (const { enemy } of arena.spawns) counts.set(enemy, (counts.get(enemy) ?? 0) + 1)
    hint = Array.from(counts, ([id, count]) => birdName(id) + (count > 1 ? ' ×' + count : '')).join('、') + '。'
  }
  return { hint: tip ? hint + ' ' + tip : hint, market }
}
