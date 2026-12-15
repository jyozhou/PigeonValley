import assert from 'node:assert/strict'
import test from 'node:test'
import { STARTER_LOADOUT } from '../src/content.ts'
import { openAuditionJournal, openWebStorage } from '../src/platform/web-storage.ts'
import { CheckpointConflict, checkpointSlots, SaveJournal } from '../src/save.ts'

const [a, b] = checkpointSlots
const current = JSON.stringify({ version: 9, revision: 3, profile: { wins: 2 }, run: null })
const future = JSON.stringify({ version: 10, revision: 1, profile: {}, run: null })
const run = {
  campaign: 'resonance', seed: 5, depth: 0, room: 'gate', phase: 'battle',
  hp: 5, maxHp: 5, coins: 0, loadout: STARTER_LOADOUT,
}
const openJournal = async () => new SaveJournal(await openWebStorage())

function browser(t, indexedDB) {
  const local = new Map()
  const localStorage = {
    getItem: key => local.get(key) ?? null,
    setItem: (key, value) => local.set(key, value),
  }
  for (const [key, value] of Object.entries({ indexedDB, localStorage })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous)
      else delete globalThis[key]
    })
  }
  return local
}

// Delay request callbacks and only apply pending writes when the transaction commits.
function database(slots, onCommit) {
  const db = {
    close() {},
    transaction() {
      const reads = [], writes = new Map()
      let aborted = false
      const transaction = {
        abort() { aborted = true },
        objectStore: () => ({
          get(key) {
            const request = { result: slots.get(key) }
            reads.push(request)
            return request
          },
          put: (value, key) => writes.set(key, value),
        }),
      }
      queueMicrotask(() => {
        for (const request of reads) request.onsuccess()
        if (aborted) return transaction.onabort()
        for (const [key, value] of writes) slots.set(key, value)
        if (writes.size) onCommit?.()
        transaction.oncomplete()
      })
      return transaction
    },
  }
  return {
    open() {
      const request = { result: db }
      queueMicrotask(() => request.onsuccess())
      return request
    },
  }
}

test('localStorage rejects a stale settings change from another tab', async t => {
  const local = browser(t)
  const first = await openJournal(), stale = await openJournal()
  await first.commit({ profile: { ...first.data.profile, wins: 3 }, run: null })
  const saved = new Map(local)
  await assert.rejects(stale.commit({ profile: { ...stale.data.profile, muted: true }, run: null }), CheckpointConflict)
  assert.deepEqual(local, saved)
  assert.equal((await openJournal()).data.profile.wins, 3)
})

test('fallback checks both slots before mirroring a settled run', async t => {
  const local = browser(t, { open() { throw new DOMException('Denied', 'SecurityError') } })
  const journal = await openJournal()
  await journal.commit({ profile: journal.data.profile, run })
  const stale = await openJournal()
  const settled = { profile: { ...journal.data.profile, losses: 1 }, run: null }
  await journal.commit(settled)
  assert.equal(local.get(a), local.get(b))
  assert.equal(JSON.parse(local.get(a)).revision, 2)
  await assert.rejects(stale.commit(stale.data), CheckpointConflict)
  assert.equal((await openJournal()).data.run, null)
})

test('a failed backup refresh still leaves the completed run settled', async t => {
  const local = browser(t)
  const journal = await openJournal()
  await journal.commit({ profile: journal.data.profile, run })
  localStorage.setItem = (key, value) => {
    if (key === a) throw new Error('Storage full')
    local.set(key, value)
  }
  await journal.commit({ profile: journal.data.profile, run: null })
  assert.equal((await openJournal()).data.run, null)
})

test('fallback checks for a future format in the untouched slot', async t => {
  const local = browser(t)
  const journal = await openJournal()
  local.set(b, future)
  await assert.rejects(journal.commit(journal.data), CheckpointConflict)
  assert.deepEqual([...local], [[b, future]])
})

test('IndexedDB keeps the valid local backup and mirrors the new checkpoint', async t => {
  const indexed = new Map()
  const local = browser(t, database(indexed))
  local.set(a, current)
  const journal = await openJournal(), stale = await openJournal()
  assert.equal(journal.data.profile.wins, 2)
  await journal.commit(journal.data)
  assert.equal(indexed.get(a), current)
  assert.equal(JSON.parse(indexed.get(b)).revision, 4)
  assert.deepEqual(indexed, local)
  await assert.rejects(stale.commit(stale.data), CheckpointConflict)
})

for (const source of ['IndexedDB', 'localStorage']) {
  test('a future format in ' + source + ' survives merging and blocks pending writes', async t => {
    const indexed = new Map([[a, current]])
    const local = browser(t, database(indexed))
    local.set(a, current)
    const pending = await openJournal()
    const newer = source === 'IndexedDB' ? indexed : local
    newer.set(a, future)
    assert.equal((await openJournal()).issue, 'future')
    await assert.rejects(pending.commit(pending.data), CheckpointConflict)
    assert.equal(newer.get(a), future)
    assert.ok(!indexed.has(b) && !local.has(b))
  })
}

test('a future mirror appearing after the IndexedDB commit is preserved', async t => {
  const indexed = new Map()
  const local = browser(t, database(indexed, () => local.set(a, future)))
  const journal = await openJournal()
  await journal.commit(journal.data)
  assert.equal(JSON.parse(indexed.get(a)).version, 9)
  assert.equal(local.get(a), future)
})

test('workshop visits inherit preferences and keep progress separate', async t => {
  const local = browser(t)
  const career = await openJournal()
  const preferences = { muted: true, effectsLevel: 2, leftHanded: true, reducedMotion: true }
  await career.commit({ profile: { ...career.data.profile, wins: 2, ...preferences }, run })
  const saved = new Map(local)
  const visit = await openAuditionJournal()
  assert.equal(visit.temporary, true)
  for (const [key, value] of Object.entries(preferences)) assert.equal(visit.data.profile[key], value)
  assert.equal(visit.data.run, null)
  assert.equal(visit.data.profile.wins, 0)
  visit.commit({ profile: { ...visit.data.profile, muted: false }, run: null })
  assert.deepEqual(local, saved)
  assert.equal((await openAuditionJournal()).data.profile.muted, true)
})
