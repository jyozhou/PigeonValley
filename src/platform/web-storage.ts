import { CheckpointConflict, checkpointRevision, checkpointSlots, SaveJournal, type StoragePort } from '../save.ts'

const databaseName = 'pigeon-valley-checkpoints'
const storeName = 'slots'
const startupTimeout = 8500
type Slots = Map<string, string>

const legacyStorage = {
  get: (key: string) => localStorage.getItem(key) ?? undefined,
  set: (key: string, value: string) => localStorage.setItem(key, value),
}

function readLegacy(key: string) {
  try { return legacyStorage.get(key) } catch { return undefined }
}

function readSlots(store: IDBObjectStore, ready: (slots: Slots) => void) {
  const slots: Slots = new Map()
  let remaining = checkpointSlots.length
  for (const key of checkpointSlots) {
    const request = store.get(key)
    request.onsuccess = () => {
      if (typeof request.result === 'string') slots.set(key, request.result)
      if (--remaining === 0) ready(slots)
    }
  }
}

function mergeLegacy(indexed: Slots) {
  const slots: Slots = new Map()
  for (const key of checkpointSlots) {
    const stored = indexed.get(key)
    const legacy = readLegacy(key)
    const storedRevision = checkpointRevision(stored) ?? -1
    const legacyRevision = checkpointRevision(legacy) ?? -1
    // Keep unreadable text so the journal can tell the player it recovered.
    const chosen = storedRevision === -1 && legacyRevision === -1
      ? (stored || legacy) ?? stored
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

type Updates = readonly (readonly [string, string])[]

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
  const { music, muted, musicLevel, effectsLevel, reducedMotion, leftHanded } =
    new SaveJournal({ get: key => saved.get(key), set() {} }).data.profile
  const scratch: Slots = new Map()
  const journal = new SaveJournal({ get: key => scratch.get(key), set: (key,value) => { scratch.set(key,value) } })
  journal.commit({profile:{...journal.data.profile,music,muted,musicLevel,effectsLevel,reducedMotion,leftHanded},run:null})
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
        if ([...result.values()].some(raw => (checkpointRevision(raw) ?? -1) > baseRevision)) {
          throw new CheckpointConflict('A newer checkpoint exists in another tab')
        }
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
    if (typeof indexedDB === 'undefined') return legacyStorage
    opened = await openDatabase()
  } catch (error) {
    // The mirror is a compatibility fallback when IndexedDB is unavailable to this page.
    if (error instanceof DOMException && (error.name === 'SecurityError' || error.name === 'NotSupportedError')) {
      return legacyStorage
    }
    throw error
  }
  const { db, slots } = opened
  let cached = mergeLegacy(slots)
  return {
    get: key => cached.get(key),
    async write(updates: Updates, baseRevision: number) {
      cached = await writeSlots(db, updates, baseRevision)
      for (const [key, value] of updates) {
        try {
          if ((checkpointRevision(readLegacy(key)) ?? -1) <= (checkpointRevision(value) ?? -1)) {
            legacyStorage.set(key, value)
          }
        } catch { /* IndexedDB already committed. */ }
      }
    },
  }
}
