import {guardianGifts} from './guardian-relics.ts'
import type {Impression} from './score-margins.ts'
import type {BellSpec,Conduct} from './answering-bells.ts'
import type {TimedPhrase} from './playing-beat.ts'
import { rookeryEnemies, type EncounterMotion } from './migration-chapters.ts'
import type { Element } from './gear-effects.ts'
import type { StringNeedle } from './flight-strings.ts'
import type { RoadInstrument } from './road-instruments.ts'
import { CHARGE_STAGES, FIELD, PLAYER_RADIUS, TICK_MS, feel } from './config.ts'
import { affixes, defense, resolveModifiers, validAffixes, type GearStats } from './gear-effects.ts'
import { expeditionRooms } from './expedition-rooms.ts'
import { inside, pad, type Point, type Rect } from './math.ts'
import type { RoomCard, RoomForm } from './room-cards.ts'
import type { Offer } from './save.ts'
import type { ShotVoice } from './sound-cues.ts'
import { tideApproachEnemies, tideApproachRooms } from './tide-approach.ts'
import {crossingRooms} from './coastal-crossings.ts'
import { tideCourtRoom, tideOwl } from './tide-court.ts'
export type GearSlot = 'weapon' | 'accessory'

export type NoteShape =
  | { kind: 'homing'; turnRate: number; sight: number }
  | { kind: 'beam'; reach: number | 'edge' }
  | { kind: 'blast'; radius: number; growth: number; splashScale: number; terrain: boolean }
  | { kind: 'fan'; reach: number; halfAngle: number }
  | { kind: 'vortex'; orbitRadius: number; radius: number; durability: number; duration: number; angularSpeed: number }

export interface Shot {
  shape?: NoteShape
  powerScale?: number
  count: number
  spread: number
  gap: number
  speed: number
  damage: number
  pierce: number
  life?: number
  curve?: number
  mirrorCurve?: true
  ricochet?: true
  wallAnswer?:'rim'|'icicle'
  gravity?: number
  phrase?: { after: number; kind: 'return' | 'fork' | 'bloom' | 'seek' | 'nest' }
  passes?: number
  tie?: StringNeedle
  splash?: { radius: number; scale: number }
}

export function shotHeadings(angle: number, { count, spread }: Shot) {
  if (count === 1) return [angle]
  const radians = spread * Math.PI / 180
  const intervals = spread === 360 ? count : count - 1
  return Array.from({ length: count }, (_, index) => angle + radians * (index / intervals - 0.5))
}

export function shotCurve(shot: Shot, index: number) {
  return (shot.curve ?? 0) * (shot.mirrorCurve && index === 1 ? -1 : 1)
}
export interface Instrument {
  notesPerTier?: number
  traitName?: string
  id: string
  name: string
  family: string
  notes: string
  color: string
  voice: ShotVoice
  tap: Shot
  charge: Shot
  cooldown: number
}

const shot = (count: number, spread: number, gap: number, speed: number, damage: number, pierce = 0): Shot =>
  ({ count, spread, gap, speed, damage, pierce })

export const returnBell = {
  id: 'return-bell', thresholds: [600, 1000, 1400, 1800],
  ordinary: { kind: 'ordinary', reach: 132, radius: 30, ticks: 12 },
  super: { kind: 'super', reach: 160, radius: 40, ticks: 14 },
  damageSteps: [1, 1.45, 1.9], eyeRadius: 13, eyeTicks: 180,
  followTicks: 120, markTicks: 180, targetRange: 180, chainEyeTicks: 90,
  markDamage: 2, eyeBlades: 5, superChance: .2, ordinaryLimit: 2,
} as const
export const bellEditions = [
  { id:returnBell.id, rank:1, quality:'白', color:'#c1f2dc', effects:['羽印持续 3 秒','穿眼追加最强普通斩'], notes:'回旋斩擦过风眼，就能再使出一次最强普通斩。' },
  { id:'return-bell-green', rank:2, quality:'绿', color:'#9bea9d', effects:['起跳时射出铃羽','破印追加 2 倍攻击'], notes:'起跳也能射出铃羽。回旋斩击碎敌人身上的羽印，追加两倍基础攻击伤害。' },
  { id:'return-bell-blue', rank:3, quality:'蓝', color:'#8bd4ff', effects:['穿眼散出 5 枚铃羽'], notes:'穿过风眼，五枚铃羽便向四周散开。折回扫过带羽印的敌人，就能引爆羽印。' },
  { id:'return-bell-purple', rank:4, quality:'紫', color:'#d8b4ff', effects:['满蓄松手多存一斩','每斩首击 20% 存超级斩','普通存 2，超级存 1'], notes:'蓄满松手先存一次最强普通斩，穿眼再存一次。每斩首次命中有 20% 概率存一次超级斩，点按或短划优先用掉超级斩。' },
  { id:'return-bell-gold', rank:5, quality:'金', color:'#ffdb88', effects:['穿眼再生风眼 1.5 秒'], notes:'穿眼收招时，身旁会再开一枚风眼。在 1.5 秒内用下一斩穿过去，便能再接一斩。' },
] as const
const bellById = new Map<string,typeof bellEditions[number]>(bellEditions.map(edition => [edition.id,edition]))
export const bellEdition = (id: string) => bellById.get(id)
const bellDropWeights = [10,7,4,2,1]
export function pickGear<T extends { id: string }>(items: readonly T[], rng: () => number): T | undefined {
  if (!items.length) return
  const weight = (item: T) => bellDropWeights[(bellEdition(item.id)?.rank ?? 1)-1]
  let ticket = rng()*items.reduce((sum,item)=>sum+weight(item),0)
  for (const item of items) {
    ticket -= weight(item)
    if (ticket < 0) return item
  }
}
export function bellPanel(roll = 2, rank = 1) {
  return { damage: (18 + (rank-1)*2 + roll % 5) / 10, hastePercent: (rank-1)*2 + Math.floor(roll / 5) }
}
const bellTechniques = { tap:'射出铃羽，命中留下羽印。', charge:'松手回旋，反向拖动选向。蓄满留风眼、出超级斩。' }
type CatalogInstrument = Instrument & { techniques: Record<'tap'|'charge',string> }
const tracker = { kind:'homing', turnRate:4.8, sight:245 } as const
export const instruments: CatalogInstrument[] = [...bellEditions.map(({id, rank, quality, color, notes}): CatalogInstrument => ({
  id, name: rank===1 ? '回翎铃' : quality+'·回翎铃', family: '手铃 · '+quality+'色', voice: 'chime', color,
  notes, techniques:bellTechniques,
  tap: { ...shot(1, 0, 0, 320, .8), life: 52 }, charge: shot(1, 0, 0, 560, 2), cooldown: 8,
})), {
  id:'swallow-whistle', name:'唤燕哨', family:'管乐', voice:'reed', color:'#9dd9f4', cooldown:12,
  traitName:'燕归群', notes:'哨音会转向附近可见的敌人。蓄力每升一级，多放出一枚追音，每枚的伤害也会提高。',
  techniques:{tap:'吹出一枚会转弯追敌的燕音。', charge:'放出一束追音，蓄力越久，数量越多、单枚越强。'},
  tap:{...shot(1,0,0,260,1.3),life:78,shape:tracker},
  charge:{...shot(2,45,0,245,1.5),life:98,shape:tracker}, notesPerTier:1,
}, {
  id:'prism-fork', name:'星棱音叉', family:'击乐', voice:'chime', color:'#c6bcff', cooldown:13,
  traitName:'一线穿星', notes:'光束瞬间贯穿直线上的敌人，遇实墙停下。蓄力把短光束延伸到房间边缘，等级决定伤害。',
  techniques:{tap:'敲出一道近程贯穿光束。', charge:'放出直抵墙面的长光束，沿线敌人全部受击。'},
  tap:{...shot(1,0,0,360,1.7),shape:{kind:'beam',reach:104}},
  charge:{...shot(1,0,0,360,3),shape:{kind:'beam',reach:'edge'}},
}, {
  id:'ember-drum', name:'余烬手鼓', family:'击乐', voice:'drum', color:'#ffa77d', cooldown:19,
  traitName:'落火成花', notes:'慢行的火种命中敌人时炸开。蓄力火种碰墙也会引爆，等级越高，直击和爆炸越重，波及越远。',
  techniques:{tap:'送出一枚慢速火种，命中敌人后小范围爆炸。', charge:'送出碰敌或碰墙即爆的火种，蓄力提高威力和爆炸范围。'},
  tap:{...shot(1,0,0,170,2),life:115,shape:{kind:'blast',radius:28,growth:0,splashScale:.75,terrain:false}},
  charge:{...shot(1,0,0,181,3),life:155,shape:{kind:'blast',radius:42,growth:15,splashScale:.85,terrain:true}},
}, {
  id:'gale-fan', name:'团风铃扇', family:'手铃扇', voice:'zither', color:'#96e4c8', cooldown:14,
  traitName:'风绕巢', notes:'每级蓄力多唤一枚护身风涡。风涡可穿过地形，碰敌即散，每枚最多拦下三发敌弹，三秒后消散。',
  techniques:{tap:'挥出短程扇形风浪，扫中面前一片敌人。', charge:'唤出随身旋转的风涡，撞敌造成伤害，也能拦下敌弹。'},
  tap:{...shot(1,0,0,300,2.1),shape:{kind:'fan',reach:78,halfAngle:Math.PI*.28}},
  charge:{...shot(1,0,0,300,3),shape:{kind:'vortex',orbitRadius:38,radius:10,durability:3,duration:180,angularSpeed:3.9}}, notesPerTier:1,
}]
export const instrumentById = (id: string) => instruments.find(instrument => instrument.id === id)

export type Loadout = Record<GearSlot, string> & { weaponRoll?: number; affixes?: Partial<Record<GearSlot, readonly string[]>> }
type Gear = Pick<Instrument, 'id' | 'name' | 'family' | 'notes' | 'color'> & { modifiers?: GearStats; chestOnly?: true; infusion?: Element }
interface PlayedGear extends Gear {
  impression?:Impression
  bell?:BellSpec
  rhythm?:TimedPhrase
  echoOrigin?: true
  retrace?: { samples: number; scale: number }
  accent?: { every: number; count: number; spread: number; damageScale: number }
}
export interface TapAttack extends PlayedGear { shot: Shot; cooldown: number; ammoCost: number; voice: ShotVoice }
export interface ChargeAttack extends PlayedGear {
  conduct?:Conduct
  shot: Shot; cooldown: number; voice: ShotVoice; mode?: 'ring' | 'orbit' | 'guard'; notesPerTier?: number
  hush?: { radius: number; angle: number; count: number; reflect?: true }
}

export function shotOutput(shot: Shot, level: number, notesPerTier = 0) {
  const stages = CHARGE_STAGES.length
  const bonus = level ? CHARGE_STAGES[Math.min(level, stages) - 1].bonusDamage + Math.floor(Math.max(0, level - stages) / 2) : 0
  return { count: Math.min(24, shot.count + notesPerTier * Math.max(0, level - 1)), damage: shot.damage + bonus * (shot.powerScale ?? 1) }
}
export interface Accessory extends Gear {
  ammo: number
  reloadScale: number
  flightScale: number
  protectionScale: number
  trait?: 'near-note' | 'turn-chime'
  refrain?: 'stomp-ammo' | 'guard-ammo' | 'kill-ammo' | 'full-charge-ammo' | 'first-hit' | 'finisher' | 'landing-reload' |
    'duet-ammo' | 'stomp-heal' | 'high-note' | 'new-target' | 'long-rest' | 'empty-reply' | 'frost-coat' | 'guard-counter' | 'bank-note' |
    'warning-note' | 'long-carry' | 'brush-note' | 'line-reload' | 'beat-ammo' | 'beat-pierce' | 'empty-bell' | 'conduct-notes' | 'caught-ammo' |
    'ink-tap'|'pool-charge'|'sign-refill'|'pool-length'|'pool-reload'|'signed-field'|'ember-breath'|'wax-step'
  duet?: { coat: 'tap' | 'charge'; element: Element; response: 'bonus' | 'rupture' }
  critical?: 'low-life' | 'jump' | 'stomp' | 'low-ammo' | 'full-ammo'
  extraPierce?: number
}

// Empty slots have neutral simulation stats and are never catalog items or rewards.
const emptyGear = { id:'', name:'未装备', notes:'', family:'空栏', color:'#abb7bf' }
const silentShot = shot(0,0,0,0,0)
const emptyTap:TapAttack = { ...emptyGear, voice:'harp', shot:silentShot, cooldown:0, ammoCost:0 }
const emptyCharge:ChargeAttack = { ...emptyGear, voice:'harp', shot:silentShot, cooldown:0 }
const emptyCharm:Accessory = { ...emptyGear, ammo:0, reloadScale:1, flightScale:1, protectionScale:1 }
export const tapAttacks: readonly TapAttack[] = instruments.map(item => ({ ...item, shot: item.tap, ammoCost: 1 }))
export const chargeAttacks: readonly ChargeAttack[] = instruments.map(item => ({ ...item, shot: item.charge }))
export const accessories: readonly Accessory[] = []
export const hasEquipment = !!(tapAttacks.length || chargeAttacks.length || accessories.length)

export const tapById = (id: string) => tapAttacks.find(item => item.id === id)
export const chargeById = (id: string) => chargeAttacks.find(item => item.id === id)
export const accessoryById = (id: string) => accessories.find(item => item.id === id)
export const gearById = (slot: GearSlot, id: string) =>
  slot === 'weapon' ? tapById(id) : accessoryById(id)
export const loadoutFromInstrument = (id: string): Loadout => ({ weapon: id, accessory: '' })
export const STARTER_LOADOUT: Readonly<Loadout> = loadoutFromInstrument(returnBell.id)

export function resolveLoadout(loadout: Readonly<Loadout>) {
  const tap = loadout.weapon ? tapById(loadout.weapon) : emptyTap
  const charge = loadout.weapon ? chargeById(loadout.weapon) : emptyCharge
  const accessory = loadout.accessory ? accessoryById(loadout.accessory) : emptyCharm
  if (!tap || !charge || !accessory) throw new Error('Unknown loadout part')
  const quick = resolveModifiers('tap', tap.modifiers, loadout.affixes?.weapon)
  const held = resolveModifiers('charge', charge.modifiers, undefined)
  const charm = resolveModifiers('accessory', accessory.modifiers, loadout.affixes?.accessory)
  if (tap.infusion) quick.effects.push({ element: tap.infusion, kind: 'inflict', value: 1 })
  if (charge.infusion) held.effects.push({ element: charge.infusion, kind: 'inflict', value: 1 })
  if (accessory.duet) {
    const { coat, element, response } = accessory.duet
    const [first, reply] = coat === 'tap' ? [quick, held] : [held, quick]
    first.effects.push({ element, kind: 'inflict', value: 1 })
    reply.effects.push({ element, kind: response, value: response === 'bonus' ? .35 : 1, requiresStatus: true })
  }
  const sum = (field: keyof GearStats) => (quick.stats[field] ?? 0) + (held.stats[field] ?? 0) + (charm.stats[field] ?? 0)
  const bell = bellEdition(loadout.weapon)
  const { damage: baseDamage, hastePercent } = bellPanel(loadout.weaponRoll,bell?.rank)
  const scaleShot = (base: Shot, stats: GearStats): Shot => {
    const speed = 1 + (stats.speed ?? 0)
    const life = stats.range || stats.speed ? Math.round((base.life ?? 165) * (1 + (stats.range ?? 0)) / speed) : base.life
    const powerScale = (base.shape ? baseDamage / bellPanel().damage : 1) * (1 + (stats.attack ?? 0))
    return { ...base, speed: base.speed * speed, life, damage: base.damage * powerScale, powerScale,
      pierce: base.pierce + (accessory.extraPierce ?? 0) }
  }
  const maxCharge = Math.min(10, CHARGE_STAGES.length + (held.stats.chargeLevels ?? 0))
  const chargeSpeed = 1 + Math.min(1.2, sum('haste') + (tap.id ? hastePercent / 100 : 0))
  const chargeTimes = bell ? returnBell.thresholds.map(ms => Math.round(Math.ceil(ms * 60 / (1000 * chargeSpeed)) * TICK_MS * 1000) / 1000) : Array.from({ length: maxCharge }, (_, index) =>
    Math.ceil((CHARGE_STAGES[0].ms + index * (CHARGE_STAGES[1].ms - CHARGE_STAGES[0].ms)) / chargeSpeed))
  const protection = accessory.protectionScale * (1 + sum('protection'))
  return {
    tap: { ...tap, shot: { ...scaleShot(bell ? {...tap.shot, damage: baseDamage * .4} : tap.shot, quick.stats), ...(accessory.refrain === 'bank-note' ? { ricochet: true } as const : {}) } },
    charge: { ...charge, shot: scaleShot(bell ? {...charge.shot, damage:baseDamage} : charge.shot, held.stats) }, accessory,
    maxAmmo: tap.id ? 6 + accessory.ammo + sum('ammo') : 0, ammoRegenTicks: Math.round(28 * accessory.reloadScale / (1 + sum('reload'))),
    flightScale: accessory.flightScale, invulnerableTicks: Math.round(feel.invulnerableTicks * protection),
    stompProtectionTicks: Math.round(feel.stompProtectionTicks * protection), defenseTicks: Math.round(defense.protection * protection),
    bellRank: bell?.rank ?? 0, chargeTimes, chargeSpeed, critChance: Math.min(.75, sum('crit')), critPower: 1.65 + sum('critDamage'),
    shield: Math.min(defense.maxShield, sum('shield')), parry: sum('parry') > 0,
    jumpShot: sum('jumpShot'), revenge: sum('revenge'), stompBurst: sum('stompBurst'),
    coinsBonus: sum('coins'), bargain: sum('bargain'), tapElements: quick.effects, chargeElements: held.effects,
  }
}

type Behavior = 'dummy' | 'turret' | 'skimmer' | 'patrol' | 'weave' | 'boss'
export type AttackKind = 'fan' | 'ring' | 'burst' | 'cross' | 'aimed' | 'arc' | 'sweep' | 'rails'
interface EnemyAttack { kind: AttackKind; shot: Shot; cycle: number; windup: number; offset: number; interleaveReply?: true }
interface EnemyPhase { atHp: number; attacks: readonly EnemyAttack[] }
export interface EnemyDefinition {
  id: string
  behavior: Behavior
  hp: number
  radius: number
  speed: number
  period?: number
  maneuver?: EncounterMotion
  phases: readonly EnemyPhase[]
}
const attack = (kind: AttackKind, pattern: Shot, cycle: number, windup: number, offset = 0): EnemyAttack =>
  ({ kind, shot: pattern, cycle, windup, offset })
const phase = (atHp: number, ...attacks: EnemyAttack[]): EnemyPhase => ({ atHp, attacks })

export const enemies: EnemyDefinition[] = [
  { id: 'practice', behavior: 'dummy', hp: 1, radius: 15, speed: 0, phases: [] },
  { id: 'score-stand', behavior: 'dummy', hp: 28, radius: 16, speed: 0, phases: [] },
  { id: 'sentry', behavior: 'turret', hp: 4, radius: 13, speed: 0, phases: [
    phase(4, attack('fan', shot(3, 31, 0, 175, 1), 119, 29)),
  ] },
  { id: 'skimmer', behavior: 'skimmer', hp: 5, radius: 14, speed: 65, phases: [
    phase(5, attack('aimed', shot(1, 0, 0, 205, 1), 106, 26)),
  ] },
  { id: 'keeper', behavior: 'boss', hp: 36, radius: 27, speed: 120, period: 7.3, phases: [
    phase(36, attack('fan', shot(7, 100, 0, 190, 1), 96, 32)),
    phase(18,
      attack('sweep', { ...shot(5, 118, 6, 211, 1), life: 136 }, 85, 39),
      attack('cross', shot(4, 360, 0, 192, 1), 92, 35, Math.PI / 4)),
  ] },
  { id: 'drummer', behavior: 'turret', hp: 7, radius: 15, speed: 0, phases: [
    phase(7, attack('ring', shot(8, 360, 0, 151, 1), 137, 33)),
  ] },
  { id: 'lantern', behavior: 'patrol', hp: 6, radius: 13, speed: 120, period: 6.7, phases: [
    phase(6, attack('fan', shot(3, 42, 0, 182, 1), 122, 30)),
  ] },
  { id: 'needle', behavior: 'turret', hp: 5, radius: 11, speed: 0, phases: [
    phase(5, attack('burst', shot(3, 7, 8, 276, 1), 122, 36)),
  ] },
  { id: 'weaver', behavior: 'weave', hp: 8, radius: 14, speed: 120, period: 6.1, phases: [
    phase(8, attack('fan', shot(4, 67, 0, 171, 1), 131, 32),
      attack('ring', shot(6, 360, 0, 151, 1), 137, 32)),
  ] },
  { id: 'wind-knot', behavior: 'turret', hp: 6, radius: 14, speed: 0, phases: [
    phase(6, attack('arc', { ...shot(4, 66, 4, 165, 1), curve: .88 }, 141, 40, -.20),
      attack('fan', shot(3, 51, 0, 184, 1), 124, 36)),
  ] },
  { id: 'sail-ray', behavior: 'skimmer', hp: 7, radius: 15, speed: 83, phases: [
    phase(7, attack('burst', shot(3, 18, 7, 196, 1), 137, 37),
      attack('arc', { ...shot(2, 19, 0, 172, 1), curve: -.82 }, 122, 38, .16)),
  ] },
  { id: 'cinder-moth', behavior: 'weave', hp: 8, radius: 13, speed: 109, period: 5.1, phases: [
    phase(8, attack('arc', { ...shot(5, 103, 0, 167, 1), curve: -1 }, 135, 38, .21),
      attack('cross', shot(4, 360, 0, 185, 1), 131, 40, Math.PI / 4)),
  ] },
  { id: 'chorus', behavior: 'boss', hp: 52, radius: 29, speed: 120, period: 9.4, phases: [
    phase(52, attack('fan', shot(9, 117, 0, 203, 1), 111, 36),
      attack('ring', shot(12, 360, 0, 158, 1), 114, 37)),
    phase(33, attack('rails', { ...shot(4, 0, 0, 286, 1), life: 150 }, 85, 43),
      attack('burst', shot(4, 32, 7, 234, 1), 109, 34)),
    phase(15, attack('rails', { ...shot(4, 0, 0, 304, 1), life: 143 }, 85, 41, -.29),
      attack('fan', shot(11, 126, 0, 216, 1), 99, 34)),
  ] },
  tideOwl,
  ...tideApproachEnemies,
  ...rookeryEnemies,
]
export const enemyById = (id: string) => enemies.find(enemy => enemy.id === id)

export interface Room {
  id: string
  name: string
  hint: string
  kind: 'training' | 'combat' | 'boss'
  region?: 'wind' | 'hollow' | 'tidal'
  form?: RoomForm
  card?: RoomCard
  enemyEnergy?: number
  echoStudy?: true
  nestFlight?: true
  secondFlock?:{after:number;cue:import('./sound-cues.ts').FlockCue}
  roadInstrument?: RoadInstrument
  guardianMotion?: EncounterMotion
  bounds?: Rect
  contour?: Rect[]
  attachedPlatforms?: Rect[]
  start: Point
  platforms: Rect[]
  spawns: (Point & { enemy: string })[]
  rewardIds: string[]
  chestGear?: Offer & { slot: GearSlot }
  guardianGift?: Offer & { slot: GearSlot }
}

export function solidTerrain(room: Room): readonly Rect[] {
  return room.contour ? [...room.platforms, ...room.contour, ...(room.attachedPlatforms ?? [])] : room.platforms
}

export function verseCount(room:Room){
  return room.kind==='boss'?Math.max(1,...room.spawns.map(s=>enemyById(s.enemy)?.phases.length??1)):1
}

const platform = (x: number, y: number, w: number): Rect => ({ x, y, w, h: 10 })
const spawn = (enemy: string, x: number, y: number) => ({ enemy, x, y })
const start = { x: 138, y: 643 }

export const training: Room = {
  id: 'training', name: '风铃练习房', hint: '', kind: 'training', start,
  platforms: [platform(38, 676, 139), platform(326, 532, 151), platform(76, 358, 127), platform(427, 261, 100)],
  spawns: [spawn('practice', 300, 551), spawn('practice', 235, 397), spawn('practice', 510, 627)], rewardIds: [],
}

export const rooms: Room[] = [
  {
    id: 'gate', name: '风门', hint: '先躲过定点哨兵的扇形弹幕', kind: 'combat', start,
    platforms: [platform(38, 676, 157), platform(352, 561, 143), platform(105, 342, 123), platform(416, 245, 108)],
    spawns: [spawn('sentry', 310, 473)], rewardIds: [],
  },
  {
    id: 'slope', name: '鸣坡', hint: '两座哨兵交错封路', kind: 'combat', start,
    platforms: [platform(114, 482, 128), platform(348, 596, 162), platform(443, 261, 105)],
    spawns: [spawn('sentry', 151, 389), spawn('sentry', 414, 344)], rewardIds: [],
  },
  {
    id: 'reeds', name: '苇窗', hint: '飞掠者会追着你调整位置', kind: 'combat', start,
    platforms: [platform(34, 594, 121), platform(392, 436, 144), platform(155, 293, 113), platform(363, 658, 103)],
    spawns: [spawn('skimmer', 218, 426), spawn('skimmer', 417, 292)], rewardIds: [],
  },
  {
    id: 'bridge', name: '空桥', hint: '哨兵与飞掠者同时出动', kind: 'combat', start,
    platforms: [platform(189, 532, 188), platform(54, 343, 96), platform(429, 435, 92), platform(110, 659, 80)],
    spawns: [spawn('sentry', 394, 374), spawn('skimmer', 173, 279)], rewardIds: [],
  },
  {
    id: 'bell', name: '回音钟守', hint: '沿扇面边缘飞开，折回的钟声会扫进上一轮空隙', kind: 'boss', start,
    platforms: [platform(34, 580, 119), platform(420, 567, 123), platform(246, 683, 95)],
    spawns: [spawn('keeper', 269, 360)], rewardIds: [],
  },
  {
    id: 'arch', name: '长风拱', hint: '绕过高台，从侧面逼近哨兵', kind: 'combat', start,
    platforms: [platform(47, 555, 168), platform(309, 460, 163), platform(155, 260, 113), platform(444, 655, 98)],
    spawns: [spawn('sentry', 420, 333), spawn('sentry', 147, 446)], rewardIds: [],
  },
  {
    id: 'perch', name: '归羽台', hint: '跟上巡游的灯盏，再找出手角度', kind: 'combat', start,
    platforms: [platform(338, 569, 175), platform(63, 363, 148), platform(211, 648, 115), platform(433, 249, 86)],
    spawns: [spawn('lantern', 326, 338), spawn('skimmer', 192, 475)], rewardIds: [],
  },
  {
    id: 'kiln', name: '星窑入口', hint: '避开同一方向连续飞来的快弹', kind: 'combat', region: 'hollow', start,
    platforms: [platform(306, 575, 175), platform(83, 384, 154), platform(406, 285, 116)],
    spawns: [spawn('needle', 346, 333), spawn('lantern', 202, 273)], rewardIds: [],
  },
  {
    id: 'drums', name: '回声阶', hint: '两波环形弹幕交错，等空隙再飞', kind: 'combat', region: 'hollow', start,
    platforms: [platform(49, 532, 136), platform(391, 565, 132), platform(199, 311, 115), platform(234, 668, 88)],
    spawns: [spawn('drummer', 209, 449), spawn('drummer', 419, 295)], rewardIds: [],
  },
  {
    id: 'loom', name: '织音廊', hint: '巡飞者会交替发出扇形和环形弹幕', kind: 'combat', region: 'hollow', start,
    platforms: [platform(209, 527, 139), platform(70, 388, 120), platform(397, 381, 103), platform(439, 676, 91)],
    spawns: [spawn('weaver', 292, 301), spawn('needle', 434, 504)], rewardIds: [],
  },
  {
    id: 'glass', name: '琉璃渠', hint: '快弹会封住低处斜线，从上方绕过去', kind: 'combat', region: 'hollow', start,
    platforms: [platform(172, 580, 141), platform(401, 453, 116), platform(70, 279, 119), platform(437, 676, 97)],
    spawns: [spawn('needle', 404, 344), spawn('needle', 252, 483), spawn('skimmer', 146, 440)],
    rewardIds: [],
  },
  {
    id: 'lanterns', name: '游灯房', hint: '两盏游灯会在不同高度出手', kind: 'combat', region: 'hollow', start,
    platforms: [platform(29, 545, 135), platform(372, 603, 142), platform(218, 349, 151), platform(452, 252, 90)],
    spawns: [spawn('lantern', 281, 268), spawn('lantern', 332, 442), spawn('drummer', 414, 327)],
    rewardIds: [],
  },
  {
    id: 'furnace', name: '旧炉台', hint: '低处有掩体，小心追得更近的飞掠者', kind: 'combat', region: 'hollow', start,
    platforms: [platform(221, 609, 140), platform(64, 422, 111), platform(378, 411, 126), platform(434, 542, 101)],
    spawns: [spawn('drummer', 283, 352), spawn('weaver', 439, 279), spawn('skimmer', 190, 358)],
    rewardIds: [],
  },
  {
    id: 'heart', name: '星窑和鸣', hint: '炉轨会先标亮。躲进两道标线之间，或用平台挡住流星', kind: 'boss', region: 'hollow', start,
    platforms: [platform(30, 582, 113), platform(444, 567, 105), platform(253, 686, 91)],
    spawns: [spawn('chorus', 280, 370)], rewardIds: [],
  },
  ...expeditionRooms,
  tideCourtRoom,
  ...tideApproachRooms,
  ...crossingRooms,
]

export const roomById = (id: string) => rooms.find(room => room.id === id)

function validateShot(pattern: Shot, id: string) {
  if (!Number.isInteger(pattern.count) || pattern.count < 1 || pattern.count > 64 ||
      !Number.isInteger(pattern.gap) || pattern.gap < 0 ||
      !Number.isInteger(pattern.pierce) || pattern.pierce < 0 ||
      !Number.isFinite(pattern.spread) || pattern.spread < 0 || pattern.spread > 360 ||
      !Number.isFinite(pattern.speed) || pattern.speed <= 0 || !Number.isFinite(pattern.damage) || pattern.damage <= 0 ||
      (pattern.curve !== undefined && (!Number.isFinite(pattern.curve) || Math.abs(pattern.curve) > 2)) ||
      (pattern.mirrorCurve && (!(pattern.curve && pattern.curve > 0) || pattern.count !== 2 || pattern.spread <= 0 || pattern.spread >= 180)) ||
      (pattern.splash !== undefined && (!Number.isFinite(pattern.splash.radius) || pattern.splash.radius <= 0 ||
        !Number.isFinite(pattern.splash.scale) || pattern.splash.scale <= 0 || pattern.splash.scale > 1)) ||
      (pattern.phrase && (!Number.isInteger(pattern.phrase.after) || pattern.phrase.after < 1 || pattern.phrase.after >= (pattern.life ?? 165))) ||
      (pattern.passes !== undefined && (!Number.isInteger(pattern.passes) || pattern.passes < 1 || pattern.passes > 4)) ||
      (pattern.tie && (!Number.isInteger(pattern.tie.after) || pattern.tie.after < 1 || pattern.tie.after >= (pattern.life ?? 165) ||
        !Number.isFinite(pattern.tie.span) || pattern.tie.span < 18 || !Number.isInteger(pattern.tie.duration) || pattern.tie.duration < 1)) ||
      (pattern.gravity !== undefined && !Number.isFinite(pattern.gravity)) ||
      (pattern.life !== undefined && (!Number.isInteger(pattern.life) || pattern.life < 1 || pattern.life > 240))) {
    throw new Error('Invalid shot pattern in ' + id)
  }
}

export function validateContent() {
  for (const list of [instruments, tapAttacks, chargeAttacks, accessories, affixes, enemies, [training, ...rooms]]) {
    const ids = new Set<string>()
    for (const { id } of list) {
      if (ids.has(id)) throw new Error('Duplicate content ID ' + id)
      ids.add(id)
    }
  }
  for (const { id, shot, cooldown, accent, retrace,rhythm,bell,impression } of [...tapAttacks, ...chargeAttacks]) {
    validateShot(shot, id)
    if(impression && (!Number.isInteger(impression.duration) || impression.duration<15 ||
      (impression.kind==='mark' ? !(impression.gain>0 && impression.gain<=5) : !(impression.radius>=16 && impression.radius<=160))))
      throw new Error('Invalid score impression in '+id)
    if(bell && !(bell.reach>=16 && bell.reach<=320 && bell.power>0 && bell.duration>=15 && Number.isInteger(bell.duration)))throw new Error('Invalid hanging bell in '+id)
    if(rhythm){
      if(!rhythm.gaps.length || rhythm.gaps.some(g=>!Number.isInteger(g)||g<cooldown) ||
        !Number.isInteger(rhythm.leeway)||rhythm.leeway<1||rhythm.leeway>=Math.min(...rhythm.gaps) ||
        !Number.isFinite(rhythm.gain)||rhythm.gain<=0)throw new Error('Invalid playing beat in '+id)
      validateShot({...shot,...rhythm.reply},id)
    }
    if (retrace && (!Number.isInteger(retrace.samples) || retrace.samples < 2 || retrace.samples > 32 ||
        !Number.isFinite(retrace.scale) || retrace.scale <= 0)) throw new Error('Invalid flight trace in ' + id)
    if (!Number.isInteger(cooldown) || cooldown < 1) throw new Error('Invalid cooldown in ' + id)
    if (accent && (!Number.isInteger(accent.every) || accent.every < 2 || !Number.isInteger(accent.count) ||
        accent.count < 1 || accent.count > 24 || accent.spread < 0 || accent.spread > 360 || accent.damageScale <= 0)) {
      throw new Error('Invalid accent in ' + id)
    }
  }
  for (const tap of tapAttacks) {
    const paired = chargeById(tap.id)
    if (paired && (paired.name !== tap.name || paired.voice !== tap.voice || paired.color !== tap.color)) {
      throw new Error('A shared instrument ID must have the same name, voice and artwork: ' + tap.id)
    }
    if (!Number.isInteger(tap.ammoCost) || tap.ammoCost < 1 || tap.ammoCost > 5) {
      throw new Error('Invalid ammo cost in ' + tap.id)
    }
  }
  for (const { id, ammo, flightScale, reloadScale, protectionScale } of accessories) {
    if (!Number.isInteger(ammo) || ammo < -1 || ammo > 4 ||
        [flightScale, reloadScale, protectionScale].some(value => !Number.isFinite(value) || value <= 0)) {
      throw new Error('Invalid accessory modifier in ' + id)
    }
  }
  for (const { id, hp, radius, speed, period, phases, behavior } of enemies) {
    if (!Number.isInteger(hp) || hp < 1 || !Number.isFinite(radius) || radius <= 0 ||
        !Number.isFinite(speed) || speed < 0 ||
        (speed === 0 && behavior !== 'dummy' && behavior !== 'turret') ||
        (['patrol', 'weave', 'boss'].includes(behavior) && (period === undefined || !Number.isFinite(period) || period <= 0))) {
      throw new Error('Invalid enemy stats in ' + id)
    }
    if (behavior === 'dummy') continue
    if (phases[0]?.atHp !== hp) throw new Error('Invalid opening phase in ' + id)
    phases.forEach(({ atHp, attacks }, index) => {
      if (!Number.isInteger(atHp) || atHp < 1 || (index && atHp >= phases[index - 1].atHp) || !attacks.length) {
        throw new Error('Invalid phase in ' + id)
      }
      for (const { kind, shot, cycle, windup, offset, interleaveReply } of attacks) {
        validateShot(shot, id)
        if (!Number.isInteger(cycle) || !Number.isInteger(windup) || windup < 1 || cycle <= windup ||
            !Number.isFinite(offset) || (kind === 'cross' && shot.count !== 4) ||
            (kind === 'sweep' && (behavior !== 'boss' || shot.count < 3 || shot.count > 7 || shot.gap < 1 || shot.spread <= 0 || shot.spread >= 180)) ||
            (kind === 'rails' && (behavior !== 'boss' || shot.count < 3 || shot.count > 6 || shot.spread !== 0 ||
              shot.gap !== 0 || shot.curve || Math.abs(offset) > Math.PI * 2 || Math.abs(Math.sin(offset)) > Math.sin(Math.PI / 5))) ||
            (interleaveReply && kind !== 'rails') || ((kind === 'ring' || kind === 'cross') !== (shot.spread === 360))) {
          throw new Error('Invalid enemy attack in ' + id)
        }
      }
    })
  }
  for(const [room,gift] of Object.entries(guardianGifts)){
    if(roomById(room)?.kind!=='boss' || !gift || !gearById(gift.slot,gift.id)?.chestOnly)
      throw new Error('Invalid guardian reward in '+room)
  }
  for (const room of [training, ...rooms]) {
    for (const rect of room.platforms) {
      if (rect.w <= 0 || rect.h <= 0 ||
          ![rect, { x: rect.x + rect.w, y: rect.y + rect.h }].every(point => inside(point, FIELD))) {
        throw new Error('Platform outside ' + room.id)
      }
    }
    const canSpawn = (p: Point, radius: number) =>
      inside(p, pad(FIELD, -radius)) && !room.platforms.some(wall => inside(p, pad(wall, radius)))
    if (!canSpawn(room.start, PLAYER_RADIUS) || !room.spawns.length) throw new Error('Invalid room ' + room.id)
    for (const spawn of room.spawns) {
      const enemy = enemyById(spawn.enemy)
      if (!enemy || !canSpawn(spawn, enemy.radius)) throw new Error('Invalid spawn in ' + room.id)
    }
    if (room.rewardIds.some(id => !instrumentById(id))) throw new Error('Unknown reward in ' + room.id)
    const gear = room.chestGear
    if (gear && (!gearById(gear.slot, gear.id) || !validAffixes(gear.slot, gear.affixes))) throw new Error('Invalid chest gear in ' + room.id)
  }
}
