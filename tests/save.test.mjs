import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkpointSlots, SaveJournal } from '../src/save.ts'
import { STARTER_LOADOUT } from '../src/content.ts'

const [a, b] = checkpointSlots
const record = (overrides = {}) => JSON.stringify({
  version: 9, revision: 4, profile: { wins: 5 }, run: null, ...overrides,
})
function storage(entries = {}) {
  return { get: key => entries[key], set: (key, value) => { entries[key] = value } }
}

test('empty storage is writable and the newest valid checkpoint wins', () => {
  const port = storage()
  const journal = new SaveJournal(port)
  assert.equal(journal.recovered, false)
  for (const wins of [1, 2, 3]) {
    journal.commit({ profile: { ...journal.data.profile, wins }, run: null })
    assert.equal(new SaveJournal(port).data.profile.wins, wins)
  }
  port.set(a, '{')
  const backup = new SaveJournal(port)
  assert.equal(backup.recovered, true)
  assert.equal(backup.data.profile.wins, 2)
  backup.commit(backup.data)
  assert.equal(new SaveJournal(port).recovered, false)
})

test('unreadable or newer data is preserved even when settings are changed', () => {
  for (const slots of [
    { [a]: '{' },
    { [a]: '{', [b]: 'broken' },
    { [a]: record({ version: 10 }), [b]: record() },
    { [a]: record({ version: 10 }), [b]: record({ version: 10 }) },
  ]) {
    const original = { ...slots }
    const journal = new SaveJournal(storage(slots))
    assert.equal(journal.recovered, false)
    assert.ok(journal.issue)
    assert.throws(() => journal.commit({ profile: { ...journal.data.profile, muted: true }, run: null }))
    assert.deepEqual(slots, original)
  }
})

test('a read error cannot be mistaken for an empty slot', () => {
  let writes = 0
  const journal = new SaveJournal({
    get(key) { if (key === b) throw Error('offline'); return record() },
    set() { writes++ },
  })
  assert.equal(journal.recovered, false)
  assert.throws(() => journal.commit(journal.data))
  assert.equal(writes, 0)
})

test('invalid optional history can be dropped without ignoring invalid career data', () => {
  const port = storage({ [a]: record({ profile: { wins: 3, lastFlight: { result: 'invalid' } } }) })
  const loaded = new SaveJournal(port)
  assert.equal(loaded.issue, undefined)
  assert.equal(loaded.data.profile.wins, 3)
  assert.equal(loaded.data.profile.lastFlight, undefined)
  port.set(a, record({ profile: { wins: 3, challengeWins: 4 } }))
  assert.equal(new SaveJournal(port).issue, 'unreadable')
})

test('version 6 rewards become room drops exactly once', () => {
  const offer = { slot: 'weapon', id: STARTER_LOADOUT.weapon, weaponRoll: 8 }
  const port = storage({ [a]: record({ version: 6, run: {
    seed: 350, campaign: 'resonance', depth: 0, room: 'gate', phase: 'reward',
    choices: ['slope', 'arch'], offers: [offer], hp: 3, maxHp: 5, coins: 4, loadout: STARTER_LOADOUT,
  } }) })
  const loaded = new SaveJournal(port)
  assert.equal(loaded.issue, undefined)
  assert.equal(loaded.data.run.phase, 'field')
  assert.deepEqual(loaded.data.run.field.drops.map(drop => drop.offer), [offer])
  loaded.commit(loaded.data)
  assert.deepEqual(new SaveJournal(port).data, loaded.data)
})

test('older runs retain their route and retired chapters resume at the kiln', () => {
  const run = { seed: 350, hp: 3, phase: 'battle', depth: 0, room: 'gate' }
  const old = new SaveJournal(storage({ [a]: record({ version: 2, run: { ...run, instrument: 'reed' } }) }))
  assert.equal(old.data.run.campaign, 'prototype')
  assert.deepEqual(old.data.run.loadout, STARTER_LOADOUT)
  const migrated = new SaveJournal(storage({ [a]: record({
    version: 8, profile: { wins: 5, bosses: ['heart', 'apiary-crown'] },
    run: { ...run, depth: 8, room: 'reed-estuary', trail: ['heart', 'reed-estuary'],
      campaign: 'resonance', layout: 27, maxHp: 5, coins: 6, loadout: STARTER_LOADOUT },
  }) }))
  assert.equal(migrated.data.run.depth, 7)
  assert.deepEqual(migrated.data.run.trail, ['heart'])
  assert.deepEqual(migrated.data.profile.bosses, ['heart'])
  assert.equal(migrated.data.profile.wins, 5)
})
