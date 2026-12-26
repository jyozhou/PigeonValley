import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game } from '../src/game.ts'
import { SaveJournal } from '../src/save.ts'
import { Battle } from '../src/battle.ts'
import { roomById, STARTER_LOADOUT } from '../src/content.ts'
import { ROOM_LAYOUT, seededRoom } from '../src/room-world.ts'
import { routeOptions, SHOWCASE_CAMPAIGN } from '../src/campaign.ts'
import { distance, randomSource } from '../src/math.ts'
import { TICK_MS } from '../src/config.ts'
import { enemyMarker, frameCamera, project } from '../src/combat-view.ts'
import { equipmentCard } from '../src/loot.ts'

// Drive the same pointer and fixed-clock boundaries as both platforms.
function play(training = false, seed = 350) {
  const game = new Game(SaveJournal.temporary(), undefined, () => seed)
  const press = name => {
    const button = game.buttons().find(b => b.title === name)
    assert.ok(button, game.scene + ' should have ' + name)
    const {x, y, w, h} = button.bounds
    touch('down', x + w / 2, y + h / 2)
    touch('up', x + w / 2, y + h / 2)
    wait(10)
  }
  let tick = 0
  function wait(n) {
    for (let i = 0; i < n; i++) game.frame(++tick * TICK_MS)
  }
  function touch(kind, x = 180, y = 320, id = 1) {
    game.contact({kind, id, point: {x, y}, ms: tick * TICK_MS})
  }
  function cast(dx = 0, dy = 0, duration = 3) {
    touch('down')
    wait(duration - 1)
    if (dx || dy) touch('move', 180 + dx, 320 + dy)
    wait(1)
    touch('up', 180 + dx, 320 + dy)
    wait(1)
  }
  game.frame(0)
  if (training) press('练习与成长')
  press(training ? '飞行练习' : '开始挑战')
  wait(50)
  return { game, battle: game.battle, wait, touch, cast, press }
}

function clearGate(seed) {
  const session = play(false, seed)
  const {game, cast, wait} = session
  for (let i = 0; i < 8; i++) { cast(); wait(8) }
  wait(35)
  assert.equal(game.scene, 'battle')
  cast(-50, 88, 11)
  wait(25)
  for (let i = 0; i < 9 && game.scene === 'battle'; i++) { cast(); wait(9) }
  assert.equal(game.scene, 'field')
  return session
}

test('take off, intercept both waves, equip a drop and fly to the next room with gestures only', () => {
  const {game, battle, press, cast, wait} = clearGate(350)
  assert.equal(battle.player.hp, game.maxHp)
  assert.ok(game.hasUnreadLoot)
  const original = { ...battle.loadout }
  press('收集物品')
  const {current, incoming} = game.itemCards
  assert.equal(current.id, original.weapon)
  assert.equal(incoming.id, 'return-bell-blue')
  assert.equal(game.lootTiles[0].selected, true)
  press('五羽齐鸣')
  assert.equal(game.activeTrait.side, 'incoming')
  assert.equal(battle.loadout.weapon, original.weapon)
  press('更换')
  assert.equal(game.scene, 'field')
  assert.equal(game.run.phase, 'field')
  assert.equal(battle.loadout.weapon, incoming.id)
  assert.deepEqual(game.run.loadout, battle.loadout)
  const left = game.run.field.drops.find(drop => drop.kind === 'gear')
  assert.equal(left.offer.id, original.weapon)
  assert.equal(left.offer.weaponRoll, original.weaponRoll)
  assert.equal(left.wasEquipped, true)
  assert.equal(game.hasUnreadLoot, false)
  cast(100, 28, 8)
  wait(17)
  cast(0, -100, 6)
  wait(50)
  press('启动传送门')
  const next = game.routePreview[0]
  const energy = game.energy
  press(next.name)
  assert.equal(game.scene, 'battle')
  assert.equal(game.run.room, next.id)
  assert.equal(game.energy, energy - game.portalCost)
  assert.equal(game.battle.loadout.weapon, incoming.id)
})

test('travel unlocks anywhere after a clear, with a free round trip to inspect the routes', () => {
  const {game, battle, press} = clearGate(350)
  const door = game.world.props.find(p => p.kind === 'portal')
  assert.ok(distance(battle.bodyCenter, door) > 150)
  const energy = game.energy
  press('启动传送门')
  assert.equal(game.scene, 'route')
  assert.match(game.departureNotice, /未查看/)
  press('返回房间')
  assert.equal(game.scene, 'field')
  assert.equal(game.energy, energy)
  assert.equal(game.hasUnreadLoot, true)
  assert.equal(game.run.depth, 0)
})

test('a potion stays out of the way at full health and heals directly during combat', () => {
  const {game, battle, press, wait} = play()
  assert.ok(!game.buttons().some(b => b.target === 'portal'))
  press('打开宝箱')
  assert.ok(!game.buttons().some(b => b.target === 'heal'))
  for (let i = 0; i < 240 && battle.player.hp === game.maxHp; i++) wait(1)
  assert.equal(battle.player.hp, game.maxHp - 1)
  press('使用血瓶')
  assert.equal(game.scene, 'battle')
  assert.equal(game.run.phase, 'battle')
  assert.equal(battle.player.hp, game.maxHp)
  assert.ok(!game.world.state.drops.some(d => d.kind === 'heal'))
})

test('the equipment sheet uses the actual roll, charge duration and note count', () => {
  for (const weapon of ['return-bell-gold', 'swallow-whistle', 'prism-fork', 'ember-drum', 'gale-fan']) {
    const loadout = { ...STARTER_LOADOUT, weapon, weaponRoll: 17 }
    const card = equipmentCard(loadout, 'weapon')
    const {stats} = new Battle(roomById('gate'), loadout)
    assert.equal(card.metrics[0].score, stats.tap.shot.damage)
    assert.equal(card.metrics[1].score, stats.tap.cooldown)
    assert.equal(card.metrics[2].count, stats.charge.shot.count + (stats.charge.notesPerTier ?? 0) * (stats.chargeTimes.length - 1))
    assert.equal(card.metrics[3].score, stats.chargeTimes.at(-1))
    assert.equal(card.traits.length, stats.bellRank || 1)
  }
})

test('the first exercise accepts directed takeoff on either side of the charge threshold', () => {
  for (const frames of [4, 35, 36, 37, 110]) {
    const {battle, cast, wait} = play(true)
    cast(0, 50, frames)
    wait(15)
    assert.equal(battle.tutorial, 'tap')
    assert.equal(battle.targets.length, 1)
    assert.ok(battle.player.y < 630)
  }
})

test('a single accurate tap rings the first target and preserves upward momentum', () => {
  const {battle, cast, wait} = play(true)
  cast(0, 40)
  wait(14)
  const before = battle.player.vy
  cast()
  assert.ok(battle.player.vy < -150 && battle.player.vy >= before)
  wait(48)
  assert.equal(battle.tutorial, 'charge')
  assert.equal(battle.targets.length, 2)
})

test('a tap with no target still jumps and fires when extra spins are stored', () => {
  for (const weapon of ['return-bell', 'return-bell-purple', 'return-bell-gold']) {
    const room = { ...roomById('gate'), platforms: [], spawns: [], start: { x: 110, y: 739 } }
    const battle = new Battle(room, { ...STARTER_LOADOUT, weapon })
    battle.step([{kind: 'release', heldMs: 2000}])
    for (let n = 0; n < 25; n++) battle.step()
    assert.ok(battle.player.x > room.start.x, 'without a lock, spin forward')
    assert.ok(battle.grounded)
    assert.ok(battle.bellFollowReady)
    const stored = battle.ordinaryChances
    battle.step([{kind: 'brace'}, {kind: 'aim', heldMs: 160}])
    assert.equal(battle.bellDestination, undefined)
    battle.step([{kind: 'tap'}])
    assert.equal(battle.ordinaryChances, stored)
    assert.ok(!battle.grounded && battle.player.vy < 0)
    assert.equal(battle.ammo, battle.maxAmmo - 1)
    assert.ok(battle.bullets.some(b => !b.hostile))
  }
})

test('automatic spins only lock within the current sweep and cannot reach through a wall', () => {
  for (const wall of [false, true]) {
    const room = { ...roomById('gate'), platforms: wall ? [{x:270,y:200,w:22,h:400}] : [],
      start:{x:337,y:413}, spawns:[{x:149,y:400,enemy:'sentry'}] }
    const battle = new Battle(room, STARTER_LOADOUT)
    battle.step([{kind:'aim', heldMs:620}])
    assert.equal(battle.automaticAim.hasTarget, false)
    battle.step([{kind:'aim', heldMs:1800}])
    const end = battle.bellDestination.to
    assert.equal(battle.automaticAim.hasTarget, !wall)
    battle.step([{kind:'release', heldMs:1800}])
    for (let i = 0; i < 16 && battle.bellSlash; i++) battle.step()
    assert.ok(distance(battle.bodyCenter, end) < .001)
    const [enemy] = battle.targets
    assert.equal(enemy.hp < enemy.data.hp, !wall)
    if (wall) {
      const stored = battle.ordinaryChances
      battle.step([{kind:'tap'}])
      assert.equal(battle.ordinaryChances, stored)
      assert.equal(battle.ammo, battle.maxAmmo - 1)
    }
  }
})

test('a visible enemy never suppresses an active offscreen warning', () => {
  const room = { ...roomById('gate'), platforms: [], start:{ x:135, y:516 },
    spawns:[{x:255,y:353,enemy:'sentry'}, {x:497,y:255,enemy:'sentry'}] }
  const battle = new Battle(room, STARTER_LOADOUT)
  const view = { x:0, y:0, w:360, h:640 }
  const camera = frameCamera(battle, {screen:view, safe:view}, undefined, 0, false)
  assert.equal(enemyMarker(battle, camera, view, view), undefined)
  for (let i = 0; i < 130 && !battle.targets[1].telegraph; i++) battle.step()
  const marker = enemyMarker(battle, camera, view, view)
  assert.ok(marker?.urgent && marker.x > view.w - 25)
  assert.ok(project(battle.targets[0], camera, view).x < view.w)
})

test('jump and spin guides predict real fixed-step motion without advancing the battle', () => {
  for (const duration of [8, 42, 120]) {
    for (const dx of [-50, 0, 70]) {
      const {battle, touch, wait} = play(true)
      touch('down')
      wait(duration - 1)
      touch('move', 180 + dx, 375)
      wait(1)
      const state = { ...battle.player }
      const dash = battle.bellDestination
      const path = battle.jumpPath
      assert.deepEqual(battle.player, state)
      touch('up', 180 + dx, 375)
      if (duration < 36) {
        assert.ok(path && !dash)
        wait(48)
        assert.ok(distance(path.at(-1), battle.bodyCenter) < .01)
      } else {
        assert.ok(dash && !path)
        wait(1)
        for (let n = 0; n < 16 && battle.bellSlash; n++) wait(1)
        assert.ok(distance(dash.to, battle.reachableBodyCenter) < .01)
      }
    }
  }
})

test('a chest opens only on a completed tap and the unused footer remains playable', () => {
  const {game, battle, touch, press, wait} = play()
  assert.equal(game.nearestProp.kind, 'chest')
  touch('down', 180, 610)
  wait(35)
  assert.equal(game.world.state.chestOpen, false)
  touch('move', 30, 610)
  touch('up', 180, 610)
  assert.equal(game.world.state.chestOpen, false)
  press('打开宝箱')
  assert.equal(game.world.state.chestOpen, true)
  touch('down', 30, 610)
  touch('up', 30, 610)
  wait(5)
  assert.ok(battle.player.vy < 0)
})

test('second fingers, cancelled touches and pause cannot leak a pending gesture', () => {
  const {game, battle, touch, wait, press} = play()
  touch('down')
  wait(18)
  touch('down', 180, 610, 2)
  touch('up', 180, 610, 2)
  assert.equal(game.world.state.chestOpen, false)
  assert.ok(battle.isAiming)
  touch('cancel')
  wait(2)
  assert.equal(battle.isAiming, false)
  touch('down')
  wait(50)
  game.hide()
  assert.equal(game.scene, 'paused')
  assert.equal(game.touchPhase, 'idle')
  assert.ok(!battle.isAiming && !battle.isBraced)
  wait(15)
  press('继续')
  touch('up')
  wait(5)
  assert.ok(!battle.bellSlash)
  assert.equal(battle.ammo, battle.maxAmmo)
})

test('the second room starts with a pair, preserves later waves and leaves old layouts intact', () => {
  const rng = randomSource(350)
  let waves = 0
  for (let n = 0; n < 50; n++) {
    const seed = Math.floor(rng() * 2 ** 32)
    const position = { campaign: SHOWCASE_CAMPAIGN, depth: 0, room: 'gate', layout: ROOM_LAYOUT, seed }
    for (const option of routeOptions(position)) {
      const room = seededRoom(option, seed, 1)
      const battle = new Battle(room, STARTER_LOADOUT)
      assert.equal(battle.targets.length, 2)
      assert.ok(room.spawns.length <= 4)
      if (room.spawns.length > 2) {
        waves++
        assert.equal(room.secondFlock.after, 2)
      }
    }
  }
  assert.ok(waves > 0)
  assert.equal(seededRoom(roomById('gate'), 350, 0, 28).spawns[0].y, 473)
  assert.equal(seededRoom(roomById('wing-curtain'), 350, 1, 28).spawns.length, 4)
})
