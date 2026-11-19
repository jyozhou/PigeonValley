import { clamp, randomSource, type Point, type Rect } from './math.ts'

type Context = CanvasRenderingContext2D
const sideDepth = 94
const roofDepth = 64
const groundDepth = 88
const stoneShadow = '#14222d'
const forgeShadow = '#201724'
const tideShadow = '#101d2c'

export function shellArea({ x, y, w, h }: Rect): Rect {
  return { x: x - sideDepth, y: y - roofDepth, w: w + sideDepth * 2, h: h + roofDepth + groundDepth }
}

function fill(ctx: Context, x: number, y: number, w: number, h: number, color: string) {
  if (w <= 0 || h <= 0) return
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function polygon(ctx: Context, color: string, points: readonly number[]) {
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function trace(ctx: Context, color: string, width: number, points: readonly number[]) {
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

// Paint the room beyond the cached strip when the viewport is larger than the room.
export function paintRoomExterior(ctx: Context, bounds: Rect, visible: Rect, hollow: boolean, tidal = false) {
  const area = shellArea(bounds)
  const shade = tidal ? tideShadow : hollow ? forgeShadow : stoneShadow
  const start = Math.max(visible.y, hollow ? area.y : bounds.y)
  const end = Math.min(visible.y + visible.h, area.y + area.h)
  fill(ctx, visible.x, start, area.x - visible.x, end - start, shade)
  fill(ctx, area.x + area.w, start, visible.x + visible.w - area.x - area.w, end - start, shade)
  if (hollow) fill(ctx, visible.x, visible.y, visible.w, area.y - visible.y, shade)
  fill(ctx, visible.x, area.y + area.h, visible.w, visible.y + visible.h - area.y - area.h, shade)
}

function cliff(ctx: Context, height: number, roll: () => number, joining: readonly number[]) {
  const rock = ctx.createLinearGradient(-sideDepth, 0, -4, 0)
  rock.addColorStop(0, stoneShadow)
  rock.addColorStop(.65, '#223541')
  rock.addColorStop(1, '#344b55')
  ctx.fillStyle = rock
  ctx.fillRect(-sideDepth, 0, sideDepth, height)
  const tones = ['#3d5760', '#2f4b55', '#3b535c', '#35515a']
  let top = 0
  while (top < height) {
    const span = Math.min(height - top, 28 + Math.floor(roll() * 43))
    const knee = 7 + Math.floor(roll() * 13)
    const reach = 25 + Math.floor(roll() * 35)
    const shade = tones[Math.floor(roll() * tones.length)]
    polygon(ctx, shade, [0, top, 0, top + span, -knee, top + span - 2, -reach, top + span * .77,
      -reach - 5, top + span * .42, -knee - 9, top + span * .17])
    trace(ctx, '#1d3542', 1.2, [-reach, top + span * .77, -knee, top + span - 2, 0, top + span])
    trace(ctx, '#668580', 1.1, [-knee - 6, top + span * .27, -knee * .52, top + 4, -1, top + 2])
    const crack = top + span * .58
    trace(ctx, '#203844', 1.1, [-reach + 5, crack + 7, -knee - 3, crack, -knee + 2, crack - 6, -1, crack - 5])
    for (let i = 0; i < 8; i++) {
      const x = -3 - roll() * (reach - 4)
      const y = top + roll() * span
      fill(ctx, x, y, 2 + roll() * 8, 1 + roll() * 2, i % 3 === 0 ? '#77958a70' : '#1b35454f')
    }
    top += span
  }
  for (const y of joining) {
    polygon(ctx, '#1f3741', [-2, y, -2, y + 30, -17, y + 22, -31, y + 5, -25, y - 2])
    fill(ctx, -29, y - 1, 29, 4, '#799789')
    fill(ctx, -24, y + 4, 20, 3, '#91a67f')
    trace(ctx, '#56786e', 1.2, [-22, y + 8, -19, y + 17, -14, y + 22, -13, y + 28])
  }
}

function windCeiling(ctx: Context, width: number, roll: () => number) {
  const mist = ctx.createLinearGradient(0, -34, 0, 0)
  mist.addColorStop(0, '#9dd9cf00')
  mist.addColorStop(.55, '#9dd9cf24')
  mist.addColorStop(1, '#7daea71f')
  ctx.fillStyle = mist
  ctx.fillRect(0, -34, width, 34)
  for (let x = 0; x < width - 1;) {
    const end = Math.min(width, x + 83 + roll() * 103)
    const n = end - x
    const peak = 18 + roll() * 22
    ctx.beginPath()
    ctx.moveTo(x, -6)
    ctx.quadraticCurveTo(x + n * .27, -peak, x + n * .53, -11)
    ctx.quadraticCurveTo(x + n * .77, -.4, end, -6)
    ctx.strokeStyle = '#a1d8cb55'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.strokeStyle = '#c8e3c88f'
    ctx.lineWidth = 1.25
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x + n * .09, -10)
    ctx.quadraticCurveTo(x + n * .39, -peak - 11, x + n * .76, -19)
    ctx.strokeStyle = '#9fc7c161'
    ctx.lineWidth = 1
    ctx.stroke()
    polygon(ctx, '#c5e4cd9c', [x + n * .56, -9, x + n * .67, -4, x + n * .57, -1, x + n * .61, -5])
    x = end
  }
  for (const x of [0, width]) {
    const sign = x === 0 ? -1 : 1
    polygon(ctx, '#293d47', [x, 0, x + sign * 32, 0, x + sign * 28, -12, x + sign * 14, -17, x, -11])
    trace(ctx, '#b2aa7c', 2, [x + sign * 2, -2, x + sign * 2, -19, x + sign * 8, -25, x + sign * 16, -25])
    polygon(ctx, '#b3a57c', [x + sign * 8, -25, x + sign * 16, -25, x + sign * 18, -15, x + sign * 5, -15])
    fill(ctx, x + sign * 11 - 1, -15, 2, 5, '#c3b78a')
  }
}

function flueWall(ctx: Context, height: number, roll: () => number, joining: readonly number[]) {
  const masonry = ctx.createLinearGradient(-sideDepth, 0, 0, 0)
  masonry.addColorStop(0, forgeShadow)
  masonry.addColorStop(.76, '#392738')
  masonry.addColorStop(1, '#573b4b')
  ctx.fillStyle = masonry
  ctx.fillRect(-sideDepth, 0, sideDepth, height)
  for (let y = 2, tier = 0; y < height; y += 22, tier++) {
    fill(ctx, -68, y, 68, 1, '#231a2b')
    const x = -29 - (tier % 2) * 14
    fill(ctx, x, y + 1, 1.5, Math.min(21, height - y - 1), '#291d2c')
    fill(ctx, x + 2, y + 2, 12 + roll() * 15, 2, '#99675938')
  }
  fill(ctx, -4, 0, 4, height, '#6e4b50')
  fill(ctx, -20, 0, 10, height, '#302334')
  fill(ctx, -17, 0, 4, height, '#8a574f')
  fill(ctx, -16, 0, 1, height, '#d3926b')
  for (let y = 18; y + 15 < height; y += 55) {
    fill(ctx, -23, y, 14, 5, '#46313f')
    fill(ctx, -22, y + 1, 12, 2, '#b48567')
    const lamp = y + 19
    polygon(ctx, '#2a1b2d', [-54, lamp - 12, -43, lamp - 19, -31, lamp - 12, -31, lamp + 14, -54, lamp + 14])
    for (let x = -50; x <= -34; x += 5) {
      fill(ctx, x, lamp - 6, 2, 15, '#955456')
      fill(ctx, x, lamp + 2, 1, 5, '#eeaa79')
    }
    fill(ctx, -52, lamp + 12, 19, 2, '#9c6a5a')
  }
  for (const y of joining) {
    fill(ctx, -35, y + 1, 35, 5, '#bf8e71')
    polygon(ctx, '#43303f', [-35, y + 6, 0, y + 6, 0, y + 19, -20, y + 19])
    fill(ctx, -18, y + 8, 12, 2, '#9f6f5b')
  }
}

function forgeCeiling(ctx: Context, width: number) {
  const vault = ctx.createLinearGradient(0, -roofDepth, 0, 0)
  vault.addColorStop(0, forgeShadow)
  vault.addColorStop(.5, '#332738')
  vault.addColorStop(1, '#5c404d')
  ctx.fillStyle = vault
  ctx.fillRect(-sideDepth, -roofDepth, width + sideDepth * 2, roofDepth)
  const bay = width / Math.max(1, Math.round(width / 124))
  fill(ctx, 0, -28, width, 23, '#382a3b')
  fill(ctx, 0, -28, width, 3, '#694758')
  for (let x = 0, i = 0; x < width - 1; x += bay, i++) {
    const join = x + 8
    polygon(ctx, '#4b3548', [join, -roofDepth, join + 20, -roofDepth, join + 17, -28, join + 32, -12,
      join + 28, -5, join - 2, -5, join - 4, -12, join + 3, -29])
    trace(ctx, '#88605d', 1.8, [join + 13, -55, join + 11, -28, join + 24, -12, join + 23, -6])
    const slot = x + bay * .46
    const span = bay * (i % 2 ? .33 : .41)
    polygon(ctx, '#1d1928', [slot, -23, slot + span - 7, -23, slot + span, -15, slot + span - 4, -10, slot - 4, -10])
    for (let s = slot + 3; s < slot + span - 4; s += 7) {
      polygon(ctx, '#67464e', [s, -22, s + 3, -22, s - 2, -11, s - 5, -11])
    }
    fill(ctx, slot + 3, -16, span - 12, 1, i % 2 ? '#b3765a' : '#df936a')
  }
  const seal = width * .5
  ctx.beginPath()
  ctx.arc(seal, -31, 25, 0, Math.PI * 2)
  ctx.fillStyle = '#432c40'
  ctx.fill()
  ctx.strokeStyle = '#9f7365'
  ctx.lineWidth = 2
  ctx.stroke()
  polygon(ctx, '#cf9770', [seal, -49, seal + 4, -36, seal + 15, -31, seal + 4, -27,
    seal, -13, seal - 4, -26, seal - 15, -31, seal - 4, -36])
  polygon(ctx, '#efd1a1', [seal, -39, seal + 2, -32, seal, -24, seal - 2, -32])
  fill(ctx, -sideDepth, -5, width + sideDepth * 2, 5, '#483343')
  fill(ctx, 0, -3, width, 2, '#a07467')
}

function foundation(ctx: Context, width: number, hollow: boolean, roll: () => number) {
  const base = ctx.createLinearGradient(0, 0, 0, groundDepth)
  base.addColorStop(0, hollow ? '#593e4d' : '#304a51')
  base.addColorStop(1, hollow ? forgeShadow : stoneShadow)
  ctx.fillStyle = base
  ctx.fillRect(-sideDepth, 0, width + sideDepth * 2, groundDepth)
  for (let x = 15; x + 20 < width; x += Math.floor(37 + roll() * 37)) {
    const long = 24 + roll() * 41
    if (hollow) {
      polygon(ctx, '#2e2130', [x, 15, x + 24, 15, x + 21, 14 + long, x + 5, 14 + long, x + 5, 31])
      fill(ctx, x + 8, 20, 3, long * .66, '#99604f')
      fill(ctx, x + 18, 20, 2, long * .61, '#7e4a4d')
      fill(ctx, x + 6, 26 + long * .42, 16, 3, '#ae795d')
    } else {
      polygon(ctx, '#29404c', [x, 16, x + 28, 16, x + 19, 34, x + 13, 16 + long, x + 7, 37])
      trace(ctx, '#66837360', 1.6, [x + 2, 18, x + 26, 18, x + 18, 34, x + 14, 12 + long])
    }
  }
}

type RimFace = { axis: 'x' | 'y'; at: number; low: number; high: number; side: -1 | 1 }
const contourFaces = new WeakMap<readonly Rect[], RimFace[]>()
const joinedContours = new WeakMap<readonly Rect[], { joined: readonly Rect[]; solids: readonly Rect[] }>()

function terrainUnion(contour: readonly Rect[], joined?: readonly Rect[]): readonly Rect[] {
  if (!joined?.length) return contour
  const cached = joinedContours.get(contour)
  if (cached?.joined === joined) return cached.solids
  const solids = [...contour, ...joined]
  joinedContours.set(contour, { joined, solids })
  return solids
}

function rims(bounds: Rect, contour: readonly Rect[]): RimFace[] {
  const cached = contourFaces.get(contour)
  if (cached) return cached
  const faces: RimFace[] = []
  for (const [axis, length, cross, span] of [['x', 'w', 'y', 'h'], ['y', 'h', 'x', 'w']] as const) {
    const groups = new Map<string, RimFace[]>()
    for (const block of contour) for (const side of [-1, 1] as const) {
      const at = side < 0 ? block[axis] : block[axis] + block[length]
      if (at <= bounds[axis] || at >= bounds[axis] + bounds[length]) continue
      const sample = at + side * .25
      let low = block[cross]
      const high = low + block[span]
      const cover = contour.filter(other => sample >= other[axis] && sample <= other[axis] + other[length] &&
        other[cross] < high && other[cross] + other[span] > low).sort((a, b) => a[cross] - b[cross])
      const key = `${at}/${side}`
      const segments = groups.get(key) ?? []
      for (const other of cover) {
        if (other[cross] > low) segments.push({ axis, at, low, high: other[cross], side })
        low = Math.max(low, other[cross] + other[span])
      }
      if (low < high) segments.push({ axis, at, low, high, side })
      if (segments.length) groups.set(key, segments)
    }
    for (const segments of groups.values()) {
      let last: RimFace | undefined
      for (const face of segments.sort((a, b) => a.low - b.low)) {
        if (last && face.low <= last.high) last.high = Math.max(last.high, face.high)
        else faces.push(last = face)
      }
    }
  }
  contourFaces.set(contour, faces)
  return faces
}

function attachToRim(ctx: Context, { axis, at, side }: RimFace, distanceAlong: number) {
  ctx.translate(axis === 'x' ? at : distanceAlong, axis === 'y' ? at : distanceAlong)
  if (axis === 'x') ctx.rotate(-side * Math.PI / 2)
  else if (side < 0) ctx.rotate(Math.PI)
}

function contourSilhouette(ctx: Context, bounds: Rect, contour: readonly Rect[], hollow: boolean) {
  const { x, y, w, h } = bounds
  const right = x + w
  ctx.beginPath()
  ctx.rect(x - sideDepth, y, sideDepth, h)
  ctx.rect(right, y, sideDepth, h)
  ctx.rect(x - sideDepth, y + h, w + sideDepth * 2, groundDepth)
  if (hollow) ctx.rect(x - sideDepth, y - roofDepth, w + sideDepth * 2, roofDepth)
  else {
    for (const [edge, side] of [[x, -1], [right, 1]]) {
      ctx.moveTo(edge + side * sideDepth, y)
      ctx.lineTo(edge + side * sideDepth, y - 10)
      ctx.lineTo(edge + side * 61, y - 23)
      ctx.lineTo(edge + side * 35, y - 20)
      ctx.lineTo(edge + side * 19, y - 29)
      ctx.lineTo(edge + side * 6, y - 18)
      ctx.lineTo(edge, y)
      ctx.closePath()
    }
  }
  for (const block of contour) ctx.rect(block.x, block.y, block.w, block.h)
}

function weatheredBlocks(ctx: Context, bounds: Rect, area: Rect, joined: readonly Rect[], hollow: boolean, tidal: boolean, roll: () => number) {
  const roof = hollow ? 143 : 0
  const [light, mid, seam, crack] = tidal ? ['#506b72', '#3c5364', '#9ab0a655', '#2035458e'] :
    ['#654a55', '#503848', '#9a71574f', '#28233180']
  const paintTile = hollow
    ? (x: number, y: number, depth: number, height: number) => {
      fill(ctx, x + 1, y + 1, depth - 2, height - 1.5, roll() < .38 ? light : mid)
      fill(ctx, x + 3, y + 2, depth - 7, 1.15, seam)
      fill(ctx, x + 6, y + height - 4, 4 + roll() * 13, 1.2, crack)
      if (tidal && roll() < .21) {
        fill(ctx, x + depth * .58, y + 2, 1.8, height * .49, '#7b9c9165')
        fill(ctx, x + depth * .64, y + 2, 2.1, height * .76, '#8eae9e2d')
      }
    }
    : (x: number, y: number, depth: number, height: number) => {
      const rise = 3 + roll() * 12
      const bend = depth * (.24 + roll() * .36)
      const color = roll() < .42 ? '#58847d59' : '#1c3a4e57'
      polygon(ctx, color, [x, y + rise, x + bend, y + 3, x + depth * .83, y, x + depth, y + rise * .37,
        x + depth * .77, y + height * .49, x + bend, y + height * .69, x - 5, y + height])
      trace(ctx, '#87aa8d43', 1.25, [x + 3, y + rise + 2, x + bend, y + 4, x + depth * .83, y + 1])
      if (roll() < .61) {
        trace(ctx, '#142b3b53', 1.15, [x + bend + 6, y + 5, x + bend - 3, y + height * .48,
          x + bend + 1, y + height * .61, x + bend - 8, y + height * .79])
      }
    }
  for (let row = 0, y = area.y; y < area.y + area.h; row++) {
    const height = hollow ? 17 : 19 + roll() * 19
    for (let x = area.x - (row % 2 ? 15 : 0); x < area.x + area.w;) {
      const width = hollow ? 31 + Math.round(roll() * 15) : 48 + roll() * 39
      if (x < bounds.x + 111 || x + width > bounds.x + bounds.w - 111 ||
          y <= bounds.y + roof || y + height > bounds.y + bounds.h - 68 ||
          joined.some(block => x < block.x + block.w && x + width > block.x &&
            y < block.y + block.h && y + height > block.y)) {
        paintTile(x, y, width, height)
      }
      x += width
    }
    y += height
  }
}

function vaultCourse(ctx: Context, { x, y, w, h }: Rect, contour: readonly Rect[], tidal: boolean) {
  const roof = contour.filter(block => block.y === y && block.h < h * .27)
    .sort((a, b) => a.x - b.x)
  if (!roof.length) return
  const center = x + w / 2
  const points = roof.map(block => ({ x: block.x + block.w / 2, y: block.y + block.h - 11 }))
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length - 1; i++) {
    const point = points[i]
    const next = points[i + 1]
    ctx.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2)
  }
  const end = points[points.length - 1]
  ctx.lineTo(end.x, end.y)
  ctx.strokeStyle = tidal ? '#243c50d2' : '#3d2939b5'
  ctx.lineWidth = 13
  ctx.stroke()
  ctx.strokeStyle = tidal ? '#b8b39774' : '#9b6e6166'
  ctx.lineWidth = 1.4
  ctx.stroke()
  let previous = -Infinity
  for (const point of points) {
    if (point.x - previous < 24) continue
    const slope = (center - point.x) / (w * .5)
    trace(ctx, tidal ? '#19313eaa' : '#251d2a8f', 1.6, [point.x - 5 * slope, point.y - 8, point.x + 5 * slope, point.y + 5])
    previous = point.x
  }
}

function drawContour(ctx: Context, bounds: Rect, contour: readonly Rect[], joined: readonly Rect[],
    hollow: boolean, roll: () => number, tidal: boolean) {
  const area = shellArea(bounds)
  const solids = terrainUnion(contour, joined)
  ctx.save()
  contourSilhouette(ctx, bounds, solids, hollow)
  ctx.clip()
  fill(ctx, area.x, area.y, area.w, area.h, tidal ? '#263b4d' : hollow ? '#352a39' : '#36535b')
  weatheredBlocks(ctx, bounds, area, joined, hollow, tidal, roll)
  if (hollow) vaultCourse(ctx, bounds, contour, tidal)
  const shade = tidal ? tideShadow : hollow ? forgeShadow : stoneShadow
  for (const [from, to] of [[area.x, bounds.x - 27], [area.x + area.w, bounds.x + bounds.w + 27]]) {
    const mineral = ctx.createLinearGradient(from, 0, to, 0)
    mineral.addColorStop(0, shade)
    mineral.addColorStop(1, shade + '00')
    ctx.fillStyle = mineral
    ctx.fillRect(Math.min(from, to), area.y, Math.abs(from - to), area.h)
  }
  for (const [from, to] of [[area.y + area.h, bounds.y + bounds.h + 14], [area.y, bounds.y - 20]]) {
    if (from === area.y && !hollow) continue
    const fade = ctx.createLinearGradient(0, from, 0, to)
    fade.addColorStop(0, shade)
    fade.addColorStop(1, shade + '00')
    ctx.fillStyle = fade
    ctx.fillRect(area.x, Math.min(from, to), area.w, Math.abs(from - to))
  }
  // Edge accents belong only to air-facing surfaces of the fused terrain.
  for (const face of rims(bounds, solids)) {
    const half = (face.high - face.low) / 2
    const floor = face.axis === 'y' && face.side < 0
    if (half < 5 && !floor) continue
    ctx.save()
    attachToRim(ctx, face, (face.low + face.high) / 2)
    if (hollow) {
      fill(ctx, -half, -5, half * 2, 5, tidal ? '#22374788' : '#49313f67')
      const edge = tidal ? floor ? '#a9c9bfb4' : '#b1b7997d' : floor ? '#c291746f' : '#b4867760'
      fill(ctx, -half, -1.45, half * 2, 1.45, edge)
      if (floor && half > 18) {
        for (let x = -half + 10; x < half - 5; x += 28) {
          fill(ctx, x, -4.5, 2.2, 2.5, tidal ? '#c2d7b26f' : '#d5a78166')
        }
      }
    } else {
      fill(ctx, -half, -3, half * 2, 3, floor ? '#809c7963' : '#60857b36')
      if (floor) for (let x = -half + 3; x < half - 5; x += 6 + roll() * 15) {
        const width = Math.min(half - x, 6 + roll() * 16)
        const dip = 2 + roll() * 5
        polygon(ctx, '#a3b58b8d', [x, -1, x + width * .58, 0, x + width, -1.1,
          x + width * .82, -dip * .44, x + width * .34, -dip, x + 1, -dip * .45])
      }
    }
    ctx.restore()
  }
  ctx.restore()
}

export function paintJoinedTerrain(ctx: Context, bounds: Rect, contour: readonly Rect[], joined: readonly Rect[], hollow: boolean, tidal = false) {
  const { y, w, h } = bounds
  const roll = randomSource((w * 73856093) ^ (h * 19349663) ^ y)
  drawContour(ctx, bounds, contour, joined, hollow, roll, tidal)
}

export function paintRoomShell(ctx: Context, bounds: Rect, platforms: readonly Rect[], hollow: boolean,
    contour?: readonly Rect[]) {
  const { x, y, w, h } = bounds
  if (contour?.length) {
    paintJoinedTerrain(ctx, bounds, contour, [], hollow)
    return
  }
  const roll = randomSource((w * 73856093) ^ (h * 19349663) ^ y)
  ctx.save()
  ctx.translate(x, y)
  if (hollow) forgeCeiling(ctx, w)
  for (const side of [-1, 1]) {
    const edge = side < 0 ? x : x + w
    const joining = platforms.filter(block => Math.abs((side < 0 ? block.x : block.x + block.w) - edge) < 1)
      .map(block => block.y - y)
    ctx.save()
    if (side > 0) {
      ctx.translate(w, 0)
      ctx.scale(-1, 1)
    }
    if (hollow) flueWall(ctx, h, roll, joining)
    else cliff(ctx, h, roll, joining)
    ctx.restore()
  }
  if (!hollow) windCeiling(ctx, w, roll)
  ctx.translate(0, h)
  foundation(ctx, w, hollow, roll)
  ctx.restore()
}

export function paintBoundaryResponse(ctx: Context, bounds: Rect, player: Point, hollow: boolean,
    contour?: readonly Rect[], joined?: readonly Rect[], tidal = false) {
  if (contour?.length) {
    let closest: RimFace | undefined
    let distance = 26
    let anchor = 0
    for (const face of rims(bounds, terrainUnion(contour, joined))) {
      const across = face.axis === 'x' ? player.x : player.y
      if ((across - face.at) * face.side < 0) continue
      const along = face.axis === 'x' ? player.y : player.x
      const contact = clamp(along, face.low, face.high)
      const next = Math.hypot(across - face.at, along - contact)
      if (next >= distance) continue
      closest = face
      distance = next
      anchor = contact
    }
    if (!closest) return
    const span = Math.min(18, (closest.high - closest.low) / 2)
    anchor = clamp(anchor, closest.low + span, closest.high - span)
    ctx.save()
    attachToRim(ctx, closest, anchor)
    ctx.globalAlpha = (26 - distance) / 26 * .47
    ctx.beginPath()
    ctx.moveTo(-span, -1)
    ctx.quadraticCurveTo(0, -9, span, -1)
    ctx.strokeStyle = tidal ? '#b4f8ed' : hollow ? '#ffc68d' : '#d2efd0'
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.restore()
    return
  }
  const { x, y, w, h } = bounds
  const left = player.x - x
  const right = x + w - player.x
  const top = player.y - y
  const distance = Math.min(left, right, top)
  if (distance > 28) return
  ctx.save()
  if (distance === top) {
    ctx.translate(clamp(player.x, x + 30, x + w - 30), y)
  } else {
    ctx.translate(distance === left ? x : x + w, clamp(player.y, y + 30, y + h - 30))
    ctx.rotate(distance === left ? -Math.PI / 2 : Math.PI / 2)
  }
  const power = Math.min(1, (28 - distance) / 21)
  ctx.globalAlpha = power * .8
  const glow = hollow ? '#f1b286' : '#ddf3d0'
  for (let i = 0; i < 2; i++) {
    const span = 16 + i * 11 + power * 5
    const rise = 8 + i * 7
    ctx.beginPath()
    ctx.moveTo(-span, -2 - i * 3)
    ctx.quadraticCurveTo(0, -rise * 2, span, -2 - i * 3)
    ctx.strokeStyle = glow
    ctx.lineWidth = 1.4 - i * .4
    ctx.stroke()
  }
  polygon(ctx, glow, [-2, -7, 0, -13, 2, -7, 0, -3])
  ctx.restore()
}
