import { slashDistance, eyeFits, windEye, closestOnSweep } from './return-bell.ts'
import { FIELD, MAX_HP, PLAYER_RADIUS, TICK_MS, feel } from './config.ts'
import { bellEdition, enemyById, instrumentById, loadoutFromInstrument, resolveLoadout, shotCurve, shotHeadings, shotOutput, solidTerrain, STARTER_LOADOUT, returnBell,
  type AttackKind, type Instrument, type Loadout, type NoteShape, type Room, type Shot } from './content.ts'
import { railColor, railReplyColor, scheduleEnemyNotes, type ScheduledEnemyNote } from './enemy-patterns.ts'
import { defense, elementArt, elementRules, type Element } from './gear-effects.ts'
import type { AimInput, Command } from './input.ts'
import { angleTo, clamp, direction, distance, inside, pad, pointAt, randomSource, segmentCircle, segmentRect, type Point, type Rect } from './math.ts'
import { chargeCue, instrumentTimbre, maneuverWarnings, shotCue, tapReplyTicks, type EffectSound, type LandscapeCue, type ShotTimbre } from './sound-cues.ts'
import { combatSpriteScale, diveSole, hurtDiscs, selectCel, type BirdPose } from './aling-pose.ts'
import { PlayerAnimation } from './player-animation.ts'
import { chordWaves, deckSounds, echoBeat, fitFurnaceValves, makeMove, moveColors, tideReturnOpen, valveOpen, type EncounterMove } from './encounter-motion.ts'
import {wallReplyAngles} from './guardian-relics.ts'
import {mountRoadStop,roadContact,type RoadStop,isRoadStop,roadActive,roadLane,soundRoadStop,tideDrag} from './road-instruments.ts'
import {beatWindow,evenSteps,playBeat,type BeatNotice} from './playing-beat.ts'
import { beginCall, breakableCall, callPosition, fieldSpeciesFor, type FieldCall } from './field-calls.ts'
import { coalsUnderfoot } from './rookery-calls.ts'
import {bellAnswers,caughtByBell,emptyClasp,hangBell,ribbonConduct,turnInFlight,type BellSpec,type Conduct,type HangingBell} from './answering-bells.ts'
import { aimLob } from './arcing-notes.ts'
import {poolPace,replyHeadings,starterMark,starterPool,type InkedNote,type PerchMark,type SoundPool,type StaffSlot} from './score-margins.ts'
import type {Danger,LastBlow} from './field-notes.ts'
import { rememberFlight, retraceStep, touchesString, traceHeading, type FlightTrace, type PinnedString, type StringNeedle } from './flight-strings.ts'

const DT = TICK_MS / 1000
const skyWind = { headroom: 24, height: 67 }
const reflectionClearance = .05
type Definition = NonNullable<ReturnType<typeof enemyById>>
type Elements = ReturnType<typeof resolveLoadout>['tapElements']
type BellForm = typeof returnBell.ordinary | typeof returnBell.super
type BellPath = { origin: Point; angle: number; form: BellForm; length: number }
const bodyCenterAt = (boots: Point): Point => ({x:boots.x,y:boots.y-13})
function bellPosition(path: BellPath, age: number): Point {
  const travelled = Math.min(age * path.form.reach / path.form.ticks, path.length)
  return { x: path.origin.x + Math.cos(path.angle)*travelled, y: path.origin.y + Math.sin(path.angle)*travelled }
}
type Payload = { elements: Elements; critical: boolean; form: 'pluck' | 'pipe' | 'chime' }
export type BattleVisual = Point & {
  kind: 'launch' | 'fire' | 'ricochet' | 'chargeLevel' | 'land' | 'hit' | 'hurt' | 'death' | 'clear' | 'windup' | 'phase' | 'dry' | 'gear' | 'stomp' | 'guard' | 'element' | 'markBurst' | 'beam' | 'windFan' | 'emberBurst'
  rim?: Point[]
  tick: number
  direction?: number
  charged?: boolean
  hostile?: boolean
  color?: string
  level?: number
  amount?: number
  subject?: number
  critical?: boolean
  form?: Payload['form'] | 'spin'
  radius?: number
  element?: Element
  end?: Point
}

interface Telegraph {
  kind: AttackKind
  startedAt: number
  endsAt: number
  directions: readonly number[]
  trails: readonly Point[][]
  notes?: readonly (ScheduledEnemyNote & { trail: readonly Point[] })[]
}

interface Target extends Point {
  phantomUntil?: number
  id: number
  origin: Point
  previous: Point
  data: Definition
  hp: number
  flash: number
  phase: number
  phaseStartedAt: number
  attackIndex: number
  attackAt: number
  lastShotAt?: number
  telegraph?: Telegraph
  firePlan?: { telegraph: Telegraph; notes: readonly ScheduledEnemyNote[]; next: number }
  elements?: Partial<Record<Element, number>>
  poisonAt?: number
  waypoint?: Point
  replanAt?: number
  maneuverAt?: number
  move?: EncounterMove
  exposedUntil?: number
  callAt?: number
  call?: FieldCall
}

interface Bullet extends Point {
  shape?: NoteShape
  phantom?: 'tap' | 'jump' | 'eye'
  vx: number
  vy: number
  radius: number
  damage: number
  color: string
  hostile: boolean
  charged: boolean
  pierce: number
  hitIds: number[]
  expires: number
  style?: AttackKind
  owner?:string
  curve?: number
  ricochet?: true
  wallAnswer?:Shot['wallAnswer']
  splash?: Shot['splash']
  gravity?: number
  phrase?: { at: number; kind: NonNullable<Shot['phrase']>['kind'] }
  payload?: Payload
  orbit?: { angle: number; speed: number; life: number }
  lifted?: true
  passes?: number
  nestReady?: number
  needle?: { at: number; spec: StringNeedle }
  trace?: FlightTrace
  firedFrom?: Point
  brushed?: true
  conducted?:true
  impression?:InkedNote
}

type ImpactNote = Pick<Bullet,'damage'|'charged'|'color'|'payload'|'phantom'|'firedFrom'|'splash'|'hitIds'>
type Vortex = Point & {
  spec: Extract<NoteShape,{kind:'vortex'}>; angle: number; previous: Point
  expires: number; durability: number; note: ImpactNote; contact?: {target: Target; at: number}
}

function moveAxis(point: Point, axis: 'x' | 'y', delta: number, radius: number, walls: readonly Rect[], field: Rect) {
  const cross = axis === 'x' ? 'y' : 'x'
  const size = axis === 'x' ? 'w' : 'h'
  const crossSize = axis === 'x' ? 'h' : 'w'
  const bounds = { min: field[axis] + radius, max: field[axis] + field[size] - radius }
  let next = clamp(point[axis] + delta, bounds.min, bounds.max)
  for (const wall of walls) {
    if (point[cross] + radius <= wall[cross] || point[cross] - radius >= wall[cross] + wall[crossSize]) continue
    const near = wall[axis] - radius
    const far = wall[axis] + wall[size] + radius
    if (delta > 0 && point[axis] <= near && next > near) next = near
    if (delta < 0 && point[axis] >= far && next < far) next = far
  }
  const hit = Math.abs(next - (point[axis] + delta)) > 0.00001
  point[axis] = next
  return hit
}

type FlightSpace = { walls: readonly Rect[]; space: Rect; corners?: Point[]; cornerLinks?: Uint8Array }

function flightWaypoint(from: Point, destination: Point, map: FlightSpace): Point | undefined {
  const { walls, space } = map
  const open = (p: Point) => inside(p, space) && walls.every(wall => !inside(p, wall))
  if (!map.corners) {
    const samples = new Set<number>()
    const buckets = Math.ceil(space.w / 16) + 1
    map.corners = walls.flatMap(({ x, y, w, h }) => [
      { x: x - 5, y: y - 5 }, { x: x + w + 5, y: y - 5 },
      { x: x - 5, y: y + h + 5 }, { x: x + w + 5, y: y + h + 5 },
    ]).filter(point => {
      if (!open(point)) return false
      // Keep one corner per small area. Every proposed flight segment still tests the full terrain.
      const cell = Math.floor((point.x - space.x) / 16) + Math.floor((point.y - space.y) / 16) * buckets
      if (samples.has(cell)) return false
      samples.add(cell)
      return true
    })
    map.cornerLinks = new Uint8Array(map.corners.length ** 2)
  }
  const { corners } = map
  const links = map.cornerLinks!
  const goal = { x: clamp(destination.x, space.x, space.x + space.w), y: clamp(destination.y, space.y, space.y + space.h) }
  const goals = open(goal) ? [goal] : Array.from({ length: 8 }, (_, i) => {
    const dir = direction(i * Math.PI / 4)
    return { x: goal.x + dir.x * 24, y: goal.y + dir.y * 24 }
  }).filter(open)
  if (!goals.length) return
  const nodes = [from, ...corners, ...goals]
  const firstGoal = 1 + corners.length
  const distanceTo = nodes.map((_, i) => i === 0 ? 0 : Infinity)
  const estimate = nodes.map(point => Math.min(...goals.map(goal => distance(point, goal))))
  const next = new Array<number>(nodes.length)
  const visited = new Set<number>()
  const linked = (a: number, b: number) => {
    if (a === 0 || b >= firstGoal) return walls.every(wall => segmentRect(nodes[a], nodes[b], wall) === Infinity)
    const index = (Math.min(a, b) - 1) * corners.length + Math.max(a, b) - 1
    if (!links[index]) links[index] = walls.some(wall => segmentRect(nodes[a], nodes[b], wall) !== Infinity) ? 1 : 2
    return links[index] === 2
  }
  for (;;) {
    let current = -1
    let nearest = Infinity
    for (let i = 0; i < nodes.length; i++) {
      const priority = distanceTo[i] + estimate[i]
      if (!visited.has(i) && priority < nearest) { current = i; nearest = priority }
    }
    if (current < 0) return
    if (current >= firstGoal) return nodes[next[current]]
    visited.add(current)
    for (let i = 1; i < nodes.length; i++) {
      if (visited.has(i)) continue
      const cost = distanceTo[current] + distance(nodes[current], nodes[i])
      if (cost >= distanceTo[i] || !linked(current, i)) continue
      distanceTo[i] = cost
      next[i] = current === 0 ? i : next[current]
    }
  }
}

export class Battle {
  private readonly animation = new PlayerAnimation()
  playerPose: BirdPose
  readonly bounds: Rect
  readonly walls: readonly Rect[]
  readonly device?: RoadStop
  private lastLandscapeCue=-Infinity
  // x/y register the sprite and terrain collider near the boots. Use bodyCenter to locate the character.
  readonly player = { x: 0, y: 0, vx: 0, vy: 0, hp: MAX_HP, radius: PLAYER_RADIUS, face: -0.5, invulnerable: 0 }
  readonly targets: Target[] = []
  incomingFlock?: {at:number;perches:Room['spawns']}
  readonly bullets: Bullet[] = []
  readonly effects: (Point & { color: string; expires: number })[] = []
  readonly sounds: EffectSound[] = []
  readonly visuals: BattleVisual[] = []
  loadout: Readonly<Loadout>
  stats: ReturnType<typeof resolveLoadout>
  instrument: Instrument
  tick = 0
  ammo: number
  grounded = false
  bellSlash?: BellPath & { age: number; damage: number; critical: boolean; throughEye: boolean; crossed: boolean; hits: Set<number> }
  bellSweep?: { from: Point; to: Point; angle: number; form: BellForm; age: number }
  bellEye?: Readonly<Point & {expires: number; renewed: boolean}>
  private eyePlacedForHold = false
  private readonly eyeSide: number
  private followUntil = -1
  private followGesture = false
  private storedOrdinary = 0
  private storedSuper = false
  private queuedSlash?: { angle?: number }
  get ordinaryChances() {
    return this.stats.bellRank >= 4 ? this.storedOrdinary : Number(this.tick <= this.followUntil || this.followGesture)
  }
  get superChances() { return Number(this.storedSuper) }
  get bellFollowReady() { return this.storedSuper || this.ordinaryChances > 0 }
  private activeAim?: AimInput
  private braced = false
  private stompUntil = 0
  private airborneHeading?: number
  private traitUntil = 0
  private criticalNotes = 0
  private parryUntil = 0
  private parryReadyAt = 0
  private readonly roll: () => number
  shield: number
  private shieldSpent = 0
  tutorial: 'move' | 'tap' | 'charge' | 'stomp' | 'done' = 'move'
  result: 'clear' | 'dead' | undefined
  lastBlow?:LastBlow
  private turnWindow = 0
  private readyAt = 0
  private tapLead?: { voice: ShotTimbre; tick: number }
  private chargeReadyAt = 0
  private chargeCooldownTicks = 1
  private volley: { tick: number; angle: number; shot: Shot; charged: boolean; color: string; payload: Payload }[] = []
  private ammoProgress = 0
  readonly echoes: Partial<Record<'tap' | 'charge', Point>> = {}
  readonly accentCount = { tap: 0, charge: 0 }
  private readonly beats:Partial<Record<'tap'|'charge',BeatNotice>>={}
  private codaPrimed=false
  private beatPhrase(slot:'tap'|'charge'){
    const charm=this.stats.accessory.refrain
    return this.stats[slot].rhythm ?? (slot==='tap' && (charm==='beat-ammo'||charm==='beat-pierce')?evenSteps:undefined)
  }
  get beatLight(){
    const slot=this.isAiming && this.beats.charge?'charge':this.lastAttack
    if(!slot)return
    const phrase=this.beatPhrase(slot), mark=this.beats[slot]
    if(phrase && mark)return {...beatWindow(phrase,mark,this.tick),color:this.stats[slot].color}
  }
  readonly strings: Partial<Record<'tap'|'charge',PinnedString>> = {}
  bells:(HangingBell & {payload:Payload})[]=[]
  vortices: Vortex[] = []
  marks:PerchMark<Target>[]=[]
  pools:SoundPool[]=[]
  readonly flightTrail: Point[] = []
  private brushReadyAt = 0
  private lastAttack?: 'tap' | 'charge'
  private lastAttackTick = 0
  private previousMark?: number
  private healedStomp = false
  private bulletWalls: Record<number, Rect[]>
  private readonly flightSpaces = new Map<number, FlightSpace>()
  private previousPlayer: Point = { x: 0, y: 0 }

  constructor(readonly room: Room, gear: Instrument | Readonly<Loadout>, hp?: number, readonly maxHp = MAX_HP, seed = 0, openingVerse=1) {
    this.eyeSide = (seed & 1) ? 1 : -1
    this.bounds = room.bounds ?? FIELD
    this.walls = solidTerrain(room)
    if (room.bounds && room.roadInstrument) this.device = mountRoadStop(room.roadInstrument,
      [...room.platforms,...room.attachedPlatforms??[]],this.walls,room.bounds)
    const legacy = 'id' in gear
    this.loadout = legacy ? loadoutFromInstrument(gear.id) : { ...gear }
    const stats = resolveLoadout(legacy && !instrumentById(gear.id) ? STARTER_LOADOUT : this.loadout)
    this.stats = legacy ? {
      ...stats,
      bellRank: bellEdition(gear.id)?.rank ?? 0,
      maxAmmo: 6,
      tap: { ...gear, shot: gear.tap, ammoCost: 1 },
      charge: { ...gear, shot: gear.charge },
    } : stats
    this.instrument = legacy ? gear : { ...stats.tap, tap: stats.tap.shot, charge: stats.charge.shot }
    this.ammo = this.maxAmmo
    this.shield = this.stats.shield
    this.roll = randomSource(seed)
    Object.assign(this.player, room.start, { hp: clamp(hp ?? maxHp, 1, maxHp) })
    this.bulletWalls = { 3: this.walls.map(wall => pad(wall, 3)), 4: this.walls.map(wall => pad(wall, 4)) }
    if (room.kind !== 'training') {
      const count=room.secondFlock?clamp(room.secondFlock.after,1,room.spawns.length):room.spawns.length
      for(let i=0;i<count;i++)this.addTarget(i,openingVerse)
    }
    this.playerPose = this.animation.sample(this)
  }

  private addTarget(index: number, openingVerse=1) {
    const spawn = this.room.spawns[index]
    const data = enemyById(spawn.enemy)
    if (!data) throw new Error('Unknown enemy ' + spawn.enemy)
    const phase=data.behavior==='boss' && Number.isInteger(openingVerse)?clamp(openingVerse,1,data.phases.length):1
    const movement=data.phases[phase-1]
    this.targets.push({ id: index, x: spawn.x, y: spawn.y, origin: spawn, previous: { x: spawn.x, y: spawn.y }, data, hp:phase>1?movement.atHp:data.hp,
      flash: 0, phase, phaseStartedAt: this.tick, attackIndex: 0,
      attackAt: this.tick + (movement?.attacks[0].cycle ?? 0) + index * 19,
      callAt: fieldSpeciesFor(data.id) ? this.tick + 53 + index * 31 : undefined,
      maneuverAt: data.maneuver || this.room.guardianMotion ? this.tick + 87 + index * 43 : undefined })
  }

  private findTarget(bulletRadius: 3 | 4) {
    const origin = this.reachableBodyCenter
    const shot = (bulletRadius === 3 ? this.stats.tap : this.stats.charge).shot
    const walls = this.bulletWalls[bulletRadius]
    let best: Target | undefined
    let bestAngle = this.stats.bellRank ? (Math.cos(this.player.face) < 0 ? Math.PI : 0) : this.player.face
    let bestScore = Infinity
    let visible = false
    for (const target of this.targets) {
      if (target.hp <= 0) continue
      let lob: number | undefined
      if (shot.gravity) {
        const frames = shot.life ?? 165
        lob = aimLob(origin, target, shot.speed, shot.gravity, frames, this.bounds, walls)
        if (lob === undefined) {
          const range = Math.max(1,distance(origin,target))
          const f = Math.max(0, 1 - (target.data.radius + bulletRadius) * .72 / range)
          const near = {x:origin.x + f * (target.x-origin.x),y:origin.y + f * (target.y-origin.y)}
          lob = aimLob(origin, near, shot.speed, shot.gravity, frames, this.bounds, walls)
        }
      }
      const obstructed = shot.gravity ? lob === undefined : walls.some(wall => segmentRect(origin, target, wall) < 1)
      if (shot.shape) {
        if (obstructed) continue
        const reach = shot.shape.kind==='fan' || shot.shape.kind==='beam' ? shot.shape.reach :
          shot.shape.kind==='vortex' ? 'edge' : shot.speed*(shot.life ?? 165)*DT
        if (reach!=='edge' && distance(origin,target)>reach+target.data.radius) continue
      }
      if (this.stats.bellRank) {
        const span = distance(origin, target)
        if (obstructed || (bulletRadius === 4 && (span > returnBell.targetRange ||
            this.bellTravel(angleTo(origin,target), span) + target.data.radius < span))) continue
        if (bulletRadius === 3 && span > shot.speed * (shot.life ?? 165) * DT + target.data.radius) continue
      }
      const score = distance(origin, target) + (obstructed ? this.bounds.w + this.bounds.h : 0)
      if (score < bestScore) {
        best = target
        bestAngle = lob ?? angleTo(origin,target)
        bestScore = score
        visible = !obstructed
      }
    }
    return { angle: bestAngle, target: best, visible,
      hasTarget: best !== undefined, near: visible && bestScore <= 90 }
  }

  get isAiming() { return this.activeAim !== undefined }
  get isBraced() { return this.braced }
  get isFallingSteeply() {
    return !this.grounded && !this.braced && !this.isAiming && this.player.vy > Math.abs(this.player.vx)
  }
  get stompProtected() { return this.tick < this.stompUntil }
  get aimAngle() { return this.activeAim?.angle }
  get aimDragDistance() { return this.activeAim?.dragDistance ?? 0 }
  get bodyCenter(): Point { return bodyCenterAt(this.player) }
  get aimCenter(): Point { return this.bodyCenter }
  get reachableBodyCenter(): Point {
    return this.reachableCenterAt(this.player)
  }
  private reachableCenterAt(boots: Point): Point {
    const center = bodyCenterAt(boots)
    // The sprite may overlap a low ceiling. Keep shots and interactions on the player's side.
    const at = this.noteLimit(boots, center)
    if (at < 1) center.y = boots.y + (center.y - boots.y) * at + reflectionClearance
    return center
  }
  get automaticAim() {
    const aim = this.findTarget(4)
    // A targeted bell dash still travels toward the enemy. Its aim line is the pull-back direction.
    if (this.stats.bellRank && aim.hasTarget) aim.angle += Math.PI
    return aim
  }
  get aim() { return this.aimAngle ?? this.automaticAim.angle }
  get charge() { return clamp((this.activeAim?.heldMs ?? 0) / this.stats.chargeTimes[this.maxCharge - 1], 0, 1) }
  get chargeLevel() {
    if (this.stats.bellRank < 4 && this.followGesture && this.aimAngle !== undefined) return 0
    return this.chargeLevelAt(this.activeAim?.heldMs ?? 0)
  }
  get nextChargeProgress() {
    const level = this.chargeLevel
    if (level === this.maxCharge) return 0
    const start = this.stats.chargeTimes[level - 1] ?? 0
    return clamp(((this.activeAim?.heldMs ?? 0) - start) / (this.stats.chargeTimes[level] - start), 0, 1)
  }
  get maxCharge() { return this.stats.chargeTimes.length }
  get firstChargeMs() { return this.stats.chargeTimes[0] }
  get chargeRecovery() { return Math.max(0, this.chargeReadyAt - this.tick) / this.chargeCooldownTicks }
  private aimedWall() {
    const { shot } = this.stats.charge
    const angle = this.aimAngle
    if (angle === undefined || !this.chargeLevel || this.chargeRecovery > 0) return
    const origin = this.reachableBodyCenter
    const heading = direction(angle)
    const step = shot.speed * DT
    const frames = shot.life ?? 165
    const reach = step * frames
    const edge = { x: origin.x + heading.x * reach, y: origin.y + heading.y * reach }
    const normal = { x: 0, y: 0 }
    const at = this.noteLimit(origin, edge, normal)
    if (!normal.x && !normal.y) return
    const turn = { x: origin.x + heading.x * reach * at, y: origin.y + heading.y * reach * at }
    return {origin,heading,normal,turn,at,step,frames}
  }
  get ricochetAim() {
    if(!this.stats.charge.shot.ricochet)return
    const hit=this.aimedWall()
    if(!hit)return
    const {origin,turn,heading,normal,at,step,frames}=hit
    const remaining = step * (frames - Math.max(1, Math.ceil(frames * at - 1e-8)))
    if (remaining <= 0) return
    const from = { x: turn.x + normal.x * reflectionClearance, y: turn.y + normal.y * reflectionClearance }
    const dx = heading.x * remaining * (normal.x ? -1 : 1)
    const dy = heading.y * remaining * (normal.y ? -1 : 1)
    const end = this.noteLimit(from, { x: from.x + dx, y: from.y + dy })
    return [origin, turn, { x: from.x + dx * end, y: from.y + dy * end }] as const
  }
  get wallAnswerAim(){
    const shot=this.stats.charge.shot,voice=shot.wallAnswer
    if(!voice)return
    const hit=this.aimedWall()
    if(!hit)return
    const {turn,normal,origin}=hit
    if(this.targets.filter(t=>t.hp>0 && segmentCircle(origin,turn,t,t.data.radius+4)<1).length>shot.pierce)return
    const from={x:turn.x+normal.x*.4,y:turn.y+normal.y*.4}
    const tips=wallReplyAngles(voice,normal).map(angle=>{
      const tip={x:from.x+Math.cos(angle)*28,y:from.y+Math.sin(angle)*28}
      return pointAt(from,tip,Math.min(this.noteEdge(from,tip),this.bulletObstruction(from,tip,3)))
    })
    if(tips.length)return {turn,tips}
  }
  get shieldActive() { return this.shield > 0 && this.chargeLevel > 0 }
  get parryActive() { return this.tick < this.parryUntil }
  get parryReady() { return this.stats.parry && this.tick >= this.parryReadyAt }
  get readyCritical() { return this.criticalReady(this.ammo) }
  get maxAmmo() { return this.stats.maxAmmo }
  get ammoRecharge() { return this.ammoProgress / this.stats.ammoRegenTicks }
  get gearReady() { return this.tick < this.traitUntil }
  get skyPressure() {
    if (!this.room.contour || this.room.region && this.room.region !== 'wind') return 0
    const altitude = this.player.y - this.bounds.y - this.player.radius - skyWind.headroom
    return 1 - clamp(altitude / skyWind.height, 0, 1)
  }

  private chargeLevelAt(heldMs: number) {
    let level = 0
    for (const time of this.stats.chargeTimes) {
      if (heldMs < time) break
      level++
    }
    return level
  }

  cancelInput() {
    this.activeAim = undefined
    this.queuedSlash = undefined
    this.followGesture = false
    this.braced = false
    this.airborneHeading = undefined
  }

  equip(loadout: Loadout) {
    const stats = resolveLoadout(loadout)
    if (this.loadout.weapon !== loadout.weapon || this.loadout.weaponRoll !== loadout.weaponRoll) this.clearBell()
    for (const slot of ['tap','charge'] as const) if (this.loadout.weapon !== loadout.weapon) {
      this.accentCount[slot] = 0
      delete this.beats[slot]
      delete this.echoes[slot]
      delete this.strings[slot]
      this.bells=this.bells.filter(b=>b.slot!==slot)
      this.clearImpressions(slot)
      if (stats[slot].retrace || this.stats[slot].retrace) this.flightTrail.length = 0
    }
    if (this.loadout.accessory !== loadout.accessory) {
      this.bells=this.bells.filter(b=>!b.clasp)
      this.clearImpressions('accessory')
      this.codaPrimed=false
      delete this.beats.tap
      this.criticalNotes = 0
      this.traitUntil = 0
      this.previousMark = undefined
      this.lastAttack = undefined
      this.lastAttackTick = this.tick
    }
    this.loadout = loadout
    this.stats = stats
    this.instrument = { ...stats.tap, tap: stats.tap.shot, charge: stats.charge.shot }
    this.ammo = Math.min(this.ammo, stats.maxAmmo)
    this.ammoProgress = Math.min(this.ammoProgress, stats.ammoRegenTicks - 1)
    this.shield = Math.max(0, stats.shield - this.shieldSpent)
  }

  step(commands: readonly Command[] = [], freeRoam = false, finishTrialCombo = false) {
    if (this.result && (!freeRoam || this.result === 'dead')) return
    this.tick++
    if (this.bellEye && this.tick >= this.bellEye.expires) this.bellEye = undefined
    this.bellSweep = undefined
    this.sounds.length = 0
    if(this.pools.length)this.pools=this.pools.filter(p=>p.expires>this.tick)
    if(this.marks.length)this.marks=this.marks.filter(m=>m.expires>this.tick)
    if(this.ammo<this.maxAmmo && this.stats.accessory.refrain==='pool-reload' && this.inSoundPool(this.reachableBodyCenter))this.ammoProgress++
    while (this.visuals.length && this.visuals[0].tick <= this.tick - 6) this.visuals.shift()
    if (this.ammo < this.maxAmmo && ++this.ammoProgress >= this.stats.ammoRegenTicks) {
      if (!this.ammo && this.stats.accessory.refrain === 'empty-reply') this.criticalNotes = 1
      this.ammo++
      this.ammoProgress = 0
    }
    for (const command of commands) this.apply(command)
    this.previousPlayer.x = this.player.x
    this.previousPlayer.y = this.player.y
    const diving = this.move()
    if (this.stats.bellRank && this.chargeLevel === this.maxCharge && !this.eyePlacedForHold) this.placeEye(this.aim)
    if (this.stats.tap.retrace || this.stats.charge.retrace) rememberFlight(this.flightTrail,this.reachableBodyCenter)
    this.updateEnemies()
    if (diving) this.stomp()
    while (this.volley.length && this.volley[0].tick <= this.tick) {
      const note = this.volley.shift()!
      this.spawnBullet(this.reachableBodyCenter, note.angle, note.shot, false, note.charged, note.color).payload = note.payload
    }
    this.playerPose = this.animation.sample(this)
    if (!freeRoam) {
      this.updateBellows()
    }
    this.updateBullets()
    if (this.strings.tap || this.strings.charge) this.updateStrings()
    while (this.effects.length && this.effects[0].expires <= this.tick) this.effects.shift()
    if (this.result) return
    if (this.player.hp <= 0) {
      this.clearBell()
      this.result = 'dead'
      this.show('death', this.bodyCenter)
    } else if (this.targets.length && this.targets.every(target => target.hp <= 0)) {
      if(this.room.secondFlock && this.targets.length<this.room.spawns.length){
        if(!this.incomingFlock){
          this.incomingFlock={at:this.tick+84,perches:this.room.spawns.slice(this.targets.length)}
          this.sounds.push(this.room.secondFlock.cue)
        }else if(this.tick>=this.incomingFlock.at){
          for(let i=this.targets.length;i<this.room.spawns.length;i++)this.addTarget(i)
          this.incomingFlock=undefined
        }
      }else if (this.bellSlash || (finishTrialCombo && (this.bellEye || this.bellFollowReady && this.tick <= this.followUntil || this.followGesture))) {
        // A trial ends at its results screen. Let the player spend a final earned slash first.
        return
      }else if (this.room.kind !== 'training' || this.tutorial === 'stomp') {
        if (this.room.kind === 'training') this.tutorial = 'done'
        this.result = 'clear'
        this.sounds.push('clear')
        this.show('clear', this.bodyCenter)
      } else {
        const practiceStomp = this.tutorial === 'charge' || !this.stats.charge.id
        this.tutorial = practiceStomp ? 'stomp' : 'charge'
        this.bullets.length = 0
        this.volley.length = 0
        this.addTarget(practiceStomp ? 2 : 1)
      }
    }
  }

  openClearedField() {
    this.result = 'clear'
    this.incomingFlock=undefined
    this.bullets.length = 0
    this.volley.length = 0
    this.targets.length = 0
    delete this.strings.tap
    delete this.strings.charge
    this.bells.length=0
    this.marks.length=0
    this.pools.length=0
    this.flightTrail.length = 0
  }

  private apply(command: Command) {
    const player = this.player
    if (this.bellSlash && command.kind !== 'cancel') {
      if ((this.bellSlash.crossed || this.bellSlash.age >= this.bellSlash.form.ticks - 5) &&
          !this.queuedSlash && (command.kind === 'tap' || command.kind === 'release' && command.angle !== undefined))
        this.queuedSlash = { angle: command.kind === 'release' ? command.angle : undefined }
      return
    }
    if (!this.grounded && !this.braced && !this.isAiming && command.kind !== 'cancel') {
      // Turn-chime needs the incoming heading, even though the new gesture stops the flight.
      this.airborneHeading = this.flightHeading()
      this.stopFlight()
    }
    switch (command.kind) {
      case 'brace':
        this.eyePlacedForHold = false
        this.followGesture = this.bellFollowReady
        this.braced = true
        break
      case 'tap': {
        if (this.isAiming && !this.stats.bellRank) break
        const follow = this.bellFollowReady
        this.cancelInput()
        if (follow) { this.useFollow(); break }
        const target = this.findTarget(3)
        const onFloor = this.grounded
        if (this.grounded) {
          this.launchAway(Math.PI / 2, false)
          if (target.hasTarget && !this.stats.bellRank && !this.stats.tap.shot.shape) break
        }
        if (this.tick < this.readyAt) {
          if (onFloor) this.jumpBlade()
          break
        }
        if (!onFloor && target.hasTarget) player.vy = -feel.tapHopSpeed
        if(!this.stats.tap.id)break
        this.readyAt = this.tick + this.stats.tap.cooldown
        const ember=this.stats.accessory.refrain==='ember-breath' && this.lastAttack==='charge' && this.tick-this.lastAttackTick<=90
        const cost=ember?0:this.stats.tap.ammoCost
        if (this.ammo < cost) {
          if (onFloor || target.hasTarget) this.jumpBlade()
          this.show('dry', this.bodyCenter)
          this.sounds.push('dry')
        } else {
          const ammoBefore = this.ammo
          this.ammo -= cost
          if(ember)this.show('gear',this.reachableBodyCenter,{color:this.stats.accessory.color,level:1})
          const boosted = target.near && this.stats.accessory.trait === 'near-note'
          const facing = Math.cos(player.face) < 0 ? Math.PI : 0
          this.fire(target.hasTarget ? target.angle : facing, 0, boosted, ammoBefore)
        }
        break
      }
      case 'aim': {
        this.braced = false
        const previousLevel = this.chargeLevel
        this.activeAim = command
        const level = this.chargeLevel
        if (this.followGesture && level && (command.angle === undefined || this.stats.bellRank >= 4)) {
          this.followGesture = false
          if (this.stats.bellRank < 4) this.followUntil = -1
        }
        if (this.grounded && (command.angle !== undefined || level > 0)) this.stopFlight()
        if (level > previousLevel) {
          this.show('chargeLevel', this.bodyCenter, { level, color: this.stats.charge.color })
          const cue = chargeCue(level, this.maxCharge)
          if (cue) this.sounds.push(cue)
        }
        break
      }
      case 'release': {
        const level = this.chargeLevelAt(command.heldMs)
        const angle = command.angle
        const priorHeading = this.airborneHeading
        const follow = this.bellFollowReady
        const manualFollow = follow && angle !== undefined && (this.stats.bellRank < 4 || !level)
        if (this.stats.bellRank && level === this.maxCharge &&
            !manualFollow && !this.eyePlacedForHold) this.placeEye(angle ?? this.automaticAim.angle)
        this.eyePlacedForHold = false
        this.cancelInput()
        if (this.stats.bellRank && (level || manualFollow)) {
          if (manualFollow) this.useFollow(angle)
          else {
            const heading = angle ?? this.automaticAim.angle
            if (this.stats.bellRank < 4) this.followUntil = -1
            else if (level === this.maxCharge) this.grantOrdinary()
            this.startBellSlash(level === this.maxCharge ? returnBell.super : returnBell.ordinary, level, heading)
          }
          break
        }
        if (angle === undefined) {
          this.stopFlight()
        } else {
          player.face = level > 0 ? angle : angle + Math.PI
          this.launchAway(angle, level > 0)
          if (!level) this.jumpBlade()
          if (!level && this.stats.accessory.trait === 'turn-chime' && priorHeading !== undefined &&
              Math.cos(angle + Math.PI - priorHeading) < 0.500001) {
            this.traitUntil = this.tick + 100
            this.show('gear', this.bodyCenter, { level: 1, color: this.stats.accessory.color })
          }
          if (this.room.kind === 'training' && this.tutorial === 'move') {
            this.tutorial = this.stats.tap.id ? 'tap' : this.stats.charge.id ? 'charge' : 'stomp'
            this.addTarget(this.tutorial==='stomp'?2:this.tutorial==='charge'?1:0)
          }
        }
        if (this.stats.charge.id && level && this.tick >= this.chargeReadyAt) {
          if (this.parryReady) this.parryUntil = this.tick + defense.parryWindow
          this.fire(angle ?? this.automaticAim.angle, level, this.gearReady,this.ammo,angle!==undefined)
        }
        break
      }
      case 'cancel':
        this.eyePlacedForHold = false
        this.cancelInput()
    }
  }

  private bellTravel(angle: number, length: number) {
    return slashDistance(this.player, this.player.radius, angle, length, this.bounds, this.walls)
  }

  private bellPath(form: BellForm, aim: number): BellPath {
    const angle = aim + Math.PI
    return {origin:{x:this.player.x,y:this.player.y}, angle, form, length:this.bellTravel(angle,form.reach)}
  }

  get bellDestination() {
    if (!this.stats.bellRank || !this.isAiming || !(this.chargeLevel || this.bellFollowReady)) return
    const form = this.chargeLevel === this.maxCharge || !this.chargeLevel && this.storedSuper ? returnBell.super : returnBell.ordinary
    const path = this.bellPath(form,this.aim)
    return {from:this.reachableBodyCenter, to:this.reachableCenterAt(bellPosition(path,form.ticks)),
      throughEye:this.willTouchEye(path,this.tick+1)}
  }

  private meetsEye(from: Point, to: Point, eye: Point, radius: number) {
    const nearest = closestOnSweep(from,to,eye)
    return distance(nearest,eye) <= radius + returnBell.eyeRadius + 1e-8 && this.clearPath(nearest,eye)
  }

  private willTouchEye(path: BellPath, firstTick: number) {
    const eye = this.bellEye
    if (!eye) return false
    let from = this.reachableBodyCenter
    for (let age=1; age<=path.form.ticks && firstTick+age-1 < eye.expires; age++) {
      const to = this.reachableCenterAt(bellPosition(path,age))
      if (this.meetsEye(from,to,eye,path.form.radius)) return true
      if (age*path.form.reach/path.form.ticks >= path.length) break
      from = to
    }
    return false
  }

  private placeEye(angle: number) {
    this.spawnWindEye(angle,returnBell.eyeTicks)
    this.eyePlacedForHold = !!this.bellEye
  }

  private spawnWindEye(angle: number, lifetime: number) {
    if (this.bellEye) return
    const center = this.reachableBodyCenter
    const fits = (p: Point) => {
      const span = distance(center, p)
      return span >= 23.99 && span <= returnBell.super.reach && eyeFits(p,this.bounds,this.walls) &&
        this.clearPath(center,p) && this.bellTravel(angleTo(center,p),span) >= span - .01
    }
    const point = windEye(center, angle + Math.PI, this.eyeSide, fits)
    if (point) this.bellEye = {...point, expires:this.tick + lifetime, renewed:lifetime===returnBell.chainEyeTicks}
  }

  private grantOrdinary() {
    if (this.stats.bellRank >= 4) this.storedOrdinary = Math.min(returnBell.ordinaryLimit,this.storedOrdinary+1)
    this.followUntil = this.tick + returnBell.followTicks
  }

  private jumpBlade() {
    if (this.stats.bellRank < 2) return
    this.spawnPhantom(this.reachableBodyCenter,this.findTarget(3).angle,'jump')
  }

  private spawnPhantom(origin: Point, angle: number, source: 'jump' | 'eye') {
    this.spawnBullet(origin,angle,this.stats.tap.shot,false,false,this.stats.tap.color).phantom = source
  }

  private useFollow(angle?: number) {
    if (angle === undefined) {
      const aim = this.automaticAim
      if (!aim.hasTarget) return
      angle = aim.angle
    }
    this.followGesture = false
    if (this.storedSuper) {
      this.storedSuper = false
      this.spawnWindEye(angle,returnBell.eyeTicks)
      this.startBellSlash(returnBell.super,this.maxCharge,angle)
    } else {
      if (this.stats.bellRank >= 4) this.storedOrdinary--
      else this.followUntil = -1
      this.startBellSlash(returnBell.ordinary,this.maxCharge-1,angle)
    }
  }

  private startBellSlash(form: BellForm, charge: number, aim: number) {
    this.stopFlight()
    this.grounded = false
    this.player.face = aim
    const path = this.bellPath(form,aim)
    const critical = this.stats.critChance > 0 && this.roll() < this.stats.critChance
    const index = clamp(charge - 1, 0, returnBell.damageSteps.length - 1)
    const damage = this.stats.charge.shot.damage * returnBell.damageSteps[index] * (critical ? this.stats.critPower : 1)
    this.bellSlash = {...path, age:0, hits:new Set(), damage, critical, crossed:false,
      throughEye:this.willTouchEye(path,this.tick)}
    this.lastAttack = 'charge'
    this.lastAttackTick = this.tick
    this.show('fire',this.bodyCenter,{direction:aim,level:charge,charged:true,color:this.stats.charge.color,form:'spin'})
    this.sounds.push(shotCue(instrumentTimbre(this.stats.charge),charge,false))
  }

  private moveBellSlash() {
    const slash = this.bellSlash!
    const from = this.reachableBodyCenter
    const position = bellPosition(slash,++slash.age)
    this.player.x = position.x
    this.player.y = position.y
    const to = this.reachableBodyCenter
    this.bellSweep = {from,to,form:slash.form,angle:slash.angle,age:slash.age}
    for (const enemy of this.targets) {
      if (enemy.hp <= 0 || slash.hits.has(enemy.id) ||
          this.room.kind === 'training' && this.tutorial !== 'charge') continue
      const nearest = closestOnSweep(from,to,enemy)
      if (distance(nearest,enemy) > slash.form.radius + enemy.data.radius || !this.clearPath(nearest,enemy)) continue
      slash.hits.add(enemy.id)
      const marked = this.stats.bellRank >= 2 && (enemy.phantomUntil ?? 0) > this.tick
      if (marked) {
        delete enemy.phantomUntil
        this.show('markBurst',enemy,{color:'#e2ffab',direction:slash.angle})
      }
      const burst = marked ? this.stats.charge.shot.damage * returnBell.markDamage : 0
      this.damageTarget(enemy,slash.damage + burst,this.stats.charge.color,true,slash.critical)
      if (this.stats.bellRank >= 4 && slash.hits.size === 1 && !this.storedSuper && this.roll() < returnBell.superChance) {
        this.storedSuper = true
        this.followUntil = this.tick + returnBell.followTicks
      }
    }
    const eye = this.bellEye
    if (eye && this.meetsEye(from,to,eye,slash.form.radius)) {
      slash.crossed = true
      this.grantOrdinary()
      this.bellEye = undefined
      if (this.stats.bellRank >= 3) {
        const sector = Math.PI*2/returnBell.eyeBlades
        const phase = this.roll()*Math.PI*2
        for (let i=0;i<returnBell.eyeBlades;i++) this.spawnPhantom(eye,phase+(i+this.roll()*.65)*sector,'eye')
      }
      this.show('gear',eye,{color:'#fff4b0',level:3})
      this.sounds.push('guard')
    }
    if (slash.age * slash.form.reach / slash.form.ticks < slash.length && slash.age < slash.form.ticks) return
    this.finishBellSlash()
  }

  private finishBellSlash() {
    const slash = this.bellSlash!
    this.bellSlash = undefined
    if (slash.crossed) {
      this.followUntil = this.tick + returnBell.followTicks
      if (this.stats.bellRank >= 5) this.spawnWindEye(slash.angle,returnBell.chainEyeTicks)
    }
    const queued = this.queuedSlash
    this.queuedSlash = undefined
    if (queued && this.bellFollowReady) this.useFollow(queued.angle)
  }

  private clearBell() {
    this.bellSlash = undefined
    this.bellSweep = undefined
    this.bellEye = undefined
    this.storedOrdinary = 0
    this.storedSuper = false
    this.followUntil = -1
    this.eyePlacedForHold = false
    this.cancelInput()
    for (let i=this.bullets.length-1;i>=0;i--) if (this.bullets[i].phantom) this.bullets.splice(i,1)
    for (const t of this.targets) delete t.phantomUntil
  }

  private stopFlight() {
    this.player.vx = 0
    this.player.vy = 0
    this.turnWindow = 0
  }

  private launchAway(angle: number, charged: boolean) {
    const speed = feel.flightSpeed * this.stats.flightScale
    if (this.grounded) {
      if (this.stats.accessory.critical === 'jump') this.criticalNotes = 1
      const target = this.stats.jumpShot ? this.findTarget(3) : undefined
      if (target?.hasTarget) {
        this.spawnBullet(this.reachableBodyCenter, target.angle, { ...this.stats.tap.shot, count: 1, damage: this.stats.jumpShot, splash: undefined }, false, false,
          this.stats.accessory.color)
      }
    }
    this.player.vx = -Math.cos(angle) * speed
    this.player.vy = -Math.sin(angle) * speed
    this.turnWindow = feel.turnWindowTicks
    const launchAt = this.grounded ? { x: this.player.x, y: this.player.y + this.player.radius } : this.bodyCenter
    this.grounded = false
    this.show('launch', launchAt, { direction: angle + Math.PI, charged, color: this.stats.charge.color })
  }

  private flightHeading() {
    const { vx, vy } = this.player
    return !this.grounded && this.turnWindow > 0 && Math.hypot(vx, vy) >= 90 ? Math.atan2(vy, vx) : undefined
  }

  private move() {
    const player = this.player
    if (player.invulnerable > 0) player.invulnerable--
    const walls = this.walls
    if (this.bellSlash) { this.moveBellSlash(); return false }
    // Freeze on the first fixed step while the gesture is being resolved.
    if (this.braced) return false
    if (this.isAiming) {
      if (this.aimAngle === undefined) return false
      const aim = direction(this.aimAngle)
      const step = -feel.aimDriftSpeed * DT
      moveAxis(player, 'x', aim.x * step, player.radius, walls, this.bounds)
      const vertical = aim.y * step
      if (Math.abs(vertical) > 1e-5) {
        const delta = vertical < 0 ? vertical * (1 - this.skyPressure) : vertical
        this.grounded = moveAxis(player, 'y', delta, player.radius, walls, this.bounds) && delta > 0
      }
      return false
    }
    if (this.turnWindow > 0) this.turnWindow--
    if (this.grounded) player.vx -= clamp(player.vx, -feel.groundFriction * DT, feel.groundFriction * DT)
    player.vy += feel.gravity * DT
    if (moveAxis(player, 'x', player.vx * DT, player.radius, walls, this.bounds)) player.vx = 0
    const falling = player.vy > 0
    // A floor hit can zero the descent speed later in this step.
    const diving = this.isFallingSteeply
    const hitY = moveAxis(player, 'y', player.vy * DT, player.radius, walls, this.bounds)
    if (hitY) player.vy = 0
    const landed = falling && hitY && !this.grounded
    this.grounded = falling && hitY
    if (landed) {
      this.show('land', { x: player.x, y: player.y + player.radius })
      if (this.stats.accessory.refrain === 'landing-reload') this.restoreAmmo(1)
    }
    return diving && player.y > this.previousPlayer.y
  }

  private stomp() {
    if (this.room.kind === 'training' && this.tutorial !== 'stomp') return
    const { player, previousPlayer } = this
    let contact: Target | undefined
    let fraction = Infinity
    for (const target of this.targets) {
      if (target.hp <= 0) continue
      const at=this.soleEntry(target.previous,target,target.data.radius)
      if(at<fraction){fraction=at;contact=target}
    }
    if (!contact) return
    const first=contact,impact=pointAt(previousPlayer,player,fraction)
    player.x = impact.x
    player.y = impact.y
    player.vx *= .55
    player.vy = -feel.stompBounceSpeed
    this.turnWindow = 0
    this.grounded = false
    this.stompUntil = this.tick + this.stats.stompProtectionTicks
    player.invulnerable = Math.max(player.invulnerable, this.stats.stompProtectionTicks)
    if (this.stats.accessory.critical === 'stomp') this.criticalNotes = 3
    if (this.stats.accessory.refrain === 'stomp-ammo') this.restoreAmmo(2)
    if (this.stats.accessory.refrain === 'stomp-heal' && !this.healedStomp && player.hp < this.maxHp) {
      this.healedStomp = true
      player.hp++
      this.show('gear', this.bodyCenter, { color: '#bde7ac', level: 2 })
    }
    this.damageTarget(first, first.data.behavior === 'boss' ? feel.stompBossDamage : first.hp, '#ffe39d', false)
    const sole = { x: impact.x + (Math.cos(player.face)<0?-diveSole.x:diveSole.x), y: impact.y + diveSole.y }
    if(this.stats.accessory.refrain==='wax-step' && this.room.kind!=='training'){
      const echo={count:1,spread:0,gap:0,speed:412,damage:2,pierce:1,life:38}
      for(const heading of [0,Math.PI]){
        const feather=this.spawnBullet(sole,heading,echo,false,false,this.stats.accessory.color)
        feather.hitIds.push(first.id)
      }
    }
    if (this.stats.stompBurst) this.burst(sole, 61, this.stats.stompBurst, '#ffe39d', first)
    this.show('stomp', sole, { color: '#ffe39d' })
    this.sounds.push('stomp')
  }

  private soleEntry(previous:Point,current:Point,radius:number){
    const footX=Math.cos(this.player.face)<0?-diveSole.x:diveSole.x
    const from={x:this.previousPlayer.x+footX-previous.x,y:this.previousPlayer.y+diveSole.y-previous.y}
    const to={x:this.player.x+footX-current.x,y:this.player.y+diveSole.y-current.y}
    const crownBottom=-radius*.2
    if(from.y>crownBottom)return Infinity
    const half=diveSole.halfWidth
    const at=Math.min(
      segmentRect(from,to,{x:-half,y:-radius,w:2*half,h:radius}),
      segmentCircle(from,to,{x:-half,y:0},radius),segmentCircle(from,to,{x:half,y:0},radius))
    if(!Number.isFinite(at)||from.y+(to.y-from.y)*at>crownBottom)return Infinity
    return this.clearPath(pointAt(this.previousPlayer,this.player,at),pointAt(previous,current,at))?at:Infinity
  }

  private damageTarget(target: Target, damage: number, color: string, charged: boolean, critical = false) {
    const previousHp = target.hp
    target.hp = Math.max(0, Math.round((target.hp - damage) * 100) / 100)
    target.flash = this.tick + 6
    this.sounds.push('hit')
    this.effects.push({ x: target.x, y: target.y, color, expires: this.tick + 15 })
    this.show('hit', target, { color, charged, critical, hostile: true, subject: target.id, amount: Math.round((previousHp - target.hp) * 100) / 100 })
    if (target.hp !== 0) return
    this.show('death', target, { color, hostile: true })
    if (previousHp > 0 && this.stats.accessory.refrain === 'kill-ammo') this.restoreAmmo(1)
    target.telegraph = undefined
    target.firePlan = undefined
    target.move = undefined
    target.call = undefined
  }

  private criticalReady(ammo: number) {
    const rule = this.stats.accessory.critical
    return this.criticalNotes > 0 || (rule === 'low-life' && this.player.hp === 1) ||
      (rule === 'low-ammo' && ammo <= 2) || (rule === 'full-ammo' && ammo === this.maxAmmo)
  }

  private restoreAmmo(count: number) {
    if (this.ammo >= this.maxAmmo) return
    this.ammo = Math.min(this.maxAmmo, this.ammo + count)
    if (this.ammo === this.maxAmmo) this.ammoProgress = 0
    this.show('gear', this.bodyCenter, { color: this.stats.accessory.color, level: 1 })
  }

  private fire(angle: number, level: number, boosted = false, ammoBefore = this.ammo,manual=false) {
    const charged = level > 0
    const slot = charged ? 'charge' : 'tap'
    const weapon = this.stats[slot]
    const { shot: base, cooldown, family, color } = weapon
    const voice=instrumentTimbre(weapon)
    const rested = this.stats.accessory.refrain === 'long-rest' && this.tick - this.lastAttackTick >= 78
    if (this.stats.accessory.refrain === 'duet-ammo' && this.lastAttack && this.lastAttack !== slot) this.restoreAmmo(1)
    this.lastAttack = slot
    this.lastAttackTick = this.tick
    this.readyAt = this.tick + cooldown
    if (charged) {
      this.chargeReadyAt = this.readyAt
      this.chargeCooldownTicks = cooldown
      this.tapLead = undefined
      if (level === this.maxCharge && this.stats.accessory.refrain === 'full-charge-ammo') this.restoreAmmo(this.maxAmmo)
    }
    this.player.face = angle
    if(this.marks.length)this.answerSign(slot,angle)
    const mode = charged ? this.stats.charge.mode : undefined
    const conduct=this.stats.charge.conduct ?? (this.stats.accessory.refrain==='conduct-notes'?ribbonConduct:undefined)
    if(manual && conduct)this.directTapNotes(this.reachableBodyCenter,angle,conduct)
    if (mode === 'guard') {
      this.show('guard', this.bodyCenter, { color })
      this.sounds.push('guard')
      return
    }
    const critical = this.criticalReady(ammoBefore) || (this.stats.critChance > 0 && this.roll() < this.stats.critChance)
    if (this.criticalNotes > 0) this.criticalNotes--
    const accent = weapon.accent
    if (accent) this.accentCount[slot] = (this.accentCount[slot] + 1) % accent.every
    const strong = accent && this.accentCount[slot] === 0
    const phrase=this.beatPhrase(slot)
    const beat=phrase?playBeat(phrase,this.beats[slot],this.tick):undefined
    if(beat)this.beats[slot]=beat
    const answered=!!beat?.answered
    if(answered && !charged){
      if(this.stats.accessory.refrain==='beat-ammo')this.restoreAmmo(2)
      if(this.stats.accessory.refrain==='beat-pierce')this.codaPrimed=true
    }
    const pattern = answered && phrase ? {...base,...phrase.reply} :
      strong ? { ...base, count: accent.count, spread: accent.spread } : base
    const { count, damage } = shotOutput(pattern, level, this.stats.charge.notesPerTier)
    const shot = { ...pattern, count, damage: (damage + Number(rested)) * (strong ? accent.damageScale : 1) *
      (answered && phrase ? phrase.gain : 1) * (critical ? this.stats.critPower : 1),
      pierce:pattern.pierce+(charged && this.codaPrimed?2:0) }
    if(charged)this.codaPrimed=false
    const wind = family === '管乐'
    const form = wind ? 'pipe' : family === '击乐' ? 'chime' : 'pluck'
    const payload = { elements: charged ? this.stats.chargeElements : this.stats.tapElements, critical, form } as const
    const reply = !charged && this.tapLead?.voice === voice && this.tick - this.tapLead.tick <= tapReplyTicks
    if (!charged) this.tapLead = reply ? undefined : { voice, tick: this.tick }
    this.sounds.push(shotCue(voice, strong || answered ? Math.max(1,level) : level, reply))
    if(answered)this.show('gear',this.bodyCenter,{color,level:2})
    const origin = this.reachableBodyCenter
    if(weapon.bell)this.placeBell(origin,angle,slot,weapon.bell,shot.damage,color,payload,false)
    if(!charged && ammoBefore===this.stats.tap.ammoCost && this.stats.accessory.refrain==='empty-bell')
      this.placeBell(origin,angle,slot,emptyClasp,shot.damage,this.stats.accessory.color,payload,true)
    this.show('fire', origin, { direction: angle, charged, color, form })
    if (shot.shape?.kind === 'fan') {
      this.castFan(origin, angle, shot.shape, {damage:shot.damage, charged, color, payload, hitIds:[]})
      return
    }
    if (shot.shape?.kind === 'vortex') {
      const spec = shot.shape
      for (let i=0; i<count; i++) {
        const phase = angle + i * 2*Math.PI/count
        const start = orbitPosition(this.bodyCenter,phase,spec.orbitRadius)
        this.vortices.push({...start, previous:start, angle:phase, spec, durability:spec.durability,
          expires:this.tick+spec.duration, note:{damage:shot.damage, charged, color, payload, hitIds:[]}})
      }
      return
    }
    if (shot.shape?.kind === 'blast') shot.shape = {...shot.shape, radius:shot.shape.radius + Math.max(0,level-1)*shot.shape.growth}
    if (strong) this.show('gear', origin, { color, level: 2, direction: angle })
    if (weapon.retrace && this.flightTrail.length > 1) {
      const path = this.flightTrail.slice(-weapon.retrace.samples).reverse()
      this.flightTrail.length = 0
      const returning = {count:1,spread:0,gap:0,speed:515,damage:Math.max(1,shot.damage*weapon.retrace.scale),pierce:2,life:130}
      const ghost = this.spawnBullet(origin,traceHeading(path,origin,angle),returning,false,charged,color)
      ghost.trace = {points:path,index:0,speed:returning.speed}
      ghost.payload = payload
    }
    if (charged && this.stats.charge.hush) this.hushIncoming(origin, angle, color)
    if (weapon.echoOrigin) {
      const prior = this.echoes[slot]
      if (prior && distance(prior, origin) >= 23) {
        const reply = { count: 1, spread: 0, gap: 0, speed: 530, damage: Math.max(1, shot.damage * .7), pierce: 1, life: 69 }
        const heading = angleTo(prior, origin)
        this.spawnBullet(prior, heading, reply, false, charged, color).payload = payload
        this.show('fire', prior, { direction: heading, charged, color, form })
      }
      this.echoes[slot] = origin
    }
    const appliedBoost = mode === 'orbit' ? this.castOrbit(angle, shot, color, payload, boosted) : boosted
    if (appliedBoost) {
      if (charged) this.traitUntil = 0
      this.show('gear', this.bodyCenter, { direction: angle, charged, level: 2, color: this.stats.accessory.color })
    }
    if (mode === 'orbit') return
    if (mode === 'ring') {
      this.spawnBullet(origin, angle, { ...shot, speed: shot.speed * 1.25, life: (shot.life ?? 50) * 2,
        damage: shot.damage + 1, pierce: shot.pierce + Number(boosted) }, false, true, color).payload = payload
    }
    shotHeadings(angle, shot).forEach((heading, index) => {
      const delay = index * shot.gap
      const directed = shot.mirrorCurve ? { ...shot, curve: shotCurve(shot, index) } : shot
      const note = boosted && mode !== 'ring' && index === Math.floor(shot.count / 2)
        ? { ...directed, pierce: shot.pierce + Number(charged), damage: shot.damage + Number(!charged) }
        : directed
      if (delay === 0) {
        const bullet=this.spawnBullet(origin, heading, note, false, charged, color)
        if (!charged && this.stats.bellRank) bullet.phantom = 'tap'
        bullet.payload=payload
        if(index===0 && !this.result && this.room.kind!=='training'){
          const special=weapon.impression ?? (charged && this.stats.accessory.refrain==='pool-charge'?starterPool:
            !charged && this.stats.accessory.refrain==='ink-tap'?starterMark:undefined)
          if(special)bullet.impression={slot,spec:special,fromCharm:!weapon.impression}
        }
      } else {
        this.volley.push({ tick: this.tick + delay, angle: heading, shot: note, charged, color, payload })
      }
    })
    this.volley.sort((a, b) => a.tick - b.tick)
  }

  private placeBell(from:Point,heading:number,slot:'tap'|'charge',spec:BellSpec,power:number,color:string,payload:Payload,clasp:boolean){
    const end={x:from.x+Math.cos(heading)*spec.reach,y:from.y+Math.sin(heading)*spec.reach}
    const point=hangBell(from,heading,spec,this.noteLimit(from,end))
    if(!point)return
    this.bells=this.bells.filter(b=>b.slot!==slot||b.clasp!==clasp)
    this.bells.push({...point,spec,slot,heading,color,payload,damage:Math.max(1,power*spec.power),
      expires:this.tick+spec.duration,armed:this.tick+5,clasp})
  }

  private clearImpressions(slot:StaffSlot|'accessory'){
    const owned=(i:{slot:StaffSlot;fromCharm:boolean})=>slot==='accessory'?i.fromCharm:i.slot===slot
    this.marks=this.marks.filter(m=>!owned(m))
    this.pools=this.pools.filter(p=>!owned(p))
    for(const b of this.bullets)if(b.impression && owned(b.impression))b.impression.spent=true
  }

  private inSoundPool(p:Point){
    return this.pools.some(field=>distance(field,p)<=field.spec.radius && this.clearPath(field,p))
  }

  private impress(bullet:Bullet,at:Point,bird?:Target){
    const ink=bullet.impression
    if(!ink || ink.spent)return
    const {spec,slot,fromCharm}=ink
    if(spec.kind==='mark'){
      if(!bird)return
      this.marks=this.marks.filter(m=>m.slot!==slot)
      this.marks.push({bird,spec,slot,fromCharm,color:bullet.color,heading:Math.atan2(bullet.vy,bullet.vx),
        damage:Math.max(1,bullet.damage*spec.gain),expires:this.tick+spec.duration})
      this.sounds.push('ink-dry')
    }else{
      this.pools=this.pools.filter(p=>p.slot!==slot)
      const duration=this.stats.accessory.refrain==='pool-length'?Math.round(spec.duration*1.6):spec.duration
      this.pools.push({...at,spec,slot,fromCharm,color:bullet.color,expires:this.tick+duration})
    }
    ink.spent=true
  }

  private answerSign(played:StaffSlot,angle:number){
    const i=this.marks.findIndex(m=>m.slot!==played)
    if(i<0)return
    const [mark]=this.marks.splice(i,1)
    const bird=mark.bird,charged=mark.slot==='charge'
    if(bird.hp>0){
      const gilded=this.stats.accessory.refrain==='signed-field' && this.inSoundPool(bird)
      this.damageTarget(bird,Math.max(1,mark.damage*.42)+(gilded?3:0),mark.color,charged)
    }
    const headings=replyHeadings(mark,this.reachableBodyCenter,angle,this.targets,(a,b)=>this.clearPath(a,b))
    const reply={count:1,spread:0,gap:0,speed:510,damage:mark.damage,pierce:1,life:53}
    for(const heading of headings){
      const note=this.spawnBullet(bird,heading,reply,false,charged,mark.color)
      note.hitIds.push(bird.id)
    }
    this.show('ricochet',bird,{direction:headings[0],color:mark.color,form:'chime'})
    this.sounds.push('ink-answer')
    if(this.stats.accessory.refrain==='sign-refill')this.restoreAmmo(2)
  }

  private directTapNotes(origin:Point,angle:number,spec:Conduct){
    const live=this.bullets.filter(b=>!b.hostile&&!b.charged&&!b.conducted&&!b.orbit&&!b.trace&&!b.needle&&b.nestReady===undefined&&
      b.expires>this.tick&&distance(b,origin)<=spec.range&&this.clearPath(b,origin))
    live.sort((a,b)=>distance(a,origin)-distance(b,origin))
    for(const b of live.slice(0,spec.count)){
      turnInFlight(b,origin,angle,spec.way)
      b.conducted=true
      this.show('ricochet',b,{direction:Math.atan2(b.vy,b.vx),color:b.color,form:'pluck'})
    }
  }

  private hushIncoming(origin: Point, angle: number, color: string) {
    const hush = this.stats.charge.hush!
    const cone = Math.cos(hush.angle * Math.PI / 360)
    const incoming = this.bullets.filter(bullet => bullet.hostile && bullet.expires > this.tick && distance(origin, bullet) <= hush.radius &&
      Math.cos(angleTo(origin, bullet) - angle) >= cone && this.clearPath(origin, bullet))
    incoming.sort((a,b) => distance(origin,a) - distance(origin,b))
    for (const bullet of incoming.slice(0,hush.count)) {
      bullet.expires = this.tick
      this.show('ricochet', bullet, { color, form:'chime', direction: angleTo(origin,bullet) })
      if (hush.reflect) {
        const speed = clamp(Math.hypot(bullet.vx,bullet.vy)*1.3,340,595)
        const damage = Math.max(2,this.stats.charge.shot.damage)
        const reply = this.spawnBullet(bullet,angle,{count:1,spread:0,gap:0,speed,damage,pierce:0,life:55},false,true,color)
        reply.payload = {elements:this.stats.chargeElements,critical:false,form:'chime'}
      }
    }
    if (incoming.length) {
      this.sounds.push('guard')
      if(this.stats.accessory.refrain==='caught-ammo')this.restoreAmmo(2)
    }
  }

  private castOrbit(angle: number, shot: Shot, color: string, payload: Payload, boosted: boolean) {
    for (const bullet of this.bullets) {
      if (!bullet.orbit) continue
      const offset = Math.sin(bullet.orbit.angle - angle) * .16
      bullet.vx = Math.cos(angle + offset) * bullet.orbit.speed
      bullet.vy = Math.sin(angle + offset) * bullet.orbit.speed
      bullet.expires = this.tick + bullet.orbit.life
      bullet.orbit = undefined
    }
    const orbit = { ...shot, speed: 0, life: 720 }
    let boostedNote: Bullet | undefined
    let bestAlignment = -Infinity
    const center = this.bodyCenter
    const source = this.reachableBodyCenter
    for (const a of shotHeadings(angle, shot)) {
      const origin = orbitPosition(center, a)
      if (!inside(origin, this.bounds) || this.bulletObstruction(source, origin, 4) !== Infinity) continue
      const bullet = this.spawnBullet(origin, a, orbit, false, true, color)
      bullet.payload = payload
      bullet.orbit = { angle: a, speed: shot.speed, life: shot.life ?? 60 }
      if (boosted) {
        const alignment = Math.cos(a - angle)
        if (alignment > bestAlignment) {
          boostedNote = bullet
          bestAlignment = alignment
        }
      }
    }
    if (!boostedNote) return false
    boostedNote.pierce++
    return true
  }

  private show(kind: BattleVisual['kind'], point: Point, attrs: Omit<BattleVisual, 'kind' | 'tick' | 'x' | 'y'> = {}) {
    const event = { kind, tick: this.tick, x: point.x, y: point.y, ...attrs }
    this.animation.observe(event)
    if (this.visuals.length < 160) this.visuals.push(event)
  }

  private spawnBullet(origin: Point, angle: number, shot: Shot, hostile: boolean, charged: boolean, color: string, style?: AttackKind) {
    const aim = direction(angle)
    const bullet: Bullet = {
      x: origin.x, y: origin.y, vx: aim.x * shot.speed, vy: aim.y * shot.speed,
      color, hostile, charged, radius: hostile ? 4 : charged ? 4 : 3, damage: shot.damage,
      shape:shot.shape,
      pierce: shot.pierce, hitIds: [], expires: this.tick + (shot.life ?? 165), style, curve: shot.curve, splash: shot.splash,
      ricochet: hostile ? undefined : shot.ricochet,
      wallAnswer:hostile ? undefined : shot.wallAnswer,
      gravity: shot.gravity, phrase: shot.phrase && { kind: shot.phrase.kind, at: this.tick + shot.phrase.after },
      passes: shot.passes,
      needle: !hostile && shot.tie ? {at:this.tick+shot.tie.after,spec:shot.tie} : undefined,
      firedFrom: !hostile && this.stats.accessory.refrain === 'long-carry' ? {x:origin.x,y:origin.y} : undefined,
    }
    this.bullets.push(bullet)
    return bullet
  }

  private acceptsNote(charged: boolean) {
    return this.room.kind !== 'training' || (this.tutorial !== 'stomp' && (this.tutorial === 'charge') === charged)
  }

  private castFan(origin: Point, heading: number, shape: Extract<NoteShape,{kind:'fan'}>, note: ImpactNote) {
    const {reach,halfAngle} = shape
    const tip = (angle:number) => ({x:origin.x+Math.cos(angle)*reach, y:origin.y+Math.sin(angle)*reach})
    const rim = Array.from({length:25}, (_,i) => {
      const end = tip(heading + halfAngle*(i/12-1))
      return pointAt(origin,end,this.noteLimit(origin,end))
    })
    this.show('windFan',origin,{rim,color:note.color})
    if (!this.acceptsNote(note.charged)) return
    for (const target of this.targets) {
      if (target.hp<=0 || distance(origin,target)>reach+target.data.radius) continue
      const delta = angleTo(origin,target)-heading
      const offset = clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-halfAngle,halfAngle)
      const end = tip(heading+offset)
      const at = segmentCircle(origin,end,target,target.data.radius)
      if (at <= this.noteLimit(origin,end)) this.hitWithNote(target,note)
    }
  }

  private steerNote(bullet: Bullet, shape: Extract<NoteShape,{kind:'homing'}>) {
    let best: Target | undefined, nearest = shape.sight
    for (const target of this.targets) {
      const span = distance(bullet,target)
      if (target.hp>0 && span<nearest && this.clearPath(bullet,target)) { best=target; nearest=span }
    }
    if (!best) return
    const delta = angleTo(bullet,best)-Math.atan2(bullet.vy,bullet.vx)
    turnNote(bullet,clamp(Math.atan2(Math.sin(delta),Math.cos(delta))/DT,-shape.turnRate,shape.turnRate))
  }

  private moveVortices() {
    this.vortices = this.vortices.filter(v => v.expires>this.tick)
    for (const v of this.vortices) {
      v.previous = {x:v.x,y:v.y}
      v.angle += v.spec.angularSpeed*DT
      Object.assign(v,orbitPosition(this.bodyCenter,v.angle,v.spec.orbitRadius))
      v.contact = undefined
      if (!this.acceptsNote(true)) continue
      for (const target of this.targets) {
        if (target.hp<=0) continue
        const at = movingHit(v.previous,v,target,target.previous,v.spec.radius+target.data.radius)
        if (at < (v.contact?.at ?? Infinity)) v.contact = {at,target}
      }
    }
  }

  private interceptWithVortex(bullet: Bullet, next: Point, limit: number) {
    let first: Vortex | undefined, earliest = Infinity
    for (const v of this.vortices) {
      if (!v.durability) continue
      const at = movingHit(bullet,next,v,v.previous,bullet.radius+v.spec.radius)
      if (at<earliest && at<=limit && at<=(v.contact?.at ?? Infinity)) { first=v; earliest=at }
    }
    if (!first) return false
    first.durability--
    this.show('ricochet',pointAt(bullet,next,earliest),{color:first.note.color})
    return true
  }

  private detonate(bullet: Bullet, impact: Point, direct?: Target) {
    const shape = bullet.shape
    if (shape?.kind !== 'blast') return
    this.show('emberBurst',impact,{color:bullet.color,radius:shape.radius})
    if (!this.acceptsNote(bullet.charged)) return
    for (const target of this.targets) {
      if (target===direct || target.hp<=0 || distance(impact,target)>shape.radius+target.data.radius || !this.clearPath(impact,target)) continue
      this.hitWithNote(target,{...bullet,damage:bullet.damage*shape.splashScale})
    }
  }

  private updateEnemies() {
    for (const target of this.targets) {
      target.previous.x = target.x
      target.previous.y = target.y
      if (target.hp > 0 && this.affected(target, 'poison') && this.tick >= (target.poisonAt ?? Infinity)) {
        target.poisonAt = this.tick + elementRules.poisonInterval
        this.damageTarget(target, 1, elementArt.poison.color, false)
      }
      const { data } = target
      if (target.hp <= 0 || !data.phases.length || this.tick <= target.id * 19) continue
      const resting=this.tick<(target.exposedUntil??0)
      const nextPhase = data.phases[target.phase]
      if (!resting && nextPhase && target.hp <= nextPhase.atHp && this.tick - target.phaseStartedAt >= 32) {
        target.phase++
        target.phaseStartedAt = this.tick
        target.attackIndex = 0
        target.attackAt = this.tick + nextPhase.attacks[0].cycle
        target.telegraph = undefined
        target.firePlan = undefined
        target.move = undefined
        this.show('phase', target, { level: target.phase, hostile: true })
        this.sounds.push('boss-phase')
      }
      if(resting)continue
      if (this.updateFieldCall(target) || this.updateManeuver(target) || this.updateEnemyAttack(target)) continue
      const speed = data.speed * (this.affected(target, 'ice') ? elementRules.iceSlow : 1)
      if (data.behavior === 'skimmer') {
        const center = this.reachableBodyCenter
        const destination = this.skimmerDestination(target, center)
        const aim = direction(angleTo(target, destination))
        const pace = destination !== center || distance(target, center) > 69 ? 1 : -0.7
        moveAxis(target, 'x', aim.x * speed * DT * pace, data.radius, this.walls, this.bounds)
        moveAxis(target, 'y', aim.y * speed * DT * pace, data.radius, this.walls, this.bounds)
      } else if (data.period) {
        const phaseSpeed = 1 + (target.phase - 1) * 0.16
        const wave = (this.tick + target.id * 37) * DT * Math.PI * 2 * phaseSpeed / data.period
        const x = target.origin.x + Math.sin(wave) * (data.behavior === 'boss' ? 91 : 52)
        const maxStep = speed * DT
        moveAxis(target, 'x', clamp(x - target.x, -maxStep, maxStep), data.radius, this.walls, this.bounds)
        if (data.behavior === 'weave' || (data.behavior === 'boss' && target.phase > 1)) {
          const y = target.origin.y + Math.sin(wave * 1.5) * (data.behavior === 'boss' ? 33 : 43)
          moveAxis(target, 'y', clamp(y - target.y, -maxStep * 0.875, maxStep * 0.875), data.radius, this.walls, this.bounds)
        }
      }
    }
  }

  private skimmerDestination(target: Target, center: Point): Point {
    const radius = target.data.radius
    let map = this.flightSpaces.get(radius)
    if (!map) {
      map = { walls: this.walls.map(rect => pad(rect, radius - .1)), space: pad(this.bounds, -radius) }
      this.flightSpaces.set(radius, map)
    }
    if (map.walls.every(wall => segmentRect(target, center, wall) === Infinity)) {
      target.waypoint = undefined
      return center
    }
    if (this.tick >= (target.replanAt ?? 0) || target.waypoint && distance(target, target.waypoint) < 4) {
      target.waypoint = flightWaypoint(target, center, map)
      target.replanAt = this.tick + 24
    }
    return target.waypoint ?? center
  }

  private updateFieldCall(target:Target): boolean {
    if(target.callAt===undefined)return false
    const tick=this.tick
    let call=target.call
    if(!call) {
      if(tick<target.callAt || target.telegraph || target.firePlan || distance(target,this.bodyCenter)>330)return false
      const species=fieldSpeciesFor(target.data.id)!
      call=beginCall(species.kind,tick,target,this.bodyCenter,this.bounds,this.walls,target.data.radius)
      target.callAt=tick+48
      if(!call)return false
      target.call=call
      this.show('windup',target,{hostile:true,color:species.color})
      this.sounds.push('warning')
    }
    if(tick>=call.end) {
      if(call.kind==='cinders'||call.kind==='porcelain') {
        target.x=call.destination.x;target.y=call.destination.y
        target.origin={...call.destination}
      }
      this.finishFieldCall(target)
      return false
    }
    if(tick<call.release)return true
    const body=this.bodyCenter, foot=this.player.y+this.player.radius
    let hit=false
    if(call.kind==='spool'){
      const bead=callPosition(call,tick)
      hit=this.bodyHit({...callPosition(call,tick-1),radius:7},bead,this.playerPose)<Infinity
    } else if(call.kind==='cinders'){
      Object.assign(target,callPosition(call,tick))
      hit=coalsUnderfoot(call,tick).some(coal=>Math.abs(foot-coal.y)<=10&&Math.abs(body.x-coal.x)<=12)
    } else if(call.kind==='porcelain'){
      Object.assign(target,callPosition(call,tick))
      const wave=9+(tick-call.impact)*2.9
      hit=tick>=call.impact&&Math.abs(distance(call.origin,body)-wave)<8&&this.clearPath(call.origin,body)
    }
    if(hit && !this.player.invulnerable && this.player.hp>0) {
      const heading=angleTo(target,body)
      this.receiveHit({vx:Math.cos(heading),vy:Math.sin(heading),damage:1,color:fieldSpeciesFor(target.data.id)!.color},call.kind,target.data.id)
      this.playerPose=this.animation.sample(this)
    }
    return true
  }

  private finishFieldCall(target:Target) {
    if(target.call?.kind==='porcelain'||target.call?.kind==='cinders')target.origin={x:target.x,y:target.y}
    target.call=undefined
    target.callAt=this.tick+162
    target.attackAt=this.tick+target.data.phases[0].attacks[target.attackIndex].cycle
  }

  private updateManeuver(target: Target): boolean {
    const kind = target.data.maneuver ?? this.room.guardianMotion
    if (!kind || target.maneuverAt === undefined) return false
    const boss = target.data.behavior === 'boss'
    if (!target.move) {
      if (this.tick < target.maneuverAt || target.telegraph || target.firePlan) return false
      if (!boss && distance(target, this.bodyCenter) > 360) return false
      target.move = makeMove(kind, this.tick, target, this.bodyCenter, this.bounds, this.walls, boss, boss && target.phase>1)
      if(kind==='forge' && boss && target.phase>=3)fitFurnaceValves(target.move,this.walls)
      this.sounds.push(boss ? maneuverWarnings[kind] : 'warning')
    }
    const move = target.move
    if (this.tick >= move.recover) {
      target.move = undefined
      target.maneuverAt = this.tick + (boss ? 135 : 195) - (target.phase - 1) * 12
      target.attackAt = this.tick + target.data.phases[target.phase - 1].attacks[target.attackIndex].cycle
      return false
    }
    const elapsed = this.tick - move.start
    if (kind === 'tide' && elapsed === 25) {
      move.marks.push(this.bodyCenter)
    }
    if(this.tick===move.end && move.caughtEcho)this.expose(target,47)
    if (this.tick < move.release || this.tick >= move.end) return true
    const player = this.bodyCenter
    let hit = false
    if (kind === 'chord') {
      const away=distance(player,move.origin)
      if(chordWaves(move,this.tick).some(radius=>Math.abs(away-radius)<12)){
        hit=this.clearPath(move.origin,player)
        if(!hit && move.climax && !move.caughtEcho && this.chargeLevel>0){
          move.caughtEcho=player
          this.show('guard',player,{color:'#f8df9f'})
          this.sounds.push('post-answer')
        }
      }
    } else if (kind === 'tide') {
      if(tideReturnOpen(move,this.tick) && distance(player,move.marks[0])<=24 && this.clearPath(player,move.marks[0])){
        this.show('gear',move.marks[0],{color:'#a7f5e6',level:2})
        this.expose(target,52)
        return true
      }
      hit = move.marks.some((mark,i) => {
        const pulse = echoBeat(move,i,this.tick)
        return i > 0 && pulse.live && distance(mark, player) < pulse.radius && this.clearPath(mark,player)
      })
    } else {
      const foot = this.player.y + this.player.radius
      hit = move.decks.some(deck => player.x >= deck.x && player.x <= deck.x + deck.w &&
        foot >= deck.y - 34 && foot <= deck.y + 8 && deckSounds(move,deck,this.tick))
    }
    if (hit && !this.player.invulnerable && this.player.hp > 0) {
      this.receiveHit({ vx: Math.cos(move.heading), vy: Math.sin(move.heading), color: moveColors[kind], damage: 1 },kind,target.data.id)
      this.playerPose = this.animation.sample(this)
    }
    return true
  }

  private expose(target:Target,frames:number) {
    target.exposedUntil=this.tick+frames
    if(target.move) {
      target.move.end=Math.min(this.tick+1,target.move.end)
      target.move.recover=target.exposedUntil
    }
    this.show('gear',target,{color:'#fff1ae',level:2})
    this.sounds.push('cadence')
  }

  private updateEnemyAttack(target: Target): boolean {
    const attacks = target.data.phases[target.phase - 1].attacks
    const { kind, shot, windup, offset, interleaveReply } = attacks[target.attackIndex]
    const extendedWarning = kind === 'sweep' || kind === 'rails'
    if (!target.firePlan && this.tick >= target.attackAt - windup) {
      const center = this.reachableBodyCenter
      const angle = (kind === 'cross' ? 0 : angleTo(target, center)) + offset
      const origin = { x: target.x, y: target.y }
      const notes = scheduleEnemyNotes(kind, shot, offset, origin, center, this.bounds,
        point => !this.bulletWalls[4].some(wall => inside(point, wall)), interleaveReply)
      const railTrails = kind === 'rails' ? new Map<Point, Point[]>() : undefined
      const previews = notes.map(note => {
        let trail: Point[]
        if (railTrails) {
          trail = railTrails.get(note.origin) ?? this.previewRail(note.origin, note.heading, shot)
          railTrails.set(note.origin, trail)
        } else {
          trail = this.previewNote(note.origin, note.heading, shot, target.data.behavior === 'boss' ? 32 : 26)
        }
        return { ...note, trail }
      })
      const telegraph = {
        kind, startedAt: this.tick, endsAt: target.attackAt, directions: notes.map(note => note.heading),
        trails: previews.map(note => note.trail), ...(extendedWarning ? { notes: previews } : {}),
      }
      target.firePlan = { telegraph, notes, next: 0 }
      target.telegraph = telegraph
      this.show('windup', target, { direction: angle, hostile: true })
      this.sounds.push(kind === 'sweep' ? 'warn-sweep' : kind === 'rails' ?
        target.data.id === 'tide-owl' ? 'warn-tide' : 'warn-forge' : 'warning')
    }
    const plan = target.firePlan
    if (!plan) return false
    if (this.tick < plan.telegraph.endsAt) return true
    while (plan.next < plan.notes.length && this.tick >= plan.telegraph.endsAt + plan.notes[plan.next].delay) {
      const { origin, heading, wave } = plan.notes[plan.next++]
      target.lastShotAt=this.tick
      if (wave === 1 && plan.notes[plan.next - 2]?.wave !== 1) this.sounds.push('warn-reply')
      const color = kind === 'rails' ? interleaveReply && wave === 1 ? railReplyColor : railColor : '#ff927f'
      if (plan.next === 1 || shot.gap > 0 || extendedWarning) {
        this.show('fire', origin, { direction: heading, hostile: true, color })
      }
      this.spawnBullet(origin, heading, shot, true, false, color, kind).owner=target.data.id
    }
    if (plan.next < plan.notes.length) {
      if (!extendedWarning) target.telegraph = undefined
      return true
    }
    target.telegraph = undefined
    target.attackIndex = (target.attackIndex + 1) % attacks.length
    target.attackAt = this.tick + attacks[target.attackIndex].cycle + (this.affected(target, 'ice') ? elementRules.iceDelay : 0)
    target.firePlan = undefined
    return false
  }

  private previewRail(origin: Point, angle: number, shot: Shot): Point[] {
    const heading = direction(angle)
    const reach = shot.speed * (shot.life ?? 165) * DT
    const end = { x: origin.x + heading.x * reach, y: origin.y + heading.y * reach }
    const at = this.noteLimit(origin, end)
    return [origin, { x: origin.x + (end.x - origin.x) * at, y: origin.y + (end.y - origin.y) * at }]
  }

  private noteEdge(from: Point, to: Point) {
    const { x, y, w, h } = this.bounds
    const dx = to.x - from.x, dy = to.y - from.y
    const exitX = dx === 0 ? Infinity : ((dx > 0 ? x + w : x) - from.x) / dx
    const exitY = dy === 0 ? Infinity : ((dy > 0 ? y + h : y) - from.y) / dy
    return Math.min(1, exitX, exitY)
  }

  private noteLimit(from: Point, to: Point, normal?: Point) {
    const edge = this.noteEdge(from, to)
    const wall = this.bulletObstruction(from, to, 4, normal)
    if (wall <= edge) return wall
    if (normal) normal.x = normal.y = 0
    return edge
  }

  private previewNote(origin: Point, angle: number, shot: Shot, maxFrames: number): Point[] {
    const heading = direction(angle)
    const velocity = { vx: heading.x * shot.speed, vy: heading.y * shot.speed }
    const span = Math.min(maxFrames, (shot.life ?? Infinity) - 1)
    const trails = [origin]
    let previous = origin
    for (let frame = 1; frame <= span; frame++) {
      turnNote(velocity, shot.curve)
      const next = { x: previous.x + velocity.vx * DT, y: previous.y + velocity.vy * DT }
      const at = this.bulletObstruction(previous, next, 4)
      if (at !== Infinity) {
        trails.push({ x: previous.x + (next.x - previous.x) * at, y: previous.y + (next.y - previous.y) * at })
        break
      }
      if (!inside(next, this.bounds)) { trails.push(previous); break }
      if (frame % 4 === 0 || frame === span) trails.push(next)
      previous = next
    }
    return trails
  }

  private bulletObstruction(from: Point, to: Point, radius: number, normal?: Point): number {
    let closest = Infinity
    const dx = to.x - from.x, dy = to.y - from.y
    for (const wall of this.bulletWalls[radius]) {
      if (Math.max(from.x, to.x) < wall.x || Math.min(from.x, to.x) > wall.x + wall.w ||
          Math.max(from.y, to.y) < wall.y || Math.min(from.y, to.y) > wall.y + wall.h) continue
      const at = segmentRect(from, to, wall)
      if (normal && Number.isFinite(at) && at <= closest + 1e-8) {
        if (at < closest - 1e-8) normal.x = normal.y = 0
        const entryX = dx > 0 ? wall.x : wall.x + wall.w
        const entryY = dy > 0 ? wall.y : wall.y + wall.h
        if (dx && Math.abs(from.x + dx * at - entryX) < 1e-6) normal.x = -Math.sign(dx)
        if (dy && Math.abs(from.y + dy * at - entryY) < 1e-6) normal.y = -Math.sign(dy)
      }
      closest = Math.min(closest, at)
    }
    return closest
  }

  private changePhrase(bullet: Bullet, fragments: Bullet[]) {
    const kind = bullet.phrase!.kind
    bullet.phrase = undefined
    if (kind === 'nest') {
      this.plantNest(bullet)
      return false
    }
    const heading = Math.atan2(bullet.vy, bullet.vx)
    const speed = Math.hypot(bullet.vx, bullet.vy)
    if (kind === 'fork' || kind === 'bloom') {
      const branches = kind === 'fork' ? [-.38, .38] : [0, 1, 2, 3, 4, 5].map(i => i * Math.PI / 3)
      for (const offset of branches) {
        const aim = direction(heading + offset)
        fragments.push({ ...bullet, vx: aim.x * speed, vy: aim.y * speed, curve: undefined, hitIds: [...bullet.hitIds] })
      }
    } else {
      let target: Point | undefined
      if (kind === 'return') {
        target = this.bodyCenter
        bullet.hitIds = []
      } else {
        let nearest = 380
        for (const enemy of this.targets) {
          const range = distance(bullet, enemy)
          if (enemy.hp > 0 && range < nearest && this.clearPath(bullet, enemy)) {
            target = enemy
            nearest = range
          }
        }
      }
      const aim = direction(target ? angleTo(bullet, target) : heading)
      const nextSpeed = kind === 'seek' ? Math.max(395, speed) : speed
      bullet.vx = aim.x * nextSpeed
      bullet.vy = aim.y * nextSpeed
    }
    this.show('gear', bullet, { color: bullet.color, direction: heading })
    return kind === 'fork' || kind === 'bloom'
  }

  private plantNest(bullet: Bullet) {
    bullet.phrase = undefined
    bullet.gravity = bullet.curve = undefined
    bullet.vx = bullet.vy = 0
    bullet.nestReady = this.tick + 12
    this.show('gear', bullet, { color:bullet.color, level:1 })
  }

  private soundNest(bullet: Bullet) {
    if (this.tick < bullet.nestReady! || this.room.kind === 'training') return false
    const canReach = (target: Target, radius: number) => target.hp > 0 && distance(bullet,target) <= radius + target.data.radius &&
      this.clearPath(bullet,target)
    if (!this.targets.some(target => canReach(target,37))) return false
    this.show('element', bullet, { color:bullet.color, radius:63 })
    this.sounds.push('shot-drum-1')
    for (const target of this.targets) if (canReach(target,63)) this.hitWithNote(target,bullet)
    return true
  }

  private passNote(bullet: Bullet, impact: Point) {
    if (!bullet.passes) return false
    let next: Target | undefined, best = 157
    for (const target of this.targets) {
      const range = distance(impact,target)
      if (target.hp > 0 && range < best && !bullet.hitIds.includes(target.id) && this.clearPath(impact,target)) {
        best = range
        next = target
      }
    }
    if (!next) return false
    const aim = direction(angleTo(impact,next)), speed = Math.max(325, Math.hypot(bullet.vx,bullet.vy))
    bullet.x = impact.x
    bullet.y = impact.y
    bullet.vx = aim.x * speed
    bullet.vy = aim.y * speed
    bullet.passes--
    this.show('gear', impact, { color:bullet.color, level:1 })
    return true
  }

  private updateBullets() {
    const player = this.player
    if(this.bells.length)this.bells=this.bells.filter(bell=>bell.expires>this.tick)
    const pose = this.playerPose
    let remaining = 0
    const fragments: Bullet[] = []
    if (this.vortices.length) this.moveVortices()
    for (const bullet of this.bullets) {
      if (bullet.expires <= this.tick) continue
      if (bullet.needle && this.tick >= bullet.needle.at) {
        this.pinString(bullet,bullet)
        continue
      }
      if (bullet.phrase && bullet.phrase.at <= this.tick && this.changePhrase(bullet, fragments)) continue
      if (bullet.nestReady !== undefined) {
        if (!this.soundNest(bullet)) this.bullets[remaining++] = bullet
        continue
      }
      let pace=1
      if(this.pools.length && !bullet.orbit && !bullet.trace){
        for(const pool of this.pools){
          const factor=poolPace(pool,bullet,bullet.hostile)
          if(factor!==1 && this.clearPath(pool,bullet))pace=bullet.hostile?Math.min(pace,factor):Math.max(pace,factor)
        }
      }
      if(bullet.hostile && this.device?.kind==='basin'){
        const drag=tideDrag(this.device,bullet,this.tick)
        if(drag<1 && this.clearPath(this.device,bullet))pace=Math.min(pace,drag)
      }
      if (bullet.gravity) bullet.vy += bullet.gravity * DT * pace
      if (bullet.shape?.kind==='homing') this.steerNote(bullet,bullet.shape)
      turnNote(bullet, bullet.curve===undefined?undefined:bullet.curve*pace)
      let next = { x: bullet.x + bullet.vx * DT*pace, y: bullet.y + bullet.vy * DT*pace }
      const beam = bullet.shape?.kind==='beam' ? bullet.shape : undefined
      if (beam) {
        const reach = beam.reach==='edge' ? Math.hypot(this.bounds.w,this.bounds.h) : beam.reach
        const heading = Math.atan2(bullet.vy,bullet.vx)
        next = {x:bullet.x+Math.cos(heading)*reach,y:bullet.y+Math.sin(heading)*reach}
      }
      if (bullet.trace) {
        const waypoint = retraceStep(bullet.trace,bullet,DT)
        if (!waypoint) continue
        bullet.vx = (waypoint.x-bullet.x)/DT
        bullet.vy = (waypoint.y-bullet.y)/DT
        next = waypoint
      }
      if (bullet.orbit) {
        const angle = bullet.orbit.angle += .077
        next = orbitPosition(this.bodyCenter, angle)
      }
      let normal = (bullet.ricochet || bullet.wallAnswer) && !bullet.orbit ? { x: 0, y: 0 } : undefined
      const wallAt = this.bulletObstruction(bullet, next, bullet.radius, normal)
      const contact = this.device && roadContact(this.device, bullet, next, this.tick)
      const edgeAt = (beam || bullet.shape?.kind==='blast') && !inside(next,this.bounds) ? this.noteEdge(bullet,next) : Infinity
      let blockedAt = Math.min(wallAt, contact?.at ?? Infinity, edgeAt)
      let breakable:{target:Target;at:number;kind:'call'|'valve';delay?:number}|undefined
      if (bullet.hostile) {
        const hit = this.bodyHit(bullet, next, pose)
        if (this.vortices.length && this.interceptWithVortex(bullet,next,Math.min(hit,blockedAt))) continue
        const caught=this.bells.length?caughtByBell(this.bells,bullet,next,bullet.radius,this.tick,Math.min(blockedAt,hit)):undefined
        if(caught && this.clearPath(pointAt(bullet,next,caught.at),caught.bell)){
          const b=caught.bell
          this.bells.splice(this.bells.indexOf(b),1)
          const peal=b.spec.voice==='peal'
          for(const heading of bellAnswers(b,this.reachableBodyCenter)){
            const speed=peal?315:520
            fragments.push({x:b.x,y:b.y,vx:Math.cos(heading)*speed,vy:Math.sin(heading)*speed,radius:3,hostile:false,charged:b.slot==='charge',
              hitIds:[],expires:this.tick+(peal?24:57),damage:b.damage,pierce:peal?0:2,payload:b.payload,color:b.color,conducted:true})
          }
          this.show('ricochet',b,{color:b.color,form:'chime',direction:b.heading})
          this.sounds.push('shot-chime-2')
          if(this.stats.accessory.refrain==='caught-ammo')this.restoreAmmo(2)
          continue
        }
        if (hit < blockedAt) {
          if (!player.invulnerable && player.hp > 0) {
            this.receiveHit(bullet,bullet.style,bullet.owner)
            this.playerPose = this.animation.sample(this)
          }
          continue
        }
        if (this.stats.accessory.refrain === 'brush-note' && !bullet.brushed && !player.invulnerable &&
            this.tick >= this.brushReadyAt && this.ammo < this.maxAmmo &&
            this.bodyHit({...bullet,radius:bullet.radius+9},next,pose) < blockedAt) {
          bullet.brushed = true
          this.brushReadyAt = this.tick + 62
          this.restoreAmmo(1)
        }
      } else {
        const hits: { target: Target; at: number }[] = []
        for (const target of this.targets) {
          if(target.hp<=0)continue
          const move=target.move
          if(bullet.charged && move?.valves){
            for(const valve of move.valves){
              if(!valveOpen(move,valve.delay,this.tick))continue
              const at=segmentCircle(bullet,next,valve,9+bullet.radius)
              if(at<blockedAt){breakable={target,at,kind:'valve',delay:valve.delay};blockedAt=at}
            }
          } else if(target.call) {
            const point=breakableCall(target.call,this.tick)
            const previous=point && (breakableCall(target.call,this.tick-1) ?? point)
            const at=point && previous ? movingHit(bullet,next,point,previous,8+bullet.radius) : Infinity
            if(at<blockedAt){breakable={target,at,kind:'call'};blockedAt=at}
          }
        }
        for (const target of this.targets) {
          if (target.hp <= 0 || bullet.hitIds.includes(target.id)) continue
          if (!this.acceptsNote(bullet.charged)) continue
          const at = beam ? segmentCircle(bullet,next,target,target.data.radius+bullet.radius) :
            movingHit(bullet, next, target, target.previous, target.data.radius + bullet.radius)
          if (at < blockedAt) hits.push({ target, at })
        }
        hits.sort((a, b) => a.at - b.at)
        let passed = false
        for (const { target, at } of hits) {
          if (target.hp <= 0) continue
          if(bullet.impression)this.impress(bullet,pointAt(bullet,next,at),target)
          this.hitWithNote(target, bullet)
          if (bullet.shape?.kind==='blast') this.detonate(bullet,pointAt(bullet,next,at),target)
          bullet.hitIds.push(target.id)
          if (bullet.passes && this.passNote(bullet, pointAt(bullet,next,at))) {
            passed = true
            break
          }
          if (!beam && (bullet.shape?.kind==='blast' || bullet.pierce-- <= 0)) {
            blockedAt = at
            normal = undefined
            break
          }
        }
        if (passed) {
          this.bullets[remaining++] = bullet
          continue
        }
      }
      if (beam) this.show('beam',bullet,{end:pointAt(bullet,next,Math.min(1,blockedAt)),color:bullet.color,charged:bullet.charged})
      if(breakable && breakable.at===blockedAt) {
        const {target,at,kind}=breakable
        let color='#ffe1a5'
        if(kind==='valve' && target.move){
          target.move.ventedDelay=breakable.delay
          color='#9ae9d9'
          this.sounds.push('bellows-draw')
        }else if(kind==='call'){
          this.finishFieldCall(target)
          this.expose(target,29)
          color=fieldSpeciesFor(target.data.id)!.color
        }
        this.show('ricochet',pointAt(bullet,next,at),{color,form:'chime'})
        continue
      }
      if (contact && contact.at === blockedAt && contact.at < wallAt) {
        const device = this.device!
        if(isRoadStop(device)){
          if(bullet.hostile){
            const p=pointAt(bullet,next,contact.at),speed=Math.hypot(bullet.vx,bullet.vy)
            bullet.x=p.x;bullet.y=p.y
            bullet.vx=bullet.vx*.4+device.side*speed*.34
            bullet.vy=-Math.sqrt(Math.max(0,speed**2-bullet.vx**2))
            bullet.lifted=true
            this.show('gear',p,{color:'#a9e2c6',level:1})
            this.bullets[remaining++]=bullet
          }else{
            const active=soundRoadStop(device,bullet.charged,this.tick)
            this.soundLandscape(device.kind==='vane'?'vane-song':device.kind==='basin'?'basin-song':active?'bellows-fire':'bellows-draw')
          }
        }
        continue
      }
      if (beam) continue
      if (blockedAt !== Infinity) {
        if (bullet.shape?.kind==='blast' && bullet.shape.terrain && (blockedAt===wallAt || blockedAt===edgeAt))
          this.detonate(bullet,pointAt(bullet,next,blockedAt))
        if(bullet.impression && blockedAt===wallAt)this.impress(bullet,pointAt(bullet,next,Math.max(0,blockedAt-.002)))
        if (bullet.needle) {
          this.pinString(bullet,pointAt(bullet,next,Math.max(0,blockedAt-.002)))
          continue
        }
        if (blockedAt === wallAt && bullet.phrase?.kind === 'nest') {
          const edge = pointAt(bullet,next,Math.max(0,blockedAt-.002))
          bullet.x = edge.x
          bullet.y = edge.y
          this.plantNest(bullet)
          this.bullets[remaining++] = bullet
          continue
        }
        if (!normal || !normal.x && !normal.y) continue
        if (blockedAt > this.noteEdge(bullet, next)) continue
        const impact = { x: bullet.x + (next.x - bullet.x) * blockedAt, y: bullet.y + (next.y - bullet.y) * blockedAt }
        if(bullet.wallAnswer){
          const ice=bullet.wallAnswer==='icicle'
          const replies=wallReplyAngles(bullet.wallAnswer,normal)
          if(replies.length){
            for(const angle of replies){
              const speed=ice?242:481
              fragments.push({x:impact.x+normal.x*.4,y:impact.y+normal.y*.4,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
                radius:3,hostile:false,charged:bullet.charged,color:bullet.color,damage:Math.max(1,bullet.damage*(ice ? .61 : .76)),
                gravity:ice?359:undefined,pierce:ice?0:1,expires:this.tick+(ice?69:45),hitIds:[...bullet.hitIds],payload:bullet.payload})
            }
            this.show('ricochet',impact,{direction:Math.atan2(normal.y,normal.x),form:ice?'pipe':'chime',color:bullet.color})
            this.sounds.push(ice?'ice-hairline':'shot-chime-1')
          }
          continue
        }
        bullet.x = impact.x + normal.x * reflectionClearance
        bullet.y = impact.y + normal.y * reflectionClearance
        if (normal.x) bullet.vx = -bullet.vx
        if (normal.y) bullet.vy = -bullet.vy
        bullet.ricochet = undefined
        if (this.stats.accessory.refrain === 'bank-note') bullet.damage += 2
        this.show('ricochet', impact, { direction: Math.atan2(bullet.vy, bullet.vx), form: 'chime', color: bullet.color })
        this.sounds.push('ricochet')
      } else {
        if (!inside(next, this.bounds)) continue
        bullet.x = next.x
        bullet.y = next.y
      }
      this.bullets[remaining++] = bullet
    }
    this.bullets.length = remaining
    for (const child of fragments) this.bullets.push(child)
    if (this.vortices.length) {
      for (const v of this.vortices) {
        if (!v.durability || !v.contact || v.contact.target.hp<=0) continue
        this.hitWithNote(v.contact.target,v.note)
        v.durability=0
      }
      this.vortices=this.vortices.filter(v=>v.durability>0)
    }
  }

  private pinString(bullet: Bullet, point: Point) {
    const slot = bullet.charged ? 'charge' : 'tap'
    const spec = bullet.needle!.spec
    if (spec !== this.stats[slot].shot.tie) return
    const last = this.strings[slot]
    const span = last ? distance(last.end,point) : 0
    const start = last && last.expires > this.tick && span >= 18 && span <= spec.span && this.clearPath(last.end,point)
      ? last.end : undefined
    this.strings[slot] = {start,end:{x:point.x,y:point.y},expires:this.tick+spec.duration,
      damage:Math.max(1,bullet.damage*.85),touched:new Set(bullet.hitIds)}
    this.show('gear',point,{color:bullet.color,level:1})
  }

  private updateStrings() {
    for (const slot of ['tap','charge'] as const) {
      const wire = this.strings[slot]
      if (!wire) continue
      if (this.tick >= wire.expires) { delete this.strings[slot]; continue }
      if (!wire.start || this.room.kind === 'training') continue
      for (const target of this.targets) {
        if (target.hp <= 0 || wire.touched.has(target.id) ||
            !touchesString(wire.start,wire.end,target.previous,target,target.data.radius+1.5)) continue
        this.damageTarget(target,wire.damage,this.stats[slot].color,slot==='charge')
        if (!wire.rewarded && this.stats.accessory.refrain === 'line-reload') {
          this.restoreAmmo(2)
          wire.rewarded = true
        }
        wire.touched.add(target.id)
      }
    }
  }

  private soundLandscape(cue:LandscapeCue,spacing=0){
    if(this.tick-this.lastLandscapeCue<spacing)return
    this.sounds.push(cue)
    this.lastLandscapeCue=this.tick
  }

  private updateBellows(){
    const d=this.device
    if(d?.kind!=='bellows'||!roadActive(d,this.tick))return
    const lane=roadLane(d)
    for(const t of this.targets){
      if(t.hp<=0||d.touched.has(t.id)||segmentRect(t.previous,t,pad(lane,t.data.radius*.72))===Infinity||!this.clearPath(d,t))continue
      d.touched.add(t.id)
      this.damageTarget(t,4,'#ffc787',false)
    }
  }

  private bodyHit(bullet: Point & { radius: number }, next: Point, pose: BirdPose) {
    // Sweep in sprite-local space, including the player's own travel during this tick.
    const previous = this.previousPlayer, player = this.player
    const sx = Math.cos(pose.facing) < 0 ? -combatSpriteScale : combatSpriteScale
    const from = { x: (bullet.x - previous.x) / sx, y: (bullet.y - previous.y) / combatSpriteScale }
    const to = { x: (next.x - player.x) / sx, y: (next.y - player.y) / combatSpriteScale }
    const padding = bullet.radius / combatSpriteScale
    if (Math.min(from.x, to.x) > 36 + padding || Math.max(from.x, to.x) < -36 - padding ||
        Math.min(from.y, to.y) > 18 + padding || Math.max(from.y, to.y) < -46 - padding) return Infinity
    let hit = Infinity
    for (const [x, y, radius] of hurtDiscs[selectCel(pose)]) {
      hit = Math.min(hit, segmentCircle(from, to, { x, y }, radius + padding))
    }
    if (hit === Infinity) return hit
    // Art can overlap a low ceiling. A shot on the far side must still respect cover.
    return this.clearPath(pointAt(previous, player, hit), pointAt(bullet, next, hit)) ? hit : Infinity
  }

  private receiveHit(bullet: Pick<Bullet, 'vx' | 'vy' | 'color' | 'damage'>,kind?:Danger,foe?:string) {
    const { player } = this
    if (this.parryActive || this.shieldActive) {
      const parry = this.parryActive
      if (parry) {
        this.parryUntil = 0
        this.parryReadyAt = this.tick + defense.parryCooldown
      } else {
        this.shield--
        this.shieldSpent++
      }
      player.invulnerable = this.stats.defenseTicks
      this.show('guard', this.bodyCenter, { color: parry ? '#d5a4ff' : '#a9e6e8' })
      this.sounds.push('guard')
      if (this.stats.accessory.refrain === 'guard-ammo') this.restoreAmmo(3)
      if (this.stats.accessory.refrain === 'guard-counter') {
        const angle = Math.atan2(-bullet.vy,-bullet.vx), origin = this.reachableBodyCenter
        const volley: Shot = { count:3,spread:23,gap:0,speed:490,damage:3,pierce:0,life:43 }
        for (const aim of shotHeadings(angle,volley)) this.spawnBullet(origin,aim,volley,false,false,this.stats.accessory.color)
      }
      return
    }
    if (this.bellSlash || (this.bellEye && this.isAiming && this.chargeLevel === this.maxCharge)) {
      this.cancelInput()
      if (this.bellSlash) this.finishBellSlash()
    }
    player.hp = Math.max(0, player.hp - bullet.damage)
    if(player.hp===0 && kind)this.lastBlow={kind,...(foe?{foe}:{}),tick:this.tick}
    player.invulnerable = this.stats.invulnerableTicks
    this.sounds.push('hurt')
    const center = this.bodyCenter
    this.effects.push({ ...center, color: bullet.color, expires: this.tick + 15 })
    this.show('hurt', center, { direction: Math.atan2(bullet.vy, bullet.vx), color: bullet.color })
    if (this.stats.revenge) this.burst(this.reachableBodyCenter, 81, this.stats.revenge, '#faad97')
    if (this.stats.accessory.refrain === 'frost-coat') {
      const origin = this.reachableBodyCenter
      this.show('element', origin, { color:elementArt.ice.color,element:'ice',radius:105 })
      for (const target of this.targets) if (target.hp > 0 && distance(origin,target) <= 105 && this.clearPath(origin,target)) {
        this.applyElement(target,'ice')
      }
    }
  }

  private affected(target: Target, element: Element) {
    return (target.elements?.[element] ?? 0) > this.tick
  }

  private applyElement(target: Target, element: Element) {
    const active = this.affected(target, element)
    const duration = elementRules[`${element}Duration`]
    target.elements ??= {}
    target.elements[element] = this.tick + duration
    if (active) return
    const { color } = elementArt[element]
    if (element === 'poison') target.poisonAt = this.tick + elementRules.poisonInterval
    if (element === 'fire') this.damageTarget(target, 1, color, false)
    if (element === 'ice' && !target.firePlan) target.attackAt += elementRules.iceDelay
    this.show('element', target, { color, hostile: true, element })
  }

  private hitWithNote(target: Target, bullet: ImpactNote) {
    const interrupts = this.stats.accessory.refrain === 'warning-note' && (target.telegraph ||
      target.move && this.tick < target.move.release || target.call && this.tick < target.call.release)
    if(bullet.charged && target.call?.kind==='cinders'){
      this.finishFieldCall(target)
      this.expose(target,36)
      this.show('ricochet',target,{color:'#f1bd8d',form:'chime'})
    }
    const modifiers = bullet.payload?.elements ?? []
    let damage = bullet.damage
    if (this.stats.accessory.refrain === 'long-carry' && bullet.firedFrom && distance(bullet.firedFrom,target) >= 145) damage += 2
    if (interrupts) damage += 2
    if(this.tick<(target.exposedUntil??0))damage*=1.4
    if (this.stats.accessory.refrain === 'first-hit' && target.hp === target.data.hp) damage += 2
    if (this.stats.accessory.refrain === 'finisher' && target.hp <= target.data.hp * .3) damage *= 1.5
    if (this.stats.accessory.refrain === 'high-note' && target.y - this.bodyCenter.y >= 88) damage += 2
    if (this.stats.accessory.refrain === 'new-target') {
      if (this.previousMark !== undefined && this.previousMark !== target.id) damage += 2
      this.previousMark = target.id
    }
    for (const effect of modifiers) {
      if (effect.kind === 'bonus' && this.affected(target, effect.element)) damage *= 1 + effect.value
    }
    if (bullet.phantom) target.phantomUntil = this.tick + returnBell.markTicks
    const electrified = this.affected(target, 'thunder')
    this.damageTarget(target, damage, bullet.payload?.critical ? '#ffe39e' : bullet.color, bullet.charged, bullet.payload?.critical)
    if (bullet.splash && !bullet.hitIds.length) {
      this.burst(target, bullet.splash.radius, bullet.damage * bullet.splash.scale, bullet.color, target)
    }
    if (target.hp > 0) {
      for (const effect of modifiers) {
        if (target.hp > 0 && effect.kind === 'inflict' && this.roll() < effect.value) this.applyElement(target, effect.element)
      }
    }
    if (electrified || this.affected(target, 'thunder')) {
      const other = this.targets.find(other => other !== target && other.hp > 0 &&
        distance(target, other) <= elementRules.thunderRadius && this.clearPath(target, other))
      if (other) {
        const color = elementArt.thunder.color
        this.damageTarget(other, Math.max(1, damage * .30), color, false)
        this.show('element', target, { color, hostile: true, element: 'thunder', end: { x: other.x, y: other.y } })
      }
    }
    if (target.hp <= 0) {
      for (const effect of modifiers) {
        if (effect.kind === 'rupture' && (!effect.requiresStatus || this.affected(target,effect.element)) && this.roll() < effect.value)
          this.burst(target, elementRules.ruptureRadius, Math.max(1, damage * .4), elementArt[effect.element].color, target, effect.element)
      }
    }
  }

  private clearPath(from: Point, to: Point) {
    return this.walls.every(wall => segmentRect(from, to, wall) >= 1)
  }

  private burst(origin: Point, radius: number, damage: number, color: string, except?: Target, element?: Element) {
    this.show('element', origin, { color, hostile: true, radius, element })
    for (const target of this.targets) {
      if (target === except || target.hp <= 0 || distance(origin, target) > radius || !this.clearPath(origin, target)) continue
      if (this.room.kind === 'training') continue
      this.damageTarget(target, damage, color, false)
      if (element && target.hp > 0) this.applyElement(target, element)
    }
  }
}

function orbitPosition(center: Point, angle: number, radius = 28): Point {
  return { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius }
}

function turnNote(note: { vx: number; vy: number }, curve?: number) {
  if (!curve) return
  const spin = curve * DT
  const cos = Math.cos(spin), sin = Math.sin(spin)
  const vx = note.vx * cos - note.vy * sin
  note.vy = note.vx * sin + note.vy * cos
  note.vx = vx
}

function movingHit(from: Point, to: Point, target: Point, previous: Point, radius: number) {
  const relativeStart = { x: from.x + target.x - previous.x, y: from.y + target.y - previous.y }
  return segmentCircle(relativeStart, to, target, radius)
}
