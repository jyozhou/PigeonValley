import { TICK_MS } from '../config.ts'

export function drawCadence() {
  let due = -Infinity
  return (now: number) => {
    if (now < due - TICK_MS * 2 || now >= due + TICK_MS) due = now
    // Tolerate the rounding of the animation callback and the native millisecond clock.
    if (now + 1 < due) return false
    due += TICK_MS
    return true
  }
}
