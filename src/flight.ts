import { TICK_MS, feel } from './config.ts'
import { clamp, type Point, type Rect } from './math.ts'

const dt = TICK_MS / 1000
type Body = Point & { vx: number; vy: number; radius: number }

export function moveAxis(point: Point, axis: 'x' | 'y', delta: number, radius: number, walls: readonly Rect[], field: Rect) {
  const cross = axis === 'x' ? 'y' : 'x'
  const size = axis === 'x' ? 'w' : 'h'
  const crossSize = axis === 'x' ? 'h' : 'w'
  const bounds = { min: field[axis] + radius, max: field[axis] + field[size] - radius }
  let next = clamp(point[axis] + delta, bounds.min, bounds.max)
  for (const wall of walls) {
    if (point[cross] + radius <= wall[cross] || point[cross] - radius >= wall[cross] + wall[crossSize]) continue
    const near = wall[axis] - radius
    const far = wall[axis] + wall[size] + radius
    if (delta > 0 && point[axis] <= near && next > near) next = near
    if (delta < 0 && point[axis] >= far && next < far) next = far
  }
  const hit = Math.abs(next - (point[axis] + delta)) > 0.00001
  point[axis] = next
  return hit
}

export function launch(body: Body, pull: number, scale: number) {
  const speed = feel.flightSpeed * scale
  body.vx = -Math.cos(pull) * speed
  body.vy = -Math.sin(pull) * speed
}

// Both live motion and the short aiming guide resolve walls in the same tick order.
export function advanceFlight(body: Body, grounded: boolean, walls: readonly Rect[], bounds: Rect) {
  if (grounded) body.vx -= clamp(body.vx, -feel.groundFriction * dt, feel.groundFriction * dt)
  body.vy += feel.gravity * dt
  if (moveAxis(body, 'x', body.vx * dt, body.radius, walls, bounds)) body.vx = 0
  const falling = body.vy > 0
  const diving = !grounded && body.vy > Math.abs(body.vx)
  const hit = moveAxis(body, 'y', body.vy * dt, body.radius, walls, bounds)
  if (hit) body.vy = 0
  return { grounded: falling && hit, diving }
}

export function previewFlight(start: Body, pull: number, scale: number, walls: readonly Rect[], bounds: Rect) {
  const body = { ...start }
  launch(body, pull, scale)
  const path: Point[] = []
  for (let i = 1; i <= 48; i++) {
    const { grounded } = advanceFlight(body, false, walls, bounds)
    if (grounded || i % 5 === 0 || i === 48) path.push({ x: body.x, y: body.y })
    if (grounded) break
  }
  return path
}
