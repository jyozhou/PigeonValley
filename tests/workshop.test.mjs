import assert from 'node:assert/strict'
import { test } from 'node:test'
import { activeGearSlots, gearCatalog, roomById, STARTER_LOADOUT } from '../src/content.ts'
import { buildOffers } from '../src/loot.ts'
import { merchantWares } from '../src/merchant.ts'
import { seededRoom, propsIn } from '../src/room-world.ts'
import { findKey, findRoutes, readForagingRun } from '../web/forage-routes.ts'
import { playingStyles, stylesOf } from '../web/playing-styles.ts'
import { rehearsalPreview, rehearsalSelection } from '../web/rehearsal.ts'

test('old workshop links open an available tab and retain valid selections', () => {
  const link = new URLSearchParams('slot=accessory&accessory=plain&weapon=ember-drum&room=heart&verse=3&seed=0')
  const current = rehearsalSelection(link)
  assert.equal(current.slot, 'weapon')
  assert.deepEqual(current.loadout, { weapon: 'ember-drum', accessory: '' })
  assert.equal(current.room.id, 'heart')
  assert.equal(current.openingVerse, 3)
  assert.equal(current.seed, 0)
  const retired = rehearsalSelection(new URLSearchParams('slot=tap&weapon=plucked&room=removed&verse=3'))
  assert.deepEqual(retired.loadout, STARTER_LOADOUT)
  assert.equal(retired.room.id, 'trial-bells')
  assert.equal(retired.openingVerse, 1)
})

test('each available weapon has a style and each style matches equipment', () => {
  const styles = gearCatalog.weapon.map(stylesOf)
  assert.ok(styles.every(group => group.length > 0))
  assert.deepEqual(new Set(styles.flat()), new Set(Object.keys(playingStyles)))
})

test('room hints and shop links reflect the selected seed', () => {
  assert.match(rehearsalPreview(roomById('slope'), 350).hint, /两座哨兵/)
  assert.match(rehearsalPreview(roomById('gate'), 350).hint, /谷口哨兵 ×2/)
  const bridge = rehearsalPreview(roomById('bridge'), 350)
  assert.match(bridge.hint, /牵鸢伯劳/)
  assert.doesNotMatch(bridge.hint, /飞掠者/)
  assert.equal(rehearsalPreview(roomById('gate'), 350).market, true)
  assert.equal(rehearsalPreview(roomById('heart'), 350).market, false)
})

test('workshop routes lead to the advertised drop or shop offer', async () => {
  const routes = await findRoutes()
  for (const slot of activeGearSlots) {
    for (const { id } of gearCatalog[slot]) {
      if (id === STARTER_LOADOUT[slot]) continue
      const entries = routes.get(findKey(slot, id))
      assert.ok(entries?.length, id)
      for (const { seed, trail, method } of entries) {
        const run = readForagingRun([seed, ...trail].join('.'))
        assert.ok(run)
        const room = seededRoom(roomById(run.room), seed, run.depth, run.layout)
        const shop = propsIn(room, seed, run.depth, false).some(prop => prop.kind === 'shop')
        if (method === 'shop') assert.ok(shop)
        const offers = method === 'shop' ? merchantWares(room, seed, run.depth) : buildOffers(run)
        assert.ok(offers.some(offer => offer.slot === slot && offer.id === id))
      }
    }
  }
  assert.equal(readForagingRun('350.gate.heart'), undefined)
})
