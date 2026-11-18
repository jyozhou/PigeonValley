import { feel } from './config.ts'
import { angleTo, distance, type Point } from './math.ts'

export type Contact = { kind: 'down' | 'move' | 'up' | 'cancel'; id: number; point: Point; ms: number }
export type Command =
  | { kind: 'dash'; angle: number }
  | { kind: 'tap'; point: Point }
  | { kind: 'aim' | 'release'; angle?: number }
  | { kind: 'cancel' }

interface ActiveTouch {
  id: number
  start: Point
  since: number
  phase: 'pending' | 'charge' | 'swipe'
  angle?: number
}

export class Gesture {
  private touch?: ActiveTouch
  constructor(private readonly emit: (command: Command) => void) {}

  get phase() { return this.touch?.phase ?? 'idle' }

  advance(ms: number) {
    const touch = this.touch
    if (touch?.phase === 'pending' && ms - touch.since >= feel.holdMs) {
      touch.phase = 'charge'
      this.emit({ kind: 'aim' })
    }
  }

  contact(event: Contact) {
    if (event.kind === 'down') {
      if (!this.touch) this.touch = { id: event.id, start: event.point, since: event.ms, phase: 'pending' }
      return
    }
    const touch = this.touch
    if (!touch || touch.id !== event.id) return
    if (event.kind === 'cancel') {
      this.cancel()
      return
    }
    this.advance(event.ms)
    const length = distance(touch.start, event.point)
    if (touch.phase === 'pending' && length >= feel.swipeDistance) {
      touch.phase = 'swipe'
      this.emit({ kind: 'dash', angle: angleTo(touch.start, event.point) })
    } else if (touch.phase === 'charge' && length >= feel.aimDeadZone) {
      touch.angle = angleTo(touch.start, event.point)
      this.emit({ kind: 'aim', angle: touch.angle })
    }
    if (event.kind !== 'up') return
    if (touch.phase === 'charge') this.emit({ kind: 'release', angle: touch.angle })
    if (touch.phase === 'pending') this.emit({ kind: 'tap', point: event.point })
    this.touch = undefined
  }

  cancel() {
    this.touch = undefined
    this.emit({ kind: 'cancel' })
  }
}
