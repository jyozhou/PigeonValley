import { CHARGE_STAGES, feel } from './config.ts'
import { angleTo, distance, type Point } from './math.ts'

export type Contact = { kind: 'down' | 'move' | 'up' | 'cancel'; id: number; point: Point; ms: number }
export interface AimInput { angle?: number; heldMs: number; dragDistance?: number }
export type Command =
  | { kind: 'tap' }
  | { kind: 'brace' }
  | ({ kind: 'aim' | 'release' } & AimInput)
  | { kind: 'cancel' }

interface ActiveTouch {
  id: number
  start: Point
  since: number
  aiming: boolean
  swiped: boolean
  angle?: number
  dragDistance?: number
}

export class Gesture {
  private touch?: ActiveTouch
  constructor(private readonly emit: (command: Command) => void, private readonly firstChargeMs: () => number | undefined = () => undefined,
    private readonly keepHeading: () => boolean = () => false) {}

  get phase() { return this.touch ? (this.touch.aiming ? 'aim' : 'pending') : 'idle' }

  advance(ms: number) {
    const touch = this.touch
    if (!touch) return
    const heldMs = Math.max(0, ms - touch.since)
    if (!touch.aiming && heldMs < feel.holdPreviewMs) return
    touch.aiming = true
    this.emit({ kind: 'aim', angle: touch.angle, heldMs, dragDistance: touch.dragDistance })
  }

  contact(event: Contact) {
    if (event.kind === 'down') {
      if (!this.touch) {
        this.touch = { id: event.id, start: event.point, since: event.ms, aiming: false, swiped: false }
        this.emit({ kind: 'brace' })
      }
      return
    }
    const touch = this.touch
    if (!touch || touch.id !== event.id) return
    if (event.kind === 'cancel') {
      this.cancel()
      return
    }
    const heldMs = Math.max(0, event.ms - touch.since)
    const span = distance(touch.start, event.point)
    // Once steering starts, keep it active until the finger returns close to its origin.
    const threshold = touch.angle === undefined ? feel.aimDeadZone : feel.aimRecenterDistance
    const angle = span >= threshold ? angleTo(touch.start, event.point) : this.keepHeading() ? touch.angle : undefined
    touch.angle = angle
    touch.dragDistance = angle === undefined ? undefined : span
    touch.swiped ||= angle !== undefined
    if (event.kind === 'up') {
      this.touch = undefined
      if (touch.swiped || heldMs >= (this.firstChargeMs() ?? CHARGE_STAGES[0].ms)) this.emit({ kind: 'release', angle, heldMs })
      else {
        if (touch.aiming && !this.keepHeading()) this.emit({ kind: 'cancel' })
        this.emit({ kind: 'tap' })
      }
    } else {
      touch.aiming ||= touch.swiped || heldMs >= feel.holdPreviewMs
      if (touch.aiming) this.emit({ kind: 'aim', angle, heldMs, dragDistance: touch.dragDistance })
    }
  }

  cancel() {
    this.touch = undefined
    this.emit({ kind: 'cancel' })
  }
}
