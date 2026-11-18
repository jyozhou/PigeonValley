import type { Battle } from '../src/battle.ts'
import { FIELD } from '../src/config.ts'
import type { Command } from '../src/input.ts'
import { clamp, direction, distance, pad, segmentCircle, segmentRect, type Point } from '../src/math.ts'

/** A basic test pilot that uses the same dash and aim-assist commands as a player. */
export function pilot(battle: Battle): Command[] {
  const commands: Command[] = []
  const { player, targets, room, bullets, tick } = battle
  const active = targets.filter(target => target.hp > 0)
  if (!active.length) return commands

  const shotClear = (point: Point, target: Point) =>
    room.platforms.every(wall => segmentRect(point, target, pad(wall, 4)) === Infinity)
  const exposure = (point: Point) => bullets.reduce((sum, bullet) => {
    if (!bullet.hostile) return sum
    const future = { x: bullet.x + bullet.vx * 0.26, y: bullet.y + bullet.vy * 0.26 }
    return sum + (segmentCircle(bullet, future, point, 20) !== Infinity ? 1 : 0)
  }, 0)
  const danger = exposure(player)
  const metric = (point: Point) => Math.min(...active.map(target =>
    (shotClear(point, target) ? 0 : 210) + Math.abs(distance(point, target) - 105))) + exposure(point) * 210

  if (tick % 14 === 0) {
    let best = metric(player) + (danger ? 30 : 0)
    let heading: number | undefined
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8
      const aim = direction(angle)
      const end = {
        x: clamp(player.x + aim.x * 88, FIELD.x + player.radius, FIELD.x + FIELD.w - player.radius),
        y: clamp(player.y + aim.y * 88, FIELD.y + player.radius, FIELD.y + FIELD.h - player.radius),
      }
      if (room.platforms.some(wall => segmentRect(player, end, pad(wall, player.radius - 0.1)) !== Infinity)) continue
      const score = metric(end) + 12
      if (score < best) {
        best = score
        heading = angle
      }
    }
    if (heading !== undefined) commands.push({ kind: 'dash', angle: heading })
    else if (tick % 42 === 0 && active.every(target => !shotClear(player, target))) {
      commands.push({ kind: 'dash', angle: player.x < 175 ? -Math.PI / 4 : -3 * Math.PI / 4 })
    }
  }
  if (tick % 7 === 0) {
    const nearest = active.filter(target => shotClear(player, target))
      .sort((a, b) => distance(a, player) - distance(b, player))[0]
    if (nearest) commands.push({ kind: 'tap', point: nearest })
  }
  return commands
}
