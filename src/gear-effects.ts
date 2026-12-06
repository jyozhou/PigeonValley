type ModifierChannel = 'tap' | 'charge' | 'accessory'
export const elements = ['fire', 'ice', 'thunder', 'poison'] as const
export type Element = typeof elements[number]
export const elementArt: Record<Element, { name: string; color: string }> = {
  fire: { name: '火', color: '#ff9969' }, ice: { name: '冰', color: '#a5eaff' },
  thunder: { name: '雷', color: '#d5a4ff' }, poison: { name: '毒', color: '#b9e976' },
}

export interface GearStats {
  attack?: number; speed?: number; range?: number
  crit?: number; critDamage?: number; haste?: number; chargeLevels?: number
  ammo?: number; reload?: number; protection?: number
  shield?: number; parry?: number
  jumpShot?: number; revenge?: number; stompBurst?: number
  coins?: number; bargain?: number
}

type ElementEffect = { element: Element; kind: 'inflict' | 'bonus' | 'rupture'; value: number; requiresStatus?: true }
type Affix = { id: string; label: string; badge: string; slots: readonly ModifierChannel[]; stats?: GearStats; element?: ElementEffect }
const any = ['tap', 'charge', 'accessory'] as const
const weapons = ['tap', 'charge'] as const
const affix = (id: string, label: string, badge: string, slots: readonly ModifierChannel[], stats: GearStats): Affix => ({ id, label, badge, slots, stats })

export const affixes: readonly Affix[] = [
  affix('attack', '强音 +35%', '强音', weapons, { attack: .35 }),
  affix('velocity', '弹速 +25%', '弹速', ['tap'], { speed: .25 }),
  affix('distance', '射程 +30%', '射程', ['tap'], { range: .30 }),
  affix('keen', '暴击率 +12%', '暴击', any, { crit: .12 }),
  affix('bright', '暴伤 +35%', '暴伤', any, { critDamage: .35 }),
  affix('haste', '蓄力速度 +25%', '快蓄', any, { haste: .25 }),
  affix('depth', '蓄力上限 +2', '蓄+2', ['charge'], { chargeLevels: 2 }),
  affix('long-coda', '蓄力上限 +3', '蓄+3', ['charge'], { chargeLevels: 3 }),
  affix('stock', '弹量 +3', '弹量', ['accessory'], { ammo: 3 }),
  affix('recovery', '回弹速度 +25%', '快补', any, { reload: .25 }),
  affix('afterglow', '无敌时长 +25%', '保护', ['accessory'], { protection: .25 }),
  affix('veil', '蓄力护盾 +2', '盾+2', ['charge'], { shield: 2 }),
  affix('lining', '蓄力护盾 +1', '盾+1', ['charge'], { shield: 1 }),
  affix('slip', '蓄力闪避', '闪避', ['charge'], { parry: 1 }),
  affix('uplift', '起跳追音', '追音', ['accessory'], { jumpShot: 2 }),
  affix('rebuke', '受击反响', '反响', ['accessory'], { revenge: 3 }),
  affix('downbeat', '踩踏震波', '震波', ['accessory'], { stompBurst: 2 }),
  affix('fortune', '羽币收益 +50%', '羽币', ['accessory'], { coins: .5 }),
  affix('frugal', '房间服务费 −1', '减费', ['accessory'], { bargain: 1 }),
  ...elements.flatMap((element): Affix[] => [
    { id: `${element}-note`, label: `${elementArt[element].name}音 30%`, badge: `${elementArt[element].name}音`, slots: weapons, element: { element, kind: 'inflict', value: .30 } },
    { id: `${element}-echo`, label: `对${elementArt[element].name}态增伤 35%`, badge: `${elementArt[element].name}伤`, slots: weapons, element: { element, kind: 'bonus', value: .35 } },
    { id: `${element}-burst`, label: `${elementArt[element].name}击破爆发 40%`, badge: `${elementArt[element].name}爆`, slots: weapons, element: { element, kind: 'rupture', value: .40 } },
  ]),
]

const byId = new Map(affixes.map(value => [value.id, value]))
export const affixById = (id: string) => byId.get(id)
export const maxAffixes = 2

export function validAffixes(slot: ModifierChannel | 'weapon', value: unknown) {
  if (slot === 'weapon') return value === undefined || Array.isArray(value) && value.length === 0
  return value === undefined || Array.isArray(value) && value.length <= maxAffixes && new Set(value).size === value.length &&
    value.every(id => typeof id === 'string' && affixById(id)?.slots.includes(slot))
}

export function resolveModifiers(slot: ModifierChannel, base: GearStats | undefined, ids: readonly string[] = []) {
  const stats = { ...base }
  const effects: ElementEffect[] = []
  for (const id of ids) {
    const modifier = affixById(id)
    if (!modifier?.slots.includes(slot)) continue
    for (const [key, value] of Object.entries(modifier.stats ?? {}) as [keyof GearStats, number][]) {
      stats[key] = (stats[key] ?? 0) + value
    }
    if (modifier.element) effects.push(modifier.element)
  }
  return { stats, effects }
}

export const defense = { maxShield: 5, parryWindow: 24, parryCooldown: 300, protection: 20 }
export const elementRules = { fireDuration: 72, iceDuration: 84, thunderDuration: 96, poisonDuration: 132,
  poisonInterval: 36, iceSlow: .57, iceDelay: 17, thunderRadius: 101, ruptureRadius: 67 }
