import { returnBell } from './content.ts'
import { clamp, distance, inside, pad, pointAt, segmentRect, type Point, type Rect } from './math.ts'

// Sweep the same boot-centred terrain collider used for ordinary flight.
// The tiny inset lets a character standing flush on a floor skim along it.
export function slashDistance(boots: Point, radius: number, angle: number, reach: number, bounds: Rect, walls: readonly Rect[]) {
  const dx = Math.cos(angle), dy = Math.sin(angle)
  const edge = pad(bounds, -radius)
  let limit = reach
  if (dx > 1e-8) limit = Math.min(limit, (edge.x + edge.w - boots.x) / dx)
  if (dx < -1e-8) limit = Math.min(limit, (edge.x - boots.x) / dx)
  if (dy > 1e-8) limit = Math.min(limit, (edge.y + edge.h - boots.y) / dy)
  if (dy < -1e-8) limit = Math.min(limit, (edge.y - boots.y) / dy)
  const end = { x: boots.x + dx * reach, y: boots.y + dy * reach }
  for (const wall of walls) {
    const at = segmentRect(boots, end, pad(wall, radius - .001))
    if (at !== Infinity) limit = Math.min(limit, Math.max(0, at * reach - .002))
  }
  return clamp(limit, 0, reach)
}

export function eyeFits(eye: Point, bounds: Rect, walls: readonly Rect[]) {
  return inside(eye, pad(bounds, -returnBell.eyeRadius)) && walls.every(wall => {
    const nearest = { x: clamp(eye.x,wall.x,wall.x+wall.w), y: clamp(eye.y,wall.y,wall.y+wall.h) }
    return distance(eye, nearest) > returnBell.eyeRadius
  })
}

export function windEye(center: Point, angle: number, side: number, fits: (p: Point) => boolean) {
  for (const length of [60, 40, 24]) {
    for (const degrees of [15 * side, -15 * side, 0, 45 * side, -45 * side, 90 * side, -90 * side, 180]) {
      const a = angle + degrees * Math.PI / 180
      const p = { x: center.x + Math.cos(a)*length, y: center.y + Math.sin(a)*length }
      if (fits(p)) return p
    }
  }
}

export function closestOnSweep(from: Point, to: Point, target: Point) {
  const dx = to.x-from.x, dy = to.y-from.y, length2 = dx*dx+dy*dy
  return pointAt(from, to, length2 ? clamp(((target.x-from.x)*dx + (target.y-from.y)*dy)/length2,0,1) : 0)
}
