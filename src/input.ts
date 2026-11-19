import { CHARGE_STAGES, feel } from './config.ts'
import { angleTo, distance, type Point } from './math.ts'

export type Contact = { kind: 'down' | 'move' | 'up' | 'cancel'; id: number; point: Point; ms: number }
export interface AimInput { angle?: number; heldMs: number }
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
  dragged: boolean
  angle?: number
}

export class Gesture {
  private touch?: ActiveTouch
  constructor(private readonly emit: (command: Command) => void, private readonly firstChargeMs: () => number | undefined = () => undefined) {}

  get phase() { return this.touch ? (this.touch.aiming ? 'aim' : 'pending') : 'idle' }

  advance(ms: number) {
    const touch = this.touch
    if (!touch) return
    const heldMs = Math.max(0, ms - touch.since)
    if (!touch.aiming && heldMs < feel.holdPreviewMs) return
    touch.aiming = true
    this.emit({ kind: 'aim', angle: touch.angle, heldMs })
  }

  contact(event: Contact) {
    if (event.kind === 'down') {
      if (!this.touch) {
        this.touch = { id: event.id, start: event.point, since: event.ms, aiming: false, dragged: false }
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
    const angle = distance(touch.start, event.point) >= feel.aimDeadZone
      ? angleTo(touch.start, event.point) : undefined
    touch.angle = angle
    touch.dragged ||= angle !== undefined
    if (event.kind === 'up') {
      this.touch = undefined
      if (touch.dragged || heldMs >= (this.firstChargeMs() ?? CHARGE_STAGES[0].ms)) this.emit({ kind: 'release', angle, heldMs })
      else {
        if (touch.aiming) this.emit({ kind: 'cancel' })
        this.emit({ kind: 'tap' })
      }
    } else {
      touch.aiming ||= touch.dragged || heldMs >= feel.holdPreviewMs
      if (touch.aiming) this.emit({ kind: 'aim', angle, heldMs })
    }
  }

  cancel() {
    this.touch = undefined
    this.emit({ kind: 'cancel' })
  }
}
