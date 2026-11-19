import { roomById, rooms, type Room } from './content.ts'
import { randomSource } from './math.ts'
import { CARD_LAYOUT, roomCard } from './room-cards.ts'

type Stage = { room: string; heal?: number } | { region: 'wind' | 'hollow'; exclude: string }

// Retain the exact route for unfinished games from the first playable build.
const campaigns = {
  prototype: [{ room: 'gate' }, { region: 'wind', exclude: 'gate' }, { room: 'bell' }],
  valley: [
    { room: 'gate' }, { region: 'wind', exclude: 'gate' }, { room: 'bell', heal: 3 },
    { room: 'kiln' }, { region: 'hollow', exclude: 'kiln' }, { room: 'heart' },
  ],
} satisfies Record<string, Stage[]>
const legacyBranches = ['slope', 'reeds', 'bridge']

export const SHOWCASE_CAMPAIGN = 'resonance'
type Branch = readonly [readonly string[], readonly string[]]
type ShowcaseStage = { room: string } | { from: Readonly<Record<string, Branch>> }

// Offer one room from each pool. Previous rooms change the pools available next.
const showcase: readonly ShowcaseStage[] = [
  { room: 'gate' },
  { from: { gate: [['slope', 'reeds'], ['bridge', 'arch']] } },
  { from: {
    slope: [['reeds'], ['perch']],
    reeds: [['slope'], ['perch']],
    bridge: [['reeds'], ['arch']],
    arch: [['slope'], ['bridge']],
  } },
  { room: 'bell' },
  { room: 'kiln' },
  { from: { kiln: [['drums', 'glass'], ['loom', 'furnace']] } },
  { from: {
    drums: [['glass'], ['lanterns']],
    glass: [['drums'], ['lanterns']],
    loom: [['glass'], ['furnace']],
    furnace: [['drums'], ['loom']],
  } },
  { room: 'heart' },
]

export type Campaign = keyof typeof campaigns | typeof SHOWCASE_CAMPAIGN
export interface RoutePosition { campaign: Campaign; depth: number; seed: number; room?: string; layout?: number }
interface RoomBenefits {
  kind: 'regular' | 'recovery' | 'risk' | 'boss'
  healing: number
  coins: number
  bonusRewards: number
}
export interface RouteChoice extends RoomBenefits { room: Room }

const regular: RoomBenefits = { kind: 'regular', healing: 0, coins: 1, bonusRewards: 0 }
const recovery: RoomBenefits = { ...regular, kind: 'recovery', healing: 1 }
const deepRecovery: RoomBenefits = { ...recovery, healing: 2 }
const risk: RoomBenefits = { kind: 'risk', healing: 0, coins: 3, bonusRewards: 1 }
const benefits: Readonly<Partial<Record<string, RoomBenefits>>> = {
  slope: recovery,
  reeds: recovery,
  bridge: risk,
  arch: risk,
  perch: risk,
  bell: { kind: 'boss', healing: 2, coins: 2, bonusRewards: 0 },
  drums: deepRecovery,
  glass: deepRecovery,
  loom: risk,
  lanterns: risk,
  furnace: risk,
  heart: { kind: 'boss', healing: 0, coins: 0, bonusRewards: 0 },
}

export function isCampaign(value: unknown): value is Campaign {
  return value === 'valley' || value === 'prototype' || value === SHOWCASE_CAMPAIGN
}

export function isFinal({ campaign, depth }: RoutePosition) {
  const stages = campaign === SHOWCASE_CAMPAIGN ? showcase : campaigns[campaign]
  return depth === stages.length - 1
}

export function roomBenefits({ campaign, depth, room, seed, layout }: RoutePosition): RoomBenefits {
  if (campaign === SHOWCASE_CAMPAIGN) {
    const template = room && roomById(room)
    const card = layout === CARD_LAYOUT && template && roomCard(template, seed, depth)
    if (card) return { kind: card.kind, healing: card.healing ?? 0, coins: card.id === 'murmuration' ? 3 : 1,
      bonusRewards: Number(card.extraGear === true) }
    return (room && benefits[room]) || regular
  }
  const stage: Stage | undefined = campaigns[campaign][depth]
  const healing = stage && 'room' in stage ? stage.heal ?? 0 : 0
  return { kind: room && roomById(room)?.kind === 'boss' ? 'boss' : 'regular', healing, coins: 0, bonusRewards: 0 }
}

export function clearHealing(position: RoutePosition) {
  return roomBenefits(position).healing
}

function stagePool(stage: Stage | undefined, campaign: keyof typeof campaigns) {
  if (!stage) return []
  if ('room' in stage) {
    const fixed = roomById(stage.room)
    return fixed ? [fixed] : []
  }
  return rooms.filter(room => room.kind === 'combat' &&
    (room.region ?? 'wind') === stage.region && room.id !== stage.exclude &&
    (campaign !== 'prototype' || legacyBranches.includes(room.id)))
}

function showcaseRoomIds(stage: ShowcaseStage | undefined) {
  if (!stage) return []
  return 'room' in stage ? [stage.room] : [...new Set(Object.values(stage.from).flat(2))]
}

function roomsById(ids: readonly string[]) {
  return ids.map(roomById).filter((room): room is Room => room !== undefined)
}

export function roomsAt({ campaign, depth, seed }: RoutePosition): Room[] {
  if (campaign === SHOWCASE_CAMPAIGN) return roomsById(showcaseRoomIds(showcase[depth]))
  const pool = stagePool(campaigns[campaign][depth], campaign)
  if (pool.length <= 2) return pool
  const pick = randomSource(depth === 1 ? seed : seed ^ Math.imul(depth, 0x9e3779b1))
  const first = pool.splice(Math.floor(pick() * pool.length), 1)[0]
  return [first, pool[Math.floor(pick() * pool.length)]]
}

function showcaseOptions({ depth, room, seed }: RoutePosition): Room[] {
  const next = showcase[depth + 1]
  if (!next) return []
  if ('room' in next) return roomsById([next.room])
  const pools = room && next.from[room]
  if (!pools) return []
  const pick = randomSource(seed ^ Math.imul(depth + 1, 0x9e3779b1))
  return roomsById(pools.map(pool => pool[Math.floor(pick() * pool.length)]))
}

export function routeOptions(position: RoutePosition): Room[] {
  return position.campaign === SHOWCASE_CAMPAIGN ? showcaseOptions(position) : roomsAt({ ...position, depth: position.depth + 1 })
}

export function routeChoices(position: RoutePosition): RouteChoice[] {
  return routeOptions(position).map(room => ({
    room, ...roomBenefits({ ...position, depth: position.depth + 1, room: room.id }),
  }))
}

export function hasRoomAt({ campaign, depth }: RoutePosition, id: string) {
  if (campaign === SHOWCASE_CAMPAIGN) return showcaseRoomIds(showcase[depth]).includes(id)
  return stagePool(campaigns[campaign][depth], campaign).some(room => room.id === id)
}

export function validateCampaigns() {
  for (const campaign of ['prototype', 'valley'] as const) {
    const stages = campaigns[campaign]
    stages.forEach((stage, depth) => {
      const pool = stagePool(stage, campaign)
      if (pool.length < ('room' in stage ? 1 : 2)) throw new Error('Empty or incomplete route at ' + campaign + '/' + depth)
      if (depth === stages.length - 1 && pool.some(room => room.kind !== 'boss')) {
        throw new Error('Campaign must end at a boss')
      }
    })
  }
  let previous: string[] = []
  showcase.forEach((stage, depth) => {
    if ('from' in stage) {
      if (previous.length === 0 || Object.keys(stage.from).length !== previous.length) {
        throw new Error('Incomplete showcase route at ' + depth)
      }
      for (const id of previous) {
        const pools = stage.from[id]
        if (!pools || pools.some(pool => pool.length === 0) ||
            new Set(pools.flat()).size !== pools[0].length + pools[1].length || pools.flat().includes(id)) {
          throw new Error('Invalid showcase choices from ' + id)
        }
      }
    }
    const ids = showcaseRoomIds(stage)
    const available = roomsById(ids)
    if (available.length !== ids.length || available.some(room => room.kind === 'training')) {
      throw new Error('Invalid showcase room at ' + depth)
    }
    if (depth === showcase.length - 1 && available.some(room => room.kind !== 'boss')) {
      throw new Error('Showcase must end at a boss')
    }
    previous = ids
  })
}
