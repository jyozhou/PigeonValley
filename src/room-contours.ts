import { randomSource, type Rect } from './math.ts'

type Step = readonly [end: number, depth: number]
type Shape = 'wide' | 'shaft' | 'compact' | 'boss'
type Outline = { entry: readonly Step[]; far: readonly Step[]; floor: readonly Step[] }

// Each run of strips shares endpoints. Depth is measured inward from the
// corresponding outside face, and floor shoulders stay beyond the entrance lane.
const cliffs: Record<Shape, Outline> = {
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
    seed: number, entryOnRight: boolean): Rect[] {
  const { x, y, w, h } = bounds
  const shape = kind === 'boss' ? 'boss' : w >= 700 ? 'wide' : h >= 790 ? 'shaft' : 'compact'
  const outline = (hollow ? furnaceWalls : cliffs)[shape]
  const roll = randomSource(seed ^ Math.imul(w, 73856093) ^ Math.imul(h, 19349663))
  const solids: Rect[] = []
  // Author all terrain with the entrance on the left, then mirror the room together.
  const place = (left: number, top: number, width: number, height: number) => {
    if (width > 0 && height > 0) {
      solids.push({ x: x + (entryOnRight ? w - left - width : left), y: y + top, w: width, h: height })
    }
  }
  const run = (axisLength: number, steps: readonly Step[], draw: (start: number, length: number, depth: number) => void) => {
    let start = 0
    for (const [end, depth] of steps) {
      const finish = end === 1 ? axisLength : Math.min(axisLength, Math.round(axisLength * end))
      draw(start, finish - start, depth)
      start = finish
    }
  }
  for (const side of ['entry', 'far'] as const) {
    const scale = .93 + roll() * .12
    run(h, outline[side], (top, height, depth) => {
      const width = Math.round(Math.min(65, w * .13, depth * scale))
      place(side === 'entry' ? 0 : w - width, top, width, height)
    })
  }
  const floorScale = .94 + roll() * .12
  // Leave the training flight toward the third bell level across the middle.
  const floor = kind === 'training' ? [[.09, 47], [.92, 14], [1, 42]] as const : outline.floor
  run(w, floor, (left, width, depth) => {
    const height = Math.round(depth * floorScale)
    place(left, h - height, width, height)
  })
  if (hollow) {
    const riseScale = .95 + roll() * .12
    run(w, arch[shape], (left, width, depth) => {
      place(left, 0, width, Math.round(depth * riseScale))
    })
  } else {
    // Two unequal cliff shoulders frame the sky. The open middle stays above
    // the play space, with no full-width ledge joining the two sides.
    const shoulder = Math.min(110, Math.round(w * (shape === 'shaft' ? .19 : .15)))
    const high = shape === 'wide' ? 42 : shape === 'shaft' ? 63 : 50
    const split = Math.round(shoulder * (.54 + roll() * .10))
    place(0, 0, split, high)
    place(split, 0, shoulder - split, Math.round(high * .45))
    const far = Math.round(shoulder * .80)
    place(w - far, 0, far, Math.round(high * .60))
  }
  return solids
}
