import { MAX_HP } from './config.ts'
import { instrumentById, roomById } from './content.ts'

export interface StoragePort {
  get(key: string): string | undefined
  set(key: string, value: string): void
}

export interface Profile {
  muted: boolean
  tutorial: boolean
  wins: number
  losses: number
}

interface RunBase {
  seed: number
  room: string
  depth: 0 | 1 | 2
  hp: number
  instrument: string
}
export type Run = RunBase & ({ phase: 'battle' | 'route' } | { phase: 'reward'; offer: string })
export interface Save { profile: Profile; run: Run | null }
type Envelope = Save & { version: 2; revision: number }

const defaults: Profile = { muted: false, tutorial: false, wins: 0, losses: 0 }
const keys = ['pigeon-valley.a', 'pigeon-valley.b']
const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function validRun(value: unknown): value is Run | null {
  if (value === null) return true
  if (!object(value)) return false
  const { seed, room, depth, hp, instrument, phase, offer } = value
  if (!count(seed) || seed > 0xffffffff || !count(hp) || hp < 1 || hp > MAX_HP ||
      typeof room !== 'string' || typeof instrument !== 'string' || !instrumentById(instrument)) return false
  const definition = roomById(room)
  if (!definition) return false
  if (depth === 0 && room !== 'gate') return false
  if (depth === 1 && (room === 'gate' || definition.kind !== 'combat')) return false
  if (depth === 2 && (definition.kind !== 'boss' || phase !== 'battle')) return false
  if (depth !== 0 && depth !== 1 && depth !== 2) return false
  return phase === 'battle' || phase === 'route' ||
    (phase === 'reward' && typeof offer === 'string' && definition.rewardIds.includes(offer))
}

function decode(raw: string | undefined): Envelope | undefined {
  if (!raw) return undefined
  try {
    const value: unknown = JSON.parse(raw)
    if (!object(value) || !count(value.revision) || !object(value.profile)) return undefined
    if (value.version !== 1 && value.version !== 2) return undefined
    const profile = { ...defaults, ...value.profile }
    if (typeof profile.muted !== 'boolean' || typeof profile.tutorial !== 'boolean' ||
        !count(profile.wins) || !count(profile.losses)) return undefined
    const run = value.version === 1 && value.run === undefined ? null : value.run
    if (!validRun(run)) return undefined
    return { version: 2, revision: value.revision, profile, run }
  } catch {
    return undefined
  }
}

/** Store profile and checkpoint as one transaction, retaining the previously written slot. */
export class SaveJournal {
  private current: Envelope = { version: 2, revision: 0, profile: { ...defaults }, run: null }
  private slot = -1
  readonly recovered: boolean

  constructor(private readonly storage: StoragePort) {
    let unreadable = false
    keys.forEach((key, index) => {
      try {
        const raw = storage.get(key)
        const entry = decode(raw)
        if (raw && !entry) unreadable = true
        if (entry && (this.slot === -1 || entry.revision > this.current.revision)) {
          this.current = entry
          this.slot = index
        }
      } catch {
        unreadable = true
      }
    })
    this.recovered = unreadable
  }

  get data(): Readonly<Save> { return this.current }

  commit(save: Save) {
    const next: Envelope = { ...save, version: 2, revision: this.current.revision + 1 }
    const raw = JSON.stringify(next)
    if (!decode(raw)) throw new Error('Invalid game checkpoint')
    const slot = this.slot === 0 ? 1 : 0
    this.storage.set(keys[slot], raw)
    if (this.current.run && !save.run) {
      try {
        // A corrupt newest slot must not resurrect a settled run.
        this.storage.set(keys[slot === 0 ? 1 : 0], raw)
      } catch {
        // The new revision is already committed and takes precedence on reload.
      }
    }
    this.current = next
    this.slot = slot
  }
}
