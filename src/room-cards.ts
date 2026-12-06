import { randomSource } from './math.ts'
import {crossingById,crossingCard} from './coastal-crossings.ts'
import { migrationCard } from './migration-chapters.ts'
import { hasEquipment, type Room } from './content.ts'

export const CARD_LAYOUT = 7
export const EXPEDITION_LAYOUT = 8
export const TIDE_LAYOUT = 9
export const TIDE_APPROACH_LAYOUT = 10
export const SONGBOOK_LAYOUT = 11
export const MIGRATION_LAYOUT = 12
export const COUNTERPOINT_LAYOUT = 13
export const FLYWAY_LAYOUT = 14
export const FLOCK_LAYOUT = 15
export const WAYFARER_LAYOUT = 16
export const MARKET_LAYOUT = 17
export const ECHO_LAYOUT = 18
export const SHORE_LAYOUT = 19
export const ROAD_LAYOUT = 20
export const TEMPO_LAYOUT = 21
export const ROOKERY_LAYOUT = 22
export const ENSEMBLE_LAYOUT = 23
export const NEST_LAYOUT = 24
export const CROSSING_LAYOUT = 25
export const MARGIN_LAYOUT = 26
export const ANTIPHON_LAYOUT = 27
export const RELIC_LAYOUT = 28
export type RoomForm = 'compact' | 'wide' | 'shaft' | 'flat'
export type RoomCardId = 'first-bell' | 'murmuration' | 'choir' | 'star-tower' | 'moon-road' | 'gold-kite' | 'wayfarer' | 'white-roost' |
  'perched-reed' | 'silver-gust' | 'embers-rest' | 'star-cradle' | 'moon-reflection' | 'feather-key' | `song-${RoomForm}`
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
  chestHeal?: number
  chestCoins?: number
  chestEnergy?: number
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
  'perched-reed': { id: 'perched-reed', title: '候风之枝', form: 'compact', color: '#b7dcc2', foes: [2, 3], kind: 'recovery', chestHeal: 2 },
  'silver-gust': { id: 'silver-gust', title: '银翅之幕', form: 'wide', color: '#cdd8f3', foes: [4, 5], kind: 'risk', chestCoins: 5 },
  'embers-rest': { id: 'embers-rest', title: '余烬之眠', form: 'flat', color: '#e3b8a0', foes: [2, 3], kind: 'recovery', chestEnergy: 22 },
  'star-cradle': { id: 'star-cradle', title: '坠星摇篮', form: 'shaft', color: '#dec4fa', foes: [4, 5], kind: 'risk', extraGear: true },
  'moon-reflection': { id: 'moon-reflection', title: '倒影之弦', form: 'wide', color: '#a6dfdc', foes: [3, 4], kind: 'risk', chestCoins: 5 },
  'feather-key': { id: 'feather-key', title: '沉羽之钥', form: 'shaft', color: '#becff5', foes: [3, 4], kind: 'risk', energyRate: 2 },
} satisfies Record<Exclude<RoomCardId, `song-${RoomForm}`>, RoomCard>

const gentleRooms = new Set(['slope', 'reeds', 'drums', 'glass'])
const gentleDeck = [deck['white-roost'], deck['moon-road'], deck['star-tower'], deck.wayfarer]
const crowdedDeck = [deck.murmuration, deck.choir, deck['gold-kite']]
const expeditionDecks: Readonly<Partial<Record<string, readonly RoomCard[]>>> = {
  'side-bells': [deck['perched-reed'], deck['moon-road']],
  'wing-curtain': [deck['silver-gust'], deck['gold-kite']],
  'cool-flue': [deck['embers-rest'], deck.wayfarer],
  'ember-bridge': [deck['star-cradle'], deck.choir],
  'moon-arcade': [deck['moon-reflection']],
  'feather-lock': [deck['feather-key']],
}

export function roomCard(room: Pick<Room, 'id' | 'kind' | 'region' | 'form'>, seed: number, depth: number, layout = MIGRATION_LAYOUT): RoomCard | undefined {
  if (room.kind !== 'combat') return
  const crossing=layout>=CROSSING_LAYOUT && crossingById.get(room.id)
  if(crossing)return crossingCard(crossing)
  const local = migrationCard(room)
  if (local) return local
  if (room.id === 'gate') return deck['first-bell']
  if (room.id === 'kiln') return deck.wayfarer
  let salt = Math.imul(depth + 1, 0x85ebca6b)
  for (const letter of room.id) salt = Math.imul(salt, 31) + letter.charCodeAt(0) | 0
  const pool = (layout >= EXPEDITION_LAYOUT && expeditionDecks[room.id]) || (gentleRooms.has(room.id) ? gentleDeck : crowdedDeck)
  return pool[Math.floor(randomSource(seed ^ salt)() * pool.length)]
}

export const formLabels: Record<RoomForm, string> = { compact: '小室', wide: '宽厅', shaft: '竖井', flat: '平廊' }

export function cardBenefit(card: RoomCard) {
  const details = [card.shop && '必有商店', card.extraGear && hasEquipment && '额外一件装备', card.coinRate && `羽币掉落 ×${card.coinRate}`,
    card.energyRate && `门能掉落 ×${card.energyRate}`, card.chestHeal && `宝箱药剂回复 ${card.chestHeal} 生命`,
    card.chestCoins && `宝箱含 ${card.chestCoins} 羽币`, card.chestEnergy && `宝箱含 ${card.chestEnergy} 门能`,
    card.healing && `清房回复 ${card.healing} 生命`]
  return details.filter(Boolean).join(' · ') || (card.id === 'murmuration' ? '群敌 · 清房羽币 +3' : '')
}
