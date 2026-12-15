import assert from 'node:assert/strict'
import test from 'node:test'
import { hasRoomAt, isFinal, roomBenefits, routeChoices, routeOptions, SHOWCASE_CAMPAIGN, validateCampaigns } from '../src/campaign.ts'
import { ROOM_LAYOUT } from '../src/room-world.ts'
import { rooms } from '../src/content.ts'

const start = { campaign: SHOWCASE_CAMPAIGN, layout: ROOM_LAYOUT, seed: 350, depth: 0, room: 'gate' }
const exits = position => routeOptions(position).map(room => room.id)

test('every campaign room is reachable by following actual exits', () => {
  const visited = new Set()
  for (let seed = 0; seed < 128; seed++) {
    let frontier = new Set([start.room])
    for (let depth = 0; depth < 8; depth++) {
      const next = new Set()
      for (const room of frontier) {
        visited.add(room)
        const choices = exits({ ...start, seed, room, depth })
        assert.equal(choices.length, [2, 2, 1, 1, 2, 2, 1, 0][depth])
        for (const id of choices) next.add(id)
      }
      frontier = next
    }
  }
  assert.deepEqual(visited, new Set(rooms.map(room => room.id)))
})

test('the same seed reproduces both chapters and their rewards', () => {
  validateCampaigns()
  let position = start
  const path = [
    ['reeds', 'wing-curtain'], ['side-bells', 'second-whistle'], ['bell'], ['kiln'],
    ['cool-flue', 'ember-bridge'], ['water-trough', 'loom'], ['heart'],
  ]
  for (const choices of path) {
    assert.equal(isFinal(position), false)
    assert.deepEqual(exits(position), choices)
    position = { ...position, depth: position.depth + 1, room: choices.at(-1) }
    assert.ok(hasRoomAt(position, position.room))
  }
  assert.ok(isFinal(position))
  assert.deepEqual(exits(position), [])
  assert.deepEqual(routeChoices(start).map(({ kind, healing, coins }) => [kind, healing, coins]),
    [['recovery', 2, 1], ['risk', 0, 1]])
})

test('all four tidal entrances always offer the optional boss on the right', () => {
  for (const room of ['moon-arcade', 'feather-lock', 'salt-stairs', 'tidal-semaphore']) {
    for (const seed of [0, 1, 350, 0xffffffff]) {
      assert.equal(exits({ ...start, room, depth: 5, seed })[1], 'tide-court')
    }
  }
})

test('older layouts keep the original destination pools and draw order', () => {
  const options = (layout, depth, room, seed = start.seed) => exits({ ...start, layout, depth, room, seed })
  assert.deepEqual(roomBenefits({ ...start, layout: 6, depth: 1, room: 'slope' }),
    { kind: 'recovery', healing: 1, coins: 1 })
  assert.deepEqual(options(undefined, 0, 'gate'), ['slope', 'arch'])
  assert.deepEqual(options(7, 1, 'arch'), ['slope', 'bridge'])
  assert.deepEqual(options(8, 1, 'arch'), ['slope', 'wing-curtain'])
  assert.deepEqual(options(8, 5, 'loom', 4), ['cool-flue', 'ember-bridge'])
  assert.deepEqual(options(9, 5, 'loom', 4), ['cool-flue', 'tide-court'])
  assert.deepEqual(options(10, 4, 'kiln'), ['cool-flue', 'furnace'])
  assert.deepEqual(options(24, 0, 'gate'), ['slope', 'arch'])
  assert.deepEqual(options(25, 0, 'gate'), ['reeds', 'wing-curtain'])
  assert.deepEqual(options(26, 1, 'wing-curtain'), ['side-bells', 'wing-mill'])
  assert.deepEqual(options(27, 1, 'wing-curtain'), ['side-bells', 'second-whistle'])
})

test('classic campaigns still draw without replacement and end at their own boss', () => {
  const prototype = { campaign: 'prototype', seed: 350, depth: 0, room: 'gate' }
  const valley = { ...prototype, campaign: 'valley' }
  assert.deepEqual(exits(prototype), ['slope', 'bridge'])
  assert.deepEqual(exits(valley), ['slope', 'arch'])
  assert.deepEqual(exits({ ...valley, depth: 3, room: 'kiln' }), ['lanterns', 'glass'])
  assert.equal(routeChoices({ ...valley, depth: 1, room: 'arch' })[0].healing, 3)
  assert.ok(isFinal({ ...prototype, depth: 2, room: 'bell' }))
  assert.ok(isFinal({ ...valley, depth: 5, room: 'heart' }))
})
