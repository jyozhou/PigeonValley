import { MAX_HP } from '../config.ts'
import { isCampaign, routeOptions, SHOWCASE_CAMPAIGN } from '../campaign.ts'
import { roomById, STARTER_LOADOUT } from '../content.ts'
import { MIGRATION_LAYOUT } from '../room-cards.ts'
import { FieldActivity, isRoomLayout, travel } from '../room-world.ts'
import { count, expeditionRoom, object, validOffer, validRun, type Profile } from '../save-schema.ts'

// These historic IDs are used only to recognize saves from the former six-chapter route.
const retiredStages = [
  ['reed-estuary'], ['honey-gallery','vine-stair','seed-market','wasp-borough'], ['pollen-library','finch-ferry','lullaby-swale','pollen-lift','braided-nests'], ['apiary-crown'],
  ['blue-sill'], ['floe-field','prism-flue','whale-road','needle-well'], ['snowblind-niche','thaw-mere','tallow-cove','seal-archive','floe-ferry'], ['glacier-keel'],
  ['brass-post'], ['minute-works','missing-hour','spring-lane','orphan-minute'], ['bellows-yard','scribe-loft','black-hour','brass-vespers','escrow-hall','organ-loft'], ['zero-bell'],
  ['polar-wharf'], ['ribbon-meridian','white-orchard','letter-cloud','falling-calendar'], ['star-steps','homing-berth','pilgrim-pier','polar-mail','twin-beacons'], ['return-beacon'],
]
const retiredBosses = new Set(['apiary-crown','glacier-keel','black-hour','zero-bell','return-beacon'])
function trailToKiln(trail: unknown, depth: number): string[] {
  const kept = Array.isArray(trail) ? trail.slice(0, Math.max(0, trail.length - (depth - 7))) : []
  return kept[kept.length - 1] === 'heart' ? kept : ['heart']
}
function lastKilnCheckpoint(raw: unknown): unknown {
  if (!object(raw) || raw.campaign !== SHOWCASE_CAMPAIGN || !isRoomLayout(raw.layout) || raw.layout < MIGRATION_LAYOUT ||
      !count(raw.depth) || typeof raw.room !== 'string') return raw
  const atClearedSummit = raw.depth === 7 && raw.room === 'heart' &&
    ['field','collection','reward','route'].some(phase => phase === raw.phase)
  if (!atClearedSummit && !retiredStages[raw.depth - 8]?.includes(raw.room)) return raw
  const {seed,campaign,layout,hp,maxHp,loadout,coins,expedition} = raw
  return {seed,campaign,layout,hp,maxHp,loadout,coins,expedition,room:'heart',depth:7,phase:'battle',
    trail:trailToKiln(raw.trail, raw.depth)}
}

function migrateRun(raw: unknown, version: number): unknown {
  if (version === 1 && raw === undefined) return null
  if (version >= 7 || !object(raw)) return raw
  if (version === 6) {
    if (raw.phase !== 'reward') return raw
    const { phase, choices, offers, tuned, lootIds, field, ...base } = raw
    if (field !== undefined) return { ...base, phase: 'collection', field }
    // Standalone rewards predate room drops. Put the original rolls on the floor once.
    const route = { ...base, choices, phase: 'route', rested: false }
    if (!validRun(route) || !Array.isArray(offers) || offers.length < 1 || offers.length > 2 || !offers.every(validOffer)) return undefined
    const room = expeditionRoom(route)
    const cleared = new FieldActivity(room, route.seed, route.depth, false, [], { chestOpen: true, purchases: 0, drops: [] })
    offers.forEach((offer, index) => cleared.drop({ kind: 'gear', id: 'legacy-loot-' + index, offer,
      x: room.start.x + index * 18, y: room.start.y }))
    return { ...base, phase: 'field', expedition: base.expedition ?? { energy: travel.maxEnergy, sealed: false }, field: cleared.state }
  }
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
      return migrateRun(run, 6)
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

export function migrateCheckpoint(version: number, profile: Profile, raw: unknown) {
  if (Array.isArray(profile.bosses)) profile.bosses = profile.bosses.filter(id => !retiredBosses.has(id))
  const flight = profile.lastFlight
  if (object(flight) && (version === 4 || version === 5)) flight.loadout = { ...STARTER_LOADOUT }
  if (flight?.result === 'win' && Array.isArray(flight.trail)) {
    const last = flight.trail[flight.trail.length - 1]
    if ((flight.depth === 11 && last === 'apiary-crown') || (flight.depth === 23 && last === 'return-beacon')) {
      profile.lastFlight = { ...flight, depth: 7, trail: trailToKiln(flight.trail, flight.depth) }
    }
  }
  const run = migrateRun(lastKilnCheckpoint(raw), version)
  if (version < 4 && object(run) && typeof run.room === 'string' && roomById(run.room)?.kind === 'boss') {
    profile.bosses = [run.room]
  }
  return run
}
