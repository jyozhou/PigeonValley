import { FIELD, MAX_HP, PLAYER_RADIUS, TICK_MS, feel } from './config.ts'
import { enemyById, type Instrument, type Room } from './content.ts'
import type { Command } from './input.ts'
import { angleTo, clamp, direction, distance, inside, pad, segmentCircle, segmentRect, type Point, type Rect } from './math.ts'

const DT = TICK_MS / 1000
type Shot = Instrument['tap']
type Definition = NonNullable<ReturnType<typeof enemyById>>
export type BattleSound = 'tap' | 'charge' | 'hit' | 'hurt' | 'clear'

interface Target extends Point {
  id: number
  origin: Point
  data: Definition
  hp: number
  aim: number
  warning: boolean
  flash: number
}

interface Bullet extends Point {
  vx: number
  vy: number
  radius: number
  damage: number
  color: string
  hostile: boolean
  charged: boolean
  pierce: number
  hitIds: number[]
  expires: number
}

function moveAxis(point: Point, axis: 'x' | 'y', delta: number, radius: number, walls: Rect[]) {
  const cross = axis === 'x' ? 'y' : 'x'
  const size = axis === 'x' ? 'w' : 'h'
  const crossSize = axis === 'x' ? 'h' : 'w'
  const bounds = { min: FIELD[axis] + radius, max: FIELD[axis] + FIELD[size] - radius }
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

export class Battle {
  readonly player = { x: 0, y: 0, vx: 0, vy: 0, hp: MAX_HP, radius: PLAYER_RADIUS, face: -0.5, invulnerable: 0 }
  readonly targets: Target[] = []
  readonly bullets: Bullet[] = []
  readonly effects: (Point & { color: string; expires: number })[] = []
  readonly sounds: BattleSound[] = []
  tick = 0
  chargeSince: number | undefined
  aimAngle?: number
  tutorial: 'move' | 'tap' | 'charge' | 'done' = 'move'
  result: 'clear' | 'dead' | undefined
  private flight = 0
  private readyAt = 0
  private volley: { tick: number; angle: number; shot: Shot; charged: boolean }[] = []

  constructor(readonly room: Room, readonly instrument: Instrument, hp = MAX_HP) {
    Object.assign(this.player, room.start, { hp })
    if (room.kind !== 'training') room.spawns.forEach((_, index) => this.addTarget(index))
  }

  private addTarget(index: number) {
    const spawn = this.room.spawns[index]
    const data = enemyById(spawn.enemy)
    if (!data) throw new Error('Unknown enemy ' + spawn.enemy)
    this.targets.push({ id: index, x: spawn.x, y: spawn.y, origin: spawn, data, hp: data.hp, aim: 0, warning: false, flash: 0 })
  }

  private targetAngle(preferred?: Point) {
    let best: Target | undefined
    let bestScore = Infinity
    for (const target of this.targets) {
      if (target.hp <= 0) continue
      const obstructed = this.room.platforms.some(wall => segmentRect(this.player, target, wall) < 1)
      const score = distance(preferred ?? this.player, target) + (obstructed ? 800 : 0)
      if (score < bestScore) {
        best = target
        bestScore = score
      }
    }
    return best ? angleTo(this.player, best) : preferred && distance(this.player, preferred) > 1
      ? angleTo(this.player, preferred) : this.player.face
  }

  get aim() { return this.aimAngle ?? this.targetAngle() }
  get charge() { return this.chargeSince === undefined ? 0 : clamp((this.tick - this.chargeSince) / feel.fullChargeTicks, 0, 1) }

  cancelInput() {
    this.chargeSince = undefined
    this.aimAngle = undefined
  }

  step(commands: readonly Command[] = []) {
    if (this.result) return
    this.tick++
    this.sounds.length = 0
    for (const command of commands) this.apply(command)
    this.move()
    this.updateEnemies()
    while (this.volley.length && this.volley[0].tick <= this.tick) {
      const note = this.volley.shift()!
      this.spawnBullet(this.player, note.angle, note.shot, false, note.charged, this.instrument.color)
    }
    this.updateBullets()
    while (this.effects.length && this.effects[0].expires <= this.tick) this.effects.shift()
    if (this.player.hp <= 0) {
      this.result = 'dead'
    } else if (this.targets.length && this.targets.every(target => target.hp <= 0)) {
      if (this.room.kind !== 'training' || this.tutorial === 'charge') {
        if (this.room.kind === 'training') this.tutorial = 'done'
        this.result = 'clear'
        this.sounds.push('clear')
      } else {
        this.tutorial = 'charge'
        this.bullets.length = 0
        this.volley.length = 0
        this.addTarget(1)
      }
    }
  }

  private apply(command: Command) {
    const player = this.player
    switch (command.kind) {
      case 'dash':
        this.cancelInput()
        player.face = command.angle
        player.vx = Math.cos(command.angle) * feel.flightSpeed
        player.vy = Math.sin(command.angle) * feel.flightSpeed
        this.flight = feel.flightTicks
        if (this.room.kind === 'training' && this.tutorial === 'move') {
          this.tutorial = 'tap'
          this.addTarget(0)
        }
        break
      case 'tap':
        this.fire(this.targetAngle(command.point), false, 0)
        break
      case 'aim':
        this.chargeSince ??= this.tick
        this.aimAngle = command.angle
        break
      case 'release': {
        const charge = this.charge
        const angle = command.angle ?? this.aim
        this.cancelInput()
        this.fire(angle, true, charge)
        break
      }
      case 'cancel':
        this.cancelInput()
    }
  }

  private move() {
    const player = this.player
    const aiming = this.chargeSince !== undefined
    const pace = aiming ? feel.aimDrift : 1
    if (player.invulnerable > 0) player.invulnerable--
    if (this.flight > 0) {
      if (!aiming) this.flight--
    } else {
      player.vx *= aiming ? 0.97 : 0.962
      player.vy = Math.min(player.vy + feel.gravity * DT * pace, feel.maxFallSpeed)
    }
    const walls = this.room.platforms
    if (moveAxis(player, 'x', player.vx * DT * pace, player.radius, walls)) player.vx = 0
    if (moveAxis(player, 'y', player.vy * DT * pace, player.radius, walls)) player.vy = 0
  }

  private fire(angle: number, charged: boolean, charge: number) {
    if (!charged && this.tick < this.readyAt) return
    this.readyAt = this.tick + this.instrument.cooldown
    const base = charged ? this.instrument.charge : this.instrument.tap
    const shot = charged ? { ...base, damage: base.damage + Math.floor(charge * 2) } : base
    this.player.face = angle
    this.sounds.push(charged ? 'charge' : 'tap')
    this.pattern(angle, shot, (heading, delay) => {
      this.volley.push({ tick: this.tick + delay, angle: heading, shot, charged })
    })
    this.volley.sort((a, b) => a.tick - b.tick)
  }

  private pattern(angle: number, shot: Shot, emit: (angle: number, delay: number) => void) {
    const spread = shot.spread * Math.PI / 180
    for (let index = 0; index < shot.count; index++) {
      const offset = shot.count === 1 ? 0 : spread * (index / (shot.count - 1) - 0.5)
      emit(angle + offset, index * shot.gap)
    }
  }

  private spawnBullet(origin: Point, angle: number, shot: Shot, hostile: boolean, charged: boolean, color: string) {
    const aim = direction(angle)
    this.bullets.push({
      x: origin.x, y: origin.y, vx: aim.x * shot.speed, vy: aim.y * shot.speed,
      color, hostile, charged, radius: hostile ? 4 : charged ? 4 : 3, damage: shot.damage,
      pierce: shot.pierce, hitIds: [], expires: this.tick + 165,
    })
  }

  private updateEnemies() {
    for (const target of this.targets) {
      const { data } = target
      if (target.hp <= 0 || !data.fire) continue
      const phase = (this.tick + target.id * 19) % data.cycle
      const lockAt = data.cycle - data.windup
      target.warning = phase >= lockAt
      if (phase === lockAt) target.aim = angleTo(target, this.player)
      if (target.warning) continue
      if (phase === 0) {
        const shot = data.fire
        this.pattern(target.aim, shot, angle => this.spawnBullet(target, angle, shot, true, false, '#ff927f'))
      }
      if (data.behavior === 'skimmer') {
        const aim = direction(angleTo(target, this.player))
        const pace = distance(target, this.player) > 69 ? 1 : -0.7
        moveAxis(target, 'x', aim.x * data.speed * DT * pace, data.radius, this.room.platforms)
        moveAxis(target, 'y', aim.y * data.speed * DT * pace, data.radius, this.room.platforms)
      }
      if (data.behavior === 'boss') {
        const x = target.origin.x + Math.sin(this.tick / data.speed) * 91
        moveAxis(target, 'x', clamp(x - target.x, -2, 2), data.radius, this.room.platforms)
      }
    }
  }

  private updateBullets() {
    const player = this.player
    let remaining = 0
    for (const bullet of this.bullets) {
      if (bullet.expires <= this.tick) continue
      const next = { x: bullet.x + bullet.vx * DT, y: bullet.y + bullet.vy * DT }
      let blockedAt = Infinity
      for (const wall of this.room.platforms) {
        blockedAt = Math.min(blockedAt, segmentRect(bullet, next, pad(wall, bullet.radius)))
      }
      if (bullet.hostile) {
        const hit = segmentCircle(bullet, next, player, player.radius + bullet.radius)
        if (hit < blockedAt) {
          if (!player.invulnerable && player.hp > 0) {
            player.hp = Math.max(0, player.hp - bullet.damage)
            player.invulnerable = feel.invulnerableTicks
            this.sounds.push('hurt')
            this.effects.push({ x: player.x, y: player.y, color: bullet.color, expires: this.tick + 15 })
          }
          continue
        }
      } else {
        const hits: { target: Target; at: number }[] = []
        for (const target of this.targets) {
          if (target.hp <= 0 || bullet.hitIds.includes(target.id)) continue
          if (this.room.kind === 'training' && (this.tutorial === 'charge') !== bullet.charged) continue
          const at = segmentCircle(bullet, next, target, target.data.radius + bullet.radius)
          if (at < blockedAt) hits.push({ target, at })
        }
        hits.sort((a, b) => a.at - b.at)
        for (const { target, at } of hits) {
          target.hp = Math.max(0, target.hp - bullet.damage)
          target.flash = this.tick + 6
          bullet.hitIds.push(target.id)
          this.sounds.push('hit')
          this.effects.push({ x: target.x, y: target.y, color: bullet.color, expires: this.tick + 15 })
          if (bullet.pierce-- <= 0) {
            blockedAt = at
            break
          }
        }
      }
      if (blockedAt !== Infinity || !inside(next, FIELD)) continue
      bullet.x = next.x
      bullet.y = next.y
      this.bullets[remaining++] = bullet
    }
    this.bullets.length = remaining
  }
}
