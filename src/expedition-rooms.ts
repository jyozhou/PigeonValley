import type { Room } from './content.ts'
import { tideApproachStories } from './tide-approach.ts'

const start = { x: 138, y: 643 }
const ledge = (x: number, y: number, w: number) => ({ x, y, w, h: 10 })

export const expeditionRooms: readonly Room[] = [
  {
    id: 'side-bells', name: '侧铃渡', hint: '风结的弧音会绕到身后，可在石阶间折返。', kind: 'combat', start,
    platforms: [ledge(42, 549, 127), ledge(236, 430, 109), ledge(396, 611, 137)],
    spawns: [{ enemy: 'wind-knot', x: 319, y: 347 }, { enemy: 'sentry', x: 445, y: 469 }],
    rewardIds: ['plucked', 'reed'],
  },
  {
    id: 'wing-curtain', name: '翼帘台', hint: '贴着短桥过风口，别在飞掠者的正前方停住。', kind: 'combat', start,
    platforms: [ledge(72, 455, 131), ledge(237, 550, 95), ledge(416, 417, 123), ledge(412, 632, 86)],
    spawns: [{ enemy: 'sail-ray', x: 222, y: 309 }, { enemy: 'wind-knot', x: 343, y: 434 },
      { enemy: 'sentry', x: 466, y: 524 }],
    rewardIds: ['zither', 'reed'],
  },
  {
    id: 'cool-flue', name: '余烬冷廊', hint: '等快弹撞上炉架，再穿过冷风口。', kind: 'combat', region: 'hollow', start,
    platforms: [ledge(48, 507, 164), ledge(266, 588, 120), ledge(411, 557, 124)],
    spawns: [{ enemy: 'needle', x: 409, y: 375 }, { enemy: 'lantern', x: 221, y: 457 }],
    rewardIds: ['reed', 'horn'],
  },
  {
    id: 'ember-bridge', name: '燃星栈', hint: '沿着炉壁换道，避开织音和快弹交错的竖井。', kind: 'combat', region: 'hollow', start,
    platforms: [ledge(42, 569, 148), ledge(229, 403, 96), ledge(401, 498, 138), ledge(291, 665, 138)],
    spawns: [{ enemy: 'weaver', x: 277, y: 318 }, { enemy: 'needle', x: 406, y: 431 },
      { enemy: 'cinder-moth', x: 419, y: 574 }],
    rewardIds: ['zither', 'horn'],
  },
]

export const expeditionStories: Readonly<Partial<Record<string, readonly string[]>>> = {
  'side-bells': ['侧铃渡', '雾浓时，回巢的鸟会在石阶下等第二声铃。', '阿翎小时候常把第一声和第二声数反。'],
  'wing-curtain': ['翼帘台', '镇上的人曾把旧翅布缝成旗，借风修好了断桥。', '散落的羽币里，还夹着几枚给返乡人的路费。'],
  'cool-flue': ['余烬冷廊', '熄炉之后，最后一缕热气要顺着这条廊走。', '守炉人把它收进匣中，留作风门的备用火种。'],
  'ember-bridge': ['燃星栈', '学徒从这座小栈把冷却的星屑运往风钟。', '炉壁最高处刻了一只鸟，翅尖指着回家的方向。'],
  ...tideApproachStories,
}
