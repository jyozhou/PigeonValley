import type { AttackKind, EnemyDefinition } from './content.ts'

export type EncounterMotion = 'chord' | 'forge' | 'tide'
export const bossChapters: Record<string, { depth: number; hidden?: true }> = {
  bell: { depth: 3 }, 'tide-court': { depth: 6, hidden: true }, heart: { depth: 7 },
}

function phrase(kind: AttackKind, count: number, spread: number, gap: number, speed: number, cycle: number, windup: number, curve?: number) {
  return { kind, cycle, windup, offset: 0, shot: { count, spread, gap, speed, curve, life: 135, damage: 1, pierce: 0 } }
}
const seedSpray = phrase('fan', 3, 47, 4, 149, 132, 36)
const droplet = phrase('aimed', 1, 0, 0, 230, 98, 39)
const crescent = phrase('arc', 3, 64, 5, 165, 128, 42, .86)

function foe(id: string, behavior: EnemyDefinition['behavior'], hp: number, radius: number, speed: number,
    period: number | undefined, attacks: EnemyDefinition['phases'][number]['attacks'], maneuver?: EncounterMotion): EnemyDefinition {
  return { id, behavior, hp, radius, speed, period, maneuver, phases: [{ atHp: hp, attacks }] }
}
export const rookeryEnemies: EnemyDefinition[] = [
  foe('spool-shrike','patrol',6,12,78,6.1,[droplet]),
  foe('ember-redstart','weave',7,12,69,6.7,[seedSpray]),
  foe('china-sandpiper','patrol',7,12,73,6.4,[crescent]),
]