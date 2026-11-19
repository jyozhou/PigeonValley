import { randomSource } from './math.ts'

export const CARD_LAYOUT = 7
export type RoomForm = 'compact' | 'wide' | 'shaft' | 'flat'
export type RoomCardId = 'first-bell' | 'murmuration' | 'choir' | 'star-tower' | 'moon-road' | 'gold-kite' | 'wayfarer' | 'white-roost'
export interface RoomCard {
  id: RoomCardId
  title: string
  form: RoomForm
  color: string
  foes: readonly [min: number, max: number]
  kind: 'regular' | 'recovery' | 'risk'
  healing?: number
  extraGear?: true
  coinRate?: number
  energyRate?: number
  shop?: true
}

const deck = {
  'first-bell': { id: 'first-bell', title: '初鸣之羽', form: 'compact', color: '#e3cea0', foes: [1, 1], kind: 'regular' },
  murmuration: { id: 'murmuration', title: '万羽来潮', form: 'wide', color: '#efafb1', foes: [5, 7], kind: 'risk' },
  choir: { id: 'choir', title: '群铃合鸣', form: 'compact', color: '#ebbd93', foes: [4, 5], kind: 'risk', extraGear: true },
  'star-tower': { id: 'star-tower', title: '攀星之塔', form: 'shaft', color: '#cbb6eb', foes: [3, 4], kind: 'regular', energyRate: 2 },
  'moon-road': { id: 'moon-road', title: '渡月平川', form: 'flat', color: '#add6dc', foes: [2, 3], kind: 'recovery', healing: 1 },
  'gold-kite': { id: 'gold-kite', title: '驮金之鸢', form: 'wide', color: '#f7d68f', foes: [3, 4], kind: 'risk', coinRate: 2 },
  wayfarer: { id: 'wayfarer', title: '旅人灯火', form: 'flat', color: '#f2b99b', foes: [2, 3], kind: 'regular', shop: true },
  'white-roost': { id: 'white-roost', title: '白羽栖枝', form: 'compact', color: '#c0dcc0', foes: [2, 3], kind: 'recovery', healing: 2 },
} satisfies Record<RoomCardId, RoomCard>

const gentleRooms = new Set(['slope', 'reeds', 'drums', 'glass'])
const gentleDeck = [deck['white-roost'], deck['moon-road'], deck['star-tower'], deck.wayfarer]
const crowdedDeck = [deck.murmuration, deck.choir, deck['gold-kite']]

export function roomCard(room: { id: string; kind: string }, seed: number, depth: number): RoomCard | undefined {
  if (room.kind !== 'combat') return
  if (room.id === 'gate') return deck['first-bell']
  if (room.id === 'kiln') return deck.wayfarer
  let salt = Math.imul(depth + 1, 0x85ebca6b)
  for (const letter of room.id) salt = Math.imul(salt, 31) + letter.charCodeAt(0) | 0
  const pool = gentleRooms.has(room.id) ? gentleDeck : crowdedDeck
  return pool[Math.floor(randomSource(seed ^ salt)() * pool.length)]
}

export const formLabels: Record<RoomForm, string> = { compact: '小室', wide: '宽厅', shaft: '竖井', flat: '平廊' }

export function cardBenefit(card: RoomCard) {
  if (card.extraGear) return '额外一件装备'
  if (card.coinRate) return `羽币掉落 ×${card.coinRate}`
  if (card.energyRate) return `门能掉落 ×${card.energyRate}`
  if (card.shop) return '必有商店'
  if (card.healing) return `清房回复 ${card.healing} 生命`
  return card.id === 'murmuration' ? '群敌 · 清房羽币 +3' : ''
}
