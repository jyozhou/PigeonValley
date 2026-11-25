import { roomById, rooms, type Room } from './content.ts'
import { randomSource } from './math.ts'
import { CARD_LAYOUT, EXPEDITION_LAYOUT, FLYWAY_LAYOUT, MIGRATION_LAYOUT, TIDE_APPROACH_LAYOUT, TIDE_LAYOUT, roomCard } from './room-cards.ts'
import { bossChapters, chapters } from './migration-chapters.ts'
import { flywaySites } from './flyway-sites.ts'
import { expeditionRooms } from './expedition-rooms.ts'
import {crossingRooms} from './coastal-crossings.ts'
import {ANTIPHON_LAYOUT,CROSSING_LAYOUT} from './room-cards.ts'
import {antiphonSites} from './antiphon-sites.ts'
import { TIDE_COURT_DEPTH, TIDE_COURT_ID } from './tide-court.ts'

type Stage = { room: string; heal?: number } | { region: 'wind' | 'hollow'; exclude: string }

// Retain the exact route for unfinished games from the first playable build.
const campaigns = {
  prototype: [{ room: 'gate' }, { region: 'wind', exclude: 'gate' }, { room: 'bell' }],
  valley: [
    { room: 'gate' }, { region: 'wind', exclude: 'gate' }, { room: 'bell', heal: 3 },
    { room: 'kiln' }, { region: 'hollow', exclude: 'kiln' }, { room: 'heart' },
  ],
} satisfies Record<string, Stage[]>
const legacyBranches = ['slope', 'reeds', 'bridge']

export const SHOWCASE_CAMPAIGN = 'resonance'
type Branch = readonly [readonly string[], readonly string[]]
type ShowcaseStage = { room: string } | { from: Readonly<Record<string, Branch>> }

// Offer one room from each pool. Previous rooms change the pools available next.
const showcase: readonly ShowcaseStage[] = [
  { room: 'gate' },
  { from: { gate: [['slope', 'reeds'], ['bridge', 'arch']] } },
  { from: {
    slope: [['reeds'], ['perch']],
    reeds: [['slope'], ['perch']],
    bridge: [['reeds'], ['arch']],
    arch: [['slope'], ['bridge']],
  } },
  { room: 'bell' },
  { room: 'kiln' },
  { from: { kiln: [['drums', 'glass'], ['loom', 'furnace']] } },
  { from: {
    drums: [['glass'], ['lanterns']],
    glass: [['drums'], ['lanterns']],
    loom: [['glass'], ['furnace']],
    furnace: [['drums'], ['loom']],
  } },
  { room: 'heart' },
]

const expandedKilnBranches = {
  drums: [['glass', 'cool-flue'], ['lanterns', 'ember-bridge']],
  glass: [['drums', 'cool-flue'], ['lanterns', 'ember-bridge']],
  loom: [['glass', 'cool-flue'], ['furnace', 'ember-bridge']],
  furnace: [['drums', 'cool-flue'], ['loom', 'ember-bridge']],
  'cool-flue': [['drums', 'glass'], ['lanterns', 'ember-bridge']],
  'ember-bridge': [['glass', 'cool-flue'], ['loom', 'furnace']],
} satisfies Record<string, Branch>

const expandedShowcase: readonly ShowcaseStage[] = [
  showcase[0],
  { from: { gate: [['slope', 'reeds', 'side-bells'], ['bridge', 'arch', 'wing-curtain']] } },
  { from: {
    slope: [['reeds', 'side-bells'], ['perch', 'wing-curtain']],
    reeds: [['slope', 'side-bells'], ['perch', 'wing-curtain']],
    bridge: [['reeds', 'side-bells'], ['arch', 'wing-curtain']],
    arch: [['slope', 'side-bells'], ['bridge', 'wing-curtain']],
    'side-bells': [['slope', 'reeds'], ['perch', 'wing-curtain']],
    'wing-curtain': [['reeds', 'side-bells'], ['bridge', 'arch']],
  } },
  showcase[3],
  showcase[4],
  { from: { kiln: [['drums', 'glass', 'cool-flue'], ['loom', 'furnace', 'ember-bridge']] } },
  { from: expandedKilnBranches },
  showcase[7],
]

const tideBranch = ([ordinary, risky]: Branch): Branch => [ordinary, [...risky, TIDE_COURT_ID]]
const tideBranches = {
  ...expandedKilnBranches,
  loom: tideBranch(expandedKilnBranches.loom),
  furnace: tideBranch(expandedKilnBranches.furnace),
  'ember-bridge': tideBranch(expandedKilnBranches['ember-bridge']),
} satisfies Record<string, Branch>
const tideShowcase: readonly ShowcaseStage[] = expandedShowcase.map((stage, depth) => depth === TIDE_COURT_DEPTH ? { from: tideBranches } : stage)
const tideApproachShowcase: readonly ShowcaseStage[] = [
  ...tideShowcase.slice(0, TIDE_COURT_DEPTH - 1),
  { from: { kiln: [['drums', 'glass', 'cool-flue'], ['loom', 'furnace', 'ember-bridge', 'moon-arcade', 'feather-lock']] } },
  { from: { ...tideBranches,
    'moon-arcade': [['glass', 'cool-flue'], [TIDE_COURT_ID]],
    'feather-lock': [['drums', 'lanterns'], [TIDE_COURT_ID]],
  } },
  tideShowcase[TIDE_COURT_DEPTH + 1],
]

const expandedIds = new Set([...expeditionRooms,...crossingRooms].map(room => room.id))
const migrationStages: ShowcaseStage[] = chapters.flatMap(({ sites, secret }): ShowcaseStage[] => {
  const [entry, left, right, shelter, reward, boss] = sites.map(site => site.id)
  return [{ room: entry }, { from: { [entry]: [[left], [right]] } },
    { from: { [left]: [[shelter], [reward]], [right]: [[shelter], [secret?.id ?? reward]] } }, { room: boss }]
})
const migrationShowcase = [...tideApproachShowcase, ...migrationStages]
const flywayStages = chapters.flatMap(({ region,sites,secret }): ShowcaseStage[] => {
  const [entry,left,right,shelter,reward,boss] = sites.map(site => site.id)
  const [fair,steep,rest,hoard] = flywaySites[region].map(site => site.id)
  const safe = [shelter,rest], rich = [reward,hoard]
  const ordinary: Branch = [safe,rich]
  const upper: Branch = [safe,secret ? [secret.id] : rich]
  return [{ room:entry },{ from:{ [entry]:[[left,fair],[right,steep]] } },
    { from:{ [left]:ordinary,[fair]:ordinary,[right]:upper,[steep]:upper } },{ room:boss }]
})
const flywayShowcase = [...tideApproachShowcase,...flywayStages]
// A coastal inn provides an easy destination. Choosing a tidal signal station always reveals the owl.
const windSecond=tideApproachShowcase[2],kilnSecond=tideApproachShowcase[6]
function addDestinations(stage:ShowcaseStage,ordinary:string,risky:string):Record<string,Branch>{
  if(!('from' in stage))throw new Error('Expected a route crossing')
  return Object.fromEntries(Object.entries(stage.from).map(([from,[left,right]])=>
    [from,[[...left,ordinary],[...right,risky]]]))
}
const kilnForks=addDestinations(kilnSecond,'water-trough','lostwax-pit')
// Tide entrances promise the owl on the second card, including the two entrances from earlier maps.
for(const id of ['moon-arcade','feather-lock'])kilnForks[id]=[kilnForks[id][0],[TIDE_COURT_ID]]
const coastalShowcase:readonly ShowcaseStage[]=[
  flywayShowcase[0],
  {from:{gate:[['slope','reeds','side-bells','scorelines'],['bridge','arch','wing-curtain','lark-well']]}},
  {from:{...addDestinations(windSecond,'scorelines','wing-mill'),
    scorelines:[['reeds','side-bells'],['perch','wing-mill']], 'lark-well':[['slope','scorelines'],['wing-mill','arch']]}},
  flywayShowcase[3],flywayShowcase[4],
  {from:{kiln:[['drums','glass','cool-flue','lamp-wicket'],['loom','furnace','ember-bridge','moon-arcade','feather-lock','salt-stairs','tidal-semaphore']]}},
  {from:{...kilnForks,'lamp-wicket':[['water-trough','glass'],['lostwax-pit','lanterns']],
    'salt-stairs':[['cool-flue','water-trough'],[TIDE_COURT_ID]],'tidal-semaphore':[['glass','lamp-wicket'],[TIDE_COURT_ID]]}},
  ...flywayShowcase.slice(7),
]
const antiphonShowcase:readonly ShowcaseStage[]=coastalShowcase.map((stage,depth)=>{
  if(depth%4!==2 || !('from' in stage))return stage
  const invitation=antiphonSites[Math.floor(depth/4)].id
  return {from:Object.fromEntries(Object.entries(stage.from).map(([from,[left,right]])=>
    [from,[left,right.length===1 && bossChapters[right[0]]?.hidden ? right : [...right,invitation]]]))}
})
const showcaseFor = (layout?: number) => layout !== undefined && layout>=ANTIPHON_LAYOUT ? antiphonShowcase :
  layout !== undefined && layout>=CROSSING_LAYOUT ? coastalShowcase : layout !== undefined && layout >= FLYWAY_LAYOUT ? flywayShowcase :
  layout !== undefined && layout >= MIGRATION_LAYOUT ? migrationShowcase : layout !== undefined && layout >= TIDE_APPROACH_LAYOUT ? tideApproachShowcase :
  layout === TIDE_LAYOUT ? tideShowcase : layout === EXPEDITION_LAYOUT ? expandedShowcase : showcase

export type Campaign = keyof typeof campaigns | typeof SHOWCASE_CAMPAIGN
export interface RoutePosition { campaign: Campaign; depth: number; seed: number; room?: string; layout?: number }
interface RoomBenefits {
  kind: 'regular' | 'recovery' | 'risk' | 'boss'
  healing: number
  coins: number
  bonusRewards: number
}
export interface RouteChoice extends RoomBenefits { room: Room }

const regular: RoomBenefits = { kind: 'regular', healing: 0, coins: 1, bonusRewards: 0 }
const recovery: RoomBenefits = { ...regular, kind: 'recovery', healing: 1 }
const deepRecovery: RoomBenefits = { ...recovery, healing: 2 }
const risk: RoomBenefits = { kind: 'risk', healing: 0, coins: 3, bonusRewards: 1 }
const benefits: Readonly<Partial<Record<string, RoomBenefits>>> = {
  slope: recovery,
  reeds: recovery,
  bridge: risk,
  arch: risk,
  perch: risk,
  bell: { kind: 'boss', healing: 2, coins: 2, bonusRewards: 0 },
  drums: deepRecovery,
  glass: deepRecovery,
  loom: risk,
  lanterns: risk,
  furnace: risk,
  [TIDE_COURT_ID]: { kind: 'risk', healing: 1, coins: 2, bonusRewards: 1 },
  heart: { kind: 'boss', healing: 0, coins: 0, bonusRewards: 0 },
}

export function isCampaign(value: unknown): value is Campaign {
  return value === 'valley' || value === 'prototype' || value === SHOWCASE_CAMPAIGN
}

export function isFinal({ campaign, depth, layout }: RoutePosition) {
  const stages = campaign === SHOWCASE_CAMPAIGN ? showcaseFor(layout) : campaigns[campaign]
  return depth === stages.length - 1
}

export function roomBenefits({ campaign, depth, room, seed, layout }: RoutePosition): RoomBenefits {
  if (campaign === SHOWCASE_CAMPAIGN) {
    const template = room && roomById(room)
    const card = layout !== undefined && layout >= CARD_LAYOUT && template && roomCard(template, seed, depth, layout)
    if (card) return { kind: card.kind, healing: card.healing ?? 0, coins: card.id === 'murmuration' ? 3 : 1,
      bonusRewards: Number(card.extraGear === true) }
    if (layout !== undefined && layout >= FLYWAY_LAYOUT && template && template.kind === 'boss' && !benefits[template.id]) {
      return bossChapters[template.id]?.hidden ? { kind:'risk',healing:1,coins:3,bonusRewards:1 } :
        { kind:'boss',healing:1,coins:2,bonusRewards:0 }
    }
    return (room && benefits[room]) || regular
  }
  const stage: Stage | undefined = campaigns[campaign][depth]
  const healing = stage && 'room' in stage ? stage.heal ?? 0 : 0
  return { kind: room && roomById(room)?.kind === 'boss' ? 'boss' : 'regular', healing, coins: 0, bonusRewards: 0 }
}

export function clearHealing(position: RoutePosition) {
  return roomBenefits(position).healing
}

function stagePool(stage: Stage | undefined, campaign: keyof typeof campaigns) {
  if (!stage) return []
  if ('room' in stage) {
    const fixed = roomById(stage.room)
    return fixed ? [fixed] : []
  }
  return rooms.filter(room => room.kind === 'combat' && !expandedIds.has(room.id) &&
    (room.region ?? 'wind') === stage.region && room.id !== stage.exclude &&
    (campaign !== 'prototype' || legacyBranches.includes(room.id)))
}

function showcaseRoomIds(stage: ShowcaseStage | undefined) {
  if (!stage) return []
  return 'room' in stage ? [stage.room] : [...new Set(Object.values(stage.from).flat(2))]
}

function roomsById(ids: readonly string[]) {
  return ids.map(roomById).filter((room): room is Room => room !== undefined)
}

export function roomsAt({ campaign, depth, seed, layout }: RoutePosition): Room[] {
  if (campaign === SHOWCASE_CAMPAIGN) return roomsById(showcaseRoomIds(showcaseFor(layout)[depth]))
  const pool = stagePool(campaigns[campaign][depth], campaign)
  if (pool.length <= 2) return pool
  const pick = randomSource(depth === 1 ? seed : seed ^ Math.imul(depth, 0x9e3779b1))
  const first = pool.splice(Math.floor(pick() * pool.length), 1)[0]
  return [first, pool[Math.floor(pick() * pool.length)]]
}

function showcaseOptions({ depth, room, seed, layout }: RoutePosition): Room[] {
  const next = showcaseFor(layout)[depth + 1]
  if (!next) return []
  if ('room' in next) return roomsById([next.room])
  const pools = room && next.from[room]
  if (!pools) return []
  const pick = randomSource(seed ^ Math.imul(depth + 1, 0x9e3779b1))
  return roomsById(pools.map(pool => pool[Math.floor(pick() * pool.length)]))
}

export function routeOptions(position: RoutePosition): Room[] {
  return position.campaign === SHOWCASE_CAMPAIGN ? showcaseOptions(position) : roomsAt({ ...position, depth: position.depth + 1 })
}

export function routeChoices(position: RoutePosition): RouteChoice[] {
  return routeOptions(position).map(room => ({
    room, ...roomBenefits({ ...position, depth: position.depth + 1, room: room.id }),
  }))
}

export function hasRoomAt({ campaign, depth, layout }: RoutePosition, id: string) {
  if (campaign === SHOWCASE_CAMPAIGN) return showcaseRoomIds(showcaseFor(layout)[depth]).includes(id)
  return stagePool(campaigns[campaign][depth], campaign).some(room => room.id === id)
}

export function validateCampaigns() {
  for (const campaign of ['prototype', 'valley'] as const) {
    const stages = campaigns[campaign]
    stages.forEach((stage, depth) => {
      const pool = stagePool(stage, campaign)
      if (pool.length < ('room' in stage ? 1 : 2)) throw new Error('Empty or incomplete route at ' + campaign + '/' + depth)
      if (depth === stages.length - 1 && pool.some(room => room.kind !== 'boss')) {
        throw new Error('Campaign must end at a boss')
      }
    })
  }
  validateShowcase(showcase)
  validateShowcase(expandedShowcase)
  validateShowcase(tideShowcase)
  validateShowcase(tideApproachShowcase)
  validateShowcase(migrationShowcase)
  validateShowcase(flywayShowcase)
  validateShowcase(coastalShowcase)
  validateShowcase(antiphonShowcase)
}

function validateShowcase(stages: readonly ShowcaseStage[]) {
  let previous: string[] = []
  stages.forEach((stage, depth) => {
    if ('from' in stage) {
      if (previous.length === 0 || Object.keys(stage.from).length !== previous.length) {
        throw new Error('Incomplete showcase route at ' + depth)
      }
      for (const id of previous) {
        const pools = stage.from[id]
        if (!pools || pools.some(pool => pool.length === 0) ||
            new Set(pools.flat()).size !== pools[0].length + pools[1].length || pools.flat().includes(id)) {
          throw new Error('Invalid showcase choices from ' + id)
        }
      }
    }
    const ids = showcaseRoomIds(stage)
    const available = roomsById(ids)
    if (available.length !== ids.length || available.some(room => room.kind === 'training')) {
      throw new Error('Invalid showcase room at ' + depth)
    }
    if (depth === stages.length - 1 && available.some(room => room.kind !== 'boss')) {
      throw new Error('Showcase must end at a boss')
    }
    previous = ids
  })
}
