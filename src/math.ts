export interface Point { x: number; y: number }
export interface Rect extends Point { w: number; h: number }

export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))
export const inside = (p: Point, r: Rect) =>
  p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export function pointAt(from: Point, to: Point, fraction: number): Point {
  return { x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction }
}
export const direction = (angle: number): Point => ({ x: Math.cos(angle), y: Math.sin(angle) })
export const angleTo = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x)
export const pad = (r: Rect, radius: number): Rect =>
  ({ x: r.x - radius, y: r.y - radius, w: r.w + radius * 2, h: r.h + radius * 2 })

/** Fraction along a segment where it first intersects a rectangle. */
export function segmentRect(from: Point, to: Point, r: Rect): number {
  const right = r.x + r.w, bottom = r.y + r.h
  if ((from.x < r.x && to.x < r.x) || (from.x > right && to.x > right) ||
      (from.y < r.y && to.y < r.y) || (from.y > bottom && to.y > bottom)) return Infinity
  let enter = 0
  let exit = 1
  const dx = to.x - from.x
  if (dx !== 0) {
    const a = (r.x - from.x) / dx
    const b = (right - from.x) / dx
    enter = Math.max(enter, Math.min(a, b))
    exit = Math.min(exit, Math.max(a, b))
  }
  const dy = to.y - from.y
  if (dy !== 0) {
    const a = (r.y - from.y) / dy
    const b = (bottom - from.y) / dy
    enter = Math.max(enter, Math.min(a, b))
    exit = Math.min(exit, Math.max(a, b))
  }
  return enter <= exit ? enter : Infinity
}

export function segmentCircle(from: Point, to: Point, center: Point, radius: number): number {
  const x = from.x - center.x
  const y = from.y - center.y
  const dx = to.x - from.x
  const dy = to.y - from.y
  const offset = x * x + y * y - radius * radius
  if (offset <= 0) return 0
  const speed = dx * dx + dy * dy
  const dot = x * dx + y * dy
  const disc = dot * dot - speed * offset
  if (speed === 0 || disc < 0) return Infinity
  const enter = (-dot - Math.sqrt(disc)) / speed
  return enter >= 0 && enter <= 1 ? enter : Infinity
}

export function randomSource(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = Math.imul(state ^ (state >>> 15), state | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function parseRunSeed(value: unknown): number | undefined {
  if (typeof value !== 'string' || !/^\d{1,10}$/.test(value)) return
  const seed = Number(value)
  return seed <= 0xffffffff ? seed : undefined
}
