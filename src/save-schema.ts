import { FIELD, MAX_HP } from './config.ts'
import { hasRoomAt, isCampaign, isFinal, SHOWCASE_CAMPAIGN, type Campaign } from './campaign.ts'
import { gearById, gearSlots, roomById, type GearSlot, type Loadout } from './content.ts'
import { inside, type Rect } from './math.ts'
import { MARKET_LAYOUT, NEST_LAYOUT } from './room-cards.ts'
import {nestFlights,nestGift} from './nest-flight.ts'
import { validBlow, type LastBlow } from './field-notes.ts'
import { normalLevel, readLevel } from './audio-levels.ts'
import { isRoomLayout, seededRoom, type Expedition, type FieldState, type RoomLayout } from './room-world.ts'

export interface FlightRecord {
  result: 'win' | 'loss'
  seed: number
  depth: number
  campaign: Campaign
  layout?: RoomLayout
  trail: readonly string[]
  loadout: Readonly<Loadout>
  feathers: number
  challenge: boolean
  lastBlow?:LastBlow
}

export interface Profile {
  muted: boolean
  effectsLevel: number
  reducedMotion: boolean
  leftHanded: boolean
  tutorial: boolean
  wins: number
  losses: number
  challengeWins: number
  bestDepth: number
  feathers: number
  lifeBonus: number
  bosses: string[]
  tideEcho?: true
  lastFlight?: FlightRecord
}

export const MAX_LIFE_BONUS = 2
export const PURSE_LIMIT = 99
function emptyLegacyAffixes(value: unknown) { return value === undefined || Array.isArray(value) && value.length === 0 }

export interface Offer { slot: GearSlot; id: string; weaponRoll?: number }

export interface RunBase {
  seed: number
  room: string
  campaign: Campaign
  depth: number
  layout?: RoomLayout
  trail?: readonly string[]
  hp: number
  maxHp: number
  loadout: Loadout
  coins: number
  expedition?: Expedition
}
export type Run = RunBase & (
  { phase: 'battle' } |
  { phase: 'field' | 'collection'; field: FieldState } |
  { phase: 'route'; choices: string[]; rested: boolean }
)
export interface Save { profile: Profile; run: Run | null }

export const defaults: Profile = {
  muted: false, effectsLevel: normalLevel, reducedMotion: false, leftHanded: false, tutorial: false,
  wins: 0, losses: 0, challengeWins: 0, bestDepth: 0, feathers: 0, lifeBonus: 0, bosses: [],
}
const maxFieldDrops = 32
export const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
export const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export function validOffer(offer: unknown): offer is Offer {
  if (!object(offer) || typeof offer.id !== 'string') return false
  if (offer.weaponRoll !== undefined && (offer.slot !== 'weapon' || !count(offer.weaponRoll) || offer.weaponRoll >= 20)) return false
  const slot = gearSlots.find(slot => slot === offer.slot)
  return slot !== undefined && !!gearById(slot, offer.id) && emptyLegacyAffixes(offer.affixes)
}

function validField(value: unknown, bounds: Rect, contour: readonly Rect[] | undefined, room:string, layout?: RoomLayout) {
  const purchaseMask = (layout ?? 0) >= MARKET_LAYOUT ? 15 : 7
  if (!object(value) || typeof value.chestOpen !== 'boolean' || !count(value.purchases) || value.purchases > purchaseMask ||
      !Array.isArray(value.drops) || value.drops.length > maxFieldDrops) return false
  if (value.chestLoot !== undefined && !validOffer(value.chestLoot)) return false
  if(value.nest!==undefined && ((layout??0)<NEST_LAYOUT || !nestFlights[room] ||
      value.nest!=='following' && value.nest!=='home'))return false
  const parcel=value.drops.find(drop=>object(drop) && drop.id===nestGift)
  if(parcel && (value.nest!=='home' || parcel.kind!=='gear'))return false
  if(value.echoComplete!==undefined && value.echoComplete!==true)return false
  const ids = new Set<string>()
  return value.drops.every(drop => {
    if (!object(drop) || typeof drop.id !== 'string' || drop.id.length > 32 || ids.has(drop.id) ||
        typeof drop.x !== 'number' || typeof drop.y !== 'number') return false
    const point = { x: drop.x, y: drop.y }
    if (!inside(point, bounds) || contour?.some(wall => inside(point, wall))) return false
    ids.add(drop.id)
    if (drop.kind === 'gear') return (drop.wasEquipped === undefined || drop.wasEquipped === true) &&
      (drop.viewed === undefined || drop.viewed === true) &&
      validOffer(drop.offer)
    if (drop.kind === 'heal') return count(drop.amount) && drop.amount > 0 && drop.amount <= MAX_HP + MAX_LIFE_BONUS
    return (drop.kind === 'coin' || drop.kind === 'energy') && count(drop.amount) && drop.amount > 0 && drop.amount <= 100
  })
}

export function validRun(value: unknown): value is Run | null {
  if (value === null) return true
  if (!object(value)) return false
  const { seed, room, campaign, depth, trail, hp, maxHp, coins, loadout, phase, choices } = value
  if (!count(seed) || seed > 0xffffffff || !count(hp) || !count(maxHp) || hp < 1 || hp > maxHp ||
      maxHp > MAX_HP + MAX_LIFE_BONUS || maxHp !== 1 && maxHp < MAX_HP || !count(coins) || coins > PURSE_LIMIT ||
      !count(depth) || !isCampaign(campaign) || typeof room !== 'string' || !object(loadout) ||
      !gearSlots.every(slot => typeof loadout[slot] === 'string' && (loadout[slot] === '' || gearById(slot, loadout[slot])))) return false
  if (loadout.weaponRoll !== undefined && (!loadout.weapon || !count(loadout.weaponRoll) || loadout.weaponRoll >= 20)) return false
  const affixes = loadout.affixes
  if (affixes !== undefined && (!object(affixes) || Array.isArray(affixes) ||
      Object.keys(affixes).some(key => !gearSlots.some(slot => key === slot)) ||
      !gearSlots.every(slot => emptyLegacyAffixes(affixes[slot]) && (loadout[slot] || affixes[slot] === undefined)))) return false
  const layout = value.layout
  if (layout !== undefined && (!isRoomLayout(layout) || campaign !== SHOWCASE_CAMPAIGN)) return false
  const position = { seed, campaign, depth, room, layout }
  if (!hasRoomAt(position, room)) return false
  if (trail !== undefined && (!Array.isArray(trail) || trail.length < 1 || trail.length > depth + 1 || trail[trail.length - 1] !== room ||
      !trail.every((id, index) => typeof id === 'string' && hasRoomAt({ ...position, depth: depth + 1 - trail.length + index }, id)))) return false
  const expedition = value.expedition
  if (expedition !== undefined && (!object(expedition) ||
      !count(expedition.energy) || expedition.energy > 100 || typeof expedition.sealed !== 'boolean')) return false
  if (phase === 'battle') return true
  const field = value.field
  const geometry = layout && field !== undefined ? seededRoom(roomById(room)!, seed, depth, layout) : undefined
  const bounds = geometry?.bounds ?? FIELD
  const shell = geometry?.contour && geometry.attachedPlatforms ? [...geometry.contour, ...geometry.attachedPlatforms] : geometry?.contour
  if (phase === 'field' || phase === 'collection') return !isFinal(position) && expedition !== undefined && validField(field, bounds, shell,room,layout)
  if (isFinal(position) || !Array.isArray(choices) || choices.length < 1 || choices.length > 2 ||
      new Set(choices).size !== choices.length || !choices.every(id =>
        typeof id === 'string' && hasRoomAt({ ...position, depth: depth + 1 }, id))) return false
  return phase === 'route' && typeof value.rested === 'boolean'
}

export function expeditionRoom(run: Pick<RunBase, 'room' | 'campaign' | 'seed' | 'depth' | 'layout'>) {
  const template = roomById(run.room)!
  return run.campaign === SHOWCASE_CAMPAIGN ? seededRoom(template, run.seed, run.depth, run.layout ?? 1) : template
}

function validFlight(value: unknown): value is FlightRecord {
  if (!object(value) || (value.result !== 'win' && value.result !== 'loss') || !count(value.feathers) ||
      value.feathers > PURSE_LIMIT || typeof value.challenge !== 'boolean' ||
      !Array.isArray(value.trail) || !value.trail.length) return false
  const position = { ...value,room:value.trail[value.trail.length-1],phase:'battle',hp:1,maxHp:MAX_HP,coins:0 }
  return validRun(position) && (value.result === 'loss' || isFinal(position))
}

// Optional flight history may be discarded without losing a valid career.
export function normalizeProfile(profile: Profile): Profile | undefined {
  if (typeof profile.muted !== 'boolean' || typeof profile.reducedMotion !== 'boolean' ||
      typeof profile.leftHanded !== 'boolean' || typeof profile.tutorial !== 'boolean' ||
      !count(profile.wins) || !count(profile.losses) || !count(profile.challengeWins) ||
      profile.challengeWins > profile.wins || !count(profile.bestDepth) ||
      !count(profile.feathers) || profile.feathers > PURSE_LIMIT ||
      !count(profile.lifeBonus) || profile.lifeBonus > MAX_LIFE_BONUS ||
      (profile.tideEcho !== undefined && profile.tideEcho !== true) ||
      !Array.isArray(profile.bosses) || new Set(profile.bosses).size !== profile.bosses.length ||
      !profile.bosses.every(id => typeof id === 'string' && roomById(id)?.kind === 'boss')) return undefined
  profile.effectsLevel = readLevel(profile.effectsLevel)
  const flight = profile.lastFlight
  if (flight !== undefined) {
    if (!validFlight(flight)) delete profile.lastFlight
    else if (flight.lastBlow !== undefined && (flight.result !== 'loss' || !validBlow(flight.lastBlow))) {
      delete flight.lastBlow
    }
  }
  return profile
}
