import { shotHeadings, type AttackKind, type Shot } from './content.ts'
import { angleTo, clamp, type Point, type Rect } from './math.ts'

export interface ScheduledEnemyNote {
  origin: Point
  heading: number
  delay: number
  wave: 0 | 1
}

const sweepReplyPause = 16
const railReplyPause = 15
const railStagger = 5

export function scheduleEnemyNotes(kind: AttackKind, shot: Shot, offset: number, origin: Point, aim: Point,
  bounds: Rect, openAt: (point: Point) => boolean): ScheduledEnemyNote[] {
  if (kind === 'rails') return rails(shot, offset, aim, bounds, openAt)

  const angle = (kind === 'cross' ? 0 : angleTo(origin, aim)) + offset
  const headings = shotHeadings(angle, shot)
  const notes = headings.map((heading, index): ScheduledEnemyNote => ({ origin, heading, delay: index * shot.gap, wave: 0 }))
  if (kind === 'sweep') {
    const replyAt = (headings.length - 1) * shot.gap + sweepReplyPause
    for (let i = headings.length - 2; i >= 0; i--) {
      notes.push({ origin, heading: (headings[i] + headings[i + 1]) / 2,
        delay: replyAt + (headings.length - 2 - i) * shot.gap, wave: 1 })
    }
  }
  return notes
}

function rails(shot: Shot, offset: number, aim: Point, bounds: Rect, openAt: (point: Point) => boolean): ScheduledEnemyNote[] {
  const heading = Math.PI / 2 + offset
  const midpoint = bounds.x + bounds.w / 2
  const bias = clamp((aim.x - midpoint) * .18 - Math.cos(heading) * bounds.h * .24, -bounds.w * .09, bounds.w * .09)
  const inward = Math.sin(heading) > 0 ? 1 : -1
  const edge = inward > 0 ? bounds.y : bounds.y + bounds.h
  const limit = bounds.h * .28
  const notes: ScheduledEnemyNote[] = []
  for (let i = 0; i < shot.count; i++) {
    const x = bounds.x + bounds.w * ((i + 1) / (shot.count + 1)) + bias
    // Find air inward of the local ceiling or floor before marking the lane.
    let depth = 20
    while (depth <= limit && !openAt({ x, y: edge + depth * inward })) depth += 6
    if (depth > limit) continue
    const origin = { x, y: edge + depth * inward }
    const delay = (i % 2) * railStagger
    notes.push({ origin, heading, delay, wave: 0 }, { origin, heading, delay: delay + railReplyPause, wave: 1 })
  }
  return notes.sort((a, b) => a.delay - b.delay)
}
