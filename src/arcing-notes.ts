import { inside, segmentRect, type Point, type Rect } from './math.ts'
import { TICK_MS } from './config.ts'

const step = TICK_MS / 1000

/** Find the lowest clear, in-range throw. Positive Y points toward the floor. */
export function aimLob(origin: Point, target: Point, speed: number, gravity: number, frames: number,
  bounds: Rect, walls: readonly Rect[]): number | undefined {
  const dx = target.x - origin.x, dy = target.y - origin.y
  const range2 = dx * dx + dy * dy
  if (range2 < 1) return Math.atan2(dy, dx)
  const sum = speed * speed + gravity * dy
  const delta = sum * sum - gravity * gravity * range2
  if (sum <= 0 || delta < 0) return
  const root = Math.sqrt(delta)
  const times = [Math.sqrt(2 * range2 / (sum + root)), Math.sqrt(2 * (sum + root)) / Math.abs(gravity)]
  for (let time of times) {
    if (!Number.isFinite(time) || time <= 0 || time > (frames + 2) * step) continue
    // The simulation applies gravity before moving. Include the first half-step
    // in the solution; otherwise near-vertical and long throws drift downward.
    for (let i = 0; i < 3; i++) {
      const vx = dx / time, vy = dy / time - .5 * gravity * (time + step)
      const derivative = -2 * (vx * vx / time + vy * (dy / (time * time) + .5 * gravity))
      if (Math.abs(derivative) < .01) break
      time -= (vx * vx + vy * vy - speed * speed) / derivative
    }
    if (!(time > 0 && time <= frames * step)) continue
    const vx = dx / time, vy = dy / time - .5 * gravity * (time + step)
    if (Math.abs(Math.hypot(vx, vy) - speed) > 1) continue
    const parts = Math.max(2, Math.ceil(time / .095))
    let previous = origin, blocked = false
    for (let i = 1; i <= parts; i++) {
      const t = time * i / parts
      const next = { x: origin.x + vx * t, y: origin.y + t * (vy + gravity * (t + step) / 2) }
      if (!inside(next, bounds) || walls.some(wall => segmentRect(previous, next, wall) < 1)) {
        blocked = true
        break
      }
      previous = next
    }
    if (!blocked) return Math.atan2(vy, vx)
  }
}
