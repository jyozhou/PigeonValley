import { Battle } from './battle.ts'
import { COMBAT_VIEW, MAX_HP, TICK_MS } from './config.ts'
import { isFinal, roomBenefits, routeChoices, SHOWCASE_CAMPAIGN } from './campaign.ts'
import { flightPages, type FlightPage } from './flight-journal.ts'
import {flightPostcard,type Postcard} from './flight-postcard.ts'
import {PocketMusic} from './pocket-music.ts'
import { gearById, resolveLoadout, roomById, rooms, STARTER_LOADOUT, training, verseCount, type GearSlot, type Loadout, type Room } from './content.ts'
import { expeditionStories } from './expedition-rooms.ts'
import { Gesture, type Command, type Contact } from './input.ts'
import { clamp, distance, inside, segmentRect, type Point, type Rect } from './math.ts'
import { applyOffer, buildOffers, loadoutAttributes, previewOffer, slotLabels } from './loot.ts'
import { cardBenefit, formLabels, MARKET_LAYOUT, TIDE_LAYOUT, type RoomCard } from './room-cards.ts'
import { FieldActivity, nextRoomLayout, ROOM_LAYOUT, seededRoom, travel, type FieldState, type GearDrop, type Nearby, type Potion } from './room-world.ts'
import {crossingById} from './coastal-crossings.ts'
import { bossChapters, habitats, migrationRegion } from './migration-chapters.ts'
import { CheckpointConflict, equipment, gearSlots, MAX_LIFE_BONUS, PURSE_LIMIT, SaveJournal, type FlightRecord, type Offer, type Profile, type Run, type RunBase, type Save } from './save.ts'
import type { EffectSound } from './sound-cues.ts'
import { audioLevels } from './audio-levels.ts'
import { chapterTrips, openChapterJournal, type ChapterTrip } from './chapter-rehearsal.ts'
import { TIDE_COURT_DEPTH, TIDE_COURT_ID, tideCourtCoda, tideCourtHint, tideEchoReach } from './tide-court.ts'
import { trialRoom } from './trial-room.ts'
import { deviceHints } from './habitat-devices.ts'
import { fieldSpeciesFor } from './field-calls.ts'
import {birdName,readBlow} from './field-notes.ts'
import {ObservationBook,fieldPoses,observationRoom,type FieldPose} from './observation-book.ts'
import { marketName, merchantWares } from './merchant.ts'
import { answerEcho, echoParcel, figureInstructions } from './echo-score.ts'
import {flightBars,type FlightBar} from './flight-song.ts'

export type Scene = 'title' | 'training' | 'battle' | 'field' | 'shop' | 'shopPreview' | 'story' | 'reward' | 'equipment' | 'gearDecision' | 'route' | 'paused' | 'restart' | 'ending' | 'settings' | 'practice' | 'flightBook' | 'birdBook' | 'chapterBook' | 'pocketMusic'
export interface Button { bounds: Rect; title: string; detail?: string; primary?: boolean; hold?: () => boolean; icon?: 'loot' | 'pause'; target?: Nearby['kind']; card?: boolean; act: () => void
  ware?:{item:Offer|'medicine'|'crystal';name:string;detail:string;price:number;sold:boolean} }
export interface CombatViewport { screen: Rect; safe: Rect }
interface RoutePreview {
  id: string
  name: string
  detail: string
  risk: 'risky' | 'safe' | 'normal'
  reward: string
  tideApproach?: true
  landmarkLabel?: string
  card?: RoomCard
  map?: { bounds: Rect; platforms: Rect[]; contour?: Rect[]; start: Point; spawns: Room['spawns']; arrival?: number }
  flock?: { foe: string; count: number }[]
}
interface GearTrial {
  loadout: Loadout
  room: Room
  returnLabel: string
  leave: () => void
  seed:number
  openingVerse:number
  wounds:number
}
type Attributes = ReturnType<typeof loadoutAttributes>
interface AttributeView {
  before: Attributes
  after: Attributes | undefined
  effects: readonly { label: string; lost: boolean; added: boolean }[]
}
const button = (title: string, y: number, act: Button['act'], detail?: string, primary = false): Button =>
  ({ bounds: { x: 38, y, w: 284, h: detail ? 62 : 48 }, title, detail, primary, act })
const halfButton = (title: string, y: number, side: 0 | 1, act: Button['act']): Button =>
  ({ bounds: { x: 38 + 146 * side, y, w: 138, h: 48 }, title, act })
const serviceCost = 3
const transitionMs = 150
const inputGuardMs = 120
export const lootStrip = { x: 20, y: 521, w: 320, h: 50 }
export const gearCards = { current: { x: 174, y: 174, w: 166, h: 163 }, incoming: { x: 174, y: 347, w: 166, h: 163 } }
export const gearEffectList = { x: 28, y: 384, w: 130, h: 116 }
export const gearEffectRowHeight = 15
type GearChoice = keyof typeof gearCards
const lootTileWidth = 86
const lootTileStep = lootTileWidth + 6
const lootDragThreshold = 6
const confirmHoldMs = 380

function gearDrops(field: FieldState) { return field.drops.filter(drop => drop.kind === 'gear') }
function runBase({ seed, room, campaign, depth, layout, trail, hp, maxHp, loadout, coins, expedition }: Run): RunBase {
  return { seed, room, campaign, depth, layout, ...(trail ? { trail } : {}), hp, maxHp, loadout, coins, expedition }
}

const propLabel = { chest: '打开宝箱', portal: '启动传送门', shop: '进入商店', echo: '聆听回声' }
const weaponShelf = 2, charmShelf = 3
const stock = [
  { name: '行旅药 · 恢复 2 生命', price: 3 },
  { name: '风晶 · 补 35 能量', price: 2 },
  { name: '稀有装备', price: 4 },
  { name: '行商饰品', price: 3 },
]

export class FixedClock {
  private previous?: number
  private remainder = 0
  reset() { this.previous = undefined; this.remainder = 0 }
  advance(now: number, step: () => void) {
    if (this.previous !== undefined) this.remainder += Math.max(0, Math.min(now - this.previous, TICK_MS * 5))
    this.previous = now
    while (this.remainder + 1e-7 >= TICK_MS) {
      this.remainder -= TICK_MS
      step()
    }
  }
}

export class Game {
  scene: Scene = 'title'
  battle?: Battle
  world?: FieldActivity
  private fieldCoins = 0
  private fieldEnergy = 0
  private roomCoinRemainder = 50
  private gainedResources?: { tick: number; coins: number; energy: number }
  private notification?: { text: string; until: number }
  debug = false
  ending?: FlightRecord
  flightBook?: { pages: FlightPage[]; page: number; seed: number; depth: number; state: 'win'|'loss'|'active'; from: 'paused'|'ending'|'settings';lastBlow?:FlightRecord['lastBlow']; bars:FlightBar[]; playing?:{index:number;until:number};
    record?:FlightRecord;card?:Postcard;cardMessage?:string;exporting?:boolean }
  savePostcard?: (card:Postcard)=>Promise<string>
  pocket=new PocketMusic()
  rewardSelection = 0
  lootScroll = 0
  equipmentSlot: GearSlot = 'tap'
  practiceStatus?: string
  practicePage = 0
  chapterPage = 0
  private chapterTrip?: { chapter: ChapterTrip; journal: SaveJournal; seed:number; loadout:Loadout; leave?:()=>void }
  private practiceVerse=1
  observation?:ObservationBook
  error?: string
  saving = false
  private practiceRoom?: string
  private gearTrial?: GearTrial
  private presentationNow?: number
  private sceneChangedAt?: number
  private sceneAge = transitionMs
  private pausedScene: 'training' | 'battle' | 'field' = 'training'
  private equipmentReturn: 'title' | 'paused' = 'title'
  private settingsReturn: 'title' | 'paused' = 'title'
  private nearbyGear?: GearDrop
  private shopWares: readonly Offer[] = []
  private shopShelf = weaponShelf
  private shopOpenedAt = 0
  private saleAt = -Infinity
  private plannedRoutes?: { run: Run; field: boolean; entries: RoutePreview[] }
  private equipmentAttributes?: { loadout: Readonly<Loadout>; slot: GearSlot; offer?: Offer; view: AttributeView; scroll: number }
  gearChoice?: GearChoice
  private heldButton?: { id: number; button: Button; since: number; finished: boolean }
  private heldLoot?: { id: number; start: Point; scroll: number; moved: boolean; index?: number }
  private heldEffects?: { id: number; y: number; scroll: number }
  private pending?: { label: string; hint: string; act: () => void }
  private pauseAfterSave = false
  private commands: Command[] = []
  private gesture = new Gesture(command => this.commands.push(command), () => this.battle?.firstChargeMs)
  private clock = new FixedClock()
  private viewport: CombatViewport = { screen: COMBAT_VIEW, safe: COMBAT_VIEW }

  constructor(
    private readonly career: SaveJournal,
    private readonly sound: (id: EffectSound) => void = () => {},
    private readonly seed: () => number = () => (Math.random() * 4294967296) >>> 0,
    private readonly diagnostics = false,
    private readonly reloadLatest?: () => void,
  ) {}

  resize(viewport: CombatViewport) {
    this.viewport = viewport
    this.resetInput()
  }

  get hud() {
    const { screen, safe } = this.viewport
    const center = safe.x + safe.w / 2
    const actionY = safe.y + safe.h - 58
    const confirm = { x: screen.x, y: actionY, w: screen.w, h: screen.y + screen.h - actionY }
    const { leftHanded } = this.settings
    const pause = { x: leftHanded ? safe.x + 10 : safe.x + safe.w - 52, y: safe.y + 8, w: 42, h: 38 }
    const loot = { x: leftHanded ? safe.x + 20 : safe.x + safe.w - 75, y: actionY - 49, w: 55, h: 43 }
    return { safe, center, confirm, loot, pause }
  }

  get touchPhase() { return this.gesture.phase }
  get notice() { return this.notification?.text }
  set notice(text: string | undefined) {
    this.notification = text ? { text, until: (this.presentationNow ?? 0) + 1850 } : undefined
  }
  get fieldNotice() {
    const status = this.notification
    return status && (this.presentationNow ?? 0) < status.until ? status.text : undefined
  }
  get checkpointHint() { return this.pending?.hint }
  get battlePaused() {
    return this.scene === 'paused' || this.scene === 'restart' || this.scene === 'equipment' && this.equipmentReturn === 'paused' ||
      this.scene === 'settings' && this.settingsReturn === 'paused' || this.scene === 'flightBook' &&
      (this.flightBook?.from === 'paused' || this.flightBook?.from === 'settings' && this.settingsReturn === 'paused')
  }
  get pressedButton() { return this.heldButton?.button.title }
  get confirmProgress() {
    const held = this.heldButton
    return held?.button.hold && !held.finished ? clamp(((this.presentationNow ?? held.since) - held.since) / confirmHoldMs, 0, 1) : 0
  }
  get journal() { return this.chapterTrip?.journal ?? this.career }
  get run() { return this.journal.data.run }
  get rehearsingChapter() { return this.chapterTrip?.chapter }
  get selectedChapter() { return chapterTrips[this.chapterPage] }

  rehearseChapter(chapter:ChapterTrip,loadout=this.career.data.run?.loadout??STARTER_LOADOUT,seed=this.seed(),leave?:()=>void) {
    if(this.saving || this.error)return
    const journal=openChapterJournal(chapter,seed,loadout,this.career.data.profile)
    this.chapterTrip={chapter,journal,loadout,seed,leave}
    this.chapterPage=chapterTrips.indexOf(chapter)
    this.ending=undefined
    this.resume()
  }

  private closeChapter() {
    const leave=this.chapterTrip?.leave
    this.chapterTrip=undefined
    this.battle=undefined
    this.world=undefined
    this.ending=undefined
    this.open('chapterBook')
    leave?.()
  }
  get inBattle() { return (this.scene === 'training' || this.scene === 'battle' || this.scene === 'field') && !this.error }
  get isGearTrial() { return this.gearTrial !== undefined }
  get trialResultLine() {
    if(!this.gearTrial || !this.battle)return ''
    const {targets,tick}=this.battle
    const defeated=targets.filter(t=>t.hp<=0).length
    return `${(tick*TICK_MS/1000).toFixed(1)} 秒　·　击破 ${defeated}/${this.battle.room.spawns.length}　·　受击 ${this.gearTrial.wounds} 次`
  }
  get trialReturnLabel() { return this.gearTrial?.returnLabel }
  get isBossPractice() { return this.practiceRoom !== undefined }
  get purse() { return this.world ? this.fieldCoins : this.run?.coins ?? 0 }
  get energy() { return this.world ? this.fieldEnergy : undefined }
  private get shopGear() { return this.shopWares[this.shopShelf-weaponShelf] }
  get shopGearPrice() { return this.merchantPrice(stock[this.shopShelf].price) }
  get shopName() { return this.shopWares.length === 2 ? marketName(this.world?.room.region) : '行旅商店' }
  get merchantPose() {
    const now=this.presentationNow ?? 0
    if(now-this.saleAt<2300)return 1
    return !this.settings.reducedMotion && (now-this.shopOpenedAt)%14500>10500 ? 2:0
  }
  get resourceGain() { return this.gainedResources }
  get portalCost() { return Math.max(20, travel.cost - (this.battle?.stats.bargain ?? 0) * 5) }
  get portalLocked() { return this.battle?.result !== 'clear' && (this.run?.expedition?.sealed || this.battle?.room.kind === 'boss') }
  get nearestProp() {
    return this.battle && this.world?.nearby(this.battle.reachableBodyCenter, this.battle.result === 'clear')
  }
  get storyLines() {
    const nest=this.world?.nest
    if(nest){
      const home=this.world?.state.nest==='home'
      return [nest.species.name,nest.species.story,home?'风门下的小巢多了一道呼吸。':'在雏鸟身边原地蓄到一级，再松手。',
        home?'巢边的回礼　'+equipment(nest.species.prize.slot,nest.species.prize.id)!.name:'听到它回应，就带它一起飞回风门。']
    }
    const score=this.world?.score
    if(score){
      const prize=equipment(score.study.prize.slot,score.study.prize.id)!.name
      return [score.study.title,score.study.line,
        score.progress===score.bells.length ? '风带来了回信。' : '清场后，原地蓄到一级松手留下音记。',
        score.progress===score.bells.length ? '谱上的乐器或饰品已放在碑旁。' : '飞到另一边点射，让回声从音记飞向你。',
        score.progress===score.bells.length ? prize : figureInstructions[score.study.figure]]
    }
    if (this.world?.room.id === TIDE_COURT_ID) return this.journal.data.profile.tideEcho ? tideCourtCoda : tideCourtHint
    const crossing=this.world && crossingById.get(this.world.room.id)
    if(crossing)return [crossing.name,crossing.memory,crossing.hint]
    const region = migrationRegion(this.world?.room.region)
    if (region && this.world) {
      const guest = this.world.room.spawns.map(s=>fieldSpeciesFor(s.enemy)).find(Boolean)
      return [habitats[region].title, habitats[region].song, deviceHints[region], guest?.hint ?? this.world.room.hint]
    }
    const story = this.world && expeditionStories[this.world.room.id]
    if (story) return story
    return this.world?.room.id === 'kiln' ? ['断掉的钟声来自星窑。', '守炉人把旧谱刻在炉壁，等一个归巢的人接续。'] :
      ['每年春天，谷中的风钟引候鸟归巢。', '星窑一夜失声，哨塔也认不出迁徙的鸟群。', '阿翎带着羽弦琴下谷，去找下一声钟响。']
  }
  get maxHp() { return this.battle?.maxHp ?? this.run?.maxHp ?? MAX_HP + this.journal.data.profile.lifeBonus }
  get practiceRooms() {
    const { bosses, wins } = this.journal.data.profile
    return rooms.filter(room => room.kind === 'boss' &&
      (this.diagnostics || bosses.includes(room.id) || wins > 0 && (room.id === 'bell' || room.id === 'heart')))
  }
  get practicePageRooms() { return this.practiceRooms.slice(this.practicePage * 3, this.practicePage * 3 + 3) }
  get transition() { return this.settings.reducedMotion ? 0 : Math.max(0, 1 - this.sceneAge / transitionMs) }
  get settings() {
    const { music, muted, reducedMotion, leftHanded } = this.journal.data.profile
    return { music, effects: !muted, muted: muted && !music, reducedMotion, leftHanded }
  }
  private get selectedOffer() {
    if (this.scene === 'gearDecision') return this.nearbyGear?.offer
    if (this.scene === 'shopPreview') return this.shopGear
    return this.run?.phase === 'reward' ? this.run.offers[this.rewardSelection] : undefined
  }
  get rewardPreview() {
    const offer = this.selectedOffer
    return offer ? previewOffer(this.equipmentLoadout, offer) : undefined
  }
  get potionPreview() {
    const index = this.rewardSelection - this.lootOffers.length
    return this.lootPotions[index]
  }
  get equipmentLoadout() { return this.battle?.loadout ?? this.run?.loadout ?? STARTER_LOADOUT }
  get comparesEquipment() { return this.scene === 'reward' && this.equipmentSlot === this.offerTab }
  get attributeView() { return this.attributeState().view }
  get effectScroll() { return this.attributeState().scroll }
  get effectMaxScroll() { return Math.max(0, this.attributeView.effects.length * gearEffectRowHeight - gearEffectList.h) }

  private attributeState() {
    const loadout = this.equipmentLoadout
    const slot = this.equipmentSlot
    const comparing = this.comparesEquipment || this.scene === 'shopPreview' || this.scene === 'gearDecision' && this.gearChoice === 'incoming'
    const offer = comparing ? this.selectedOffer : undefined
    const cached = this.equipmentAttributes
    if (cached && cached.loadout === loadout && cached.slot === slot && cached.offer === offer) return cached
    const before = loadoutAttributes(loadout, slot)
    const after = offer && loadoutAttributes(applyOffer(loadout, offer), slot)
    const effects = before.effects.map(label => ({ label, lost: !!after && !after.effects.includes(label), added: false }))
    if (after) for (const label of after.effects) {
      if (!before.effects.includes(label)) effects.push({ label, lost: false, added: true })
    }
    return this.equipmentAttributes = { loadout, slot, offer, view: { before, after, effects }, scroll: 0 }
  }

  private isEffectList(point: Point) {
    return !this.error && (this.scene === 'equipment' || this.scene === 'reward' || this.scene === 'gearDecision' || this.scene === 'shopPreview') &&
      inside(point, gearEffectList) && this.effectMaxScroll > 0
  }

  scrollEffects(delta: number, point: Point) {
    if (this.saving || !Number.isFinite(delta) || !delta || this.heldEffects || this.heldLoot || this.heldButton || !this.isEffectList(point)) return false
    this.setEffectScroll(this.effectScroll + delta)
    return true
  }

  private setEffectScroll(scroll: number) {
    this.attributeState().scroll = clamp(scroll, 0, this.effectMaxScroll)
  }

  get viewingFieldLoot() { return this.scene === 'reward' && this.run?.phase === 'reward' && !!this.run.field }
  get canTryGear() {
    const offer = this.selectedOffer
    return this.viewingFieldLoot && this.comparesEquipment && !!(this.battle && this.world && offer && offer.slot !== 'pair')
  }
  private get unreadRoomGear() {
    return this.world?.state.drops.filter(drop => drop.kind === 'gear' && !drop.wasEquipped && !drop.viewed).length ?? 0
  }
  get hasUnreadLoot() { return this.scene === 'field' && this.unreadRoomGear > 0 }
  get departureNotice() {
    if (!this.world || !this.battle) return
    const gear = this.unreadRoomGear
    if (gear) return `还有 ${gear} 件装备未查看 · 离开后留在本房`
    const { chestOpen, drops } = this.world.state
    if (this.battle.player.hp < this.battle.maxHp && drops.some(drop => drop.kind === 'heal')) {
      return '还有可用血瓶 · 离开后留在本房'
    }
    if (!chestOpen && this.world.props.some(prop => prop.kind === 'chest')) return '宝箱尚未开启'
    if (drops.some(drop => drop.kind === 'coin' || drop.kind === 'energy')) return '尚有资源留在本房'
  }
  private get lootOffers() { return !this.error && this.scene === 'reward' && this.run?.phase === 'reward' ? this.run.offers : [] }
  private get lootPotions() {
    return !this.error && this.viewingFieldLoot ? this.world?.state.drops.filter(drop => drop.kind === 'heal') ?? [] : []
  }
  get lootCount() { return this.lootOffers.length + this.lootPotions.length }
  get lootMaxScroll() { return Math.max(0, (this.lootCount - 1) * lootTileStep + lootTileWidth - lootStrip.w) }
  get lootTiles() {
    const first = Math.floor(this.lootScroll / lootTileStep)
    const end = Math.ceil((this.lootScroll + lootStrip.w) / lootTileStep)
    const entries = [...this.lootOffers.map(offer => ({ kind: 'gear' as const, offer })), ...this.lootPotions]
    return entries.slice(first, end).map((entry, offset) => {
      const index = first + offset
      const bounds = { ...lootStrip, x: lootStrip.x + index * lootTileStep - this.lootScroll, w: lootTileWidth }
      const drop = this.lootDrop(index)
      return { ...entry, index, bounds, unread: !!drop && !drop.wasEquipped && !drop.viewed,
        selected: index === this.rewardSelection, pressed: !this.heldLoot?.moved && this.heldLoot?.index === index }
    })
  }
  private get offerTab() {
    const slot = this.selectedOffer?.slot
    return slot === 'pair' ? 'tap' : slot
  }
  get routePreview(): readonly RoutePreview[] {
    const run = this.run
    if (!run) return []
    const field = this.world !== undefined
    if (this.plannedRoutes?.run === run && this.plannedRoutes.field === field) return this.plannedRoutes.entries
    const layout = nextRoomLayout(run.layout)
    const possible = routeChoices(field && run.campaign === SHOWCASE_CAMPAIGN ? { ...run, layout } : run)
    const choices = field ? possible.map(option => option.room.id) : run.phase === 'route' ? run.choices : []
    const depth = run.depth + 1
    const entries = choices.map(id => {
      const room = roomById(id)!
      const option = possible.find(choice => choice.room.id === id) ?? roomBenefits({ ...run, room: id, depth })
      const risk = option.kind === 'risk' ? 'risky' as const : option.kind === 'recovery' ? 'safe' as const : 'normal' as const
      const reward = [option.healing ? `清房恢复 ${option.healing}` : '', option.coins ? `羽币 +${option.coins}` : '',
        option.bonusRewards ? '多一件掉落可选' : ''].filter(Boolean).join(' · ')
      const generated = field && run.campaign === SHOWCASE_CAMPAIGN ? seededRoom(room, run.seed, depth, layout) : undefined
      if (!generated?.bounds) return { id, name: room.name, detail: room.hint, risk, reward }
      const { bounds, platforms, contour, attachedPlatforms, start, spawns, form, card } = generated
      const shape = room.kind === 'boss' ? '首领场' : form ? formLabels[form] : bounds.w >= 700 ? '宽厅' : bounds.h >= 790 ? '竖井' : '小室'
      const tidal = id === TIDE_COURT_ID
      const tideApproach = room.region === 'tidal' && room.kind === 'combat'
      const hidden = bossChapters[id]?.hidden
      const clockApproach = id === 'missing-hour' || id === 'orphan-minute'
      const landmarkLabel = hidden ? '可选首领' : tideApproach ? '可赴潮镜庭' : clockApproach ? '可寻黑刻' :
        room.kind === 'boss' ? '章节首领' : generated.secondFlock ? '两队接唱' : generated.echoStudy ? '回声藏谱' : generated.nestFlight ? '送雏归巢' : undefined
      const chest = generated.chestGear && gearById(generated.chestGear.slot, generated.chestGear.id)?.name
      const chestBenefit = chest ? `宝箱含 ${chest}` : ''
      const trophy=generated.guardianGift && gearById(generated.guardianGift.slot,generated.guardianGift.id)
      const cast = new Map<string,number>()
      for(const seat of spawns)cast.set(seat.enemy,(cast.get(seat.enemy) ?? 0)+1)
      return { id, name: room.name, detail: hidden ? (tidal ? '可选首领 · 听潮鸮' : '可选首领 · 黑刻双影') :
          `${card ? room.name + ' · ' : ''}${shape} · ${spawns.length} 敌`,
        risk, reward: hidden ? [chestBenefit, option.healing && `清房回 ${option.healing} 生命`].filter(Boolean).join(' · ') :
          card ? [cardBenefit(card), chestBenefit].filter(Boolean).join(' · ') : [reward,trophy&&'遗音 '+trophy.name].filter(Boolean).join(' · '), card, landmarkLabel,
        ...(tideApproach ? { tideApproach: true as const } : {}),
        flock:Array.from(cast,([foe,count])=>({foe,count})),
        map: { bounds, platforms, contour: contour && attachedPlatforms ? [...contour, ...attachedPlatforms] : contour,
          start,spawns,arrival:generated.secondFlock?.after } }
    })
    this.plannedRoutes = { run, field, entries }
    return entries
  }

  buttons(): Button[] {
    if (this.pending) {
      return [button(this.pending.label, 377, () => this.pending?.act(), undefined, true)]
    }
    if (this.inBattle && (!this.battle?.result || this.scene === 'field')) {
      const { pause, confirm, loot } = this.hud
      const controls: Button[] = [{ title: 'Ⅱ', icon: 'pause', bounds: pause, act: () => this.pause() }]
      if (this.diagnostics) controls.push({ title: '调试', bounds: { x: pause.x, y: pause.y + 42, w: 42, h: 30 },
        act: () => { this.debug = !this.debug } })
      if (this.world) {
        const nearest = this.nearestProp
        if (nearest) {
          let label: string
          if (nearest.kind === 'gear') label = `比较 ${equipment(nearest.offer.slot, nearest.offer.id)!.name}`
          else if (nearest.kind === 'heal') label = this.battle?.player.hp === this.maxHp ? '血瓶 · 生命已满' : '使用血瓶'
          else if (nearest.kind === 'portal' && this.portalLocked) label = '传送门封闭'
          else if (nearest.kind === 'portal' && this.fieldEnergy < this.portalCost && this.battle?.player.hp === 1) label = '门能不足'
          else if(nearest.kind==='echo' && this.world.score) label='阅读回声谱'
          else label = propLabel[nearest.kind]
          const canConfirm = () => this.nearestProp === nearest
          controls.push({ title: label, target: nearest.kind, bounds: confirm, hold: canConfirm,
            act: () => { if (canConfirm()) this.interact() } })
        } else controls.push({ title: '', bounds: confirm, hold: () => false, act: () => {} })
        if (this.scene === 'field') controls.push({ title: '收集物品', icon: 'loot', bounds: loot,
          primary: true, act: () => this.inspectLoot() })
      }
      return controls
    }
    switch (this.scene) {
      case 'title': {
        const primary = this.run
          ? button('继续挑战', 372, () => this.resume())
          : this.journal.data.profile.tutorial
            ? button('开始挑战', 372, () => this.start())
            : button('进入训练房', 372, () => this.train())
        return [{ ...primary, primary: true },
          this.journal.data.profile.tutorial || this.run
            ? button('训练房', 430, () => this.train())
            : button('开始挑战', 430, () => this.start()),
          button('首领训练', 488, () => { this.practiceStatus = undefined; this.practicePage = 0; this.open('practice') }),
          halfButton('角色装备', 546, 0, () => this.showEquipment()),
          halfButton('设置与战绩', 546, 1, () => this.showSettings('title'))]
      }
      case 'training':
        if (this.gearTrial) return [button(this.gearTrial.returnLabel, 359, () => this.finishGearTrial(), undefined, true),
          button('再试一次', 418, () => this.retryGearTrial())]
        return [button(this.run ? '继续挑战' : '开始挑战', 359, () => this.run ? this.resume() : this.start(), undefined, true),
          button('再练一次', 418, () => this.train()), button('返回标题', 477, () => this.open('title'))]
      case 'pocketMusic':{
        const p=this.pocket
        return [halfButton('上一首',369,0,()=>p.step(-1)),halfButton('下一首',369,1,()=>p.step(1)),
          halfButton(p.playing?'停止试听':'试听',428,0,()=>{
            if(this.settings.music)p.playing=!p.playing
            else p.message='可在设置中开启音乐。'
          }),halfButton(p.picks.has(p.current)?'取消留选':'留选这首',428,1,()=>p.mark()),
          button(p.picksOnly?'浏览全部曲目':'查看留选曲目',489,()=>p.filter()),
          button(p.from==='paused'?'返回暂停':'返回设置',551,()=>{p.playing=false;this.open(p.from)})]
      }
      case 'paused': {
        const score={title:'本房曲目',bounds:{x:239,y:245,w:77,h:33},act:()=>this.showPocket('paused')}
        const settings = button('设置', 508, () => this.showSettings('paused'))
        if (this.gearTrial) return [button('继续试奏', 334, () => this.open('training'), undefined, true),
          button('重开试奏', 393, () => this.retryGearTrial()),
          halfButton('角色装备', 452, 0, () => this.showEquipment()),
          halfButton('结束试奏', 452, 1, () => this.finishGearTrial()), settings,score]
        if(this.chapterTrip)return [button('继续排演',334,()=>this.open(this.pausedScene),undefined,true),
          button('回到本房检查点',393,()=>this.resume()),
          halfButton('角色装备',452,0,()=>this.showEquipment()),halfButton('结束排演',452,1,()=>this.closeChapter()),
          button('本章航路',508,()=>this.showFlightBook('paused')),score]
        const bottom = this.run && !this.practiceRoom && this.pausedScene !== 'training' ? [
          { ...settings, bounds: { ...settings.bounds, w: 173 } },
          { title: '开新局', bounds: { x: 219, y: 508, w: 103, h: 48 }, act: () => this.open('restart') },
          { title: '本局航路', bounds: { x: 38, y: 567, w: 284, h: 39 }, act: () => this.showFlightBook('paused') },
        ] : [settings]
        return [button('继续', 334, () => this.open(this.pausedScene), undefined, true),
          button(this.pausedScene === 'training' ? '重开训练房' : this.pausedScene === 'field' ? '回到检查点' : '重进当前房间', 393,
            () => this.practiceRoom ? this.trainBoss(this.practiceRoom) : this.pausedScene === 'training' ? this.train() : this.resume()),
          halfButton('角色装备', 452, 0, () => this.showEquipment()),
          halfButton(this.practiceRoom ? '返回首领训练' : '返回标题', 452, 1, () => this.open(this.practiceRoom ? 'practice' : 'title')), ...bottom,score]
      }
      case 'restart':
        return [{ ...halfButton('保留本局', 422, 0, () => this.open('paused')), primary: true },
          halfButton('确认开新局', 422, 1, () => this.restartRun())]
      case 'equipment':
      case 'reward':
        return this.equipmentButtons()
      case 'gearDecision':
        return (['current', 'incoming'] as const).map(choice => ({
          title: choice === 'current' ? '保留当前装备' : '替换装备', bounds: gearCards[choice], card: true,
          act: () => this.chooseNearbyGear(choice),
        }))
      case 'route': {
        const run = this.run
        if (!run || !this.world && run.phase !== 'route') return []
        const choices=this.routePreview
        const actions = choices.map((route,index) => {
          const pick=button(route.name,430+index*74,()=>this.enter(route.id),route.reward || route.detail)
          if(route.map)pick.bounds={x:23,y:(choices.length===1?215:153)+index*179,w:314,h:162}
          return pick
        })
        if (this.world) actions.push(button('返回房间', 575, () => this.returnToRoom()))
        else if (run.phase === 'route' && this.canRest(run)) actions.push(button('歇脚回血 · ' + this.shopPrice + ' 羽币', 575, () => this.rest()))
        return actions
      }
      case 'shop':
        return [...stock.slice(0,this.shopWares.length === 2 ? 4 : 3).map(({ name, price }, index) => {
          const cost = this.merchantPrice(price)
          const sold = !!((this.world?.state.purchases ?? 0) & 1 << index)
          if (index >= weaponShelf) {
            const offer = this.shopWares[index-weaponShelf]
            const label = offer ? `${slotLabels[offer.slot]} · ${equipment(offer.slot, offer.id)!.name}` : name
            const shelf=button(sold ? '已售 · ' + label : offer ? `${label}  ${cost}枚` : '暂无 · ' + label, 276 + index * 55,
              () => this.previewShopGear(index), undefined, !!offer && !sold && this.purse >= cost)
            if(offer){
              const definition=equipment(offer.slot,offer.id)!
              shelf.ware={item:offer,name:definition.name,detail:slotLabels[offer.slot]+' · 点开比较',price:cost,sold}
            }
            return shelf
          }
          const full = index === 0 && this.battle?.player.hp === this.maxHp || index === 1 && this.fieldEnergy === travel.maxEnergy
          const shelf=button(sold ? '已售 · ' + name : `${name}  ${cost}枚`, 276 + index * 55,
            () => this.buy(index), undefined, !sold && !full && this.purse >= cost)
          shelf.ware={item:index===0?'medicine':'crystal',name:index===0?'行旅药':'风晶',
            detail:index===0?'恢复 2 生命':'补充 35 门能',price:cost,sold}
          return shelf
        }), button('返回房间', 509, () => this.returnToRoom())]
      case 'shopPreview': {
        const price = this.shopGearPrice
        return [halfButton('返回商店', 568, 0, () => this.open('shop')),
          { ...halfButton(`购买 · ${price} 羽币`, 568, 1, () => this.buy(this.shopShelf)), primary: this.purse >= price }]
      }
      case 'story':
        return [button('合上记事', 444, () => this.returnToRoom(), undefined, true)]
      case 'ending': {
        const { ending } = this
        if (!ending) return [button('返回标题', 548, () => this.open('title'))]
        const trip=this.chapterTrip
        if(trip)return [button('翻开航路手记',407,()=>this.showFlightBook('ending')),
          button('同种子再走本章',492,()=>this.rehearseChapter(trip.chapter,trip.loadout,trip.seed,trip.leave),undefined,true),
          button(trip.leave?'返回试奏室':'返回分章排演',548,()=>this.closeChapter())]
        const replay = ending.campaign === SHOWCASE_CAMPAIGN && ending.layout === ROOM_LAYOUT ? '重玩此种子' : '用此种子开局'
        const loss=ending.result==='loss'
        return [{title:'翻开航路手记',bounds:{x:loss?38:52,y:414,w:loss?138:256,h:36},act:()=>this.showFlightBook('ending')},
          ...(loss?[{title:'重练失利房间',bounds:{x:184,y:414,w:138,h:36},act:()=>this.rehearseLoss(ending)}]:[]),
          button('再次挑战', 492, () => this.start(ending.challenge), undefined, true),
          halfButton(replay, 548, 0, () => this.start(ending.challenge, ending.seed)),
          halfButton('返回标题', 548, 1, () => this.open('title'))]
      }
      case 'settings': {
        const { music, effects, reducedMotion, leftHanded } = this.settings
        const { musicLevel, effectsLevel } = this.journal.data.profile
        const on = (active: boolean) => active ? '开启' : '关闭'
        return [
          halfButton('音乐 · ' + on(music), 320, 0, () => this.toggle('music')),
          halfButton('音量 · ' + audioLevels[musicLevel].name, 320, 1, () => this.cycleLevel('musicLevel')),
          halfButton('音效 · ' + on(effects), 374, 0, () => this.toggle('muted')),
          halfButton('音量 · ' + audioLevels[effectsLevel].name, 374, 1, () => this.cycleLevel('effectsLevel')),
          button('减弱动效 · ' + on(reducedMotion), 428, () => this.toggle('reducedMotion')),
          button(leftHanded ? '左手布局' : '右手布局', 482, () => this.toggle('leftHanded')),
          button(this.settingsReturn === 'paused' ? '返回暂停' : '返回标题', 536, () => this.open(this.settingsReturn)),
          ...(this.journal.data.profile.lastFlight ? [{title:'上次航路',bounds:{x:38,y:590,w:284,h:34},act:()=>this.showFlightBook('settings')}] : []),
          {title:'归音曲匣',bounds:{x:234,y:247,w:81,h:36},act:()=>this.showPocket('settings')},
        ]
      }
      case 'flightBook': {
        const book = this.flightBook
        if (!book) return []
        if(book.card){
          const back=()=>{book.card=undefined;book.cardMessage=undefined}
          if(!this.savePostcard)return [button('收回明信片',565,back)]
          return [halfButton('收回明信片',565,0,back),halfButton(book.exporting?'正在生成':'保存明信片',565,1,()=>this.exportCard())]
        }
        const back=book.from === 'paused' ? '返回暂停' : book.from === 'ending' ? '返回结算' : '返回战绩'
        const recent=this.journal.data.profile.lastFlight
        const revisit=book.from==='settings' && this.settingsReturn==='title' && book.state==='loss' && book.page===book.pages.length-1 && recent?.result==='loss'
        const controls = revisit ? [halfButton(back,565,0,()=>this.open(book.from)),
          halfButton('重练失利房间',565,1,()=>this.rehearseLoss(recent))] : [button(back,565,()=>this.open(book.from))]
        if (book.page > 0) controls.push(halfButton('上一章',505,0,()=>{book.playing=undefined;book.page--}))
        if (book.page+1 < book.pages.length) controls.push(halfButton('下一章',505,1,()=>{book.playing=undefined;book.page++}))
        else if(book.record)controls.push(halfButton('航路明信片',505,1,()=>{
          book.playing=undefined
          book.card=flightPostcard(book.record!,book.from==='ending'?this.rehearsingChapter?.title:undefined)
        }))
        if(book.bars.length) controls.push({title:book.playing?'停止演奏':'演奏航线',bounds:{x:221,y:123,w:98,h:35},
          act:()=>{if(book.playing)book.playing=undefined;else this.playFlightBar(0,this.presentationNow??0)}})
        return controls
      }
      case 'practice': {
        const { feathers, lifeBonus, wins } = this.journal.data.profile
        const actions:Button[] = this.practicePageRooms.map((room, index) => ({
          title:room.id === TIDE_COURT_ID ? '听潮鸮' : room.name, detail:room.hint,
          bounds:{x:38,y:182+index*61,w:284,h:54},act:()=>this.trainBoss(room.id)
        }))
        const pages = Math.ceil(this.practiceRooms.length / 3)
        if (pages > 1) {
          actions.push(halfButton('上一页', 370, 0, () => { this.practicePage = (this.practicePage + pages - 1) % pages }),
            halfButton('下一页', 370, 1, () => { this.practicePage = (this.practicePage + 1) % pages }))
        }
        if (this.practiceRooms.length) {
          const last=Math.max(...this.practicePageRooms.map(verseCount))
          const verse=Math.min(this.practiceVerse,last)
          const label=['初奏','变奏','最终乐章'][verse-1]
          const choice=button('起练乐段 · '+label,430,()=>{
            this.practiceVerse=verse%last+1
          })
          actions.push(choice)
        }
        if (lifeBonus < MAX_LIFE_BONUS && feathers >= this.lifeCost)
          actions.push(halfButton(`生命 +1 · ${this.lifeCost} 回声`,493,0,()=>this.upgradeLife()))
        if (wins && !this.run) actions.push(halfButton('单生命挑战',493,1,()=>this.start(true)))
        const nav=(title:string,x:number,act:Button['act'])=>({title,bounds:{x,y:551,w:94,h:48},act})
        return [...actions,nav('返回标题',33,()=>this.open('title')),nav('分章排演',133,()=>this.open('chapterBook')),
          nav('谷中鸟谱',233,()=>this.watchBirds())]
      }
      case 'chapterBook':
        return [halfButton('上一章',420,0,()=>{this.chapterPage=(this.chapterPage+chapterTrips.length-1)%chapterTrips.length}),
          halfButton('下一章',420,1,()=>{this.chapterPage=(this.chapterPage+1)%chapterTrips.length}),
          button('从本章启程',484,()=>this.rehearseChapter(this.selectedChapter),undefined,true),
          button('返回训练册',548,()=>this.open('practice'))]
      case 'birdBook': {
        const book=this.observation
        if(!book)return []
        const here=book.page.birds
        return [
          {title:'上一地',bounds:{x:28,y:50,w:54,h:38},act:()=>book.turn(-1)},
          {title:'下一地',bounds:{x:278,y:50,w:54,h:38},act:()=>book.turn(1)},
          ...here.map((b,i)=>({title:birdName(b.foe),card:true,bounds:book.tile(i),act:()=>book.select(i)})),
          ...fieldPoses.map((title,i)=>({title,primary:book.pose===i,bounds:{x:40+i*95,y:358,w:90,h:32},act:()=>{book.pose=i as FieldPose}})),
          halfButton('返回训练册',555,0,()=>this.open('practice')),
          {...halfButton('去栖地试练',555,1,()=>{
            const bird=book.bird
            const previous=this.battle,world=this.world
            this.audition(observationRoom(bird),this.run?.loadout??STARTER_LOADOUT,'返回鸟谱',()=>{
              this.battle=previous;this.world=world;this.open('birdBook')
            },bird.seed^bird.depth)
          }),primary:true},
        ]
      }
      default:
        return []
    }
  }

  private equipmentButtons(): Button[] {
    const loadout = this.equipmentLoadout
    const actions: Button[] = [
      { title: '返回', bounds: { x: 272, y: 22, w: 66, h: 40 }, act: () => this.closeEquipment() },
      ...gearSlots.map((slot, index) => ({
        title: slotLabels[slot], detail: gearById(slot, loadout[slot])!.name,
        bounds: { x: 20 + index * 108, y: 119, w: 104, h: 45 }, primary: this.equipmentSlot === slot,
        act: () => this.selectEquipmentSlot(slot),
      })),
    ]
    if (this.scene === 'equipment') return actions
    const run = this.run
    if (run?.phase !== 'reward') return actions
    const offer = this.selectedOffer
    if (offer) actions.push({
      title: this.comparesEquipment ? '装备 ' + equipment(offer.slot, offer.id)!.name : '查看待替换装备',
      bounds: { x: 20, y: 585, w: 158, h: 42 }, primary: true,
      act: () => {
        if (this.selectedOffer !== offer) return
        if (this.comparesEquipment) this.reward(true)
        else this.selectOffer(this.rewardSelection)
      },
    })
    if (this.canTryGear) actions.push({ title: '试奏这件', bounds: { x: 182, y: 585, w: 158, h: 42 },
      act: () => { if (this.selectedOffer === offer) this.startGearTrial() } })
    const potion = this.potionPreview
    if (potion && this.battle!.player.hp < this.battle!.maxHp) actions.push({
      title: '使用血瓶', bounds: { x: 20, y: 585, w: 158, h: 42 }, primary: true,
      act: () => { if (this.potionPreview === potion) this.usePotion(potion) },
    })
    if (!run.field) {
      actions.push({ title: '保留当前装备', bounds: { x: 182, y: 585, w: 158, h: 42 }, act: () => this.reward(false) })
      if (this.canTune(run)) actions.push({
        title: '重整掉落 · ' + this.shopPrice + ' 羽币', bounds: { x: 130, y: 22, w: 135, h: 40 }, act: () => this.tune(),
      })
    }
    return actions
  }

  private lootIndexAt(point: Point) {
    if (inside(point, lootStrip)) return this.lootTiles.find(tile => inside(point, tile.bounds))?.index
  }

  private lootDrop(index: number) {
    const run = this.run
    if (run?.phase !== 'reward') return
    const id = run.lootIds?.[index]
    if (!id) return
    const drop = this.world?.state.drops.find(item => item.id === id)
    if (drop?.kind === 'gear') return drop
  }

  private selectEquipmentSlot(slot: GearSlot) {
    const run = this.run
    if (this.scene === 'reward' && run?.phase === 'reward' && slot !== this.offerTab) {
      const candidate = run.offers.findIndex(offer => offer.slot === slot)
      if (candidate >= 0) return this.selectOffer(candidate)
      if (this.potionPreview) this.rewardSelection = -1
    }
    this.equipmentSlot = slot
  }

  private selectOffer(index: number, read = true) {
    this.rewardSelection = index
    const start = index * lootTileStep
    const reveal = start + lootTileWidth - lootStrip.w
    this.lootScroll = clamp(Math.max(reveal, Math.min(start, this.lootScroll)), 0, this.lootMaxScroll)
    if (this.offerTab) this.equipmentSlot = this.offerTab
    const drop = read && this.lootDrop(index)
    if (drop) this.world?.markGearViewed(drop)
  }

  private chooseNearbyGear(choice: GearChoice) {
    const drop = this.nearbyGear
    if (this.scene !== 'gearDecision' || !drop) return
    if (this.gearChoice !== choice) {
      this.gearChoice = choice
      if (choice === 'incoming' && this.world) this.nearbyGear = this.world.markGearViewed(drop)
      return
    }
    if (choice === 'incoming') this.swapGear(drop)
    this.open('battle')
  }

  private startGearTrial() {
    const { battle, world, rewardPreview } = this
    if (!this.canTryGear || !battle || !world || !rewardPreview) return
    const slot = this.equipmentSlot, selection = this.rewardSelection, scroll = this.lootScroll, effects = this.effectScroll
    this.audition(trialRoom, rewardPreview.replacement, '返回装备对比', () => {
      this.battle = battle
      this.world = world
      this.open('reward')
      this.equipmentSlot = slot
      this.rewardSelection = selection
      this.lootScroll = scroll
      this.setEffectScroll(effects)
    })
  }

  audition(room: Room, loadout: Loadout, returnLabel: string, leave: () => void, seed=0,openingVerse=1) {
    this.gearTrial = { room, loadout, returnLabel, leave,seed,openingVerse,wounds:0 }
    this.retryGearTrial()
  }

  private retryGearTrial() {
    if (!this.gearTrial) return
    this.world = undefined
    this.gearTrial.wounds=0
    this.battle = new Battle(this.gearTrial.room, this.gearTrial.loadout,undefined,MAX_HP,this.gearTrial.seed,this.gearTrial.openingVerse)
    this.open('training')
  }

  private finishGearTrial() {
    const trial = this.gearTrial
    if (!trial) return
    this.gearTrial = undefined
    trial.leave()
  }

  private showEquipment() {
    const scene = this.scene
    if (scene !== 'title' && scene !== 'paused') return
    this.equipmentReturn = scene
    this.open('equipment')
  }

  private showSettings(from: 'title' | 'paused') {
    this.settingsReturn = from
    this.open('settings')
  }

  private closeEquipment() {
    if (this.scene === 'equipment') this.open(this.equipmentReturn)
    else if (this.run?.phase === 'reward' && this.run.field) this.rememberField(() => this.open('field'))
    else this.open('title')
  }

  frame(now: number) {
    if (this.presentationNow !== undefined) {
      this.sceneAge = Math.min(transitionMs, this.sceneAge + Math.max(0, now - this.presentationNow))
    }
    this.presentationNow = now
    if(this.flightBook?.playing && now>=this.flightBook.playing.until)this.playFlightBar(this.flightBook.playing.index+1,now)
    if (this.saving) return
    this.advanceConfirm(now)
    if (this.saving || !this.inBattle || !this.battle || this.battle.result && this.scene !== 'field') return
    this.gesture.advance(now)
    this.clock.advance(now, () => this.step())
  }

  /** This is also the input boundary for deterministic simulation tests. */
  step() {
    if (this.saving || !this.inBattle || !this.battle || this.battle.result && this.scene !== 'field') return
    const commands = this.commands
    this.commands = []
    const field = this.scene === 'field'
    this.battle.step(commands, field)
    if (this.gearTrial && this.battle.visuals.some(e=>e.tick===this.battle!.tick && e.kind==='hurt'))
      this.gearTrial.wounds++
    if (this.battle.sounds.length && !this.journal.data.profile.muted) {
      for (const id of new Set(this.battle.sounds)) this.sound(id)
    }
    if (this.world) {
      for (const target of this.battle.targets) this.world.addDefeat(target, this.battle.room.spawns.length)
      this.collectResources(false)
      if(this.world.nest && this.battle.player.hp>0){
        const first=this.battle.firstChargeMs
        const calling=commands.some(c=>c.kind==='release' && c.angle===undefined && c.heldMs>=first)
        const changed=this.world.advanceNest(this.battle.reachableBodyCenter,calling)
        if(changed){
          this.notice=changed==='home'?'雏鸟归巢 · 风门旁有回礼':this.world.nest.species.name+'跟上来了'
          this.playEffect(changed==='home'?'nest-home':this.world.nest.species.call)
          if(field){this.rememberField();return}
        }
      }
    }
    if (field) {
      if(this.world?.score)this.playFieldScore(commands)
      else this.tryTideEcho(commands)
      return
    }
    if (this.battle.result) {
      this.resetInput()
      if (this.gearTrial) return
      if (this.practiceRoom) {
        this.practiceStatus = this.battle.result === 'clear' ? '已击败首领' :
          this.battle.lastBlow ? readBlow(this.battle.lastBlow).tip : '再练一次，留意首领收招'
        this.open('practice')
      } else if (this.scene === 'training') {
        this.save({ ...this.journal.data, profile: { ...this.journal.data.profile, tutorial: true } })
      } else {
        this.finishRoom(this.battle)
      }
    }
  }

  private playEffect(id: EffectSound) {
    if (!this.journal.data.profile.muted) this.sound(id)
  }

  private playFieldScore(commands:readonly Command[]) {
    const world=this.world, battle=this.battle
    const score=world?.score
    if(!score || !world || !battle || score.progress===score.bells.length)return
    for(const command of commands){
      if(command.kind==='release' && command.angle===undefined && command.heldMs>=battle.firstChargeMs){
        score.mark={...battle.reachableBodyCenter}
        this.playEffect('warn-reply')
      } else if(command.kind==='tap' && battle.visuals.some(v=>v.tick===battle.tick && v.kind==='fire' && !v.hostile && !v.charged)){
        const result=answerEcho(score,battle.reachableBodyCenter,battle.tick,battle.walls)
        if(result==='answered')this.playEffect('charge-step-3')
        if(result==='complete'){
          const stand=world.props.find(p=>p.kind==='echo')!
          world.drop({...stand,id:echoParcel,kind:'gear',offer:score.study.prize})
          this.rememberField(()=>{
            this.notice='回声谱已合奏 · 礼物在碑旁'
            this.playEffect('tide-echo')
          })
        }
        return
      }
    }
  }

  private tryTideEcho(commands: readonly Command[]) {
    const { world, battle } = this
    const { profile } = this.journal.data
    if (profile.tideEcho || world?.room.id !== TIDE_COURT_ID || !battle ||
        !commands.some(command => command.kind === 'release' && command.angle === undefined && command.heldMs >= battle.firstChargeMs)) return
    const echo = world.props.find(prop => prop.kind === 'echo')
    const origin = battle.reachableBodyCenter
    if (!echo || distance(origin, echo) > tideEchoReach ||
        battle.walls.some(wall => segmentRect(origin, echo, wall) !== Infinity)) return
    this.save({ ...this.journal.data, profile: { ...profile, tideEcho: true } }, () => {
      this.open('story')
      this.playEffect('tide-echo')
    })
  }

  contact(event: Contact) {
    if (this.saving) return
    if (this.heldEffects) {
      const touch = this.heldEffects
      if (event.id !== touch.id || event.kind === 'down') return
      if (event.kind !== 'cancel') this.setEffectScroll(touch.scroll + touch.y - event.point.y)
      if (event.kind === 'up' || event.kind === 'cancel') this.heldEffects = undefined
      return
    }
    if (this.heldLoot) {
      this.contactLoot(event, this.heldLoot)
      return
    }
    if (event.kind === 'down') {
      const sinceChange = event.ms - (this.sceneChangedAt ?? -Infinity)
      if (sinceChange >= 0 && sinceChange < inputGuardMs) return
      if (!this.heldButton && this.isEffectList(event.point)) {
        this.heldEffects = { id: event.id, y: event.point.y, scroll: this.effectScroll }
        return
      }
      if (!this.heldButton && this.lootCount && inside(event.point, lootStrip)) {
        this.heldLoot = { id: event.id, start: event.point, scroll: this.lootScroll, moved: false, index: this.lootIndexAt(event.point) }
        return
      }
      const hit = this.buttons().find(button => inside(event.point, button.bounds))
      if (hit && !this.heldButton && this.gesture.phase === 'idle') {
        const finished = hit.hold ? !hit.hold() : false
        this.heldButton = { id: event.id, button: hit, since: event.ms, finished }
        if (hit.hold && !finished) this.commands.push({ kind: 'brace' })
        return
      }
      if (this.heldButton || hit || !inside(event.point, this.viewport.screen)) return
    }
    if (this.heldButton?.id === event.id) {
      const held = this.heldButton
      const within = inside(event.point, held.button.bounds)
      if (held.button.hold && !within && !held.finished) {
        held.finished = true
        this.commands.push({ kind: 'cancel' })
      }
      if (event.kind === 'up' || event.kind === 'cancel') {
        const button = held.button
        if (event.kind === 'up' && within && button.hold) this.advanceConfirm(event.ms)
        if (this.saving) return
        if (button.hold && this.inBattle) this.commands.push({ kind: 'cancel' })
        this.heldButton = undefined
        if (event.kind === 'up' && within && !button.hold) {
          const previous = this.scene
          button.act()
          if (previous !== this.scene) this.sceneChangedAt = event.ms
        }
      }
      return
    }
    if (this.heldButton) return
    if (this.inBattle && (!this.battle?.result || this.scene === 'field')) this.gesture.contact(event)
  }

  private advanceConfirm(now: number) {
    const held = this.heldButton
    if (!held?.button.hold || held.finished) return
    if (!held.button.hold()) {
      held.finished = true
      this.commands.push({ kind: 'cancel' })
      return
    }
    if (now - held.since < confirmHoldMs) return
    held.finished = true
    const previous = this.scene
    held.button.act()
    if (previous !== this.scene) this.sceneChangedAt = now
  }

  private contactLoot(event: Contact, touch: NonNullable<Game['heldLoot']>) {
    if (event.id !== touch.id || event.kind === 'down') return
    if (event.kind === 'cancel') {
      this.heldLoot = undefined
      return
    }
    const dx = event.point.x - touch.start.x
    const dy = event.point.y - touch.start.y
    touch.moved ||= Math.max(Math.abs(dx), Math.abs(dy)) >= lootDragThreshold
    if (touch.moved) this.lootScroll = clamp(touch.scroll - dx, 0, this.lootMaxScroll)
    if (event.kind === 'up') {
      this.heldLoot = undefined
      if (!touch.moved && touch.index !== undefined && this.lootIndexAt(event.point) === touch.index) this.selectOffer(touch.index)
    }
  }

  hide() {
    this.pocket.playing=false
    if(this.flightBook)this.flightBook.playing=undefined
    if (this.saving) this.pauseAfterSave = true
    else if (this.inBattle && (!this.battle?.result || this.scene === 'field')) this.pause()
    this.presentationNow = undefined
    this.sceneChangedAt = undefined
    this.resetInput()
  }

  train() {
    this.practiceRoom = undefined
    this.gearTrial = undefined
    this.world = undefined
    this.battle = new Battle(seededRoom(training, 0, 0), STARTER_LOADOUT)
    this.open('training')
  }

  watchBirds(){
    if(this.scene!=='title' && this.scene!=='practice')return
    this.observation=new ObservationBook(this.journal.data.profile.bosses)
    this.open('birdBook')
  }

  start(challenge = false, replaySeed?: number) {
    if (this.saving || this.error || this.run || challenge && !this.journal.data.profile.wins) return
    this.startRun(challenge, replaySeed)
  }

  private showFlightBook(from: 'ending'|'paused'|'settings') {
    const source = from === 'paused' ? this.run : from === 'ending' ? this.ending : this.journal.data.profile.lastFlight
    if (!source) return
    const trail = 'room' in source ? source.trail ?? [source.room] : source.trail
    const pages = flightPages(source,trail)
    if (!pages.length) return
    const clearedLast='result' in source ? source.result==='win' : source.phase!=='battle' || this.battle?.result==='clear'
    this.flightBook = {pages,page:pages.length-1,seed:source.seed,depth:source.depth,state:'result' in source ? source.result : 'active',from,
      bars:flightBars(trail,source.depth,clearedLast),record:'result' in source?source:undefined,
      ...('lastBlow' in source && source.lastBlow ? {lastBlow:source.lastBlow}:{})}
    this.open('flightBook')
  }

  private showPocket(from:'paused'|'settings'){
    this.pocket.open(from)
    this.open('pocketMusic')
  }

  private playFlightBar(index:number,now:number) {
    const book=this.flightBook
    if(!book)return
    const bar=book.bars[index]
    if(!bar){book.playing=undefined;return}
    book.playing={index,until:now+bar.ms}
    book.page=book.pages.findIndex(page=>page.entries.some(entry=>entry.depth===bar.depth))
    if(this.journal.data.profile.music)this.sound(bar.cue)
  }

  private async exportCard(){
    const book=this.flightBook,card=book?.card
    if(!book || !card || book.exporting || !this.savePostcard)return
    book.exporting=true
    try{
      const message=await this.savePostcard(card)
      if(book.card===card)book.cardMessage=message
    }catch{if(book.card===card)book.cardMessage='图片未保存，可以再试一次。'}
    finally{book.exporting=false}
  }

  private rehearseLoss(record:FlightRecord) {
    if(record.result!=='loss' || (this.scene!=='ending' && this.scene!=='flightBook'))return
    const previous=this.scene, book=this.flightBook, battle=this.battle, world=this.world
    const template=roomById(record.trail[record.trail.length-1])
    if(!template)return
    const room=previous==='ending' && battle?.room.id===template.id ? battle.room :
      record.layout ? seededRoom(template,record.seed,record.depth,record.layout) : template
    this.audition(room,record.loadout,previous==='ending'?'返回结算':'返回航路手记',()=>{
      this.battle=battle
      this.world=world
      this.flightBook=book
      this.open(previous)
    },record.seed ^ record.depth)
  }

  private restartRun() {
    if (this.saving || this.error || this.scene !== 'restart' || !this.run) return
    this.startRun(this.run.maxHp === 1)
  }

  private startRun(challenge: boolean, replaySeed?: number) {
    const maxHp = challenge ? 1 : MAX_HP + this.journal.data.profile.lifeBonus
    const run: Run = { room: 'gate', campaign: SHOWCASE_CAMPAIGN, depth: 0, layout: ROOM_LAYOUT,
      seed: (replaySeed ?? this.seed()) >>> 0,
      hp: maxHp, maxHp, loadout: { ...STARTER_LOADOUT }, coins: 0, phase: 'battle', expedition: { energy: travel.maxEnergy, sealed: false } }
    this.save({ ...this.journal.data, run }, () => this.resume())
  }

  resume() {
    const run = this.run
    if (!run || this.saving || this.error) return
    this.practiceRoom = undefined
    this.gearTrial = undefined
    this.notice = undefined
    this.battle = undefined
    this.world = undefined
    this.roomCoinRemainder = 50
    this.gainedResources = undefined
    const snapshot = run.phase === 'field' || run.phase === 'reward' ? run.field : undefined
    if (run.expedition && (run.phase === 'battle' || snapshot)) {
      const room = seededRoom(roomById(run.room)!, run.seed, run.depth, run.layout ?? 1)
      this.world = new FieldActivity(room, run.seed, run.depth, isFinal(run),
        buildOffers(run, room, roomBenefits(run).bonusRewards), snapshot)
      this.fieldCoins = run.coins
      this.fieldEnergy = run.expedition.energy
      this.battle = new Battle(room, run.loadout, run.hp, run.maxHp, run.seed ^ run.depth)
      if (snapshot) this.battle.openClearedField()
    } else if (run.phase === 'battle') {
      this.battle = new Battle(roomById(run.room)!, run.loadout, run.hp, run.maxHp, run.seed ^ run.depth)
    }
    const openedChest = snapshot && this.world?.openChest()
    if (openedChest) this.collectResources(true)
    this.open(run.phase)
    if (run.phase === 'reward' && run.field && (openedChest || gearDrops(run.field).length !== run.offers.length)) {
      this.inspectLoot(run.lootIds?.[0])
    } else if (openedChest) this.rememberField()
  }

  reward(equip: boolean) {
    const run = this.run
    if (this.error || this.scene !== 'reward' || run?.phase !== 'reward') return
    if (run.field) {
      if (equip) this.swapFieldGear(run)
      else this.closeEquipment()
      return
    }
    const offer = run.offers[this.rewardSelection]
    const loadout = equip && offer ? applyOffer(run.loadout, offer) : run.loadout
    this.save({ ...this.journal.data, run: { ...runBase(run), loadout, phase: 'route', choices: run.choices, rested: false } },
      () => this.open('route'))
  }

  private swapFieldGear(run: Extract<Run, { phase: 'reward' }>) {
    if (!this.world || !this.comparesEquipment) return
    const id = run.lootIds?.[this.rewardSelection]
    const drop = gearDrops(this.world.state).find(item => item.id === id)
    if (drop) this.swapGear(drop)
  }

  private swapGear(drop: GearDrop) {
    const { world, battle, run } = this
    if (!world || !battle || !run || drop.offer.slot === 'pair' || !world.state.drops.includes(drop)) return
    const { slot } = drop.offer
    const affixes = battle.loadout.affixes?.[slot]
    const previous = { slot, id: battle.loadout[slot], ...(affixes?.length ? { affixes: [...affixes] } : {}) }
    const loadout = applyOffer(battle.loadout, drop.offer)
    const field = world.snapshot()
    const { id, x, y } = drop
    const exchanged: GearDrop = { kind: 'gear', id, x, y, offer: previous, wasEquipped: true }
    field.drops = field.drops.map(item => item === drop ? exchanged : item)
    const equip = () => {
      world.state.drops = [...field.drops]
      battle.equip(loadout)
      this.rewardSelection = -1
      this.notice = `已装备 ${equipment(slot, drop.offer.id)!.name}`
      this.playEffect('pickup')
    }
    if (this.scene === 'reward') this.save({ ...this.journal.data, run: { ...this.fieldReward(run, field), loadout } }, equip)
    else equip()
  }

  private usePotion(potion: Potion) {
    const { world, battle, run } = this
    if (!world || !battle || !run || !world.state.drops.includes(potion)) return
    const hp = Math.min(battle.maxHp, battle.player.hp + potion.amount)
    if (hp === battle.player.hp) {
      this.notice = '生命已满 · 血瓶留在原地'
      return
    }
    const field = world.snapshot()
    field.drops = field.drops.filter(drop => drop !== potion)
    const heal = () => {
      world.state.drops = [...field.drops]
      this.notice = `恢复 ${hp - battle.player.hp} 点生命`
      battle.player.hp = hp
      this.rewardSelection = -1
      this.lootScroll = Math.min(this.lootScroll, this.lootMaxScroll)
      this.playEffect('pickup')
    }
    if (this.scene === 'battle') { heal(); return }
    const next: Run = this.scene === 'reward' ? this.fieldReward(run, field) : { ...this.fieldBase(run), phase: 'field', field }
    this.save({ ...this.journal.data, run: { ...next, hp } }, heal)
  }

  enter(id: string) {
    const run = this.run
    if (this.error || this.scene !== 'route' || !run || !this.routePreview.some(choice => choice.id === id)) return
    const base = this.world ? this.fieldBase(run) : runBase(run)
    if (this.world) {
      if (this.portalLocked || this.fieldEnergy < this.portalCost && base.hp <= 1) return
      const short = this.fieldEnergy < this.portalCost
      if (short) base.hp--
      base.expedition = { energy: short ? this.fieldEnergy : this.fieldEnergy - this.portalCost, sealed: short }
    } else if (run.campaign === SHOWCASE_CAMPAIGN) base.expedition = { energy: travel.maxEnergy, sealed: false }
    const depth = run.depth + 1
    const trail = [...(run.trail ?? [run.room]), id]
    const profile = this.journal.data.profile
    const bosses = roomById(id)?.kind === 'boss' && !profile.bosses.includes(id) ? [...profile.bosses, id] : profile.bosses
    this.save({ profile: { ...profile, bosses, bestDepth: Math.max(profile.bestDepth, depth + 1) },
      run: { ...base, ...(run.campaign === SHOWCASE_CAMPAIGN ? { layout: nextRoomLayout(run.layout) } : {}),
        depth, room: id, trail, phase: 'battle' } }, () => {
      this.resume()
      this.playEffect('portal')
    })
  }

  private finishRoom(battle: Battle) {
    const run = this.run!
    if(this.chapterTrip && (battle.result==='dead' || run.room===this.chapterTrip.chapter.boss)){
      const won=battle.result==='clear'
      this.ending={result:won?'win':'loss',seed:run.seed,depth:run.depth,campaign:run.campaign,layout:run.layout,
        trail:run.trail??[run.room],loadout:battle.loadout,feathers:0,challenge:false,
        ...(!won && battle.lastBlow?{lastBlow:battle.lastBlow}:{})}
      this.open('ending')
      if(won)this.playEffect('homecoming')
      return
    }
    if (battle.result === 'dead' || isFinal(run)) {
      const result = battle.result === 'dead' ? 'loss' : 'win'
      const profile = { ...this.journal.data.profile }
      const challenge = run.maxHp === 1
      const feathers = Math.min(PURSE_LIMIT - profile.feathers, run.depth + (result === 'win' ? 4 : 0))
      profile.feathers += feathers
      profile.bestDepth = Math.max(profile.bestDepth, run.depth + 1)
      if (result === 'win') {
        profile.wins++
        if (challenge) profile.challengeWins++
      } else profile.losses++
      const record: FlightRecord = { result,seed:run.seed,depth:run.depth,campaign:run.campaign,layout:run.layout,
        trail:run.trail ?? [run.room],loadout:battle.loadout,feathers,challenge,
        ...(result==='loss' && battle.lastBlow?{lastBlow:battle.lastBlow}:{}) }
      this.save({ profile:{...profile,lastFlight:record}, run: null }, () => {
        this.ending = record
        this.open('ending')
        if (result === 'win' && run.campaign !== 'prototype') this.playEffect('homecoming')
      })
      return
    }
    const benefits = roomBenefits(run)
    if (this.world) {
      this.world.openChest()
      this.collectResources(true)
      // Keep a full fare even if the player swaps out a discount after clearing.
      const energyShortfall = (run.layout ?? 1) >= TIDE_LAYOUT ? Math.max(0, travel.cost - this.fieldEnergy) : 0
      this.grantResources(benefits.coins, energyShortfall)
      battle.player.hp = Math.min(run.maxHp, battle.player.hp + benefits.healing)
      this.rememberField(() => {
        battle.openClearedField()
        this.open('field')
      })
      return
    }
    const choices = routeChoices(run).map(choice => choice.room.id)
    const offers = buildOffers(run, battle.room, benefits.bonusRewards)
    const base = { ...runBase(run), hp: Math.min(run.maxHp, battle.player.hp + benefits.healing),
      coins: Math.min(PURSE_LIMIT, run.coins + Math.round(benefits.coins * (1 + battle.stats.coinsBonus))) }
    const checkpoint: Run = offers.length ? { ...base, phase: 'reward', choices, offers, tuned: false } :
      { ...base, phase: 'route', choices, rested: false }
    this.save({ ...this.journal.data, run: checkpoint }, () => this.open(checkpoint.phase))
  }

  private collectResources(all: boolean) {
    if (!this.world || !this.battle) return
    const { coins, energy } = this.world.scoop(all ? undefined : this.battle.reachableBodyCenter)
    if (this.grantResources(coins, energy)) this.playEffect('pickup')
  }

  private grantResources(coins: number, energy: number) {
    if (!this.battle || !coins && !energy) return false
    const previousCoins = this.fieldCoins, previousEnergy = this.fieldEnergy
    // Keep fractional coin credit through the room. The initial half coin rounds the combined total.
    const credit = this.roomCoinRemainder + coins * (100 + Math.round(this.battle.stats.coinsBonus * 100))
    this.fieldCoins = Math.min(PURSE_LIMIT, this.fieldCoins + Math.floor(credit / 100))
    this.roomCoinRemainder = credit % 100
    this.fieldEnergy = Math.min(travel.maxEnergy, this.fieldEnergy + energy)
    const earnedCoins = this.fieldCoins - previousCoins, earnedEnergy = this.fieldEnergy - previousEnergy
    if (!earnedCoins && !earnedEnergy) return false
    const { tick } = this.battle
    const previous = this.gainedResources
    const combine = previous !== undefined && tick - previous.tick <= 12
    this.gainedResources = { tick, coins: earnedCoins + (combine ? previous.coins : 0), energy: earnedEnergy + (combine ? previous.energy : 0) }
    return true
  }

  private fieldBase(run: Run): RunBase {
    return { ...runBase(run), hp: this.battle!.player.hp, loadout: this.battle!.loadout, coins: this.fieldCoins,
      expedition: { energy: this.fieldEnergy, sealed: this.battle?.result !== 'clear' && !!run.expedition?.sealed } }
  }

  private rememberField(after?: () => void) {
    if (!this.world || !this.battle || !this.run) return
    if (this.battle.result !== 'clear') { after?.(); return }
    this.save({ ...this.journal.data, run: { ...this.fieldBase(this.run), phase: 'field', field: this.world.snapshot() } }, after)
  }

  private fieldReward(run: Run, field: FieldState): Extract<Run, { phase: 'reward' }> {
    const drops = gearDrops(field)
    return { ...this.fieldBase(run), phase: 'reward', choices: routeChoices(run).map(choice => choice.room.id),
      field, offers: drops.map(drop => drop.offer), lootIds: drops.map(drop => drop.id), tuned: false }
  }

  private inspectLoot(focusedId?: string) {
    const run = this.run
    if (!this.world || !run || this.scene !== 'field' && !this.viewingFieldLoot) return
    const reward = this.fieldReward(run, this.world.snapshot())
    this.save({ ...this.journal.data, run: reward }, () => {
      this.open('reward')
      const focused = reward.lootIds?.indexOf(focusedId ?? '') ?? -1
      if (focused >= 0) this.selectOffer(focused, false)
    })
  }

  private interact() {
    const nearby = this.nearestProp
    if (!nearby || !this.world) return
    switch (nearby.kind) {
      case 'chest':
        this.world.openChest()
        if (this.scene === 'field') this.collectResources(true)
        this.rememberField(() => { this.notice = '宝箱已开'; this.playEffect('pickup') })
        break
      case 'gear':
        if (nearby.offer.slot !== 'pair') {
          this.nearbyGear = nearby
          this.equipmentSlot = nearby.offer.slot
          this.open('gearDecision')
        }
        break
      case 'heal': this.usePotion(nearby); break
      case 'shop': this.openShop(); break
      case 'echo': this.open('story'); break
      case 'portal':
        if (this.portalLocked) this.notice = '传送门封闭 · 先清场'
        else if (this.fieldEnergy < this.portalCost && this.battle!.player.hp <= 1) {
          this.notice = this.scene === 'battle' ? '能量不足 · 先清场' :
            this.world.props.some(prop => prop.kind === 'shop') ? '能量不足 · 可到商店补给' : '能量不足 · 查看能否换上减费装备'
        }
        else this.open('route')
    }
  }

  private returnToRoom() {
    if (this.world) this.open(this.battle?.result === 'clear' ? 'field' : 'battle')
  }

  private merchantPrice(price: number) { return Math.max(1, price - (this.battle?.stats.bargain ?? 0)) }

  private openShop() {
    const { battle, world, run } = this
    if (!world || !battle || !run) return
    this.shopShelf = weaponShelf
    this.shopOpenedAt = this.presentationNow ?? 0
    this.saleAt = -Infinity
    if ((run.layout ?? 0) >= MARKET_LAYOUT) {
      this.shopWares = merchantWares(battle.room,run.seed,run.depth,run.layout)
    } else {
      const offers = buildOffers({ ...run, seed: (run.seed ^ 0x23ab9ef1) >>> 0 }, battle.room, 1, world.offers)
      this.shopWares = offers.length ? [offers[run.seed % offers.length]] : []
    }
    this.notice = undefined
    this.open('shop')
  }

  private previewShopGear(index:number) {
    const world = this.world, offer = this.shopWares[index-weaponShelf]
    if (this.scene !== 'shop' || !world || !offer || offer.slot === 'pair' || (world.state.purchases & (1 << index))) return
    this.shopShelf = index
    this.notice = undefined
    this.equipmentSlot = offer.slot
    this.open('shopPreview')
  }

  private buy(index: number) {
    const { battle, world, run } = this
    const isGear = index >= weaponShelf
    const offer = isGear ? this.shopGear : undefined
    if (this.saving || this.error || this.scene !== (isGear ? 'shopPreview' : 'shop') || !world || !battle || !run || isGear && !offer) return
    const flag = 1 << index
    const price = this.merchantPrice(stock[index].price)
    if (world.state.purchases & flag) return
    if (this.fieldCoins < price) { this.notice = '羽币不足'; return }
    const { player } = battle
    if (index === 0 && player.hp === battle.maxHp || index === 1 && this.fieldEnergy === travel.maxEnergy) {
      this.notice = index === 0 ? '生命已满' : '能量已满'
      return
    }
    const field = world.snapshot()
    if (offer) {
      const shop = world.props.find(prop => prop.kind === 'shop')
      if (!shop) return
      const draft = new FieldActivity(world.room, run.seed, run.depth, isFinal(run), world.offers, field)
      const side = this.shopWares.length === 2 ? (index===weaponShelf ? -24 : 24) : 0
      draft.drop({ x:shop.x+side,y:shop.y, id: index===weaponShelf ? 'shop-gear' : 'shop-charm', kind: 'gear', offer })
      field.drops = draft.state.drops
    }
    field.purchases |= flag
    const hp = index === 0 ? Math.min(battle.maxHp, player.hp + 2) : player.hp
    const energy = index === 1 ? 35 : 0
    const coins = this.fieldCoins - price
    const purchase = () => {
      world.state.drops = [...field.drops]
      world.state.purchases = field.purchases
      player.hp = hp
      this.grantResources(0, energy)
      this.fieldCoins = coins
      this.saleAt = this.presentationNow ?? 0
      if (offer) this.open('shop')
      this.notice = offer ? '装备已放在商店旁' : '购买成功'
      this.playEffect('pickup')
    }
    if (battle.result !== 'clear') { purchase(); return }
    const expedition = { energy: Math.min(travel.maxEnergy, this.fieldEnergy + energy), sealed: false }
    this.save({ ...this.journal.data, run: { ...this.fieldBase(run), phase: 'field', field, hp, coins, expedition } }, purchase)
  }

  private get shopPrice() {
    return Math.max(1, serviceCost - (this.run ? resolveLoadout(this.run.loadout).bargain : 0))
  }

  private canTune(run: Extract<Run, { phase: 'reward' }>) {
    return run.campaign === SHOWCASE_CAMPAIGN && run.coins >= this.shopPrice && !run.tuned && roomById(run.room)?.kind === 'boss'
  }

  private tune() {
    const run = this.run
    if (run?.phase !== 'reward' || !this.canTune(run)) return
    const offers = buildOffers(run, roomById(run.room)!, run.offers.length - 1, run.offers)
    if (!offers.length) return
    this.save({ ...this.journal.data, run: { ...run, coins: run.coins - this.shopPrice, offers, tuned: true } },
      () => this.selectOffer(0))
  }

  private canRest(run: Extract<Run, { phase: 'route' }>) {
    return run.campaign === SHOWCASE_CAMPAIGN && (run.room === 'bell' || run.room === 'kiln') &&
      !run.rested && run.hp < run.maxHp && run.coins >= this.shopPrice
  }

  private rest() {
    const run = this.run
    if (run?.phase !== 'route' || !this.canRest(run)) return
    this.save({ ...this.journal.data, run: { ...run, coins: run.coins - this.shopPrice,
      hp: Math.min(run.maxHp, run.hp + 2), rested: true } })
  }

  private trainBoss(id: string) {
    const room = roomById(id)
    if (!room || room.kind !== 'boss') return
    this.practiceRoom = id
    this.world = undefined
    const maxHp = MAX_HP + this.journal.data.profile.lifeBonus
    const depth = bossChapters[id]?.depth ?? 3
    const arena = seededRoom(room, this.run?.seed ?? 0, depth)
    this.battle = new Battle(arena, this.run?.loadout ?? STARTER_LOADOUT,maxHp,maxHp,0,this.practiceVerse)
    this.open('battle')
  }

  private get lifeCost() { return 8 + this.journal.data.profile.lifeBonus * 8 }

  private upgradeLife() {
    const { profile } = this.journal.data
    if (profile.lifeBonus >= MAX_LIFE_BONUS || profile.feathers < this.lifeCost) return
    this.save({ ...this.journal.data, profile: { ...profile,
      lifeBonus: profile.lifeBonus + 1, feathers: profile.feathers - this.lifeCost } })
  }

  private toggle(key: keyof Pick<Profile, 'muted' | 'music' | 'reducedMotion' | 'leftHanded'>) {
    const { profile } = this.journal.data
    this.save({ ...this.journal.data, profile: { ...profile, [key]: !profile[key] } })
  }

  private cycleLevel(key: 'musicLevel' | 'effectsLevel') {
    const { profile } = this.journal.data
    const level = (profile[key] + 1) % audioLevels.length
    this.save({ ...this.journal.data, profile: { ...profile, [key]: level } }, () => {
      if (key === 'effectsLevel') this.playEffect('shot-harp-0')
    })
  }

  private save(data: Save, then: () => void = () => {}) {
    const complete = () => {
      this.saving = false
      this.error = undefined
      this.pending = undefined
      then()
      if (!this.saving && this.pauseAfterSave) {
        this.pauseAfterSave = false
        if (this.inBattle && (!this.battle?.result || this.scene === 'field')) this.pause()
      }
    }
    const fail = (error: unknown) => {
      this.saving = false
      if (error instanceof CheckpointConflict && this.reloadLatest) {
        this.error = '另一窗口已有更新'
        this.pending = { label: '读取最新存档', hint: '从最近一次已保存的进度继续。', act: this.reloadLatest }
      } else {
        this.error = '进度暂时无法写入'
        this.pending = { label: '重试保存', hint: '检查本地存储后重试。', act: commit }
      }
      this.resetInput()
    }
    const commit = () => {
      if (this.saving) return
      let write: void | Promise<void>
      try {
        write = this.journal.commit(data)
      } catch (error) {
        fail(error)
        return
      }
      if (write) {
        this.saving = true
        this.resetInput()
        void write.then(complete, fail)
      } else complete()
    }
    commit()
  }

  private pause() {
    if (this.scene !== 'battle' && this.scene !== 'training' && this.scene !== 'field') return
    this.pausedScene = this.scene
    this.open('paused')
  }

  private open(scene: Scene) {
    if (scene !== 'flightBook') this.flightBook = undefined
    this.resetInput()
    this.equipmentAttributes = undefined
    if (scene !== this.scene) {
      this.sceneAge = 0
      this.sceneChangedAt = this.presentationNow
    }
    this.scene = scene
    this.gearChoice = undefined
    if (scene !== 'gearDecision') this.nearbyGear = undefined
    if (scene !== 'shop' && scene !== 'shopPreview') this.shopWares = []
    if (scene === 'reward') {
      this.lootScroll = 0
      if (this.viewingFieldLoot) this.rewardSelection = -1
      else this.selectOffer(0)
    }
    if (scene === 'title' || scene === 'practice') {
      this.battle = undefined
      this.world = undefined
      this.practiceRoom = undefined
      this.gearTrial = undefined
    }
  }

  private resetInput() {
    this.gesture.cancel()
    this.commands = []
    this.heldButton = undefined
    this.heldLoot = undefined
    this.heldEffects = undefined
    this.clock.reset()
    this.battle?.cancelInput()
  }
}
