export const WIDTH = 360
export const HEIGHT = 640
export const COMBAT_VIEW = { x: 0, y: 0, w: WIDTH, h: HEIGHT }
export const FIELD = { x: 12, y: 106, w: 560, h: 640 }
export const COMBAT_ZOOM = .68
export const TICK_MS = 1000 / 60
export const MAX_HP = 5
export const PLAYER_RADIUS = 7
export const CHARGE_STAGES = [
  { ms: 230, bonusDamage: 0 },
  { ms: 530, bonusDamage: 1 },
  { ms: 830, bonusDamage: 2 },
] as const

export const feel = {
  aimDeadZone: 17,
  holdPreviewMs: 75,
  flightSpeed: 510,
  flightTicks: 18,
  tapHopSpeed: 124,
  aimDriftSpeed: 46,
  gravity: 610,
  maxFallSpeed: 385,
  stompMinSpeed: 36,
  stompBounceSpeed: 252,
  stompProtectionTicks: 27,
  stompBossDamage: 6,
  invulnerableTicks: 77,
}
