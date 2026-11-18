import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Battle } from '../src/battle.ts'
import { TICK_MS } from '../src/config.ts'
import { roomById, rooms, STARTER, training, validateContent } from '../src/content.ts'
import { FixedClock, Game, routeOptions } from '../src/game.ts'
import { Gesture, type Command } from '../src/input.ts'
import { angleTo, segmentCircle, segmentRect, type Point } from '../src/math.ts'
import { SaveJournal } from '../src/save.ts'

const basePoint = { x: 180, y: 390 }

function createGame(seed = 1) {
  const slots = new Map<string, string>()
  let fail = false
  const store = {
    get: (key: string) => slots.get(key),
    set: (key: string, value: string) => {
      if (fail) throw new Error('storage failure')
      slots.set(key, value)
    },
  }
  const reload = () => new Game(new SaveJournal(store), undefined, () => seed)
  return { game: reload(), reload, slots, failWrites: (value: boolean) => { fail = value } }
}

function press(game: Game, title: string) {
  const button = game.buttons().find(button => button.title === title)
  assert.ok(button, 'Missing button ' + title)
  const point = { x: button.bounds.x + button.bounds.w / 2, y: button.bounds.y + button.bounds.h / 2 }
  game.contact({ kind: 'down', id: 1, point, ms: 0 })
  game.contact({ kind: 'up', id: 1, point, ms: 40 })
}

function tap(game: Game, point: Point = basePoint) {
  game.contact({ kind: 'down', id: 1, point, ms: 0 })
  game.contact({ kind: 'up', id: 1, point, ms: 40 })
}

function tick(game: Game, frames: number) {
  for (let index = 0; index < frames; index++) game.step()
}

function swipe(game: Game, point: Point) {
  game.contact({ kind: 'down', id: 1, point: basePoint, ms: 0 })
  game.contact({ kind: 'move', id: 1, point, ms: 60 })
  game.contact({ kind: 'up', id: 1, point, ms: 90 })
}

test('play the tutorial using the same touch boundary as the canvases', () => {
  const { game, reload } = createGame()
  press(game, '进入训练房')
  assert.equal(game.battle!.tutorial, 'move')
  swipe(game, { x: 180, y: 320 })
  tick(game, 11)
  assert.ok(game.battle!.player.y < 400)
  swipe(game, { x: 215, y: 360 })
  tick(game, 8)
  assert.ok(game.battle!.player.x > training.start.x + 20)
  tap(game, game.battle!.targets[0])
  tick(game, 25)
  assert.equal(game.battle!.tutorial, 'charge')
  tap(game, game.battle!.targets[1])
  tick(game, 30)
  assert.equal(game.battle!.targets[1].hp, 1)
  const angle = angleTo(game.battle!.player, game.battle!.targets[1])
  const aimed = { x: basePoint.x + Math.cos(angle) * 60, y: basePoint.y + Math.sin(angle) * 60 }
  game.contact({ kind: 'down', id: 1, point: basePoint, ms: 0 })
  game.contact({ kind: 'move', id: 1, point: aimed, ms: 250 })
  tick(game, 10)
  assert.equal(game.battle!.aim, angle)
  game.contact({ kind: 'up', id: 1, point: aimed, ms: 430 })
  tick(game, 50)
  assert.equal(game.battle!.tutorial, 'done')
  assert.equal(reload().journal.data.profile.tutorial, true)
  press(game, '再练一次')
  assert.equal(game.battle!.tutorial, 'move')
})

test('gesture resolves tap, swipe, slow drag, hold, cancellation and secondary fingers', () => {
  const commands: Command[] = []
  const gesture = new Gesture(command => commands.push(command))
  const contact = (kind: 'down' | 'move' | 'up' | 'cancel', ms: number, x = 0, id = 1) =>
    gesture.contact({ kind, point: { x, y: 0 }, ms, id })
  contact('down', 0)
  contact('move', 120, 9)
  contact('up', 170, 10)
  contact('down', 200)
  contact('down', 201, 0, 2)
  contact('up', 204, 35, 2)
  contact('up', 230, 20)
  contact('down', 300)
  contact('move', 550, 35)
  contact('up', 570, 35)
  contact('down', 600)
  gesture.advance(850)
  contact('cancel', 855)
  contact('up', 870)
  assert.deepEqual(commands.map(command => command.kind), ['tap', 'dash', 'aim', 'aim', 'aim', 'release', 'aim', 'cancel'])
})

test('backgrounding cancels a held charge and twenty restarts reset timing', () => {
  const { game } = createGame()
  press(game, '进入训练房')
  for (let index = 0; index < 20; index++) {
    game.frame(1000)
    game.frame(1000 + TICK_MS)
    assert.equal(game.battle!.tick, 1)
    press(game, 'Ⅱ')
    press(game, '重开训练房')
  }
  game.contact({ kind: 'down', id: 1, point: basePoint, ms: 1 })
  game.contact({ kind: 'move', id: 1, point: { x: 214, y: 376 }, ms: 300 })
  game.step()
  assert.equal(game.battle!.chargeSince, 1)
  game.hide()
  assert.equal(game.scene, 'paused')
  assert.equal(game.battle!.chargeSince, undefined)
  game.contact({ kind: 'up', id: 1, point: basePoint, ms: 500 })
  press(game, '继续')
  game.step()
  assert.equal(game.battle!.bullets.length, 0)
})

test('fixed step caps catch-up and identical frame commands are deterministic', () => {
  const clock = new FixedClock()
  let calls = 0
  clock.advance(0, () => calls++)
  clock.advance(60_000, () => calls++)
  assert.equal(calls, 5)
  clock.reset()
  clock.advance(120_000, () => calls++)
  assert.equal(calls, 5)
  const simulate = () => {
    const battle = new Battle(training, STARTER)
    battle.step([{ kind: 'dash', angle: -1 }])
    for (let i = 0; i < 50; i++) battle.step(i === 8 ? [{ kind: 'tap', point: { x: 244, y: 346 } }] : [])
    return { player: battle.player, targets: battle.targets, bullets: battle.bullets }
  }
  assert.deepEqual(simulate(), simulate())
})

test('weapon pattern comes from data and the swept segment sees relevant hits', () => {
  const room = roomById('bell')!
  for (const count of [1, 3]) {
    const battle = new Battle(room, { ...STARTER, tap: { ...STARTER.tap, count } })
    battle.step([{ kind: 'tap', point: room.spawns[0] }])
    assert.equal(battle.bullets.length, count)
    assert.equal(new Set(battle.bullets.map(bullet => bullet.vx)).size, count)
  }
  const a = { x: 0, y: 0 }
  const b = { x: 100, y: 0 }
  assert.equal(segmentRect(a, b, { x: 25, y: -1, w: 2, h: 2 }), 0.25)
  assert.equal(segmentCircle(a, b, { x: 80, y: 0 }, 2), 0.78)
})

function clearByShooting(game: Game) {
  for (let frame = 0; frame < 1600 && game.inBattle; frame++) {
    if (frame % 9 === 0) tap(game)
    game.step()
  }
}

function fightKeeper(game: Game) {
  swipe(game, { x: 239, y: 374 })
  for (let frame = 0; frame < 1600 && game.inBattle; frame++) {
    const { player, bullets } = game.battle!
    const threatened = bullets.some(bullet => bullet.hostile && bullet.vy > 0 &&
      bullet.y > player.y - 40 && bullet.y < player.y && Math.abs(bullet.x - player.x) < 24)
    if (threatened && Math.abs(player.vx) < 200) {
      swipe(game, { x: player.x < 172 ? 239 : 121, y: 366 })
    }
    if (frame % 9 === 0) tap(game)
    game.step()
  }
}

test('play a full challenge, switch instruments, reload after reward and reach a win', () => {
  const { game, reload } = createGame(1)
  press(game, '开始挑战')
  clearByShooting(game)
  assert.equal(game.scene, 'reward')
  press(game, '装备 苇叶笛')
  game.reward(true)
  const next = reload()
  press(next, '继续挑战')
  assert.equal(next.scene, 'route')
  assert.equal(next.run!.instrument, 'reed')
  const route = routeOptions(next.run!)
  const chosen = route.find(room => room.id === 'bridge') ?? route[0]
  press(next, chosen.name)
  assert.equal(next.battle!.instrument.id, 'reed')
  swipe(next, { x: 204, y: 321 })
  clearByShooting(next)
  assert.equal(next.scene, 'reward')
  press(next, '保留 苇叶笛')
  press(next, '回音钟守')
  fightKeeper(next)
  assert.equal(next.ending?.result, 'win')
  assert.equal(reload().journal.data.profile.wins, 1)
  assert.equal(reload().run, null)
})

test('settle a real defeat, retry a failed save and recover a corrupt newest slot', () => {
  const { game, reload, slots, failWrites } = createGame()
  press(game, '开始挑战')
  failWrites(true)
  tick(game, 2100)
  assert.equal(game.battle!.result, 'dead')
  assert.ok(game.error)
  assert.equal(reload().journal.data.profile.losses, 0)
  failWrites(false)
  press(game, '重试保存')
  assert.equal(game.ending?.result, 'loss')
  slots.set('pigeon-valley.b', '{invalid')
  assert.equal(reload().journal.data.profile.losses, 1)
  assert.equal(reload().run, null)
  press(game, '再次挑战')
  assert.equal(game.battle!.player.hp, 5)
  assert.equal(game.battle!.instrument.id, STARTER.id)
})

test('recover a valid previous checkpoint and migrate a version-one profile', () => {
  const { reload, slots } = createGame()
  slots.set('pigeon-valley.a', JSON.stringify({ version: 1, revision: 7, profile: { wins: 2, muted: true } }))
  slots.set('pigeon-valley.b', '{corrupt')
  const game = reload()
  assert.ok(game.journal.recovered)
  assert.deepEqual(game.journal.data.profile, { wins: 2, losses: 0, muted: true, tutorial: false })
  game.start()
  assert.equal(JSON.parse(slots.get('pigeon-valley.b')!).version, 2)
})

test('all sampled seeds offer distinct combat branches that connect to a boss', () => {
  validateContent()
  for (let seed = 0; seed < 1000; seed++) {
    const run = { seed, room: 'gate', depth: 0, instrument: STARTER.id, phase: 'route', hp: 4 } as const
    const first = routeOptions(run)
    assert.equal(first.length, 2)
    assert.notEqual(first[0], first[1])
    assert.deepEqual(routeOptions(run), first)
    for (const room of first) {
      assert.equal(room.kind, 'combat')
      assert.ok(routeOptions({ ...run, depth: 1, room: room.id }).some(next => next.kind === 'boss'))
    }
  }
})

test('a new valid room template enters the seeded pool without a flow change', () => {
  const room = { ...roomById('slope')!, id: 'new-slope' }
  rooms.push(room)
  try {
    validateContent()
    const witnessed = Array.from({ length: 20 }, (_, seed) =>
      routeOptions({ seed, room: 'gate', depth: 0, instrument: STARTER.id, phase: 'route', hp: 4 }).includes(room))
    assert.ok(witnessed.includes(true))
  } finally {
    rooms.pop()
  }
})
