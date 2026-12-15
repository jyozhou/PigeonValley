import { classicCampaigns, classicChoices, preCardBenefits, previousLayouts, type ClassicCampaign } from './compat/campaigns.ts'
import { roomById, type Room } from './content.ts'
import { randomSource } from './math.ts'
import { ANTIPHON_LAYOUT, CARD_LAYOUT, roomCard } from './room-cards.ts'
import { TIDE_COURT_ID } from './tide-court.ts'

export const SHOWCASE_CAMPAIGN = 'resonance'
export type Campaign = ClassicCampaign | typeof SHOWCASE_CAMPAIGN
export interface RoutePosition { campaign: Campaign; depth: number; seed: number; room?: string; layout?: number }
type Branch = readonly [ordinary: readonly string[], risky: readonly string[]]
export type RouteStage = { room: string } | { from: Readonly<Record<string, Branch>> }

// Pick one destination from each pool. The order within each pool is part of the seed.
const windValley: readonly RouteStage[] = [
  { room: 'gate' },
  { from: {
    gate: [['slope', 'reeds', 'side-bells', 'scorelines'], ['bridge', 'arch', 'wing-curtain', 'lark-well']],
  } },
  { from: {
    slope: [['reeds', 'side-bells', 'scorelines'], ['perch', 'wing-curtain', 'wing-mill', 'second-whistle']],
    reeds: [['slope', 'side-bells', 'scorelines'], ['perch', 'wing-curtain', 'wing-mill', 'second-whistle']],
    bridge: [['reeds', 'side-bells', 'scorelines'], ['arch', 'wing-curtain', 'wing-mill', 'second-whistle']],
    arch: [['slope', 'side-bells', 'scorelines'], ['bridge', 'wing-curtain', 'wing-mill', 'second-whistle']],
    'side-bells': [['slope', 'reeds', 'scorelines'], ['perch', 'wing-curtain', 'wing-mill', 'second-whistle']],
    'wing-curtain': [['reeds', 'side-bells', 'scorelines'], ['bridge', 'arch', 'wing-mill', 'second-whistle']],
    scorelines: [['reeds', 'side-bells'], ['perch', 'wing-mill', 'second-whistle']],
    'lark-well': [['slope', 'scorelines'], ['wing-mill', 'arch', 'second-whistle']],
  } },
  { room: 'bell' },
]

const starKiln: readonly RouteStage[] = [
  { room: 'kiln' },
  { from: {
    kiln: [
      ['drums', 'glass', 'cool-flue', 'lamp-wicket'],
      ['loom', 'furnace', 'ember-bridge', 'moon-arcade', 'feather-lock', 'salt-stairs', 'tidal-semaphore'],
    ],
  } },
  { from: {
    drums: [['glass', 'cool-flue', 'water-trough'], ['lanterns', 'ember-bridge', 'lostwax-pit', 'shift-bell']],
    glass: [['drums', 'cool-flue', 'water-trough'], ['lanterns', 'ember-bridge', 'lostwax-pit', 'shift-bell']],
    loom: [['glass', 'cool-flue', 'water-trough'], ['furnace', 'ember-bridge', TIDE_COURT_ID, 'lostwax-pit', 'shift-bell']],
    furnace: [['drums', 'cool-flue', 'water-trough'], ['loom', 'ember-bridge', TIDE_COURT_ID, 'lostwax-pit', 'shift-bell']],
    'cool-flue': [['drums', 'glass', 'water-trough'], ['lanterns', 'ember-bridge', 'lostwax-pit', 'shift-bell']],
    'ember-bridge': [['glass', 'cool-flue', 'water-trough'], ['loom', 'furnace', TIDE_COURT_ID, 'lostwax-pit', 'shift-bell']],
    'moon-arcade': [['glass', 'cool-flue', 'water-trough'], [TIDE_COURT_ID]],
    'feather-lock': [['drums', 'lanterns', 'water-trough'], [TIDE_COURT_ID]],
    'lamp-wicket': [['water-trough', 'glass'], ['lostwax-pit', 'lanterns', 'shift-bell']],
    'salt-stairs': [['cool-flue', 'water-trough'], [TIDE_COURT_ID]],
    'tidal-semaphore': [['glass', 'lamp-wicket'], [TIDE_COURT_ID]],
  } },
  { room: 'heart' },
]

const route = [...windValley, ...starKiln]
const earlierRoutes = previousLayouts(route)
function routeFor(layout = 0) {
  if (layout >= ANTIPHON_LAYOUT) return route
  return earlierRoutes.find(version => layout >= version.since)?.stages ?? earlierRoutes[earlierRoutes.length - 1].stages
}

export interface RoomBenefits {
  kind: 'regular' | 'recovery' | 'risk' | 'boss'
  healing: number
  coins: number
}
export interface RouteChoice extends RoomBenefits { room: Room }

const regular: RoomBenefits = { kind: 'regular', healing: 0, coins: 1 }
const bossBenefits: Readonly<Partial<Record<string, RoomBenefits>>> = {
  bell: { kind: 'boss', healing: 2, coins: 2 },
  [TIDE_COURT_ID]: { kind: 'risk', healing: 1, coins: 2 },
  heart: { kind: 'boss', healing: 0, coins: 0 },
}

export function isCampaign(value: unknown): value is Campaign {
  return value === SHOWCASE_CAMPAIGN || typeof value === 'string' && Object.prototype.hasOwnProperty.call(classicCampaigns, value)
}

export function isFinal({ campaign, depth, layout }: RoutePosition) {
  const stages = campaign === SHOWCASE_CAMPAIGN ? routeFor(layout) : classicCampaigns[campaign]
  return depth === stages.length - 1
}

export function roomBenefits({ campaign, depth, room, seed, layout }: RoutePosition): RoomBenefits {
  const template = room ? roomById(room) : undefined
  if (campaign !== SHOWCASE_CAMPAIGN) {
    const healing = classicCampaigns[campaign][depth]?.healing ?? 0
    return { kind: template?.kind === 'boss' ? 'boss' : 'regular', healing, coins: 0 }
  }
  if (!template) return regular
  if (template.kind === 'boss') return bossBenefits[template.id] ?? regular
  if (layout === undefined || layout < CARD_LAYOUT) return preCardBenefits[template.id] ?? regular
  const card = roomCard(template, seed, depth, layout)
  return card ? { kind: card.kind, healing: card.healing ?? 0, coins: card.id === 'murmuration' ? 3 : 1 } : regular
}

function stageRoomIds(stage: RouteStage | undefined) {
  if (!stage) return []
  return 'room' in stage ? [stage.room] : [...new Set(Object.values(stage.from).flat(2))]
}

function roomsById(ids: readonly string[]) {
  return ids.map(roomById).filter((room): room is Room => room !== undefined)
}

export function routeOptions({ campaign, depth, room, seed, layout }: RoutePosition): Room[] {
  if (campaign !== SHOWCASE_CAMPAIGN) return roomsById(classicChoices(campaign, depth + 1, seed))
  const next = routeFor(layout)[depth + 1]
  if (!next) return []
  if ('room' in next) return roomsById([next.room])
  const pools = room && next.from[room]
  if (!pools) return []
  const pick = randomSource(seed ^ Math.imul(depth + 1, 0x9e3779b1))
  return roomsById(pools.map(pool => pool[Math.floor(pick() * pool.length)]))
}

export function routeChoices(position: RoutePosition): RouteChoice[] {
  return routeOptions(position).map(room => ({
    room, ...roomBenefits({ ...position, depth: position.depth + 1, room: room.id }),
  }))
}

export function hasRoomAt({ campaign, depth, layout }: RoutePosition, id: string) {
  if (campaign === SHOWCASE_CAMPAIGN) return stageRoomIds(routeFor(layout)[depth]).includes(id)
  return classicCampaigns[campaign][depth]?.rooms.includes(id) ?? false
}

export function validateCampaigns() {
  validateRoute(route)
  for (const version of earlierRoutes) validateRoute(version.stages)
  for (const [campaign, stages] of Object.entries(classicCampaigns)) {
    stages.forEach(({ rooms }, depth) => {
      const pool = roomsById(rooms)
      if (!pool.length || pool.length !== rooms.length) throw new Error('Incomplete route at ' + campaign + '/' + depth)
      if (depth === stages.length - 1 && pool.some(room => room.kind !== 'boss')) {
        throw new Error('Campaign must end at a boss')
      }
    })
  }
}

function validateRoute(stages: readonly RouteStage[]) {
  let previous: string[] = []
  stages.forEach((stage, depth) => {
    if ('from' in stage) {
      if (!previous.length || Object.keys(stage.from).length !== previous.length) {
        throw new Error('Incomplete route at ' + depth)
      }
      for (const id of previous) {
        const pools = stage.from[id]
        if (!pools || pools.some(pool => !pool.length) ||
            new Set(pools.flat()).size !== pools[0].length + pools[1].length || pools.flat().includes(id)) {
          throw new Error('Invalid route choices from ' + id)
        }
      }
    }
    const ids = stageRoomIds(stage)
    const available = roomsById(ids)
    if (available.length !== ids.length || available.some(room => room.kind === 'training')) {
      throw new Error('Invalid room at ' + depth)
    }
    if (depth === stages.length - 1 && available.some(room => room.kind !== 'boss')) {
      throw new Error('Campaign must end at a boss')
    }
    previous = ids
  })
}
