import { roomById, rooms, type Room } from './content.ts'
import { randomSource } from './math.ts'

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

export type Campaign = keyof typeof campaigns
export interface RoutePosition { campaign: Campaign; depth: number; seed: number }

export function isCampaign(value: unknown): value is Campaign {
  return value === 'valley' || value === 'prototype'
}

export function isFinal({ campaign, depth }: RoutePosition) {
  return depth === campaigns[campaign].length - 1
}

export function clearHealing({ campaign, depth }: RoutePosition) {
  const stage: Stage | undefined = campaigns[campaign][depth]
  return stage && 'room' in stage ? stage.heal ?? 0 : 0
}

function stagePool(stage: Stage | undefined, campaign: Campaign) {
  if (!stage) return []
  if ('room' in stage) {
    const fixed = roomById(stage.room)
    return fixed ? [fixed] : []
  }
  return rooms.filter(room => room.kind === 'combat' &&
    (room.region ?? 'wind') === stage.region && room.id !== stage.exclude &&
    (campaign !== 'prototype' || legacyBranches.includes(room.id)))
}

export function roomsAt({ campaign, depth, seed }: RoutePosition): Room[] {
  const pool = stagePool(campaigns[campaign][depth], campaign)
  if (pool.length <= 2) return pool
  const pick = randomSource(depth === 1 ? seed : seed ^ Math.imul(depth, 0x9e3779b1))
  const first = pool.splice(Math.floor(pick() * pool.length), 1)[0]
  return [first, pool[Math.floor(pick() * pool.length)]]
}

export function routeOptions(position: RoutePosition) {
  return roomsAt({ ...position, depth: position.depth + 1 })
}

export function hasRoomAt({ campaign, depth }: RoutePosition, id: string) {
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
}
