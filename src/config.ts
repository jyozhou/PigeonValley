export const WIDTH = 360
export const HEIGHT = 640
export const COMBAT_VIEW = { x: 0, y: 0, w: WIDTH, h: HEIGHT }
export const FIELD = { x: 12, y: 106, w: 560, h: 640 }
export const COMBAT_ZOOM = .68
export const TICK_MS = 1000 / 60
export const MAX_HP = 5
export const PLAYER_RADIUS = 7
export const CHARGE_STAGES = [
  { ms: 600, bonusDamage: 0 },
  { ms: 1350, bonusDamage: 1 },
  { ms: 2100, bonusDamage: 2 },
] as const

const jumpTempo = 0.63

export const feel = {
  aimDeadZone: 8,
  aimRecenterDistance: 4,
  holdPreviewMs: 110,
  flightSpeed: 345,
  turnWindowTicks: 18,
  tapHopSpeed: 114 * jumpTempo,
  aimDriftSpeed: 46,
  gravity: 415,
  groundFriction: 2000,
  stompMinSpeed: 36 * jumpTempo,
  stompBounceSpeed: 252 * jumpTempo,
  stompProtectionTicks: 27,
  stompBossDamage: 6,
  invulnerableTicks: 77,
}
