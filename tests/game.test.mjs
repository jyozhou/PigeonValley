import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Game } from '../src/game.ts'
import { validateContent } from '../src/content.ts'
import { ObservationBook, observationRoom } from '../src/observation-book.ts'
import { checkpointSlots, SaveJournal } from '../src/save.ts'
import { readForagingRun } from '../web/forage-routes.ts'

function press(game, title) {
  const action = game.buttons().find(button => button.title === title)
  assert.ok(action, game.scene + ' should offer ' + title)
  action.act()
}

test('a run can collect loot, reload, cross both chapters and settle exactly once', () => {
  validateContent()
  const slots = new Map()
  const port = { get: key => slots.get(key), set: (key, value) => slots.set(key, value) }
  const load = () => new Game(new SaveJournal(port))
  let game = load()
  game.start(false, 350)
  for (let depth = 0; depth < 8; depth++) {
    assert.equal(game.scene, 'battle')
    assert.equal(game.run.depth, depth)
    // Simulate defeating each wave, leaving drops, transitions and saving to the real game loop.
    for (let frame = 0; frame < 100 && game.scene === 'battle'; frame++) {
      for (const target of game.battle.targets) target.hp = 0
      game.step()
    }
    assert.equal(game.error, undefined)
    if (depth === 7) break
    assert.equal(game.scene, 'field')
    assert.ok(game.hasUnreadLoot)
    press(game, '收集物品')
    assert.equal(game.scene, 'collection')
    assert.ok(game.lootTiles.some(tile => tile.kind === 'gear'))
    game = load()
    press(game, '继续挑战')
    assert.equal(game.scene, 'collection')
    press(game, '返回')
    const portal = game.world.props.find(p => p.kind === 'portal')
    game.battle.player.x = portal.x
    game.battle.player.y = portal.y
    press(game, '启动传送门')
    assert.equal(game.scene, 'route')
    game.enter(game.routePreview.at(-1).id)
  }
  assert.equal(game.scene, 'ending')
  assert.equal(game.ending.result, 'win')
  assert.equal(game.ending.trail.length, 8)
  assert.equal(game.ending.trail.at(-1), 'heart')
  const restored = load()
  assert.equal(restored.run, null)
  assert.equal(restored.journal.data.profile.wins, 1)
  assert.equal(slots.get(checkpointSlots[0]), slots.get(checkpointSlots[1]))
})

test('protected saves support a retry or an explicitly temporary session', () => {
  const slots = new Map([[checkpointSlots[0], 'damaged']])
  const open = () => new Game(new SaveJournal({
    get: key => slots.get(key), set: (key, value) => slots.set(key, value),
  }))
  const game = open()
  assert.ok(game.error)
  press(game, '临时试玩')
  press(game, '开始挑战')
  assert.equal(game.scene, 'battle')
  assert.equal(game.journal.temporary, true)
  assert.deepEqual([...slots.values()], ['damaged'])
  const retry = open()
  slots.set(checkpointSlots[0], JSON.stringify({ version: 9, revision: 3, profile: { wins: 2 }, run: null }))
  press(retry, '重新读取')
  assert.equal(retry.error, undefined)
  assert.equal(retry.journal.data.profile.wins, 2)
})

test('workshop shortcuts return to the workshop and cannot start a career', () => {
  const game = new Game(SaveJournal.temporary())
  let exits = 0
  game.previewRun(readForagingRun('350.gate'), () => exits++)
  game.hide()
  assert.equal(game.scene, 'paused')
  assert.ok(!game.buttons().some(button => button.title === '返回标题'))
  press(game, '继续试奏')
  game.battle.player.hp = 0
  game.step()
  assert.equal(game.scene, 'ending')
  assert.ok(!game.buttons().some(button => button.title === '再次挑战'))
  press(game, '返回试奏室')
  assert.equal(exits, 1)
})

test('the market charges each shelf once and restores purchases on reload', () => {
  const journal = SaveJournal.temporary()
  const run = readForagingRun('350.gate')
  journal.commit({ profile: journal.data.profile, run: {
    ...run, hp: 3, coins: 12, phase: 'field', field: { chestOpen: true, purchases: 0, drops: [] },
    expedition: { energy: 35, sealed: false },
  } })
  const visit = () => {
    const game = new Game(journal)
    press(game, '继续挑战')
    const shop = game.world.props.find(p => p.kind === 'shop')
    game.battle.player.x = shop.x
    game.battle.player.y = shop.y
    press(game, '进入商店')
    return game
  }
  const game = visit()
  const shelves = game.buttons().filter(button => button.ware)
  assert.deepEqual(shelves.map(row => row.ware.price), [3, 2, 4])
  shelves[0].act()
  shelves[0].act()
  shelves[1].act()
  shelves[2].act()
  assert.equal(game.scene, 'collection')
  press(game, '购买并更换')
  assert.equal(game.purse, 3)
  const restored = visit()
  assert.equal(restored.purse, 3)
  assert.equal(restored.battle.player.hp, 5)
  assert.equal(restored.energy, 70)
  assert.equal(restored.run.loadout.weapon, shelves[2].ware.item.id)
  assert.deepEqual(restored.buttons().filter(b => b.ware).map(b => b.ware.sold), [true, true, true])
})

test('every bird in the book appears at its current rehearsal location', () => {
  const book = new ObservationBook(['bell', 'heart', 'tide-court'])
  for (const page of book.pages) {
    for (const entry of page.birds) {
      assert.ok(observationRoom(entry).spawns.some(spawn => spawn.enemy === entry.foe), entry.foe)
    }
  }
})
