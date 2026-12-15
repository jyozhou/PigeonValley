import type { RoomBenefits, RouteStage } from '../campaign.ts'
import { randomSource } from '../math.ts'
import { CROSSING_LAYOUT, EXPEDITION_LAYOUT, TIDE_APPROACH_LAYOUT, TIDE_LAYOUT } from '../room-cards.ts'
import { TIDE_COURT_ID } from '../tide-court.ts'

// These campaigns predate branching maps. Each fork drew twice from a single pool.
export type ClassicCampaign = 'prototype' | 'valley'
interface ClassicStage { rooms: readonly string[]; healing?: number }
const wind = ['slope', 'reeds', 'bridge']
const kiln = ['drums', 'loom', 'glass', 'lanterns', 'furnace']
export const classicCampaigns: Record<ClassicCampaign, readonly ClassicStage[]> = {
  prototype: [{ rooms: ['gate'] }, { rooms: wind }, { rooms: ['bell'] }],
  valley: [
    { rooms: ['gate'] }, { rooms: [...wind, 'arch', 'perch'] }, { rooms: ['bell'], healing: 3 },
    { rooms: ['kiln'] }, { rooms: kiln }, { rooms: ['heart'] },
  ],
}

export function classicChoices(campaign: ClassicCampaign, depth: number, seed: number) {
  const pool = [...(classicCampaigns[campaign][depth]?.rooms ?? [])]
  if (pool.length <= 2) return pool
  const pick = randomSource(depth === 1 ? seed : seed ^ Math.imul(depth, 0x9e3779b1))
  const first = pool.splice(Math.floor(pick() * pool.length), 1)[0]
  return [first, pool[Math.floor(pick() * pool.length)]]
}

const recovery: RoomBenefits = { kind: 'recovery', healing: 1, coins: 1 }
const deepRecovery: RoomBenefits = { ...recovery, healing: 2 }
const risk: RoomBenefits = { kind: 'risk', healing: 0, coins: 3 }
export const preCardBenefits: Readonly<Partial<Record<string, RoomBenefits>>> = {
  slope: recovery, reeds: recovery, bridge: risk, arch: risk, perch: risk,
  drums: deepRecovery, glass: deepRecovery, loom: risk, lanterns: risk, furnace: risk,
}

// Each previous layout added rooms without reordering existing destinations.
// Filter once at startup so old saves keep their original pools and seeded picks.
const additions = [
  [0, ['gate', ...wind, 'arch', 'perch', 'kiln', ...kiln]],
  [EXPEDITION_LAYOUT, ['side-bells', 'wing-curtain', 'cool-flue', 'ember-bridge']],
  [TIDE_LAYOUT, [TIDE_COURT_ID]],
  [TIDE_APPROACH_LAYOUT, ['moon-arcade', 'feather-lock']],
  [CROSSING_LAYOUT, ['scorelines', 'lark-well', 'wing-mill', 'lamp-wicket', 'water-trough', 'lostwax-pit', 'salt-stairs', 'tidal-semaphore']],
] as const

export function previousLayouts(route: readonly RouteStage[]) {
  const available = new Set<string>()
  const included = (id: string) => available.has(id)
  return additions.map(([since, rooms]) => {
    for (const room of rooms) available.add(room)
    const stages = route.map((stage): RouteStage => {
      if ('room' in stage) return stage
      const entries = Object.entries(stage.from).filter(([from]) => included(from))
      const from = Object.fromEntries(entries.map(([id, [left, right]]) =>
        [id, [left.filter(included), right.filter(included)] as const]))
      return { from }
    })
    return { since, stages }
  }).reverse()
}
