import { Battle, type BattleSound } from './battle.ts'
import { FIELD, MAX_HP, TICK_MS } from './config.ts'
import { STARTER, instrumentById, roomById, rooms, training, type Room } from './content.ts'
import { Gesture, type Command, type Contact } from './input.ts'
import { inside, randomSource, type Rect } from './math.ts'
import { SaveJournal, type Run, type Save } from './save.ts'

export type Scene = 'title' | 'training' | 'battle' | 'reward' | 'route' | 'paused' | 'ending' | 'settings'
export interface Button { bounds: Rect; title: string; detail?: string; primary?: boolean; act: () => void }
const button = (title: string, y: number, act: Button['act'], detail?: string, primary = false): Button =>
  ({ bounds: { x: 38, y, w: 284, h: detail ? 62 : 48 }, title, detail, primary, act })
const pauseButton: Rect = { x: 290, y: 50, w: 48, h: 44 }
const debugButton: Rect = { x: 250, y: 50, w: 37, h: 44 }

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

export function routeOptions(run: Run): Room[] {
  if (run.depth === 1) return rooms.filter(room => room.kind === 'boss')
  const pick = randomSource(run.seed)
  const pool = rooms.filter(room => room.kind === 'combat' && room.id !== 'gate')
  const first = pool.splice(Math.floor(pick() * pool.length), 1)[0]
  return [first, pool[Math.floor(pick() * pool.length)]]
}

export class Game {
  scene: Scene = 'title'
  battle?: Battle
  debug = false
  ending?: { result: 'win' | 'loss'; seed: number; depth: number }
  error?: string
  private pausedScene: 'training' | 'battle' = 'training'
  private heldButton?: { id: number; button: Button }
  private pending?: () => void
  private commands: Command[] = []
  private gesture = new Gesture(command => this.commands.push(command))
  private clock = new FixedClock()

  constructor(
    readonly journal: SaveJournal,
    private readonly sound: (id: BattleSound) => void = () => {},
    private readonly seed: () => number = () => (Math.random() * 4294967296) >>> 0,
  ) {}

  get touchPhase() { return this.gesture.phase }
  get run() { return this.journal.data.run }
  get inBattle() { return (this.scene === 'training' || this.scene === 'battle') && !this.error }

  buttons(): Button[] {
    if (this.error) {
      return [button('重试保存', 377, () => this.pending?.(), undefined, true)]
    }
    if (this.inBattle && !this.battle?.result) {
      return [
        { title: 'Ⅱ', bounds: pauseButton, act: () => this.pause() },
        { title: '调试', bounds: debugButton, act: () => { this.debug = !this.debug } },
      ]
    }
    switch (this.scene) {
      case 'title': {
        const primary = this.run
          ? button('继续挑战', 394, () => this.resume())
          : this.journal.data.profile.tutorial
            ? button('开始挑战', 394, () => this.start())
            : button('进入训练房', 394, () => this.train())
        return [{ ...primary, primary: true },
          this.journal.data.profile.tutorial || this.run
            ? button('训练房', 452, () => this.train())
            : button('开始挑战', 452, () => this.start()),
          button('设置与战绩', 510, () => this.open('settings'))]
      }
      case 'training':
        return [button(this.run ? '继续挑战' : '开始挑战', 359, () => this.run ? this.resume() : this.start(), undefined, true),
          button('再练一次', 418, () => this.train()), button('返回标题', 477, () => this.open('title'))]
      case 'paused':
        return [button('继续', 334, () => this.open(this.pausedScene), undefined, true),
          button(this.pausedScene === 'training' ? '重开训练房' : '重进当前房间', 393,
            () => this.pausedScene === 'training' ? this.train() : this.resume()),
          button('返回标题', 452, () => this.open('title'))]
      case 'reward': {
        const run = this.run
        if (run?.phase !== 'reward') return []
        const offer = instrumentById(run.offer)!
        return [button('装备 ' + offer.name, 359, () => this.reward(true), undefined, true),
          button('保留 ' + instrumentById(run.instrument)!.name, 418, () => this.reward(false))]
      }
      case 'route':
        return this.run ? routeOptions(this.run).map((room, index) =>
          button(room.name, 335 + index * 74, () => this.enter(room.id), room.hint, index === 0)) : []
      case 'ending':
        return [button('再次挑战', 369, () => this.start(), undefined, true), button('返回标题', 428, () => this.open('title'))]
      case 'settings':
        return [button(this.journal.data.profile.muted ? '音效已关闭' : '音效已开启', 335, () => this.toggleSound()),
          button('返回标题', 394, () => this.open('title'))]
      default:
        return []
    }
  }

  frame(now: number) {
    if (!this.inBattle || !this.battle || this.battle.result) return
    this.gesture.advance(now)
    this.clock.advance(now, () => this.step())
  }

  /** This is also the input boundary for deterministic simulation tests. */
  step() {
    if (!this.inBattle || !this.battle || this.battle.result) return
    const commands = this.commands
    this.commands = []
    this.battle.step(commands)
    if (!this.journal.data.profile.muted) for (const id of new Set(this.battle.sounds)) this.sound(id)
    if (this.battle.result) {
      this.resetInput()
      if (this.scene === 'training') {
        this.save({ ...this.journal.data, profile: { ...this.journal.data.profile, tutorial: true } })
      } else {
        this.finishRoom(this.battle)
      }
    }
  }

  contact(event: Contact) {
    if (event.kind === 'down') {
      const hit = this.buttons().find(button => inside(event.point, button.bounds))
      if (hit && !this.heldButton && this.gesture.phase === 'idle') {
        this.heldButton = { id: event.id, button: hit }
        return
      }
      if (this.heldButton || hit || !inside(event.point, FIELD)) return
    }
    if (this.heldButton?.id === event.id) {
      if (event.kind === 'up' || event.kind === 'cancel') {
        const button = this.heldButton.button
        this.heldButton = undefined
        if (event.kind === 'up' && inside(event.point, button.bounds)) button.act()
      }
      return
    }
    if (this.heldButton) return
    if (this.inBattle && !this.battle?.result) this.gesture.contact(event)
  }

  hide() {
    if (this.inBattle && !this.battle?.result) this.pause()
    this.resetInput()
  }

  train() {
    this.battle = new Battle(training, STARTER)
    this.open('training')
  }

  start() {
    const run: Run = { room: 'gate', depth: 0, seed: this.seed(), hp: MAX_HP, instrument: STARTER.id, phase: 'battle' }
    this.save({ ...this.journal.data, run }, () => this.resume())
  }

  resume() {
    const run = this.run
    if (!run) return
    this.battle = undefined
    if (run.phase === 'battle') this.battle = new Battle(roomById(run.room)!, instrumentById(run.instrument)!, run.hp)
    this.open(run.phase)
  }

  reward(equip: boolean) {
    const run = this.run
    if (this.scene !== 'reward' || run?.phase !== 'reward') return
    const { offer, ...base } = run
    this.save({ ...this.journal.data, run: { ...base, phase: 'route', instrument: equip ? offer : base.instrument } },
      () => this.open('route'))
  }

  enter(id: string) {
    const run = this.run
    if (this.scene !== 'route' || run?.phase !== 'route' || !routeOptions(run).some(room => room.id === id)) return
    const depth = run.depth === 0 ? 1 : 2
    this.save({ ...this.journal.data, run: { ...run, depth, room: id, phase: 'battle' } }, () => this.resume())
  }

  private finishRoom(battle: Battle) {
    const run = this.run!
    if (battle.result === 'dead' || battle.room.kind === 'boss') {
      const result = battle.result === 'dead' ? 'loss' : 'win'
      const profile = { ...this.journal.data.profile }
      if (result === 'win') profile.wins++
      else profile.losses++
      this.save({ profile, run: null }, () => {
        this.ending = { result, seed: run.seed, depth: run.depth }
        this.open('ending')
      })
      return
    }
    const alternatives = battle.room.rewardIds.filter(id => id !== run.instrument)
    const items = alternatives.length ? alternatives : battle.room.rewardIds
    const rng = randomSource(run.seed ^ (run.depth + 1) * 0x9e3779b1)
    const offer = items[Math.floor(rng() * items.length)]
    const base = { ...run, hp: battle.player.hp }
    const checkpoint: Run = offer ? { ...base, phase: 'reward', offer } : { ...base, phase: 'route' }
    this.save({ ...this.journal.data, run: checkpoint }, () => this.open(checkpoint.phase))
  }

  private toggleSound() {
    const { profile } = this.journal.data
    this.save({ ...this.journal.data, profile: { ...profile, muted: !profile.muted } })
  }

  private save(data: Save, then: () => void = () => {}) {
    const commit = () => {
      try {
        this.journal.commit(data)
      } catch {
        this.error = '进度暂时无法写入'
        this.pending = commit
        this.resetInput()
        return
      }
      this.error = undefined
      this.pending = undefined
      then()
    }
    commit()
  }

  private pause() {
    if (this.scene !== 'battle' && this.scene !== 'training') return
    this.pausedScene = this.scene
    this.open('paused')
  }

  private open(scene: Scene) {
    this.resetInput()
    this.scene = scene
    if (scene === 'title') this.battle = undefined
  }

  private resetInput() {
    this.gesture.cancel()
    this.commands = []
    this.heldButton = undefined
    this.clock.reset()
    this.battle?.cancelInput()
  }
}
