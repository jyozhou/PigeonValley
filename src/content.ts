import { FIELD, PLAYER_RADIUS } from './config.ts'
import { inside, pad, type Point, type Rect } from './math.ts'

interface Shot {
  count: number
  spread: number
  gap: number
  speed: number
  damage: number
  pierce: number
}
export interface Instrument {
  id: string
  name: string
  family: string
  notes: string
  color: string
  tap: Shot
  charge: Shot
  cooldown: number
}

const shot = (count: number, spread: number, gap: number, speed: number, damage: number, pierce = 0): Shot =>
  ({ count, spread, gap, speed, damage, pierce })

export const instruments: Instrument[] = [
  {
    id: 'plucked', name: '羽弦琴', family: '弦乐', color: '#f8d28b',
    notes: '点射同时发出三枚音弹。蓄射打出扇形齐射。',
    tap: shot(3, 18, 0, 510, 1),
    charge: shot(5, 43, 0, 550, 2),
    cooldown: 11,
  },
  {
    id: 'reed', name: '苇叶笛', family: '管乐', color: '#9ae8df',
    notes: '音弹沿一条直线依次发出。蓄射能贯穿敌人。',
    tap: shot(3, 0, 5, 560, 1),
    charge: shot(4, 0, 4, 690, 3, 1),
    cooldown: 18,
  },
]

export const STARTER = instruments[0]
export const instrumentById = (id: string) => instruments.find(instrument => instrument.id === id)

type Behavior = 'dummy' | 'turret' | 'skimmer' | 'boss'
interface EnemyDefinition {
  id: string
  behavior: Behavior
  hp: number
  radius: number
  cycle: number
  windup: number
  speed: number
  fire?: Shot
}
export const enemies: EnemyDefinition[] = [
  { id: 'practice', behavior: 'dummy', hp: 1, radius: 15, cycle: 0, windup: 0, speed: 0 },
  { id: 'sentry', behavior: 'turret', hp: 4, radius: 13, cycle: 119, windup: 29, speed: 0, fire: shot(3, 31, 0, 175, 1) },
  { id: 'skimmer', behavior: 'skimmer', hp: 5, radius: 14, cycle: 106, windup: 26, speed: 65, fire: shot(1, 0, 0, 205, 1) },
  { id: 'keeper', behavior: 'boss', hp: 36, radius: 27, cycle: 96, windup: 32, speed: 70, fire: shot(7, 100, 0, 190, 1) },
]
export const enemyById = (id: string) => enemies.find(enemy => enemy.id === id)

export interface Room {
  id: string
  name: string
  hint: string
  kind: 'training' | 'combat' | 'boss'
  start: Point
  platforms: Rect[]
  spawns: (Point & { enemy: string })[]
  rewardIds: string[]
}

const platform = (x: number, y: number, w: number): Rect => ({ x, y, w, h: 10 })
const spawn = (enemy: string, x: number, y: number) => ({ enemy, x, y })
const start = { x: 83, y: 460 }

export const training: Room = {
  id: 'training', name: '风铃练习房', hint: '', kind: 'training', start,
  platforms: [platform(25, 478, 115), platform(220, 384, 93), platform(55, 271, 85)],
  spawns: [spawn('practice', 244, 346), spawn('practice', 188, 211)], rewardIds: [],
}

export const rooms: Room[] = [
  {
    id: 'gate', name: '风门', hint: '先躲过定点哨兵的扇形弹幕', kind: 'combat', start,
    platforms: [platform(25, 479, 123), platform(224, 373, 91), platform(71, 255, 78)],
    spawns: [spawn('sentry', 230, 310)], rewardIds: ['reed'],
  },
  {
    id: 'slope', name: '鸣坡', hint: '两座哨兵交错封路', kind: 'combat', start,
    platforms: [platform(77, 345, 80), platform(215, 413, 100)],
    spawns: [spawn('sentry', 94, 295), spawn('sentry', 250, 272)], rewardIds: ['plucked', 'reed'],
  },
  {
    id: 'reeds', name: '苇窗', hint: '飞掠者会追着你调整位置', kind: 'combat', start,
    platforms: [platform(26, 423, 76), platform(242, 320, 91), platform(100, 235, 60)],
    spawns: [spawn('skimmer', 137, 306), spawn('skimmer', 248, 225)], rewardIds: ['plucked', 'reed'],
  },
  {
    id: 'bridge', name: '空桥', hint: '哨兵与飞掠者同时出动', kind: 'combat', start,
    platforms: [platform(120, 384, 120), platform(42, 251, 62)],
    spawns: [spawn('sentry', 237, 273), spawn('skimmer', 109, 221)], rewardIds: ['plucked', 'reed'],
  },
  {
    id: 'bell', name: '回音钟守', hint: '等扇形弹幕发出，再变向还击', kind: 'boss', start,
    platforms: [platform(26, 413, 75), platform(255, 407, 79)],
    spawns: [spawn('keeper', 179, 210)], rewardIds: [],
  },
]

export const roomById = (id: string) => rooms.find(room => room.id === id)
export function validateContent() {
  for (const list of [instruments, enemies, [training, ...rooms]]) {
    if (new Set(list.map(item => item.id)).size !== list.length) throw new Error('Duplicate content ID')
  }
  for (const { id, tap, charge, cooldown } of instruments) {
    for (const pattern of [tap, charge]) {
      if (!Number.isInteger(pattern.count) || pattern.count < 1 || pattern.count > 64 ||
          !Number.isInteger(pattern.gap) || pattern.gap < 0 ||
          !Number.isInteger(pattern.pierce) || pattern.pierce < 0 ||
          !Number.isFinite(pattern.spread) || pattern.spread < 0 || pattern.spread > 360 ||
          !Number.isFinite(pattern.speed) || pattern.speed <= 0 || !Number.isInteger(pattern.damage) || pattern.damage <= 0) {
        throw new Error('Invalid shot pattern in ' + id)
      }
    }
    if (!Number.isInteger(cooldown) || cooldown < 1) throw new Error('Invalid cooldown in ' + id)
  }
  for (const room of [training, ...rooms]) {
    for (const rect of room.platforms) {
      if (rect.w <= 0 || rect.h <= 0 ||
          ![rect, { x: rect.x + rect.w, y: rect.y + rect.h }].every(point => inside(point, FIELD))) {
        throw new Error('Platform outside ' + room.id)
      }
    }
    const canSpawn = (p: Point, radius: number) =>
      inside(p, pad(FIELD, -radius)) && !room.platforms.some(wall => inside(p, pad(wall, radius)))
    if (!canSpawn(room.start, PLAYER_RADIUS) || !room.spawns.length) throw new Error('Invalid room ' + room.id)
    for (const spawn of room.spawns) {
      const enemy = enemyById(spawn.enemy)
      if (!enemy || !canSpawn(spawn, enemy.radius)) throw new Error('Invalid spawn in ' + room.id)
    }
    if (room.rewardIds.some(id => !instrumentById(id))) throw new Error('Unknown reward in ' + room.id)
  }
  if (rooms.filter(room => room.kind === 'combat' && room.id !== 'gate').length < 2 ||
      !rooms.some(room => room.id === 'gate') || !rooms.some(room => room.kind === 'boss')) {
    throw new Error('A short run needs a starting room, two branches and a boss')
  }
}
