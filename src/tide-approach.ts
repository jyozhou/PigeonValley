import type { AttackKind, ChargeAttack, Room, Shot } from './content.ts'

const start = { x: 138, y: 643 }

export const aftertone = {
  id: 'aftertone', name: '返照磬', family: '击乐', color: '#9cd3ff', voice: 'chime', chestOnly: true,
  notes: '音弹撞上实体地形会反弹一次。长按拖动可看见反弹路径。',
  shot: { count: 1, spread: 0, gap: 0, speed: 610, damage: 5, pierce: 0, life: 68, ricochet: true },
  cooldown: 22,
} satisfies ChargeAttack

export const tideApproachRooms: readonly Room[] = [
  {
    id: 'moon-arcade',
    name: '倒月水廊',
    hint: '镜壳的弧音会绕近桥沿，穿过石跨后再向另一岸折返。',
    kind: 'combat',
    region: 'tidal',
    form: 'wide',
    start,
    platforms: [
      { x: 48, y: 488, w: 126, h: 14 },
      { x: 219, y: 424, w: 115, h: 13 },
      { x: 390, y: 500, w: 134, h: 15 },
      { x: 184, y: 613, w: 123, h: 13 },
    ],
    spawns: [
      { enemy: 'tide-mirror', x: 186, y: 381 },
      { enemy: 'porcelain-ray', x: 354, y: 313 },
      { enemy: 'tide-mirror', x: 466, y: 582 },
    ],
    rewardIds: ['reed', 'zither'],
  },
  {
    id: 'feather-lock',
    name: '泊羽涵洞',
    hint: '浮瓷鳐横掠竖井，环音散开后会补一记快音。',
    kind: 'combat',
    region: 'tidal',
    form: 'shaft',
    start,
    platforms: [
      { x: 54, y: 546, w: 118, h: 14 },
      { x: 387, y: 437, w: 115, h: 15 },
      { x: 59, y: 326, w: 115, h: 14 },
      { x: 227, y: 496, w: 103, h: 12 },
    ],
    spawns: [
      { enemy: 'tide-mirror', x: 414, y: 273 },
      { enemy: 'porcelain-ray', x: 274, y: 379 },
      { enemy: 'tide-mirror', x: 114, y: 470 },
    ],
    rewardIds: ['reed', 'horn'],
    chestGear: { slot: 'charge', id: aftertone.id, affixes: ['haste'] },
  },
]

export const tideApproachStories: Readonly<Partial<Record<string, readonly string[]>>> = {
  'moon-arcade': ['倒月水廊', '月影贴着石桥走，夜行的雏鸟在桥下认水路。', '廊边旧谱少画了一拍，水上的回声却从不唱错。'],
  'feather-lock': ['泊羽涵洞', '群鸟渡闸以前，总把翅影留在水上歇一会儿。', '守潮人说，水声自己认得方向，不必催它。'],
}

const note = (count: number, spread: number, gap: number, speed: number, life: number, curve?: number): Shot =>
  ({ count, spread, gap, speed, life, damage: 1, pierce: 0, ...(curve !== undefined ? { curve } : {}) })
const attack = (kind: AttackKind, shot: Shot, cycle: number, windup: number, offset = 0) =>
  ({ kind, shot, cycle, windup, offset })

export const tideApproachEnemies = [
  {
    id: 'tide-mirror',
    behavior: 'turret' as const,
    hp: 7,
    radius: 14,
    speed: 0,
    phases: [{ atHp: 7, attacks: [
      attack('arc', note(3, 58, 4, 176, 124, .9), 144, 44, -.17),
      attack('burst', note(2, 10, 8, 234, 122), 128, 42),
    ] }],
  },
  {
    id: 'porcelain-ray',
    behavior: 'weave' as const,
    hp: 6,
    radius: 13,
    speed: 106,
    period: 5.8,
    phases: [{ atHp: 6, attacks: [
      attack('ring', note(6, 360, 0, 144, 128), 151, 41),
      attack('aimed', note(1, 0, 0, 226, 112), 98, 33),
    ] }],
  },
]
