import { migrateCheckpoint } from './compat/save.ts'
import { count, defaults, normalizeProfile, object, validRun, type Save } from './save-schema.ts'

export { expeditionRoom, MAX_LIFE_BONUS, PURSE_LIMIT } from './save-schema.ts'
export type { FlightRecord, Offer, Profile, Run, RunBase, Save } from './save-schema.ts'

type CheckpointUpdate = readonly [key: string, value: string]
export type StoragePort = { get(key: string): string | undefined } & (
  | { set(key: string, value: string): void }
  | { write(updates: readonly CheckpointUpdate[], baseRevision: number): Promise<void> }
)

export class CheckpointConflict extends Error {}

const version = 9
type Envelope = Save & { version: typeof version; revision: number }
export const checkpointSlots = ['pigeon-valley.a', 'pigeon-valley.b'] as const

export function isFutureCheckpoint(raw: string | undefined): boolean {
  if (!raw) return false
  try {
    const value: unknown = JSON.parse(raw)
    return object(value) && count(value.version) && value.version > version
  } catch { return false }
}

function decode(raw: string | undefined): Envelope | undefined {
  if (!raw) return undefined
  try {
    const value: unknown = JSON.parse(raw)
    if (!object(value) || !count(value.revision) || !object(value.profile) || Array.isArray(value.profile)) return undefined
    if (!count(value.version) || value.version < 1 || value.version > version) return undefined
    const { music, musicLevel, ...savedProfile } = value.profile
    const candidate = { ...defaults, ...savedProfile }
    const run = value.version < version ? migrateCheckpoint(value.version, candidate, value.run) : value.run
    const profile = normalizeProfile(candidate)
    if (!profile || !validRun(run)) return undefined
    return { version, revision: value.revision, profile, run }
  } catch {
    return undefined
  }
}

export function checkpointRevision(raw: string | undefined) { return decode(raw)?.revision }

/** Store profile and checkpoint as one transaction, retaining the previously written slot. */
export class SaveJournal {
  private current: Envelope = { version, revision: 0, profile: { ...defaults, bosses: [] }, run: null }
  private slot = -1
  private writing = false
  readonly recovered: boolean
  readonly issue?: 'read-error' | 'future' | 'unreadable'

  static temporary() { return new SaveJournal(null) }
  get temporary() { return this.storage === null }
  reload() { return new SaveJournal(this.storage) }

  constructor(private readonly storage: StoragePort | null) {
    let unreadable = false
    for (const [index, key] of checkpointSlots.entries()) {
      try {
        const raw = storage?.get(key)
        if (raw === undefined) continue
        const entry = decode(raw)
        if (!entry) {
          if (isFutureCheckpoint(raw)) this.issue = 'future'
          else unreadable = true
        } else if (this.slot === -1 || entry.revision > this.current.revision) {
          this.current = entry
          this.slot = index
        }
      } catch {
        this.issue = 'read-error'
      }
    }
    if (!this.issue && unreadable && this.slot === -1) this.issue = 'unreadable'
    this.recovered = unreadable && !this.issue
  }

  get data(): Readonly<Save> { return this.current }

  commit(save: Save): void | Promise<void> {
    if (this.issue) throw new Error('Cannot overwrite a protected checkpoint')
    if (this.writing) throw new Error('A checkpoint write is already in progress')
    const { revision, run } = this.current
    const next: Envelope = { ...save, version, revision: revision + 1 }
    const raw = JSON.stringify(next)
    const validated = decode(raw)
    if (!validated) throw new Error('Invalid game checkpoint')
    if (!this.storage) {
      this.current = validated
      return
    }
    const slot = this.slot === 0 ? 1 : 0
    const settled = run !== null && next.run === null
    const storage = this.storage
    this.writing = true
    if ('write' in storage) {
      const updates: CheckpointUpdate[] = [[checkpointSlots[slot], raw]]
      if (settled) updates.push([checkpointSlots[1 - slot], raw])
      return this.persist(() => storage.write(updates, revision), validated, slot)
    }
    try {
      storage.set(checkpointSlots[slot], raw)
      if (settled) {
        try {
          // A corrupt newest slot must not resurrect a settled run.
          storage.set(checkpointSlots[1 - slot], raw)
        } catch {
          // The primary write already takes precedence on reload.
        }
      }
      this.current = validated
      this.slot = slot
    } finally {
      this.writing = false
    }
  }

  private async persist(write: () => Promise<void>, next: Envelope, slot: number) {
    try {
      await write()
      this.current = next
      this.slot = slot
    } finally {
      this.writing = false
    }
  }
}
