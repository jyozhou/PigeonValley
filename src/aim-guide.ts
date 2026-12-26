import type { Battle } from './battle.ts'
import { circle, diamond, gold, line, mint, navy, path, ring } from './paint.ts'
import { distance, type Point } from './math.ts'

type Context = CanvasRenderingContext2D
const dial = 30

function arrow(ctx: Context, point: Point, heading: number, tone: string) {
  ctx.save()
  ctx.translate(point.x, point.y)
  ctx.rotate(heading)
  path(ctx, [-7, -6, 7, 0, -7, 6, -3, 0], tone, '#0b2231cc')
  ctx.restore()
}

// A dotted arc means free flight. A continuous guide terminates at the actual
// collision-limited stopping point of a spin. Never extend it through a wall.
export function paintGuide(ctx: Context, battle: Battle, dash: Battle['bellDestination']) {
  const center = battle.bodyCenter
  const target = battle.aimAngle === undefined ? battle.automaticAim.target : undefined
  const tone = dash?.throughEye || battle.chargeLevel === battle.maxCharge ? gold : mint
  if (dash) {
    const { from, to } = dash
    const span = distance(from, to)
    if (span > 12) {
      const dx = (to.x - from.x) / span, dy = (to.y - from.y) / span
      line(ctx, from.x, from.y, to.x, to.y, '#07161c80', 6)
      line(ctx, from.x, from.y, to.x, to.y, tone, 2.4)
      if (span > 64) arrow(ctx, { x: from.x + dx * 47, y: from.y + dy * 47 }, Math.atan2(dy, dx), tone)
      ring(ctx, to.x, to.y, 9, navy, 4)
      ring(ctx, to.x, to.y, 9, tone, 2)
      diamond(ctx, to.x, to.y, 3, 4, tone)
    } else ring(ctx, center.x, center.y, dial + 4, '#ffae99', 2)
  } else {
    const points = battle.jumpPath
    if (points) {
      for (const p of points) {
        if (distance(center, p) < dial) continue
        circle(ctx, p.x, p.y, 3.3, '#0916229e')
        circle(ctx, p.x, p.y, 2.1, mint)
      }
      const p = points[1]
      if (p && distance(center, p) > dial + 6) arrow(ctx, p, Math.atan2(p.y - center.y, p.x - center.x), mint)
    }
    if (!battle.stats.bellRank && battle.chargeLevel > 0) {
      const dx = Math.cos(battle.aim), dy = Math.sin(battle.aim)
      const length = 46 + battle.charge * 42
      const color = battle.chargeRecovery ? '#b4b4c5' : gold
      line(ctx, center.x + dial * dx, center.y + dial * dy, center.x + length * dx, center.y + length * dy, color, 1.8)
      arrow(ctx, { x: center.x + length * dx, y: center.y + length * dy }, battle.aim, color)
    }
  }
  if (target) {
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * (i + .3) / 2
      ctx.beginPath()
      ctx.arc(target.x, target.y, target.data.radius + 7, a, a + .65)
      ctx.strokeStyle = tone
      ctx.lineWidth = 2.6
      ctx.stroke()
    }
  }
}

export function paintCharge(ctx: Context, battle: Battle, center: Point) {
  const { chargeLevel, maxCharge, nextChargeProgress } = battle
  const { x, y } = center
  ring(ctx, x, y, dial, '#0d1c30aa', 4)
  ring(ctx, x, y, dial, '#e3f8ed8c')
  const turn = Math.PI * 2 / maxCharge
  ctx.beginPath()
  ctx.arc(x, y, dial, -Math.PI / 2, -Math.PI / 2 + (chargeLevel + nextChargeProgress) * turn)
  ctx.strokeStyle = chargeLevel > 0 ? gold : mint
  ctx.lineWidth = 3
  ctx.stroke()
  for (let i = 1; i <= maxCharge; i++) {
    const a = i * turn - Math.PI / 2
    const full = chargeLevel >= i
    diamond(ctx, x + Math.cos(a) * dial, y + Math.sin(a) * dial, full ? 4.5 : 3, full ? 5 : 4,
      full ? gold : navy, full ? '#fff3cd' : '#c5d9dc')
  }
}
