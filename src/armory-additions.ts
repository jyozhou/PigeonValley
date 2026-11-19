import type { Accessory, ChargeAttack, Shot, TapAttack } from './content.ts'

export const expeditionTaps: readonly TapAttack[] = [
  {
    id: 'star-seed', name: '星种铃', family: '击乐', color: '#edb8ff', voice: 'chime',
    notes: '六枚短程音弹向四周散开，适合飞进敌群。每次消耗两格弹药。',
    shot: { count: 6, spread: 360, gap: 0, speed: 375, damage: 2, pierce: 0, life: 25 },
    cooldown: 19, ammoCost: 2,
  },
]

export const mirroredTap: TapAttack & { shot: Shot & { mirrorCurve: true } } = {
  id: 'laurel-harp', name: '桂羽琴', family: '弦乐', color: '#ffc180', voice: 'zither',
  notes: '两枚音弹从瞄准线两侧飞出，在中距离重新合拢。',
  shot: { count: 2, spread: 38, gap: 0, speed: 530, damage: 2, pierce: 0, life: 42, curve: 1.72, mirrorCurve: true },
  cooldown: 16, ammoCost: 1,
}

export const expeditionCharges: readonly ChargeAttack[] = [
  {
    id: 'heron-whistle', name: '鹭喙哨', family: '管乐', color: '#c3d5fe', voice: 'reed',
    notes: '蓄得快，只发一枚高速长程音弹。适合抓住敌人短暂露出的空当。',
    shot: { count: 1, spread: 0, gap: 0, speed: 810, damage: 6, pierce: 0, life: 52 },
    cooldown: 17, modifiers: { haste: .16 },
  },
  {
    id: 'wick-drum', name: '灯芯鼓', family: '击乐', color: '#ff9373', voice: 'drum',
    notes: '三枚重音依次飞出，命中时震击附近未被遮挡的敌人。',
    shot: { count: 3, spread: 27, gap: 8, speed: 355, damage: 3, pierce: 0, life: 58,
      splash: { radius: 56, scale: .5 } },
    cooldown: 22,
  },
]

export const expeditionCharms: readonly Accessory[] = [
  {
    id: 'dawn-sash', name: '晨鸣绶带', family: '饰品', color: '#ffd393',
    notes: '蓄力速度提高 28%，弹药上限减一。',
    ammo: -1, reloadScale: 1, flightScale: 1, protectionScale: 1, modifiers: { haste: .28 },
  },
  {
    id: 'ground-star', name: '落星踝铃', family: '饰品', color: '#a2f1d5',
    notes: '从地面起跳时向目标发出追音，踩中敌人时震击周围。反向弹跳减速 10%。',
    ammo: 0, reloadScale: 1, flightScale: .90, protectionScale: 1, modifiers: { jumpShot: 1, stompBurst: 2 },
  },
  {
    id: 'toll-cord', name: '商旅结', family: '饰品', color: '#f6b65f',
    notes: '羽币收益提高 35%。商店售价减一，最低一枚。补弹间隔延长约 18%。',
    ammo: 0, reloadScale: 1.18, flightScale: 1, protectionScale: 1, modifiers: { coins: .35, bargain: 1 },
  },
]

export const expeditionGearIds = new Set([...expeditionTaps, mirroredTap, ...expeditionCharges, ...expeditionCharms].map(item => item.id))
