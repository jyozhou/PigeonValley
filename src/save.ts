import { FIELD, MAX_HP } from './config.ts'
import { hasRoomAt, isCampaign, isFinal, routeOptions, SHOWCASE_CAMPAIGN, type Campaign } from './campaign.ts'
import { gearById, STARTER_LOADOUT, roomById, type GearSlot, type Loadout } from './content.ts'
import { validAffixes } from './gear-effects.ts'
import { inside, type Rect } from './math.ts'
import { MARKET_LAYOUT,NEST_LAYOUT } from './room-cards.ts'
import {nestFlights,nestGift} from './nest-flight.ts'
import {validBlow,type LastBlow} from './field-notes.ts'
import { normalLevel, readLevel } from './audio-levels.ts'
import { isRoomLayout, seededRoom, type Expedition, type FieldState, type RoomLayout } from './room-world.ts'

type CheckpointUpdate = readonly [key: string, value: string]
export type StoragePort = { get(key: string): string | undefined } & (
  | { set(key: string, value: string): void }
  | { write(updates: readonly CheckpointUpdate[], baseRevision: number): Promise<void> }
)

export class CheckpointConflict extends Error {}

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
export const gearSlots = ['weapon', 'accessory'] as const
export interface Offer { slot: GearSlot; id: string; weaponRoll?: number; affixes?: readonly string[] }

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
  { phase: 'field'; field: FieldState } |
  { phase: 'route'; choices: string[]; rested: boolean } |
  { phase: 'reward'; choices: string[]; offers: Offer[]; tuned: boolean; field?: FieldState; lootIds?: string[] }
)
export interface Save { profile: Profile; run: Run | null }
type Envelope = Save & { version: 6; revision: number }

const defaults: Profile = {
  muted: false, effectsLevel: normalLevel, reducedMotion: false, leftHanded: false, tutorial: false,
  wins: 0, losses: 0, challengeWins: 0, bestDepth: 0, feathers: 0, lifeBonus: 0, bosses: [],
}
export const checkpointSlots = ['pigeon-valley.a', 'pigeon-valley.b'] as const
const maxFieldDrops = 32
const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export function equipment(slot: Offer['slot'], id: string) {
  return gearById(slot, id)
}

function validOffer(offer: unknown): offer is Offer {
  if (!object(offer) || typeof offer.id !== 'string') return false
  if (offer.weaponRoll !== undefined && (offer.slot !== 'weapon' || !count(offer.weaponRoll) || offer.weaponRoll >= 20)) return false
  const slot = gearSlots.find(slot => slot === offer.slot)
  return slot !== undefined && !!gearById(slot, offer.id) && validAffixes(slot, offer.affixes)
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

function validRun(value: unknown): value is Run | null {
  if (value === null) return true
  if (!object(value)) return false
  const { seed, room, campaign, depth, trail, hp, maxHp, coins, loadout, phase, choices, offers, tuned } = value
  if (!count(seed) || seed > 0xffffffff || !count(hp) || !count(maxHp) || hp < 1 || hp > maxHp ||
      maxHp > MAX_HP + MAX_LIFE_BONUS || maxHp !== 1 && maxHp < MAX_HP || !count(coins) || coins > PURSE_LIMIT ||
      !count(depth) || !isCampaign(campaign) || typeof room !== 'string' || !object(loadout) ||
      !gearSlots.every(slot => typeof loadout[slot] === 'string' && (loadout[slot] === '' || equipment(slot, loadout[slot])))) return false
  if (loadout.weaponRoll !== undefined && (!loadout.weapon || !count(loadout.weaponRoll) || loadout.weaponRoll >= 20)) return false
  const affixes = loadout.affixes
  if (affixes !== undefined && (!object(affixes) || Array.isArray(affixes) ||
      Object.keys(affixes).some(key => !gearSlots.some(slot => key === slot)) ||
      !gearSlots.every(slot => validAffixes(slot, affixes[slot]) && (loadout[slot] || affixes[slot] === undefined)))) return false
  const layout = value.layout
  if (layout !== undefined && (!isRoomLayout(layout) || campaign !== SHOWCASE_CAMPAIGN)) return false
  const position = { seed, campaign, depth, room, layout }
  if (!hasRoomAt(position, room)) return false
  if (trail !== undefined && (!Array.isArray(trail) || trail.length < 1 || trail.length > depth + 1 || trail[trail.length - 1] !== room ||
      !trail.every((id, index) => typeof id === 'string' && hasRoomAt({ ...position, depth: depth + 1 - trail.length + index }, id)))) return false
  const expedition = value.expedition
  if (expedition !== undefined && (!object(expedition) || campaign !== SHOWCASE_CAMPAIGN ||
      !count(expedition.energy) || expedition.energy > 100 || typeof expedition.sealed !== 'boolean')) return false
  if (phase === 'battle') return true
  const field = value.field
  const geometry = layout && field !== undefined ? seededRoom(roomById(room)!, seed, depth, layout) : undefined
  const bounds = geometry?.bounds ?? FIELD
  const shell = geometry?.contour && geometry.attachedPlatforms ? [...geometry.contour, ...geometry.attachedPlatforms] : geometry?.contour
  if (phase === 'field') return !isFinal(position) && expedition !== undefined && validField(field, bounds, shell,room,layout)
  if (isFinal(position) || !Array.isArray(choices) || choices.length < 1 || choices.length > 2 ||
      new Set(choices).size !== choices.length || !choices.every(id =>
        typeof id === 'string' && hasRoomAt({ ...position, depth: depth + 1 }, id))) return false
  if (phase === 'route') return typeof value.rested === 'boolean'
  return phase === 'reward' && typeof tuned === 'boolean' && Array.isArray(offers) &&
    offers.length >= (field === undefined ? 1 : 0) && offers.length <= (field === undefined ? 2 : maxFieldDrops) &&
    (field !== undefined || new Set(offers.map(offer => object(offer) && `${offer.slot}/${offer.id}`)).size === offers.length) &&
    offers.every(validOffer) &&
    (field === undefined || expedition !== undefined && validField(field, bounds, shell,room,layout) && Array.isArray(value.lootIds) &&
      value.lootIds.length === offers.length && new Set(value.lootIds).size === offers.length &&
      value.lootIds.every((id, index) => typeof id === 'string' && (field as FieldState).drops.some(drop =>
        drop.kind === 'gear' && drop.id === id && drop.offer.id === offers[index].id && drop.offer.slot === offers[index].slot &&
        drop.offer.weaponRoll === offers[index].weaponRoll && JSON.stringify(drop.offer.affixes ?? []) === JSON.stringify(offers[index].affixes ?? []))))
}

function validFlight(value: unknown): value is FlightRecord {
  if (!object(value) || (value.result !== 'win' && value.result !== 'loss') || !count(value.feathers) ||
      value.feathers > PURSE_LIMIT || typeof value.challenge !== 'boolean' ||
      !Array.isArray(value.trail) || !value.trail.length) return false
  const position = { ...value,room:value.trail[value.trail.length-1],phase:'battle',hp:1,maxHp:MAX_HP,coins:0 }
  return validRun(position) && (value.result === 'loss' || isFinal(position))
}

function migrateRun(raw: unknown, version: number): unknown {
  if (version === 1 && raw === undefined) return null
  if (version >= 6 || !object(raw)) return raw
  if (version === 4 || version === 5) {
    if (!object(raw.loadout) || !['tap','charge','accessory'].every(slot=>typeof (raw.loadout as Record<string,unknown>)[slot]==='string')) return undefined
    const run:Record<string,unknown> = { ...raw, loadout:{...STARTER_LOADOUT} }
    if (object(raw.field) && Array.isArray(raw.field.drops)) {
      const { chestLoot, ...field } = raw.field
      run.field = { ...field, drops:raw.field.drops.filter(drop=>!object(drop) || drop.kind!=='gear'),
        ...(raw.field.drops.some(drop=>object(drop) && drop.id==='echo-parcel') ? {echoComplete:true} : {}) }
    }
    if (raw.phase === 'reward') {
      if (!Array.isArray(raw.offers)) return undefined
      if (!raw.field) {
        const {offers,lootIds,tuned,...position}=run
        return {...position,phase:'route',rested:false}
      }
      return {...run, offers:[], lootIds:[]}
    }
    return run
  }
  const { instrument, phase, offer, ...previous } = raw
  const campaign = version < 3 ? 'prototype' : previous.campaign
  const { seed, depth, room } = previous
  if (typeof instrument !== 'string' || !['plucked','reed','zither','horn'].includes(instrument) || !isCampaign(campaign) ||
      campaign === SHOWCASE_CAMPAIGN || !count(seed) || !count(depth) || typeof room !== 'string') return undefined
  const base = { ...previous, campaign, phase, maxHp: MAX_HP, loadout: {...STARTER_LOADOUT}, coins: 0 }
  if (phase === 'battle') return base
  const choices = routeOptions({ campaign, seed, depth, room }).map(next => next.id)
  if (phase === 'route') return { ...base, choices, rested: false }
  if (phase === 'reward' && typeof offer === 'string') {
    return { ...base, phase:'route', choices, rested:false }
  }
  return undefined
}

function decode(raw: string | undefined): Envelope | undefined {
  if (!raw) return undefined
  try {
    const value: unknown = JSON.parse(raw)
    if (!object(value) || !count(value.revision) || !object(value.profile)) return undefined
    if (value.version !== 1 && value.version !== 2 && value.version !== 3 && value.version !== 4 && value.version !== 5 && value.version !== 6) return undefined
    const { music, musicLevel, ...savedProfile } = value.profile
    const profile = { ...defaults, ...savedProfile }
    profile.effectsLevel = readLevel(profile.effectsLevel)
    if (typeof profile.muted !== 'boolean' ||
        typeof profile.reducedMotion !== 'boolean' || typeof profile.leftHanded !== 'boolean' ||
        typeof profile.tutorial !== 'boolean' || !count(profile.wins) || !count(profile.losses) ||
        !count(profile.challengeWins) || profile.challengeWins > profile.wins || !count(profile.bestDepth) ||
        !count(profile.feathers) || profile.feathers > PURSE_LIMIT || !count(profile.lifeBonus) ||
        (profile.tideEcho !== undefined && profile.tideEcho !== true) ||
        profile.lifeBonus > MAX_LIFE_BONUS || !Array.isArray(profile.bosses) ||
        new Set(profile.bosses).size !== profile.bosses.length ||
        !profile.bosses.every(id => typeof id === 'string' && roomById(id)?.kind === 'boss')) return undefined
    if((value.version===4 || value.version===5) && object(profile.lastFlight))profile.lastFlight={...profile.lastFlight,loadout:{...STARTER_LOADOUT}}
    if (profile.lastFlight !== undefined && !validFlight(profile.lastFlight)) delete profile.lastFlight
    if(profile.lastFlight?.lastBlow!==undefined && (profile.lastFlight.result!=='loss' || !validBlow(profile.lastFlight.lastBlow)))delete profile.lastFlight.lastBlow
    const run = migrateRun(value.run, value.version)
    if (!validRun(run)) return undefined
    if (value.version < 4 && run && roomById(run.room)?.kind === 'boss') profile.bosses = [run.room]
    return { version: 6, revision: value.revision, profile, run }
  } catch {
    return undefined
  }
}

export function checkpointRevision(raw: string | undefined) { return decode(raw)?.revision }

/** Store profile and checkpoint as one transaction, retaining the previously written slot. */
export class SaveJournal {
  private current: Envelope = { version: 6, revision: 0, profile: { ...defaults, bosses: [] }, run: null }
  private slot = -1
  private writing = false
  readonly recovered: boolean

  constructor(private readonly storage: StoragePort) {
    let unreadable = false
    checkpointSlots.forEach((key, index) => {
      try {
        const raw = storage.get(key)
        const entry = decode(raw)
        if (raw && !entry) unreadable = true
        if (entry && (this.slot === -1 || entry.revision > this.current.revision)) {
          this.current = entry
          this.slot = index
        }
      } catch {
        unreadable = true
      }
    })
    this.recovered = unreadable
  }

  get data(): Readonly<Save> { return this.current }

  commit(save: Save): void | Promise<void> {
    if (this.writing) throw new Error('A checkpoint write is already in progress')
    const { revision, run } = this.current
    const next: Envelope = { ...save, version: 6, revision: revision + 1 }
    const raw = JSON.stringify(next)
    const validated = decode(raw)
    if (!validated) throw new Error('Invalid game checkpoint')
    const slot = this.slot === 0 ? 1 : 0
    const settled = run !== null && next.run === null
    const storage = this.storage
    this.writing = true
    if ('write' in storage) {
      const updates: CheckpointUpdate[] = [[checkpointSlots[slot], raw]]
      if (settled) updates.push([checkpointSlots[1 - slot], raw])
      return this.persist(() => storage.write(updates, revision), validated, slot)
    }
    try {
      storage.set(checkpointSlots[slot], raw)
      if (settled) {
        try {
          // A corrupt newest slot must not resurrect a settled run.
          storage.set(checkpointSlots[1 - slot], raw)
        } catch {
          // The primary write already takes precedence on reload.
        }
      }
      this.current = validated
      this.slot = slot
    } finally {
      this.writing = false
    }
  }

  private async persist(write: () => Promise<void>, next: Envelope, slot: number) {
    try {
      await write()
      this.current = next
      this.slot = slot
    } finally {
      this.writing = false
    }
  }
}
