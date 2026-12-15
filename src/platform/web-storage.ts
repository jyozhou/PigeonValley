import { CheckpointConflict, checkpointRevision, checkpointSlots, isFutureCheckpoint, SaveJournal, type StoragePort } from '../save.ts'

const databaseName = 'pigeon-valley-checkpoints'
const storeName = 'slots'
const startupTimeout = 8500
type Slots = Map<string, string>
type Updates = readonly (readonly [string, string])[]

function checkRevision(raw: string | undefined, baseRevision: number) {
  if (isFutureCheckpoint(raw) || (checkpointRevision(raw) ?? -1) > baseRevision) {
    throw new CheckpointConflict('A newer checkpoint exists in another tab')
  }
}

const readLocal = (key: string) => localStorage.getItem(key) ?? undefined
const fallbackStorage = {
  get: readLocal,
  async write(updates: Updates, baseRevision: number) {
    // Check both slots before writing. A settlement puts the same new revision in both.
    for (const key of checkpointSlots) checkRevision(readLocal(key), baseRevision)
    const [primary, backup] = updates
    localStorage.setItem(...primary)
    if (backup) {
      try {
        checkRevision(readLocal(backup[0]), baseRevision)
        localStorage.setItem(...backup)
      } catch { /* The primary checkpoint was already committed. */ }
    }
  },
}

function readSlots(store: IDBObjectStore, ready: (slots: Slots) => void) {
  const slots: Slots = new Map()
  let remaining = checkpointSlots.length
  for (const key of checkpointSlots) {
    const request = store.get(key)
    request.onsuccess = () => {
      if (request.result !== undefined) slots.set(key, typeof request.result === 'string' ? request.result : '')
      if (--remaining === 0) ready(slots)
    }
  }
}

function mergeLegacy(indexed: Slots) {
  const slots: Slots = new Map()
  for (const key of checkpointSlots) {
    const stored = indexed.get(key)
    let legacy: string | undefined
    try { legacy = readLocal(key) } catch { /* IndexedDB remains usable without a mirror. */ }
    // A newer format cannot be ranked by checkpointRevision. Keep it visible to the journal.
    const future = [stored, legacy].find(isFutureCheckpoint)
    if (future !== undefined) {
      slots.set(key, future)
      continue
    }
    const storedRevision = checkpointRevision(stored) ?? -1
    const legacyRevision = checkpointRevision(legacy) ?? -1
    // Keep unreadable text so the journal can distinguish damage from an empty slot.
    const chosen = storedRevision === -1 && legacyRevision === -1
      ? stored ?? legacy
      : legacyRevision > storedRevision ? legacy : stored
    if (chosen !== undefined) slots.set(key, chosen)
  }
  return slots
}

function openDatabase() {
  return new Promise<{ db: IDBDatabase; slots: Slots }>((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1)
    let db: IDBDatabase | undefined
    let activeRead: IDBTransaction | undefined
    let created = false
    let settled = false
    let timeout = setTimeout(() => fail(new Error('Checkpoint storage timed out')), startupTimeout)

    function fail(error: unknown) {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      try { activeRead?.abort() } catch { /* A failed transaction may already be finished. */ }
      db?.close()
      reject(error)
    }

    function ready(connection: IDBDatabase, slots: Slots) {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      resolve({ db: connection, slots })
    }

    request.onblocked = () => fail(new Error('Checkpoint storage is blocked'))
    request.onerror = () => fail(request.error)
    request.onupgradeneeded = () => {
      if (settled) request.transaction?.abort()
      else {
        request.result.createObjectStore(storeName)
        created = true
      }
    }
    request.onsuccess = () => {
      const connection = request.result
      if (settled) {
        connection.close()
        return
      }
      db = connection
      connection.onversionchange = () => connection.close()
      if (created) {
        ready(connection, new Map())
        return
      }
      clearTimeout(timeout)
      timeout = setTimeout(() => fail(new Error('Checkpoint read timed out')), startupTimeout)
      try {
        const transaction = connection.transaction(storeName, 'readonly')
        activeRead = transaction
        let slots: Slots = new Map()
        transaction.onabort = () => fail(transaction.error ?? new Error('Checkpoint read failed'))
        transaction.oncomplete = () => ready(connection, slots)
        readSlots(transaction.objectStore(storeName), result => { slots = result })
      } catch (error) {
        fail(error)
      }
    }
  })
}

/** A workshop visit inherits comfort settings, with its own disposable checkpoint slots. */
export async function openAuditionJournal() {
  let slots: Slots = new Map()
  try {
    if (typeof indexedDB !== 'undefined') {
      const opened = await openDatabase()
      slots = opened.slots
      opened.db.close()
    }
  } catch { /* A rehearsal can use the local mirror when the career cannot be opened. */ }
  const saved = mergeLegacy(slots)
  const { muted, effectsLevel, reducedMotion, leftHanded } =
    new SaveJournal({ get: key => saved.get(key), set() {} }).data.profile
  const journal = SaveJournal.temporary()
  journal.commit({profile:{...journal.data.profile,muted,effectsLevel,reducedMotion,leftHanded},run:null})
  return journal
}

function writeSlots(db: IDBDatabase, updates: Updates, baseRevision: number) {
  return new Promise<Slots>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite', { durability: 'strict' })
    const store = transaction.objectStore(storeName)
    let failure: unknown
    let result: Slots = new Map()
    transaction.onabort = () => reject(failure ?? transaction.error ?? new Error('Checkpoint write was aborted'))
    transaction.oncomplete = () => resolve(result)
    readSlots(store, indexed => {
      try {
        result = mergeLegacy(indexed)
        for (const raw of result.values()) checkRevision(raw, baseRevision)
        const changes = new Map(updates)
        for (const [key, value] of result) {
          // Also migrate a valid legacy slot so it remains a usable backup.
          if (!changes.has(key) && value !== indexed.get(key) && checkpointRevision(value) !== undefined) {
            changes.set(key, value)
          }
        }
        for (const [key, value] of changes) {
          store.put(value, key)
          result.set(key, value)
        }
      } catch (error) {
        failure = error
        transaction.abort()
      }
    })
  })
}

export async function openWebStorage(): Promise<StoragePort> {
  let opened: Awaited<ReturnType<typeof openDatabase>>
  try {
    if (typeof indexedDB === 'undefined') return fallbackStorage
    opened = await openDatabase()
  } catch (error) {
    // The mirror is a compatibility fallback when IndexedDB is unavailable to this page.
    if (error instanceof DOMException && (error.name === 'SecurityError' || error.name === 'NotSupportedError')) {
      return fallbackStorage
    }
    throw error
  }
  const { db, slots } = opened
  let cached = mergeLegacy(slots)
  return {
    get: key => cached.get(key),
    async write(updates: Updates, baseRevision: number) {
      cached = await writeSlots(db, updates, baseRevision)
      try { await fallbackStorage.write(updates, baseRevision) } catch { /* IndexedDB already committed. */ }
    },
  }
}
