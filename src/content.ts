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
  {
    id: 'zither', name: '霜弦筝', family: '弦乐', color: '#c9c0ff',
    notes: '宽扇形点射。贴近敌人时能叠加多枚音弹。',
    tap: shot(5, 53, 0, 455, 1),
    charge: shot(8, 72, 0, 500, 2),
    cooldown: 15,
  },
  {
    id: 'horn', name: '陶鸣号', family: '管乐', color: '#ffc4a5',
    notes: '点射是快而重的单音。蓄射三连发，可贯穿。',
    tap: shot(1, 0, 0, 710, 3),
    charge: shot(3, 0, 7, 735, 4, 2),
    cooldown: 20,
  },
]

export const STARTER = instruments[0]
export const instrumentById = (id: string) => instruments.find(instrument => instrument.id === id)

type Behavior = 'dummy' | 'turret' | 'skimmer' | 'patrol' | 'weave' | 'boss'
interface EnemyDefinition {
  id: string
  behavior: Behavior
  hp: number
  radius: number
  cycle: number
  windup: number
  speed: number
  fire?: Shot
  alternate?: Shot
}
export const enemies: EnemyDefinition[] = [
  { id: 'practice', behavior: 'dummy', hp: 1, radius: 15, cycle: 0, windup: 0, speed: 0 },
  { id: 'sentry', behavior: 'turret', hp: 4, radius: 13, cycle: 119, windup: 29, speed: 0, fire: shot(3, 31, 0, 175, 1) },
  { id: 'skimmer', behavior: 'skimmer', hp: 5, radius: 14, cycle: 106, windup: 26, speed: 65, fire: shot(1, 0, 0, 205, 1) },
  { id: 'keeper', behavior: 'boss', hp: 36, radius: 27, cycle: 96, windup: 32, speed: 70, fire: shot(7, 100, 0, 190, 1) },
  { id: 'drummer', behavior: 'turret', hp: 7, radius: 15, cycle: 137, windup: 33, speed: 0, fire: shot(8, 360, 0, 151, 1) },
  { id: 'lantern', behavior: 'patrol', hp: 6, radius: 13, cycle: 122, windup: 30, speed: 64, fire: shot(3, 42, 0, 182, 1) },
  { id: 'needle', behavior: 'turret', hp: 5, radius: 11, cycle: 122, windup: 36, speed: 0, fire: shot(2, 7, 0, 294, 1) },
  { id: 'weaver', behavior: 'weave', hp: 8, radius: 14, cycle: 131, windup: 32, speed: 58,
    fire: shot(4, 67, 0, 171, 1), alternate: shot(6, 360, 0, 151, 1) },
  { id: 'chorus', behavior: 'boss', hp: 52, radius: 29, cycle: 111, windup: 36, speed: 90,
    fire: shot(9, 117, 0, 203, 1), alternate: shot(12, 360, 0, 158, 1) },
]
export const enemyById = (id: string) => enemies.find(enemy => enemy.id === id)

export interface Room {
  id: string
  name: string
  hint: string
  kind: 'training' | 'combat' | 'boss'
  region?: 'wind' | 'hollow'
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
    spawns: [spawn('keeper', 179, 210)], rewardIds: ['zither', 'horn'],
  },
  {
    id: 'arch', name: '长风拱', hint: '绕过高台，从侧面逼近哨兵', kind: 'combat', start,
    platforms: [platform(31, 392, 102), platform(199, 330, 104), platform(107, 216, 64)],
    spawns: [spawn('sentry', 248, 249), spawn('sentry', 94, 317)], rewardIds: ['plucked', 'reed', 'zither'],
  },
  {
    id: 'perch', name: '归羽台', hint: '跟上巡游的灯盏，再找出手角度', kind: 'combat', start,
    platforms: [platform(207, 404, 106), platform(42, 273, 94)],
    spawns: [spawn('lantern', 202, 245), spawn('skimmer', 119, 342)], rewardIds: ['reed', 'zither'],
  },
  {
    id: 'kiln', name: '星窑入口', hint: '避开沿直线飞来的快弹', kind: 'combat', region: 'hollow', start,
    platforms: [platform(190, 413, 111), platform(57, 288, 97)],
    spawns: [spawn('needle', 218, 246), spawn('lantern', 127, 211)], rewardIds: ['zither', 'horn'],
  },
  {
    id: 'drums', name: '回声阶', hint: '两波环形弹幕交错，等空隙再飞', kind: 'combat', region: 'hollow', start,
    platforms: [platform(37, 382, 79), platform(239, 399, 73), platform(126, 248, 70)],
    spawns: [spawn('drummer', 130, 321), spawn('drummer', 252, 224)], rewardIds: ['reed', 'zither', 'horn'],
  },
  {
    id: 'loom', name: '织音廊', hint: '巡飞者会交替发出扇形和环形弹幕', kind: 'combat', region: 'hollow', start,
    platforms: [platform(145, 382, 70), platform(51, 289, 72), platform(244, 291, 57)],
    spawns: [spawn('weaver', 176, 231), spawn('needle', 261, 357)], rewardIds: ['plucked', 'horn'],
  },
  {
    id: 'glass', name: '琉璃渠', hint: '快弹会封住低处斜线，从上方绕过去', kind: 'combat', region: 'hollow', start,
    platforms: [platform(112, 416, 89), platform(249, 334, 69), platform(51, 226, 75)],
    spawns: [spawn('needle', 242, 255), spawn('needle', 152, 336), spawn('skimmer', 91, 302)],
    rewardIds: ['reed', 'zither'],
  },
  {
    id: 'lanterns', name: '游灯房', hint: '两盏游灯会在不同高度出手', kind: 'combat', region: 'hollow', start,
    platforms: [platform(22, 389, 84), platform(225, 421, 89), platform(132, 268, 93)],
    spawns: [spawn('lantern', 175, 222), spawn('lantern', 200, 326), spawn('drummer', 249, 272)],
    rewardIds: ['zither', 'horn'],
  },
  {
    id: 'furnace', name: '旧炉台', hint: '低处有掩体，小心追得更近的飞掠者', kind: 'combat', region: 'hollow', start,
    platforms: [platform(148, 434, 79), platform(49, 312, 64), platform(236, 301, 72)],
    spawns: [spawn('drummer', 178, 257), spawn('weaver', 259, 222), spawn('skimmer', 116, 270)],
    rewardIds: ['reed', 'horn'],
  },
  {
    id: 'heart', name: '星窑和鸣', hint: '看清环形或扇形预警，再侧移蓄射', kind: 'boss', region: 'hollow', start,
    platforms: [platform(23, 423, 72), platform(266, 411, 65)],
    spawns: [spawn('chorus', 180, 219)], rewardIds: [],
  },
]

export const roomById = (id: string) => rooms.find(room => room.id === id)

function validateShot(pattern: Shot, id: string) {
  if (!Number.isInteger(pattern.count) || pattern.count < 1 || pattern.count > 64 ||
      !Number.isInteger(pattern.gap) || pattern.gap < 0 ||
      !Number.isInteger(pattern.pierce) || pattern.pierce < 0 ||
      !Number.isFinite(pattern.spread) || pattern.spread < 0 || pattern.spread > 360 ||
      !Number.isFinite(pattern.speed) || pattern.speed <= 0 || !Number.isInteger(pattern.damage) || pattern.damage <= 0) {
    throw new Error('Invalid shot pattern in ' + id)
  }
}

export function validateContent() {
  for (const list of [instruments, enemies, [training, ...rooms]]) {
    if (new Set(list.map(item => item.id)).size !== list.length) throw new Error('Duplicate content ID')
  }
  for (const { id, tap, charge, cooldown } of instruments) {
    validateShot(tap, id)
    validateShot(charge, id)
    if (!Number.isInteger(cooldown) || cooldown < 1) throw new Error('Invalid cooldown in ' + id)
  }
  for (const enemy of enemies) {
    const { id, hp, radius, speed, cycle, windup, fire, alternate, behavior } = enemy
    if (!Number.isInteger(hp) || hp < 1 || !Number.isFinite(radius) || radius <= 0 ||
        !Number.isFinite(speed) || speed < 0 || (speed === 0 && behavior !== 'dummy' && behavior !== 'turret')) {
      throw new Error('Invalid enemy stats in ' + id)
    }
    if (behavior === 'dummy') continue
    if (!fire || !Number.isInteger(cycle) || !Number.isInteger(windup) || windup < 1 || cycle <= windup) {
      throw new Error('Invalid enemy attack timing in ' + id)
    }
    for (const pattern of alternate ? [fire, alternate] : [fire]) {
      validateShot(pattern, id)
      if (pattern.gap !== 0) throw new Error('Enemy attacks must fire together in ' + id)
    }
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
}
