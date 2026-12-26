import { TICK_MS } from '../config.ts'
import type { Game } from '../game.ts'

// Only the painter is throttled. Input, saves and the fixed simulation keep their own clocks.
export function drawCadence() {
  let due = -Infinity
  let previous = 0
  return (now: number, game: Game) => {
    const active = game.inBattle && (!game.battle?.result || game.scene === 'field')
    const interval = active || game.transition || game.interacting ? TICK_MS :
      (game.scene === 'title' || game.scene === 'birdBook') && !game.settings.reducedMotion ? TICK_MS * 2 : TICK_MS * 4
    if (interval !== previous || now < due - interval * 2 || now >= due + interval) due = now
    previous = interval
    // Tolerate the rounding of the animation callback and the native millisecond clock.
    if (now + 1 < due) return false
    due += interval
    return true
  }
}
