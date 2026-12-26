import type { Battle } from './battle.ts'
import { COMBAT_ZOOM as zoom } from './config.ts'
import type { CombatViewport } from './game.ts'
import { clamp, distance, inside, pad, type Point, type Rect } from './math.ts'

// The soft zone eases normal movement. The hard limit keeps a fast spin on screen.
// Elapsed simulation ticks make the camera independent of the display refresh rate.
export function frameCamera(battle: Battle, {screen, safe}: CombatViewport, previous: Point | undefined,
    ticks: number, reduced: boolean): Point {
  const { bodyCenter, bounds } = battle
  function axis(key: 'x' | 'y', size: 'w' | 'h', bias: number, leading: number, trailing: number) {
    const span = screen[size] / zoom
    const first = bounds[key] - (safe[key] - screen[key] + leading) / zoom
    const last = bounds[key] + bounds[size] + (screen[key] + screen[size] - safe[key] - safe[size] + trailing) / zoom - span
    if (first >= last) return bounds[key] + bounds[size] * bias - span * bias
    const focus = bodyCenter[key]
    if (!previous) return clamp(focus - span * bias, first, last)
    const old = previous[key]
    const band = reduced ? .20 : key === 'x' ? .08 : .15
    const goal = clamp(old, focus - span * (.5 + band), focus - span * (.5 - band))
    const eased = reduced ? goal : goal + (old - goal) * .82 ** Math.max(0, ticks)
    return clamp(clamp(eased, focus - span * .74, focus - span * .26), first, last)
  }
  return { x: axis('x', 'w', .5, 16, 16), y: axis('y', 'h', .62, battle.room.kind === 'boss' ? 139 : 99, 77) }
}

export function project(point: Point, camera: Point, view: Rect): Point {
  return { x: view.x + (point.x - camera.x) * zoom, y: view.y + (point.y - camera.y) * zoom }
}

export function enemyMarker(battle: Battle, camera: Point, view: Rect, safe: Rect) {
  const center = battle.bodyCenter
  const scene = pad(view, -8)
  let visible = false, nearest = Infinity
  let marker: { point: Point; urgent: boolean } | undefined
  const consider = (enemy: Point, urgent: boolean) => {
    const point = project(enemy, camera, view)
    if (inside(point, scene)) { visible = true; return }
    const span = distance(enemy, center)
    if (marker && (marker.urgent !== urgent ? marker.urgent : span >= nearest)) return
    marker = { point, urgent }
    nearest = span
  }
  if (battle.incomingFlock) {
    for (const p of battle.incomingFlock.perches) consider(p, false)
  } else {
    for (const target of battle.targets) if (target.hp > 0) consider(target, !!target.telegraph)
  }
  if (!marker || (visible && !marker.urgent)) return
  const { point, urgent } = marker
  const x = clamp(point.x, safe.x + 17, safe.x + safe.w - 17)
  const y = clamp(point.y, safe.y + 101, safe.y + safe.h - 78)
  return { x, y, urgent, angle: Math.atan2(point.y - y, point.x - x) }
}
