import { randomSource, type Rect } from './math.ts'
import type { RoomForm } from './room-cards.ts'
import { habitatContour } from './habitat-contours.ts'
import type { MigrationRegion } from './migration-chapters.ts'

type Step = readonly [end: number, depth: number]
type Shape = RoomForm | 'boss'
type Outline = { entry: readonly Step[]; far: readonly Step[]; floor: readonly Step[] }
type ProfilePoint = { at: number; depth: number }
type ProfileStyle = 'stepped' | 'rounded' | 'arch'

function profileBands(length: number, steps: readonly Step[], style: ProfileStyle,
    draw: (start: number, length: number, depth: number) => void) {
  const edges = steps.map(([end, depth]) => ({ at: end === 1 ? length : Math.min(length, Math.round(length * end)), depth }))
  if (style === 'stepped') {
    let start = 0
    for (const { at, depth } of edges) {
      draw(start, at - start, depth)
      start = at
    }
    return
  }
  const points: ProfilePoint[] = [{ at: 0, depth: edges[0].depth }]
  for (let i = 0; i < edges.length - 1; i++) {
    const { at, depth } = edges[i]
    const previous = edges[i - 1]?.at ?? 0
    const next = edges[i + 1]
    if (style === 'arch') {
      points.push({ at: Math.round((previous + at) / 2), depth })
    } else if (depth !== next.depth) {
      const radius = Math.floor(Math.min((at - previous) * .35, (next.at - at) * .35, 10 + Math.abs(depth - next.depth) * .46))
      points.push({ at: at - radius, depth }, { at: at + radius, depth: next.depth })
    }
  }
  const last = edges[edges.length - 1]
  if (style === 'arch') points.push({ at: Math.round((edges[edges.length - 2].at + last.at) / 2), depth: last.depth })
  points.push(last)
  let pending: { start: number; at: number; depth: number } | undefined
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1], to = points[i]
    const span = to.at - from.at
    const divisions = Math.max(1, Math.min(span, Math.ceil(Math.abs(to.depth - from.depth) / (style === 'arch' ? 4 : 6))))
    for (let j = 0; j < divisions; j++) {
      const start = from.at + Math.round(span * j / divisions)
      const at = from.at + Math.round(span * (j + 1) / divisions)
      if (at <= start) continue
      const depth = Math.round(from.depth + (to.depth - from.depth) * (j + .5) / divisions)
      if (pending?.depth === depth) pending.at = at
      else {
        if (pending) draw(pending.start, pending.at - pending.start, pending.depth)
        pending = { start, at, depth }
      }
    }
  }
  if (pending) draw(pending.start, pending.at - pending.start, pending.depth)
}

// Each run of strips shares endpoints. Depth is measured inward from the
// corresponding outside face, and floor shoulders stay beyond the entrance lane.
const cliffs: Record<Shape, Outline> = {
  flat: {
    entry: [[.16, 43], [.38, 22], [.62, 29], [.83, 50], [1, 25]],
    far: [[.14, 50], [.34, 27], [.64, 18], [.84, 47], [1, 28]],
    floor: [[.08, 42], [.24, 20], [.72, 12], [.92, 20], [1, 45]],
  },
  wide: {
    entry: [[.11, 51], [.27, 33], [.48, 18], [.63, 33], [.78, 58], [.87, 38], [1, 23]],
    far: [[.13, 63], [.23, 43], [.38, 24], [.51, 44], [.73, 24], [.87, 55], [1, 33]],
    floor: [[.08, 52], [.20, 22], [.48, 9], [.67, 17], [.86, 10], [.93, 22], [1, 47]],
  },
  shaft: {
    entry: [[.13, 40], [.24, 61], [.36, 32], [.47, 17], [.59, 54], [.70, 34], [.82, 60], [.90, 38], [1, 23]],
    far: [[.12, 53], [.28, 25], [.42, 56], [.55, 24], [.67, 61], [.78, 30], [.90, 46], [1, 28]],
    floor: [[.09, 59], [.25, 21], [.57, 10], [.76, 21], [.91, 12], [1, 45]],
  },
  compact: {
    entry: [[.12, 52], [.30, 42], [.52, 19], [.67, 39], [.84, 58], [1, 27]],
    far: [[.12, 59], [.25, 34], [.40, 17], [.57, 46], [.76, 60], [.88, 37], [1, 26]],
    floor: [[.09, 61], [.28, 21], [.52, 12], [.76, 20], [.90, 23], [1, 53]],
  },
  boss: {
    entry: [[.12, 62], [.23, 40], [.44, 20], [.63, 17], [.81, 38], [1, 22]],
    far: [[.11, 59], [.26, 32], [.59, 22], [.74, 31], [.87, 59], [1, 24]],
    floor: [[.085, 54], [.22, 22], [.40, 15], [.68, 8], [.84, 14], [.92, 22], [1, 51]],
  },
}

const furnaceWalls: Record<Shape, Outline> = {
  flat: {
    entry: [[.18, 54], [.36, 31], [.72, 24], [.88, 54], [1, 31]],
    far: [[.19, 61], [.32, 39], [.67, 19], [.87, 49], [1, 31]],
    floor: [[.07, 48], [.24, 22], [.73, 12], [.92, 19], [1, 47]],
  },
  wide: {
    entry: [[.19, 57], [.32, 39], [.55, 24], [.70, 42], [.81, 63], [1, 34]],
    far: [[.22, 61], [.36, 38], [.49, 20], [.66, 51], [.79, 33], [.88, 62], [1, 37]],
    floor: [[.075, 44], [.19, 21], [.39, 20], [.65, 11], [.80, 18], [.925, 21], [1, 48]],
  },
  shaft: {
    entry: [[.15, 58], [.32, 30], [.45, 56], [.62, 29], [.76, 61], [.87, 43], [1, 31]],
    far: [[.17, 60], [.30, 42], [.47, 24], [.60, 55], [.76, 34], [.89, 62], [1, 35]],
    floor: [[.08, 59], [.24, 22], [.65, 14], [.90, 22], [1, 55]],
  },
  compact: {
    entry: [[.19, 52], [.32, 36], [.56, 23], [.72, 55], [.85, 42], [1, 29]],
    far: [[.19, 65], [.33, 44], [.56, 29], [.73, 54], [.85, 63], [1, 36]],
    floor: [[.08, 56], [.23, 21], [.43, 15], [.62, 19], [.90, 22], [1, 56]],
  },
  boss: {
    entry: [[.16, 58], [.30, 34], [.53, 21], [.72, 33], [.84, 59], [1, 26]],
    far: [[.17, 62], [.36, 36], [.56, 19], [.73, 43], [.87, 64], [1, 29]],
    floor: [[.08, 57], [.18, 22], [.33, 18], [.67, 11], [.82, 18], [.92, 22], [1, 57]],
  },
}

const arch: Record<Shape, readonly Step[]> = {
  flat: [[.07, 77], [.15, 59], [.24, 45], [.34, 35], [.45, 27],
    [.55, 24], [.66, 27], [.76, 35], [.85, 45], [.93, 59], [1, 77]],
  wide: [[.055, 99], [.11, 84], [.17, 69], [.245, 54], [.33, 41], [.41, 30],
    [.59, 25], [.67, 30], [.755, 41], [.83, 54], [.89, 69], [.945, 84], [1, 99]],
  shaft: [[.05, 127], [.10, 107], [.16, 89], [.23, 72], [.315, 55], [.39, 40],
    [.465, 26], [.535, 15], [.61, 26], [.685, 40], [.77, 55], [.84, 72], [.90, 89], [.95, 107], [1, 127]],
  compact: [[.055, 93], [.11, 79], [.18, 65], [.27, 52], [.36, 40], [.44, 31],
    [.56, 26], [.64, 31], [.73, 40], [.82, 52], [.89, 65], [.945, 79], [1, 93]],
  boss: [[.05, 114], [.10, 96], [.17, 79], [.24, 64], [.32, 50], [.40, 37], [.46, 25],
    [.54, 17], [.60, 25], [.68, 37], [.76, 50], [.83, 64], [.90, 79], [.95, 96], [1, 114]],
}

export function roomContour(bounds: Rect, kind: 'training' | 'combat' | 'boss', hollow: boolean,
    seed: number, entryOnRight: boolean, rounded = false, form?: RoomForm, region?: MigrationRegion): Rect[] {
  const { x, y, w, h } = bounds
  const shape = kind === 'boss' ? 'boss' : form ?? (w >= 700 ? 'wide' : h >= 790 ? 'shaft' : 'compact')
  const habitat=region && habitatContour(region,shape)
  const outline = habitat || (hollow ? furnaceWalls : cliffs)[shape]
  const roll = randomSource(seed ^ Math.imul(w, 73856093) ^ Math.imul(h, 19349663))
  const solids: Rect[] = []
  // Author all terrain with the entrance on the left, then mirror the room together.
  const place = (left: number, top: number, width: number, height: number) => {
    if (width > 0 && height > 0) {
      solids.push({ x: x + (entryOnRight ? w - left - width : left), y: y + top, w: width, h: height })
    }
  }
  const style = rounded ? 'rounded' : 'stepped'
  for (const side of ['entry', 'far'] as const) {
    const scale = .93 + roll() * .12
    profileBands(h, outline[side], style, (top, height, depth) => {
      const width = Math.round(Math.min(65, w * .13, depth * scale))
      place(side === 'entry' ? 0 : w - width, top, width, height)
    })
  }
  const floorScale = .94 + roll() * .12
  // Leave the training flight toward the third bell level across the middle.
  const floor = kind === 'training' ? [[.09, 47], [.92, 14], [1, 42]] as const : outline.floor
  profileBands(w, floor, style, (left, width, depth) => {
    const height = Math.round(depth * floorScale)
    place(left, h - height, width, height)
  })
  if (habitat) {
    const scale=.92+roll()*.16
    profileBands(w,habitat.roof,region==='belfry'?'arch':'rounded',(left,width,depth)=>
      place(left,0,width,Math.round(depth*scale)))
  } else if (hollow) {
    const riseScale = .95 + roll() * .12
    profileBands(w, arch[shape], rounded ? 'arch' : 'stepped', (left, width, depth) => {
      place(left, 0, width, Math.round(depth * riseScale))
    })
  } else {
    // Two unequal cliff shoulders frame the sky. The open middle stays above
    // the play space, with no full-width ledge joining the two sides.
    const shoulder = Math.min(110, Math.round(w * (shape === 'shaft' ? .19 : .15)))
    const high = shape === 'wide' ? 42 : shape === 'shaft' ? 63 : 50
    const split = Math.round(shoulder * (.54 + roll() * .10))
    const far = Math.round(shoulder * .80)
    if (rounded) {
      profileBands(w, [[split / w, high], [shoulder / w, Math.round(high * .45)], [(w - far) / w, 0],
        [1, Math.round(high * .60)]], 'rounded', (left, width, depth) => place(left, 0, width, depth))
    } else {
      place(0, 0, split, high)
      place(split, 0, shoulder - split, Math.round(high * .45))
      place(w - far, 0, far, Math.round(high * .60))
    }
  }
  return solids
}

function sharesFace(a: Rect, b: Rect) {
  const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const y = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return x >= 0 && y >= 0 && (x > 0 || y > 0)
}

export function joinWallPlatforms(bounds: Rect, contour: readonly Rect[], original: readonly Rect[]) {
  const joined: Rect[] = []
  const platforms = [...original]
  // Follow touching blocks so the body below a shelf shares the wall's material as well.
  const connected = [...contour]
  for (let pass = 0; pass < platforms.length;) {
    const block = platforms[pass]
    if (connected.some(other => sharesFace(block, other))) {
      platforms.splice(pass, 1)
      joined.push(block)
      connected.push(block)
      pass = 0
    } else pass++
  }
  const attachedPlatforms = joined.flatMap(block => {
    const fromRight = block.x + block.w / 2 > bounds.x + bounds.w / 2
    const anchor = fromRight ? block.x + block.w : block.x
    if (block.h < 9 || block.w < 22 || Math.min(block.x - bounds.x, bounds.x + bounds.w - block.x - block.w) > 74) {
      return [block]
    }
    const parent = joined.find(other => other !== block && other.y + other.h === block.y && other.w > block.w + 10 &&
      (fromRight ? other.x + other.w : other.x) === anchor)
    const strips: Rect[] = []
    const add = (top: number, height: number, width: number) => {
      strips.push({ x: fromRight ? anchor - width : anchor, y: block.y + top, w: width, h: height })
    }
    if (parent) {
      // Preserve the landing surface on the ledge; the solid corbel sweeps back into the wall below.
      const retreat = Math.min(26, Math.round(block.w * .28))
      const parts = Math.ceil(retreat / 6)
      for (let i = 0; i < parts; i++) {
        const top = Math.round(block.h * i / parts)
        const end = Math.round(block.h * (i + 1) / parts)
        const t = (i + .5) / parts
        add(top, end - top, block.w - Math.round(retreat * t * t))
      }
    } else {
      const tip = Math.min(8, Math.round(block.w * .055))
      add(0, 2, block.w - Math.ceil(tip / 2))
      add(2, block.h - 6, block.w)
      add(block.h - 4, 2, block.w - Math.ceil(tip / 2))
      add(block.h - 2, 2, block.w - tip)
    }
    return strips
  })
  return { platforms, attachedPlatforms }
}
