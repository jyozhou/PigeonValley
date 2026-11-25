import { FIELD, PLAYER_RADIUS } from './config.ts'
import { enemyById, solidTerrain, type Room } from './content.ts'
import { clamp, distance, inside, pad, randomSource, segmentRect, type Point, type Rect } from './math.ts'
import { CARD_LAYOUT, COUNTERPOINT_LAYOUT, ECHO_LAYOUT, EXPEDITION_LAYOUT, FLOCK_LAYOUT, FLYWAY_LAYOUT, MARKET_LAYOUT, MIGRATION_LAYOUT, ROAD_LAYOUT, SHORE_LAYOUT, SONGBOOK_LAYOUT, TEMPO_LAYOUT, TIDE_APPROACH_LAYOUT, TIDE_LAYOUT, WAYFARER_LAYOUT, roomCard, type RoomCard, type RoomForm } from './room-cards.ts'
import { createEchoScore, echoParcel, echoStudies, type EchoScore } from './echo-score.ts'
import { flywayFlocks } from './field-calls.ts'
import { earlyFlocks } from './rookery-calls.ts'
import { ANTIPHON_LAYOUT,CROSSING_LAYOUT,ENSEMBLE_LAYOUT,MARGIN_LAYOUT,NEST_LAYOUT,RELIC_LAYOUT,ROOKERY_LAYOUT } from './room-cards.ts'
import {crossingById,crossingPlan} from './coastal-crossings.ts'
import {guardianGifts} from './guardian-relics.ts'
import {flyWithNest,nestFlights,nestGift,placeNest,type NestFlight,type NestState} from './nest-flight.ts'
import { habitats, landmarkPlatforms, migrationRegion } from './migration-chapters.ts'
import { flywayById, guardianArena } from './flyway-sites.ts'
import { joinWallPlatforms, roomContour } from './room-contours.ts'
import { habitatDeck } from './habitat-contours.ts'
import {roadInstrumentFor} from './road-instruments.ts'
import { expeditionStories } from './expedition-rooms.ts'
import { TIDE_COURT_ID } from './tide-court.ts'
import type { Offer } from './save.ts'

export const travel = { maxEnergy: 100, cost: 30, reach: 90, pickupRadius: 24, facilitySpacing: 112 }
export const ROOM_LAYOUT = RELIC_LAYOUT
const roomLayouts = [2, 3, 4, 5, 6, CARD_LAYOUT, EXPEDITION_LAYOUT, TIDE_LAYOUT, TIDE_APPROACH_LAYOUT, SONGBOOK_LAYOUT, MIGRATION_LAYOUT, COUNTERPOINT_LAYOUT, FLYWAY_LAYOUT, FLOCK_LAYOUT, WAYFARER_LAYOUT, MARKET_LAYOUT, ECHO_LAYOUT, SHORE_LAYOUT, ROAD_LAYOUT, TEMPO_LAYOUT, ROOKERY_LAYOUT, ENSEMBLE_LAYOUT, NEST_LAYOUT, CROSSING_LAYOUT, MARGIN_LAYOUT, ANTIPHON_LAYOUT, ROOM_LAYOUT] as const
export type RoomLayout = typeof roomLayouts[number]
export const isRoomLayout = (value: unknown): value is RoomLayout => roomLayouts.some(layout => layout === value)
export const nextRoomLayout = (layout?: RoomLayout) => layout !== undefined && layout >= CARD_LAYOUT ? layout : ROOM_LAYOUT
export type PropKind = 'chest' | 'shop' | 'portal' | 'echo'
export type Prop = Point & { kind: PropKind }
export type GearDrop = Point & { id: string; kind: 'gear'; offer: Offer; wasEquipped?: true; viewed?: true }
export type Potion = Point & { id: string; kind: 'heal'; amount: number }
export type Drop = GearDrop | Potion | (Point & { id: string; kind: 'coin' | 'energy'; amount: number })
export type Nearby = Prop | GearDrop | Potion
export interface FieldState { chestOpen: boolean; purchases: number; drops: Drop[]; chestLoot?: Offer; nest?:NestState }
export interface Expedition { energy: number; sealed: boolean }

const variants: Readonly<Record<string, readonly string[]>> = {
  sentry: ['sentry', 'wind-knot'], skimmer: ['skimmer', 'sail-ray'], lantern: ['lantern', 'cinder-moth'],
  weaver: ['weaver', 'cinder-moth'], drummer: ['drummer', 'wind-knot'],
}

function legacyRoom(template: Room, seed: number, depth: number): Room {
  if (template.kind !== 'combat') return template
  const rng = randomSource(seed ^ Math.imul(depth + 1, 0x85ebca6b))
  const warmup = depth === 0
  const mirror = !warmup && rng() < .36
  const flip = (x: number) => mirror ? FIELD.x * 2 + FIELD.w - x : x
  const start = { ...template.start, x: flip(template.start.x) }
  const spawns = template.spawns.map(spawn => {
    const options = variants[spawn.enemy]
    const enemy = depth >= 2 && options && rng() < .38 ? options[1] : spawn.enemy
    return { enemy, x: flip(spawn.x), y: spawn.y }
  })
  const blocked = [{ ...start, radius: PLAYER_RADIUS + 10 }, ...spawns.map(spawn => ({ ...spawn, radius: enemyById(spawn.enemy)!.radius + 8 }))]
  const platforms: Rect[] = []
  const fits = (candidate: Rect) => !blocked.some(point => inside(point, pad(candidate, point.radius))) &&
    !platforms.some(rect => inside(candidate, pad(rect, 12)) ||
      (candidate.x < rect.x + rect.w + 12 && candidate.x + candidate.w + 12 > rect.x &&
       candidate.y < rect.y + rect.h + 34 && candidate.y + candidate.h + 34 > rect.y))
  for (const original of template.platforms) {
    const geometry = { ...original, x: mirror ? flip(original.x + original.w) : original.x }
    const w = clamp(geometry.w + Math.floor((rng() - .5) * (warmup ? 15 : 54)), 58, 198)
    const x = clamp(geometry.x + Math.floor((rng() - .5) * (warmup ? 18 : 78)), FIELD.x + 14, FIELD.x + FIELD.w - w - 14)
    const candidate = { x, y: geometry.y + Math.floor((rng() - .5) * (warmup ? 20 : 62)), w, h: geometry.h }
    if (fits(candidate)) platforms.push(candidate)
    else if (fits(geometry)) platforms.push(geometry)
  }
  if (!warmup && rng() < .62) {
    const shelf = { x: 60 + Math.floor(rng() * 355), y: 228 + Math.floor(rng() * 298), w: 72 + Math.floor(rng() * 25), h: 10 }
    if (fits(shelf)) platforms.push(shelf)
  }
  if (!warmup) {
    for (const spawn of spawns) {
      const r = enemyById(spawn.enemy)!.radius + 8
      const candidate = { x: spawn.x + Math.floor((rng() - .5) * 54), y: spawn.y + Math.floor((rng() - .5) * 47) }
      if (inside(candidate, pad(FIELD, -r)) && distance(start, candidate) > 80 &&
          !platforms.some(platform => inside(candidate, pad(platform, r))) &&
          !spawns.some(other => other !== spawn && distance(candidate, other) < r + enemyById(other.enemy)!.radius)) {
        Object.assign(spawn, candidate)
      }
    }
  }
  return { ...template, start, platforms, spawns }
}

const roomSizes = [
  { w: [456, 530], h: [540, 636] },
  { w: [708, 864], h: [560, 690] },
  { w: [486, 590], h: [790, 960] },
] as const
const cardSizes = {
  compact: { w: [490, 590], h: [535, 645] },
  wide: { w: [970, 1210], h: [670, 820] },
  shaft: { w: [560, 665], h: [1020, 1310] },
  flat: { w: [870, 1140], h: [415, 510] },
} as const satisfies Record<RoomForm, { w: readonly [number, number]; h: readonly [number, number] }>

function sizedRoom(template: Room, seed: number, depth: number, layout: RoomLayout, card?: RoomCard): Room {
  if (template.kind === 'training') return template
  let roomSalt = 0
  for (const letter of template.id) roomSalt = Math.imul(roomSalt, 31) + letter.charCodeAt(0) | 0
  const rng = randomSource(seed ^ roomSalt ^ Math.imul(depth + 1, 0xc2b2ae35))
  const pick = ([min, max]: readonly [number, number]) => Math.round(min + (max - min) * rng())
  if (depth === 0 && template.id === 'gate') {
    const y = pick([52, FIELD.y])
    const bounds = { x: FIELD.x, y, w: pick([552, 665]), h: FIELD.y + FIELD.h - y }
    return { ...legacyRoom(template, seed, depth), bounds, ...(card ? { card, form: card.form } : {}) }
  }

  const boss = template.kind === 'boss'
  const tidal = template.id === TIDE_COURT_ID
  const shape = Math.floor(rng() * roomSizes.length)
  const arena = layout >= FLYWAY_LAYOUT ? guardianArena(template.id) : undefined
  const size = arena ?? (tidal ? {w:[744,816],h:[645,714]} as const : boss ? {w:[628,746],h:[635,782]} as const :
    card ? cardSizes[card.form] : roomSizes[shape])
  const bounds = { x: FIELD.x, y: FIELD.y,w:pick(size.w),h:pick(size.h) }
  const mirror = rng() < .5
  const point = (x: number, y: number) => ({
    x: Math.round(bounds.x + (mirror ? 1 - x : x) * bounds.w),
    y: Math.round(bounds.y + y * bounds.h),
  })
  const map = (p: Point) => point((p.x - FIELD.x) / FIELD.w, (p.y - FIELD.y) / FIELD.h)
  const start = map(template.start)
  if (migrationRegion(template.region)) {
    const visit = flywayById.get(template.id)
    const variant = arena ? arena.plans[Math.floor(rng()*arena.plans.length)] : visit && rng()<.5 ? visit.alternate : undefined
    const authored = variant ? landmarkPlatforms(variant) : template.platforms
    const platforms = authored.map(shelf => {
      const w = Math.round(shelf.w * bounds.w / FIELD.w)
      const anchor = map(shelf)
      return { x: anchor.x - (mirror ? w : 0), y: anchor.y + pick([-6, 6]), w, h: Math.round(shelf.h * bounds.h / FIELD.h) }
    })
    return { ...template, bounds, start, platforms, card, spawns: template.spawns.map(spawn => ({ ...spawn, ...map(spawn) })) }
  }
  const spawns = template.spawns.map(spawn => {
    const alternate = !template.secondFlock && variants[spawn.enemy]?.[1]
    const enemy = depth >= 2 && alternate && rng() < .38 ? alternate : spawn.enemy
    return { ...map(spawn), enemy }
  })
  for (const spawn of spawns) {
    const radius = enemyById(spawn.enemy)!.radius
    const next = { x: spawn.x + pick([-25, 25]), y: spawn.y + pick([-29, 29]) }
    if (inside(next, pad(bounds, -radius - 18)) && distance(next, start) >= radius + 95 &&
      spawns.every(other => other === spawn || distance(next, other) > radius + enemyById(other.enemy)!.radius + 30)) {
      Object.assign(spawn, next)
    }
  }

  const actors = [{ ...start, radius: PLAYER_RADIUS + 15 }, ...spawns.map(spawn => ({ ...spawn, radius: enemyById(spawn.enemy)!.radius + 15 }))]
  const platforms: Rect[] = []
  const add = (rect: Rect) => {
    if (!inside(rect, pad(bounds, -14)) || !inside({ x: rect.x + rect.w, y: rect.y + rect.h }, pad(bounds, -14))) return
    if (actors.some(actor => inside(actor, pad(rect, actor.radius)))) return
    if (platforms.some(wall => rect.x < wall.x + wall.w + 28 && rect.x + rect.w + 28 > wall.x &&
      rect.y < wall.y + wall.h + 32 && rect.y + rect.h + 32 > wall.y)) return
    platforms.push(rect)
  }
  const place = (x: number, y: number, width: number, height = 12) => {
    const center = point(x, y)
    add({ x: Math.round(center.x - width / 2), y: center.y, w: width, h: height })
  }
  if (tidal) {
    const sway = pick([-3, 3]) / 100
    place(.20, .62 + sway, pick([101, 135]), 24)
    place(.79, .52 - sway, pick([110, 143]), 23)
    place(.47 + sway, .754 + sway, pick([68, 92]), 20)
  } else if (!boss) {
    const sway = pick([-3, 3]) / 100
    if (shape === 0) {
      place(.26, .68 + sway, pick([116, 152]))
      place(.74, .72 - sway, pick([104, 151]))
      place(.49, .31 + sway, pick([136, 192]))
    } else if (shape === 1) {
      place(.34, .49 + sway, pick([24, 34]), pick([98, 153]))
      place(.69, .31 - sway, pick([24, 36]), pick([84, 133]))
      place(.75, .68 + sway, pick([142, 214]))
      place(.22, .28 - sway, pick([108, 166]))
    } else {
      place(.26, .24 + sway, pick([119, 171]))
      place(.74, .43 - sway, pick([118, 172]))
      place(.27, .62 + sway, pick([132, 182]))
      place(.70, .79 - sway, pick([96, 146]))
    }
  }
  const limit = boss ? 3 : shape === 0 ? 4 : 5
  for (const original of template.platforms) {
    if (platforms.length >= limit) break
    const x = (original.x + original.w / 2 - FIELD.x) / FIELD.w
    const y = (original.y - FIELD.y) / FIELD.h
    place(x + pick([-3, 3]) / 100, y + pick([-4, 4]) / 100, clamp(Math.round(original.w * bounds.w / FIELD.w), 65, 212))
  }
  for (const [x, y] of [[.23, .2], [.77, .36], [.25, .53], [.76, .82]] as const) {
    if (platforms.length >= 3) break
    place(x, y, 78)
  }
  return { ...template, bounds, start, platforms, spawns, ...(card ? { card, form: card.form } : {}) }
}

function interiorRoom(template: Room, seed: number, depth: number, layout: 1 | RoomLayout, card?: RoomCard): Room {
  if (layout === 1) return legacyRoom(template, seed, depth)
  const room = sizedRoom(template, seed, depth, layout, card)
  if (layout === 2 || room.kind !== 'combat' || !room.bounds || migrationRegion(room.region) && !room.secondFlock) return room
  const bounds = room.bounds

  if (depth === 0 && room.id === 'gate') {
    const platforms = room.platforms.map(shelf => shelf.x < bounds.x + bounds.w / 2
      ? { ...shelf, x: bounds.x, w: shelf.x + shelf.w - bounds.x, h: 21 }
      : { ...shelf, w: bounds.x + bounds.w - shelf.x, h: 22 })
    for (const shelf of [...platforms]) {
      const width = Math.round(shelf.w * .43)
      platforms.push({ x: shelf.x === bounds.x ? shelf.x : shelf.x + shelf.w - width,
        y: shelf.y + shelf.h, w: width, h: 31 })
    }
    return { ...room, platforms }
  }

  const rng = randomSource(seed ^ Math.imul(depth + 7, 0x77eb5421))
  const mirrored = room.start.x > bounds.x + bounds.w / 2
  const point = (x: number, y: number) => ({ x: Math.round(bounds.x + (mirrored ? 1 - x : x) * bounds.w),
    y: Math.round(bounds.y + y * bounds.h) })
  const platforms: Rect[] = []
  const block = (x0: number, y0: number, x1: number, y1: number) => {
    const a = point(x0, y0), b = point(x1, y1)
    platforms.push({ x: Math.min(a.x, b.x), y: a.y, w: Math.abs(a.x - b.x), h: b.y - a.y })
  }
  const shelf = (side: 'left' | 'right', y: number, width: number, depth: number) => {
    const lip = .041
    if (side === 'left') {
      block(0, y, width, y + lip)
      block(0, y + lip, width * .59, y + lip + depth)
    } else {
      block(1 - width, y, 1, y + lip)
      block(1 - width * .59, y + lip, 1, y + lip + depth)
    }
  }

  const rise = (rng() - .5) * .066
  const reach = (rng() - .5) * .06
  const alternate = !!room.card && rng() < .5
  const crossing=layout>=CROSSING_LAYOUT && crossingById.get(room.id)
  if(crossing){
    for(const [x,y,right,bottom] of crossingPlan(crossing,alternate)){
      const offset=y>.5?rise:-rise
      block(x===0?0:x+reach,y+offset,right===1?1:right+reach,bottom+offset)
    }
  } else if (card?.id === 'perched-reed') {
    // Dry roosts at three elevations. The alternating gaps lead away from the curved shot.
    shelf('left', .48 + rise, .31 + reach, .071)
    shelf('right', .64 - rise, .29, .069)
    block(.38 + reach, .28 + rise, .60 + reach, .332 + rise)
    if (alternate) block(.32 + reach, .70 + rise, .49 + reach, .744 + rise)
  } else if (layout >= EXPEDITION_LAYOUT && room.id === 'wing-curtain' && room.form === 'wide') {
    // Short decks climb in steps, leaving a low crossing and clear air above the wind break.
    shelf('left', .48 + rise, .18 + reach, .074)
    shelf('right', .71 - rise, .21 - reach, .090)
    block(.23 + reach, .61 - rise, .37 + reach, .666 - rise)
    block(.44 - reach, .40 + rise, .485 - reach, (alternate ? .56 : .63) + rise)
    block(.61 + reach, (alternate ? .27 : .33) - rise, .79 + reach, (alternate ? .32 : .38) - rise)
  } else if (card?.id === 'embers-rest') {
    // The furnace duct is a long roof for the lower route with a generously sized split.
    shelf('left', .50 + rise, .21, .087)
    shelf('right', .54 - rise, .18 + reach, .077)
    block(.23 + reach, .41 + rise, .45 + reach, .46 + rise)
    block(.55 + reach, (alternate ? .48 : .41) + rise, .75 + reach, (alternate ? .53 : .46) + rise)
    block(.39 - reach, .70 - rise, .49 - reach, .76 - rise)
  } else if (card?.id === 'star-cradle') {
    // Both sides of an offset hoist have a continuous ascent. Bridges are shorter on the narrow side.
    shelf('left', .31 + rise, .234 + reach, .064)
    shelf('right', .57 - rise, .242 - reach, .072)
    shelf('left', .72 + rise, .265 + reach, .054)
    block(.45 + reach, (alternate ? .25 : .31) - rise, .53 + reach, .48 - rise)
    block(.48 - reach, .582 + rise, .553 - reach, (alternate ? .676 : .714) + rise)
    block(.60 + reach, .39 - rise, .72 + reach, .424 - rise)
  } else if (card?.id === 'moon-reflection') {
    // Two broken halves of a sluice span, with a mid-height crossing and a low route.
    shelf('left', .58 + rise, .20 + reach, .065)
    shelf('right', .45 - rise, .21 - reach, .092)
    block(.23 + reach, .57 + rise, .46 + reach, .616 + rise)
    block(.54 - reach, (alternate ? .47 : .41) - rise, .76 - reach, (alternate ? .52 : .46) - rise)
    block(.41 + reach, .759 - rise, .56 + reach, .807 - rise)
  } else if (card?.id === 'feather-key') {
    // Sluice gates frame a tall ascent on either side of a suspended counterweight.
    shelf('left', .29 + rise, .25 + reach, .079)
    shelf('right', .45 - rise, .22 - reach, .071)
    shelf('left', .69 + rise, .30 + reach, .057)
    block(.425 + reach, .32 - rise, .535 + reach, (alternate ? .50 : .57) - rise)
    block(.52 - reach, .67 - rise, .71 - reach, .705 - rise)
  } else if (room.form === 'flat') {
    // Low cover leaves a long upper crossing. Alternate a pair of relay decks with a broken middle span.
    shelf('left', .65 + rise, .13, .079)
    shelf('right', .58 - rise, .14, .064)
    block(.24 + reach, .59 - rise, .40 + reach, .63 - rise)
    if (alternate) {
      block(.57 - reach, .48 + rise, .76 - reach, .52 + rise)
      block(.42 + reach, .76 - rise, .52 + reach, .82 - rise)
    } else block(.57 - reach, .58 + rise, .76 - reach, .62 + rise)
  } else if (layout >= 4 && room.region === 'hollow') {
    if (bounds.w >= 700) {
      // Two staggered furnace flues leave a low, middle and high way to cross.
      if (room.card) {
        block(.31 + reach, (alternate ? .35 : .40) + rise, .40 + reach, .51 + rise)
        block(.31 + reach, .63 + rise, .40 + reach, .78 + rise)
        block(.59 - reach, .20 - rise, .69 - reach, (alternate ? .29 : .35) - rise)
        block(.59 - reach, .50 - rise, .69 - reach, .60 - rise)
      } else {
        block(.31 + reach, .43 + rise, .40 + reach, .78 + rise)
        block(.59 - reach, .23 - rise, .69 - reach, .56 - rise)
      }
      block(.28 + reach, .43 + rise, .43 + reach, .49 + rise)
      block(.55 - reach, .50 - rise, .72 - reach, .56 - rise)
      shelf('left', .67 - rise, .19, .055)
      shelf('right', .40 + rise, .19, .060)
    } else if (bounds.h >= 790) {
      shelf('left', .237 + rise, .30 + reach, .067)
      shelf('right', .271 + rise, .28 - reach, .046)
      shelf('right', .56 - rise, .34 + reach, .084)
      shelf('left', .62 - rise, .29 - reach, .063)
      if (alternate) {
        block(.365 + reach, .39 + rise, .54 + reach, .427 + rise)
        block(.48 - reach, .71 - rise, .64 - reach, .744 - rise)
      } else block(.44 - reach, .44, .59 - reach, .474)
      shelf('right', .76, .215 + reach, .04)
    } else {
      shelf('left', .48 + rise, .27 + reach, .14)
      shelf('right', .59 - rise, .32 - reach, .091)
      if (alternate) {
        block(.39 - reach, .27 - rise, .50 - reach, .45 - rise)
        block(.58 - reach, .31 + rise, .72 - reach, .353 + rise)
      } else {
        block(.36 - reach, .26 - rise, .66 - reach, .314 - rise)
        block(.57 - reach, .314 - rise, .66 - reach, .40 - rise)
      }
      block(.30 + reach, .67 + rise, .386 + reach, .795 + rise)
    }
  } else if (bounds.w >= 700) {
    // The middle pier divides fire lanes. Both the upper and lower routes stay open.
    const center = .50 + reach
    if (alternate) {
      block(center - .226, .46 + rise, center - .05, .514 + rise)
      block(center + .04, .33 - rise, center + .20, .386 - rise)
      block(center + .125, .386 - rise, center + .20, .52 - rise)
    } else {
      block(center - .075, .32 + rise, center + .075, .68 + rise)
      block(center - .172, .46 + rise, center - .075, .54 + rise)
      block(center + .075, .46 + rise, center + .172, .54 + rise)
    }
    shelf('left', .63 - rise, .245 - reach, .077)
    shelf('right', .70 + rise, .26 + reach, .078)
  } else if (bounds.h >= 790) {
    // Stagger the wall shelves around one continuous ascent lane.
    shelf('left', .19 + rise, .31 + reach, .060)
    shelf('right', .335 - rise, .32 - reach, .079)
    shelf('left', .49 + rise, .322 + reach, .071)
    shelf('right', .635 - rise, .31 - reach, .065)
    shelf('left', .734 + rise * .55, .28 + reach, .044)
    if (room.card) {
      block(.47 - reach, .308 + rise, .61 - reach, .335 + rise)
      if (alternate) block(.48 + reach, .595 - rise, .66 + reach, .626 - rise)
      else block(.42 + reach, .563 - rise, .554 + reach, .589 - rise)
    }
  } else {
    // Side pockets below the terraces and a short cap over the central crossing.
    shelf('left', .61 + rise, .35 + reach, .10)
    shelf('right', .445 - rise, .37 - reach, .108)
    if (alternate) {
      block(.38 + reach, .282 + rise, .51 + reach, .39 + rise)
      block(.55 - reach, .552 - rise, .72 - reach, .59 - rise)
    } else {
      block(.37 + reach, .227 + rise, .63 + reach, .282 + rise)
      block(.43 + reach, .282 + rise, .57 + reach, .319 + rise)
    }
  }

  const open = (p: Point, r: number) => inside(p, pad(bounds, -r)) && platforms.every(rect => !inside(p, pad(rect, r)))
  if (!open(room.start, PLAYER_RADIUS + 6)) return room
  const spawns: Room['spawns'] = []
  for (const spawn of room.spawns) {
    const radius = enemyById(spawn.enemy)!.radius
    const fits = (p: Point) => open(p, radius + 9) && distance(p, room.start) > radius + 105 &&
      spawns.every(other => distance(p, other) > radius + enemyById(other.enemy)!.radius + 35)
    let closest: Point | undefined = fits(spawn) ? spawn : undefined
    let best = closest ? 0 : Infinity
    for (let row = 0; row < 6 && best > 0; row++) for (let col = 0; col < 9; col++) {
      const candidate = point(.10 + col * .10, .16 + row * .117)
      const score = distance(candidate, spawn)
      if (score < best && fits(candidate)) { best = score; closest = candidate }
    }
    if (!closest) return room
    spawns.push({ ...closest, enemy: spawn.enemy })
  }
  return { ...room, platforms, spawns }
}

function populateCardRoom(room: Room, seed: number, depth: number, layout: number): Room {
  const { bounds, card } = room
  if (!card || !bounds || card.id === 'first-bell') return room
  const roll = randomSource(seed ^ Math.imul(depth + 2, 0x1b873593) ^ bounds.h ^ Math.imul(bounds.w, 71))
  const [min, max] = card.foes
  const count = Math.max(room.spawns.length, min + Math.floor(roll() * (max - min + 1)))
  const terrain = solidTerrain(room)
  const spawns: Room['spawns'] = []
  const seats: Point[] = []
  // Jittered rows cover the room, including the far side of a wide hall and upper runs of a shaft.
  for (let row = 0; row < 7; row++) for (let col = 0; col < 9; col++) {
    seats.push({
      x: Math.round(bounds.x + bounds.w * (.135 + col * .091 + (roll() - .5) * .043)),
      y: Math.round(bounds.y + bounds.h * (.20 + row * .103 + (roll() - .5) * .052)),
    })
  }
  const biome = migrationRegion(room.region)
  const reserve = biome ? habitats[biome].foes : room.region === 'tidal' ? ['tide-mirror', 'porcelain-ray'] :
    room.region === 'hollow' ? ['needle', 'lantern', 'drummer'] : ['sentry', 'sentry', 'wind-knot']
  for (let i = 0; i < count; i++) {
    const intent = room.spawns[i]
    const guest = layout >= FLOCK_LAYOUT && i === 1 ? flywayFlocks[room.id] ?? (layout>=ROOKERY_LAYOUT?earlyFlocks[room.id]:undefined) : undefined
    const enemy = guest ?? intent?.enemy ?? reserve[Math.floor(roll() * reserve.length)]
    const radius = enemyById(enemy)!.radius
    const fits = (point: Point) => inside(point, pad(bounds, -radius - 10)) &&
      distance(point, room.start) > radius + 96 && terrain.every(rect => !inside(point, pad(rect, radius + 5))) &&
      spawns.every(other => distance(point, other) > radius + enemyById(other.enemy)!.radius + 33)
    let place: Point | undefined
    if (intent && fits(intent)) place = intent
    else if (intent) {
      let nearest = Infinity
      for (const seat of seats) {
        const score = distance(intent, seat)
        if (score < nearest && fits(seat)) { nearest = score; place = seat }
      }
    } else {
      const candidates = seats.filter(fits)
      place = candidates[Math.floor(roll() * candidates.length)]
    }
    if (place) spawns.push({ ...place, enemy })
  }
  return { ...room, spawns }
}

export function seededRoom(template: Room, seed: number, depth: number, layout: 1 | RoomLayout = ROOM_LAYOUT): Room {
  const card = layout >= CARD_LAYOUT ? roomCard(template, seed, depth, layout) : undefined
  const room = interiorRoom(template, seed, depth, layout, card)
  if (layout < 5) return room
  const bounds = room.bounds ?? FIELD
  const coast=layout>=SHORE_LAYOUT ? migrationRegion(room.region) : undefined
  const contour = roomContour(bounds, room.kind, room.region === 'hollow' || room.region === 'tidal', seed ^ Math.imul(depth + 1, 0x77eb5421),
    room.start.x > bounds.x + bounds.w / 2, layout >= 6, room.form,coast)
  const shaped:Room = layout >= 6 ? { ...room, bounds, contour, ...joinWallPlatforms(bounds, contour, room.platforms) } :
    { ...room, bounds, contour }
  if(coast){
    shaped.decks=shaped.platforms.map(p=>habitatDeck(p,coast))
    shaped.platforms=shaped.decks.flatMap(deck=>deck.pieces)
  }
  const populated = card ? populateCardRoom(shaped, seed, depth, layout) : shaped
  const gift=guardianGifts[room.id]
  if(layout>=RELIC_LAYOUT && gift)populated.guardianGift=gift
  const instrument=layout>=ROAD_LAYOUT ? roadInstrumentFor(room.id) : undefined
  if(instrument)populated.roadInstrument=instrument
  if(layout>=NEST_LAYOUT && nestFlights[room.id])populated.nestFlight=true
  if (layout >= WAYFARER_LAYOUT && room.id === 'black-hour') {
    return { ...populated,enemyEnergy:29,chestGear:{slot:'charge',id:'yester-lyre'} }
  }
  if (layout >= MIGRATION_LAYOUT && populated.kind === 'boss') {
    const original = { bell: 'chord', heart: 'forge', 'tide-court': 'tide' } as const
    const guardianMotion = original[populated.id as keyof typeof original]
    if (guardianMotion) return { ...populated, guardianMotion, enemyEnergy: populated.id === TIDE_COURT_ID ? populated.enemyEnergy : 29 }
  }
  if (layout < TIDE_LAYOUT || room.kind === 'training' || room.id === 'gate' || room.id === TIDE_COURT_ID) return populated
  return { ...populated, enemyEnergy: room.kind === 'boss' ? 29 : 22,
    ...(layout>=ECHO_LAYOUT && echoStudies[room.id] ? {echoStudy:true as const} : {}) }
}

function restingY(bounds: Rect, solids: readonly Rect[], x: number, from: number, margin: number, clearance: number) {
  let y = bounds.y + bounds.h - margin
  for (const shelf of solids) if (x >= shelf.x && x <= shelf.x + shelf.w && shelf.y >= from + margin) y = Math.min(y, shelf.y - margin)
  for (;;) {
    const wall = solids.find(rect => x >= rect.x - clearance && x <= rect.x + rect.w + clearance &&
      y > rect.y - margin && y < rect.y + rect.h + margin)
    if (!wall) return y
    y = wall.y - margin
  }
}

function restingPoint(room: Room, solids: readonly Rect[], preferred: number, from: number, margin: number): Point {
  const bounds = room.bounds ?? FIELD
  if (!room.contour) {
    return { x: preferred, y: restingY(bounds, solids, preferred, from, margin, room.bounds ? PLAYER_RADIUS : 0) }
  }
  const free = pad(bounds, -margin)
  const landing = (x: number) => {
    if (x < free.x || x > free.x + free.w) return
    const y = restingY(bounds, solids, x, from, margin, margin)
    if (y >= free.y) return { x, y }
  }
  const first = landing(preferred)
  if (first) return first
  // A roof-connected wall has no usable surface above it. Search for a nearby entrance to the same floor.
  const inward = preferred < bounds.x + bounds.w / 2 ? 1 : -1
  for (let span = 4; span <= free.w; span += 4) {
    const spot = landing(preferred + span * inward) ?? landing(preferred - span * inward)
    if (spot) return spot
  }
  return { ...room.start }
}

// Prefer the authored part of the room. Compare final supported positions:
// several nominal x coordinates can otherwise settle against the very same cliff.
function placeFacilities(bounds: Rect, walls: readonly Rect[], preferred: Prop[]): Prop[] {
  if (!preferred.length) return []
  const floor = { x: bounds.x, y: bounds.y + bounds.h, w: bounds.w, h: 0 }
  const surfaces = [floor, ...walls]
  const clear = (p: Point) => p.x >= bounds.x + 30 && p.x <= bounds.x + bounds.w - 30 && p.y - 40 >= bounds.y &&
    !walls.some(w => p.x + 29 > w.x && p.x - 29 < w.x + w.w && p.y + 16 > w.y && p.y - 40 < w.y + w.h)
  const supported = (p: Point) => surfaces.some(s => s.y === p.y + 16 && p.x >= s.x && p.x <= s.x + s.w)
  const fits = (p: Point, other: Point) => distance(p, other) >= travel.facilitySpacing
  if (preferred.every((p, i) => clear(p) && supported(p) && preferred.slice(0, i).every(q => fits(p, q)))) return preferred

  const sites: Point[] = []
  for (const s of surfaces) {
    const left = Math.max(s.x, bounds.x + 30), right = Math.min(s.x + s.w, bounds.x + bounds.w - 30)
    if (left > right || s.y - 56 < bounds.y) continue
    const steps = Math.max(1, Math.ceil((right - left) / 12))
    for (let i = 0; i <= steps; i++) {
      const p = { x: left + (right - left) * i / steps, y: s.y - 16 }
      if (clear(p)) sites.push(p)
    }
  }
  const choices = preferred.map(p => {
    const nearest = [...sites].sort((a, b) => distance(a, p) - distance(b, p))
    if (clear(p) && supported(p)) nearest.unshift(p)
    return nearest
  })
  const placed: Prop[] = []
  function place(i: number): boolean {
    if (i === preferred.length) return true
    for (const p of choices[i]) {
      if (!placed.every(q => fits(p, q))) continue
      placed.push({ kind: preferred[i].kind, x: p.x, y: p.y })
      if (place(i + 1)) return true
      placed.pop()
    }
    return false
  }
  if (!place(0)) throw new Error('Room has insufficient accessible surfaces for its facilities')
  return placed
}

export function propsIn(room: Room, seed: number, depth: number, final: boolean): Prop[] {
  const bounds = room.bounds ?? FIELD
  const solids = solidTerrain(room)
  const nearLeft = room.start.x < bounds.x + bounds.w / 2
  const fromStart = (offset: number) => room.start.x + (nearLeft ? offset : -offset)
  const prop = (kind: PropKind, offset: number): Prop => {
    const x = clamp(fromStart(offset), bounds.x + 30, bounds.x + bounds.w - 30)
    return { kind, ...restingPoint(room, solids, x, room.start.y - 54, 16) }
  }
  const rng = randomSource(seed ^ Math.imul(depth + 7, 0xc2b2ae35))
  const props = final ? [] : [prop('portal', 146), prop('chest', 48)]
  if (room.id === TIDE_COURT_ID) {
    if (!final) props.push(prop('echo', -59))
  } else {
    if (!final && (room.card?.shop || room.id === 'gate' || room.id === 'bell' || room.id === 'kiln' || rng() < .43)) props.push(prop('shop', 223))
    if (room.id === 'gate' || room.id === 'kiln' || room.echoStudy || expeditionStories[room.id] || crossingById.has(room.id) || migrationRegion(room.region) && room.form === 'flat') props.push(prop('echo', -59))
  }
  return placeFacilities(bounds, solids, props)
}

export class FieldActivity {
  readonly props: Prop[]
  readonly state: FieldState
  readonly score?: EchoScore
  readonly nest?: NestFlight
  private defeated = new Set<number>()
  private readonly solids: readonly Rect[]

  constructor(readonly room: Room, seed: number, depth: number, final: boolean, readonly offers: readonly Offer[], restored?: FieldState) {
    this.props = propsIn(room, seed, depth, final)
    this.solids = solidTerrain(room)
    const chestLoot = room.chestGear ?? offers[1]
    this.state = restored ? { ...restored, drops: [...restored.drops] } :
      { chestOpen: false, purchases: 0, drops: [], ...(chestLoot ? { chestLoot } : {}) }
    const gate=room.nestFlight && this.props.find(p=>p.kind==='portal')
    if(gate)this.nest=placeNest(room,this.solids,this.props,gate)
    if(room.echoStudy) {
      const lectern=this.props.find(p=>p.kind==='echo')
      if(lectern)this.score=createEchoScore(room,lectern,this.solids)
      if(this.score && this.state.drops.some(d=>d.id===echoParcel))this.score.progress=this.score.bells.length
    }
  }

  addDefeat(target: Point & { id: number; hp: number }, total: number) {
    if (target.hp > 0 || this.defeated.has(target.id)) return
    this.defeated.add(target.id)
    const prefix = `enemy-${target.id}`
    const { card, enemyEnergy = 33 } = this.room
    const energy = card && card.id !== 'first-bell' ? Math.floor(enemyEnergy / total) + Number(target.id < enemyEnergy % total) :
      Math.ceil(enemyEnergy / total)
    this.drop({ id: `${prefix}-coin`, kind: 'coin', amount: card?.coinRate ?? 1, x: target.x - 21, y: target.y })
    this.drop({ id: `${prefix}-energy`, kind: 'energy', amount: energy * (card?.energyRate ?? 1), x: target.x + 20, y: target.y })
    if (this.defeated.size === 1) {
      const offer = this.room.id === TIDE_COURT_ID ? this.offers.find(item => item.slot !== 'charge') : this.offers[0]
      if (offer) this.drop({ id: 'enemy-gear', kind: 'gear', offer, x: target.x, y: target.y - 8 })
    }
    if(this.room.guardianGift && this.defeated.size===total)
      this.drop({id:'guardian-relic',kind:'gear',offer:this.room.guardianGift,x:target.x+24,y:target.y})
  }

  advanceNest(body:Point,calling:boolean) {
    if(!this.nest || this.state.nest==='home')return
    const next=flyWithNest(this.nest,this.state.nest,body,calling,this.solids)
    if(!next || next===this.state.nest)return
    this.state.nest=next
    if(next==='home')this.drop({...this.nest.gate,id:nestGift,kind:'gear',offer:this.nest.species.prize})
    return next
  }

  openChest() {
    const chest = this.props.find(prop => prop.kind === 'chest')
    if (!chest || this.state.chestOpen) return false
    this.state.chestOpen = true
    const { card } = this.room
    this.drop({ id: 'chest-coin', kind: 'coin', amount: card?.chestCoins ?? 2 * (card?.coinRate ?? 1), x: chest.x - 16, y: chest.y })
    this.drop({ id: 'chest-heal', kind: 'heal', amount: card?.chestHeal ?? 1, x: chest.x - 12, y: chest.y })
    if (card?.chestEnergy) this.drop({ id: 'chest-energy', kind: 'energy', amount: card.chestEnergy, x: chest.x + 9, y: chest.y })
    if (this.state.chestLoot) {
      this.drop({ id: 'chest-gear', kind: 'gear', offer: this.state.chestLoot, x: chest.x + 16, y: chest.y })
    }
    return true
  }

  drop(drop: Drop) {
    const bounds = this.room.bounds ?? FIELD
    const x = clamp(drop.x, bounds.x + 11, bounds.x + bounds.w - 11)
    const landing = restingPoint(this.room, this.solids, x, drop.y - 10, drop.kind === 'gear' ? 14 : 8)
    this.state.drops.push({ ...drop, ...landing })
  }

  markGearViewed(drop: GearDrop): GearDrop {
    const index = this.state.drops.indexOf(drop)
    if (index < 0 || drop.viewed || drop.wasEquipped) return drop
    const viewed = { ...drop, viewed: true } as const
    this.state.drops[index] = viewed
    return viewed
  }

  scoop(player?: Point) {
    let coins = 0
    let energy = 0
    this.state.drops = this.state.drops.filter(drop => {
      if (drop.kind === 'gear' || drop.kind === 'heal' || player &&
          (distance(player, drop) > travel.pickupRadius || !this.clearPath(player, drop))) return true
      if (drop.kind === 'coin') coins += drop.amount
      if (drop.kind === 'energy') energy += drop.amount
      return false
    })
    return { coins, energy }
  }

  nearby(player: Point, cleared: boolean) {
    const options: Nearby[] = this.props.filter(prop => prop.kind !== 'chest' || !this.state.chestOpen)
    for (const drop of this.state.drops) if (drop.kind === 'heal' || drop.kind === 'gear' && !cleared) options.push(drop)
    let nearest: Nearby | undefined
    let reach = travel.reach
    for (const option of options) {
      const d = distance(player, option)
      // A restored potion can share the doorway. Standing in the cleared gate always selects it.
      if (cleared && option.kind === 'portal' && d <= 16 && this.clearPath(player, option)) return option
      if (d <= reach && this.clearPath(player, option)) { nearest = option; reach = d }
    }
    return nearest
  }

  private clearPath(from: Point, to: Point) {
    return this.solids.every(wall => segmentRect(from, to, wall) === Infinity)
  }

  snapshot() { return { ...this.state, drops: [...this.state.drops] } }
}
