import type { Room } from './content.ts'
import { clamp, randomSource, type Rect } from './math.ts'
import type { RoomForm } from './room-cards.ts'

type Context = CanvasRenderingContext2D
type Landmark = 'bridge' | 'bells' | 'rack' | 'lift'
type Fixture = {
  blocks: readonly Rect[]
  bounds: Rect
  landmark: Landmark
  roll: () => number
}

function box(ctx: Context, x: number, y: number, w: number, h: number, color: string) {
  if (w <= 0 || h <= 0) return
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function stroke(ctx: Context, points: readonly number[], color: string, width = 1) {
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function shape(ctx: Context, points: readonly number[], color: string) {
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function touches(a: Rect, b: Rect) {
  const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return x >= 0 && y >= 0 && (x > 0 || y > 0)
}

function formations(blocks: readonly Rect[]): Rect[][] {
  const groups: Rect[][] = []
  const remaining = new Set(blocks)
  for (const first of remaining) {
    remaining.delete(first)
    const connected = [first]
    for (const piece of connected) {
      for (const block of remaining) if (touches(piece, block)) {
        connected.push(block)
        remaining.delete(block)
      }
    }
    groups.push(connected)
  }
  return groups
}

function envelope(blocks: readonly Rect[]): Rect {
  const x = Math.min(...blocks.map(block => block.x))
  const y = Math.min(...blocks.map(block => block.y))
  return {
    x, y,
    w: Math.max(...blocks.map(block => block.x + block.w)) - x,
    h: Math.max(...blocks.map(block => block.y + block.h)) - y,
  }
}

function cable(ctx: Context, x: number, y: number, endX: number, endY: number, sag: number, color: string, width = 1.2) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo((x + endX) / 2, Math.max(y, endY) + sag, endX, endY)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function bell(ctx: Context, x: number, y: number, r: number) {
  stroke(ctx, [x, y - r * .84, x, y - r * .29], '#b5ad8696', 1.8)
  shape(ctx, [x, y - r * .37, x + r * .25, y - r * .17, x + r * .48, y + r * .35,
    x + r * .62, y + r * .44, x + r * .45, y + r * .55, x - r * .45, y + r * .55,
    x - r * .62, y + r * .44, x - r * .43, y + r * .27, x - r * .2, y - r * .22], '#8f876b88')
  shape(ctx, [x - r * .31, y + r * .41, x - r * .1, y - r * .19, x + r * .02, y - r * .24,
    x + r * .24, y + r * .42], '#ceb98762')
  stroke(ctx, [x - r * .53, y + r * .44, x + r * .54, y + r * .44], '#d1b8918c')
  stroke(ctx, [x, y + r * .54, x, y + r * .74], '#a389768c', 1.7)
}

function flag(ctx: Context, x: number, y: number, face: number) {
  stroke(ctx, [x, y, x, y + 16], '#87a18f70')
  shape(ctx, [x, y + 3, x + face * 12, y + 10, x + face * 20, y + 8,
    x + face * 16, y + 15, x + face * 22, y + 17, x + face * 11, y + 17, x, y + 11], '#c7ab7980')
  stroke(ctx, [x + face * 4, y + 8, x + face * 9, y + 11, x + face * 14, y + 12], '#f0d49a55')
}

// Scenic fittings sit behind the solid deck. Their translucent contours distinguish them from cover.
function fittings(ctx: Context, { bounds, landmark, roll }: Fixture, room: Rect, form: RoomForm) {
  const { x, y, w, h } = bounds
  const right = x + w, bottom = y + h
  if (landmark === 'bridge') {
    const side = roll() < .5 ? -1 : 1
    const tip = side < 0 ? x : right
    const length = Math.min(w * .68, form === 'flat' ? 78 : 56)
    cable(ctx, tip - side * 9, y + h * .36, tip + side * length, bottom + 15, 19, '#a4aa915e')
    cable(ctx, tip - side * 12, y + h * .55, tip + side * (length - 10), bottom + 18, 14, '#182b386c', 2)
    flag(ctx, tip + side * length * .36, bottom + 14, side)
    if (form === 'wide') {
      const far = side < 0 ? right : x
      cable(ctx, far + side * 7, bottom - 3, far - side * length * .56, bottom + 20, 16, '#9da79060')
      stroke(ctx, [tip + side * length, bottom + 15, tip + side * (length - 3), bottom + 23], '#babc9d5b')
    }
  } else if (landmark === 'bells') {
    const size = clamp(w * .18, 13, form === 'shaft' ? 25 : 33)
    const center = x + w * (.36 + roll() * .24)
    const height = bottom + size * .68
    stroke(ctx, [center - size * .83, bottom - 1, center - size * .83, height - 7,
      center, height - size * .42, center + size * .83, height - 7, center + size * .83, bottom - 1], '#a6ada169')
    bell(ctx, center, height, size)
    if (form === 'compact') bell(ctx, center - size * 1.33, height + 1, size * .63)
    else {
      flag(ctx, center + size * 1.18, bottom + 5, 1)
      if (form === 'shaft') {
        stroke(ctx, [center, height + size * .72, center, height + size * 1.34], '#ad93716b')
        shape(ctx, [center, height + size * 1.16, center + 3, height + size * 1.34,
          center, height + size * 1.55, center - 3, height + size * 1.34], '#aa9c776c')
      }
    }
  } else if (landmark === 'lift') {
    const length = form === 'shaft' ? 78 : form === 'flat' ? 23 : 50
    const anchor = Math.max(room.y + 18, y - length)
    for (const px of [x + w * .15, x + w * .85]) {
      stroke(ctx, [px + 3, anchor, px + 3, y - 6, px, y + 1], '#1b2234a6', 4)
      stroke(ctx, [px, anchor, px, y + 1], '#b6978074', 1.5)
      for (let py = anchor + 4; py < y - 6; py += 7) {
        box(ctx, px - 1.7, py, 3.4, 2, '#c1a78b69')
      }
    }
    if (form === 'shaft') cable(ctx, x + w * .12, anchor + 10, x + w * .87, anchor + 4, 11, '#b09a8759')
    if (form === 'compact') cable(ctx, x + w * .15, bottom, x + w * .85, bottom, 17, '#a87c686f')
  } else if (w > 48) {
    // The cooling braid is a thin cable rather than a second platform.
    const rise = Math.min(33, 11 + h * .17)
    cable(ctx, x + 11, bottom - 2, right - 11, bottom - 2, rise, '#9c695a70', 1.5)
    cable(ctx, x + 15, bottom - 1, right - 15, bottom - 1, rise - 5, '#513d5772')
  }
}

type Surface = { low: number; high: number }

function exposedTop(block: Rect, group: readonly Rect[]): Surface[] {
  let segments = [{ low: block.x, high: block.x + block.w }]
  for (const other of group) {
    if (other === block || other.y >= block.y || other.y + other.h < block.y) continue
    segments = segments.flatMap(({ low, high }) => {
      const left = Math.max(low, other.x), right = Math.min(high, other.x + other.w)
      if (left >= right) return [{ low, high }]
      return [{ low, high: left }, { low: right, high }].filter(segment => segment.high > segment.low)
    })
  }
  return segments
}

function valleyFace(ctx: Context, { bounds, landmark, roll }: Fixture) {
  const { x, y, w, h } = bounds
  box(ctx, x, y, w, h, landmark === 'bridge' ? '#45474b' : '#354e58')
  for (let py = y + 6, row = 0; py < y + h; py += landmark === 'bridge' ? 15 : 18, row++) {
    for (let px = x - (row % 2) * 14; px < x + w;) {
      const length = (landmark === 'bridge' ? 16 : 23) + Math.floor(roll() * 16)
      const tone = roll()
      const top = py + (tone < .3 ? 1 : 0)
      const color = landmark === 'bridge' ? tone < .44 ? '#6a5d50' : '#534f48' :
        tone < .55 ? '#47636a' : '#526f71'
      shape(ctx, [px, top + 2, px + 4, top, px + length - 2, top, px + length, top + 4,
        px + length - 3, top + 12, px + 2, top + 14], color)
      stroke(ctx, [px + 5, top + 2, px + length * .51, top + 2, px + length - 4, top + 3], '#a29a7a66')
      if (tone > .32) {
        stroke(ctx, [px + 3, top + 9, px + length * .39, top + 8, px + length * .57, top + 10,
          px + length - 5, top + 8], '#263b436a')
      }
      px += length
    }
  }
  for (const px of [x + w * .15, x + w * .84]) {
    box(ctx, px - 3, y + 3, 6, h - 4, '#23384499')
    box(ctx, px - 2, y + 3, 3, h - 5, '#8e8a6e')
    for (let py = y + 7; py < y + h; py += 13) box(ctx, px - 1, py, 2, 2, '#c9bb8d')
  }
  if (landmark === 'bells' && h > 30) {
    const mx = x + w * .5, height = Math.min(65, h - 12), py = y + (h - height) * .53
    const radius = Math.min(w * .20, 23)
    shape(ctx, [mx - radius, py + height, mx - radius, py + radius, mx, py,
      mx + radius, py + radius, mx + radius, py + height], '#263b48')
    stroke(ctx, [mx - radius, py + height, mx - radius, py + radius, mx, py,
      mx + radius, py + radius, mx + radius, py + height], '#718c84', 2)
    bell(ctx, mx, py + height * .58, Math.min(radius, height * .38))
  }
}

function kilnFace(ctx: Context, { bounds, landmark, roll }: Fixture, form: RoomForm) {
  const { x, y, w, h } = bounds
  box(ctx, x, y, w, h, '#463747')
  for (let py = y + 5, row = 0; py < y + h; py += 19, row++) {
    for (let px = x - (row % 2) * 13; px < x + w; px += 28) {
      const tone = roll()
      box(ctx, px + 1, py, 26, 17, tone < .45 ? '#594752' : '#684d54')
      stroke(ctx, [px + 3, py + 2, px + 23, py + 2], '#a9817090')
      for (const ox of [4, 21]) box(ctx, px + ox, py + 4, 2, 2, '#c39a7d')
      if (landmark === 'lift') {
        box(ctx, px + 7, py + 7, 14, 4, '#362b3a')
        box(ctx, px + 7, py + 7, 11, 1, '#c3916b9c')
      } else {
        box(ctx, px + 8, py + 6, 13, 9, '#3a2b3c')
        const center = px + 10
        for (let i = 0; i < 4; i++) {
          box(ctx, center + i * 2.5, py + 7, 1.5, 7, i === 1 ? '#ca8864' : '#915755')
        }
      }
    }
  }
  if (landmark === 'rack' && h > 48) {
    const middle = x + w * .5
    box(ctx, middle - 4, y + 8, 8, h - 12, '#302736')
    box(ctx, middle - 1.25, y + 8, 2.5, h - 12, '#ad7a66')
    for (let py = y + 16; py < y + h - 5; py += 20) {
      const radius = form === 'flat' ? 5 : 3.7
      shape(ctx, [middle, py - radius, middle + radius, py, middle, py + radius, middle - radius, py], '#d39a74')
    }
  }
  if (landmark === 'lift' && w > 45 && form === 'flat') {
    const middle = x + w / 2, panel = y + Math.min(10, h * .7)
    box(ctx, x + 3, panel - 3, w - 6, 6, '#3d3341')
    stroke(ctx, [x + 8, panel, middle - 13, panel], '#bf826681', 1.4)
    stroke(ctx, [middle + 13, panel, x + w - 8, panel], '#bf826681', 1.4)
    stroke(ctx, [middle - 7, panel, middle, panel + 2, middle + 7, panel], '#d8aa80', 1.4)
  }
}

function tideFace(ctx: Context, { bounds, roll }: Fixture) {
  const { x, y, w, h } = bounds
  box(ctx, x, y, w, h, '#364d5d')
  for (let row = y + 5; row < y + h; row += 13) {
    const shift = 9 + roll() * 14
    for (let start = x - shift; start < x + w; start += 30) {
      box(ctx, start, row, 29, 12, roll() < .3 ? '#547275' : '#405d69')
      box(ctx, start + 3, row + 2, 22, 1.1, '#adc6b665')
    }
  }
  for (let beam = x + 7; beam < x + w - 4; beam += 46) {
    box(ctx, beam, y + 3, 5, h - 4, '#34525d')
    box(ctx, beam + 1, y + 3, 1.2, h - 4, '#9bb8ac')
    if (h > 16) shape(ctx, [beam + 2, y + 6, beam + 5, y + 10, beam + 2, y + 14, beam - 1, y + 10], '#d0d0a4')
  }
}

function solidFixture(ctx: Context, fixture: Fixture, form: RoomForm, hollow: boolean, tidal: boolean) {
  const { blocks, bounds, landmark } = fixture
  ctx.save()
  ctx.beginPath()
  for (const block of blocks) ctx.rect(block.x, block.y, block.w, block.h)
  ctx.clip()
  if (tidal) tideFace(ctx, fixture)
  else if (hollow) kilnFace(ctx, fixture, form)
  else valleyFace(ctx, fixture)
  const shade = ctx.createLinearGradient(0, bounds.y, 0, bounds.y + bounds.h)
  shade.addColorStop(0, '#dac6aa19')
  shade.addColorStop(.32, '#28374700')
  shade.addColorStop(1, '#1721325c')
  ctx.fillStyle = shade
  ctx.fillRect(bounds.x, bounds.y, bounds.w, bounds.h)
  for (const block of blocks) for (const { low, high } of exposedTop(block, blocks)) {
    const width = high - low
    box(ctx, low, block.y, width, 4, tidal ? '#729a9b' : hollow ? '#a67564' : landmark === 'bridge' ? '#9c9274' : '#81a193')
    box(ctx, low, block.y, width, 1.55, tidal ? '#d1e6d2' : hollow ? '#e1b58c' : '#c1d2ab')
    if (hollow) {
      for (let px = low + 6; px < high - 5; px += 15) box(ctx, px, block.y + 2, 2.2, 2, '#4c3640')
    } else {
      for (let px = low + 3; px < high - 4; px += 21) {
        box(ctx, px, block.y + 2, 6, 2.4, '#a5ab7c')
        box(ctx, px + 1, block.y + 4, 3, 2, '#6a8874')
      }
    }
  }
  ctx.restore()
}

export function paintFloatingTerrain(ctx: Context, room: Room, bounds: Rect, hollow: boolean, tidal = false) {
  const form: RoomForm = room.form ?? (bounds.h < 510 && bounds.w >= 700 ? 'flat' :
    bounds.w >= 700 ? 'wide' : bounds.h >= 790 ? 'shaft' : 'compact')
  const grouped = formations(room.platforms)
  let salt = 0
  for (const char of room.id) salt = Math.imul(salt, 31) + char.charCodeAt(0) | 0
  const fixtures: Fixture[] = grouped.map((blocks, index) => {
    const field = envelope(blocks)
    const tall = field.h > field.w * .48
    const firstLandmark = index === 0 && (form === 'shaft' || form === 'compact')
    const useRack = tall || (!firstLandmark && index % 2 === 1)
    const useBells = tall || firstLandmark || index % 3 === 2
    const landmark = hollow ? (useRack ? 'rack' : 'lift') : (useBells ? 'bells' : 'bridge')
    const roll = randomSource(salt ^ Math.imul(field.x, 73856093) ^ Math.imul(field.y, 83492791))
    return { blocks, bounds: field, landmark, roll }
  })
  for (const fixture of fixtures) fittings(ctx, fixture, bounds, form)
  for (const fixture of fixtures) solidFixture(ctx, fixture, form, hollow, tidal)
}
