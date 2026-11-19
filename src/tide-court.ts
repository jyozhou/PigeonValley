import type { AttackKind, Room, Shot } from './content.ts'
import type { Offer } from './save.ts'

export const TIDE_COURT_ID = 'tide-court'
export const TIDE_COURT_DEPTH = 6
export const tideEchoReach = 42
export const tideCourtReward = { slot: 'charge', id: 'moonchime', affixes: ['haste', 'lining'] } satisfies Offer

export const tideCourtRoom = {
  id: TIDE_COURT_ID,
  name: '潮镜庭',
  hint: '听潮鸮卷起两道回潮。躲进桥影，听过第二声再飞。',
  kind: 'boss',
  region: 'tidal',
  start: { x: 133, y: 644 },
  platforms: [
    { x: 62, y: 478, w: 96, h: 14 },
    { x: 389, y: 450, w: 112, h: 17 },
    { x: 242, y: 602, w: 82, h: 14 },
  ],
  spawns: [{ x: 283, y: 348, enemy: 'tide-owl' }],
  rewardIds: ['reed', 'zither', 'horn'],
  chestGear: tideCourtReward,
} satisfies Omit<Room, 'region'> & { region: 'tidal' }

const tideShot = (count: number, spread: number, gap: number, speed: number, life: number, curve?: number): Shot =>
  ({ count, spread, gap, speed, life, damage: 1, pierce: 0, ...(curve !== undefined ? { curve } : {}) })
const tideAttack = (kind: AttackKind, shot: Shot, cycle: number, windup: number, offset = 0) =>
  ({ kind, shot, cycle, windup, offset })

export const tideOwl = {
  id: 'tide-owl',
  behavior: 'boss' as const,
  hp: 42,
  radius: 27,
  speed: 104,
  period: 8.4,
  phases: [
    { atHp: 42, attacks: [
      tideAttack('arc', tideShot(5, 74, 7, 173, 136, .85), 119, 42, -.20),
      tideAttack('fan', tideShot(6, 103, 0, 201, 139), 109, 35),
    ] },
    { atHp: 20, attacks: [
      { ...tideAttack('rails', tideShot(4, 0, 0, 251, 142), 86, 43, Math.PI - .10), interleaveReply: true as const },
      tideAttack('arc', tideShot(6, 115, 6, 193, 130, -.95), 121, 44, .16),
      { ...tideAttack('rails', tideShot(4, 0, 0, 251, 142), 125, 48, Math.PI + .10), interleaveReply: true as const },
    ] },
  ],
}

export const tideCourtHint = ['潮镜庭', '星窑停火的夜，雏鸟从潮门下渡水。', '守潮者留下记号：停羽不指路，留一声在原处。']
export const tideCourtCoda = ['潮镜回声', '第一声落在水里，第二声从远岸回来。', '阿翎终于听清，谷里留的静默也是归途。']
