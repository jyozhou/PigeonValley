import { angleTo, clamp, distance, segmentRect, type Point, type Rect } from './math.ts'
import type { EncounterMotion } from './migration-chapters.ts'

export interface EncounterMove {
  kind: EncounterMotion
  start: number
  release: number
  end: number
  recover: number
  origin: Point
  aim: Point
  marks: Point[]
  decks: { x: number; y: number; w: number }[]
  reach: number
  side: number
  heading: number
  powerful: boolean
}

const times: Record<EncounterMotion, readonly [warning: number, action: number, recovery: number]> = {
  dive: [42, 37, 32], quake: [53, 32, 25], pendulum: [51, 67, 23], undertow: [62, 104, 24],
  shadow: [49, 42, 25], chord: [52, 50, 25], forge: [64, 44, 25], tide: [52, 52, 27],
}
export const moveColors: Record<EncounterMotion,string> = {
  dive: '#f4d483', quake: '#b6eaff', pendulum: '#ffc184', undertow: '#a6efdf', shadow: '#dfb5ff',
  chord: '#fbe1a2', forge: '#ff996c', tide: '#8de5e4',
}
export function makeMove(kind: EncounterMotion, tick: number, from: Point, player: Point, bounds: Rect,
    terrain: readonly Rect[], powerful: boolean, side: number): EncounterMove {
  const [lead, span, rest] = times[kind]
  const release = tick + lead
  const origin = { x: from.x, y: from.y }, aim = { x: player.x, y: player.y }
  const reach = powerful ? 210 : 125
  const move: EncounterMove = { kind, start: tick, release, end: release + span, recover: release + span + rest,
    origin, aim, reach, side, heading: angleTo(origin, aim), powerful, marks: [aim], decks: [] }
  if (kind === 'quake' || kind === 'forge') {
    const floor = { x: bounds.x, y: bounds.y + bounds.h, w: bounds.w, h: 1 }
    const overFoot = [...terrain, floor].filter(rect => player.x >= rect.x - 1 && player.x <= rect.x + rect.w + 1 &&
      rect.y >= player.y - 6).sort((a,b) => a.y - b.y)
    const under = overFoot[0] ?? floor
    const add = (rect: Rect) => {
      const center = clamp(player.x, rect.x, rect.x + rect.w)
      const left = Math.max(rect.x, center - reach), right = Math.min(rect.x + rect.w, center + reach)
      move.decks.push({ x: left, y: rect.y, w: right - left })
    }
    add(under)
    if (kind === 'forge') {
      const other = terrain.filter(r => r.w >= 55 && r !== under && Math.abs(r.y - under.y) > 45 &&
        Math.abs(r.y - player.y) < 260).sort((a,b) => distance(a, player) - distance(b, player))[0]
      if (other) add(other)
    }
  }
  return move
}

export function pendulumPoint(move: EncounterMove, fraction: number, walls: readonly Rect[]): Point {
  const sweep = (clamp(fraction, 0, 1) - .5) * 2.35 * move.side
  const heading = move.heading + sweep
  const length = Math.min(move.reach, Math.max(52, distance(move.origin, move.aim)))
  const dx = Math.cos(heading) * length, dy = Math.sin(heading) * length
  const free = { x: move.origin.x + dx, y: move.origin.y + dy }
  let t = 1
  for (const wall of walls) t = Math.min(t, segmentRect(move.origin, free, wall))
  return { x: move.origin.x + dx * t, y: move.origin.y + dy * t }
}

export function echoBeat(move: EncounterMove, index: number, tick: number) {
  const at = move.release + index * (move.kind === 'tide' ? 25 : 14)
  return { at, live: tick >= at && tick < at + 9, radius: move.powerful ? 43 : 31 }
}
export const waveRadius = (move: EncounterMove, at: number) => 18 + clamp(at,0,1) * move.reach * 1.45
