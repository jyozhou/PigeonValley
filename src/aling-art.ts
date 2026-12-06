import { ink, rows } from './aling-idle.ts'
import { heldInstrumentArt, paintInstrument } from './instrument-art.ts'
import { cels, selectCel, type BirdPose, type Cel } from './aling-pose.ts'

type Context = CanvasRenderingContext2D
export type BirdPainter = (ctx: Context, x: number, y: number, scale: number, pose: BirdPose, reduced?: boolean) => void

// The grip is measured on the painted glove. Pipe playing uses the mouthpiece
// instead, so turning the barrel never moves it away from her lips.
const grip: Record<Cel, readonly [number, number]> = {
  stand: [4,-14], listen: [3,-15], crouch: [3,-7], spring: [10,-18],
  turn: [-6,-10], soar: [16,-15], descend: [13,-17], dive: [-11,-11],
  pluck: [8,-15], follow: [-1,-16], gather: [5,-15], recoil: [14,-16],
  pipe: [9,-26], shield: [9,-22], flinch: [2,-18], sit: [3,-5],
  airFollow: [9,-10], airGather: [13,-13], airRecoil: [9,-12],
  airPipe: [7,-15], pipeRecoil: [5,-16], firstFoot: [8,-11],
}
const lips = { pipe: [5,-28], airPipe: [4,-16], pipeRecoil: [2,-18] } as const
// The second hand carries the beater while the first hand supports the stone or drum.
const beaterHand: Partial<Record<Cel, readonly [number, number]>> = {
  stand: [-2,-14], soar: [-6,-15],
  pluck: [-1,-21], follow: [16,-23], recoil: [14,-24],
  airGather: [13,-21], airFollow: [15,-15], airRecoil: [8,-17],
}

function strips(lines: readonly string[], palette: (ch: string) => string | undefined) {
  return lines.flatMap((line, y) => {
    const result: [number, number, number, string][] = []
    for (let x = 0; x < line.length;) {
      let end = x + 1
      while (line[end] === line[x]) end++
      const color = palette(line[x])
      if (color) result.push([x, y, end-x, color])
      x = end
    }
    return result
  })
}
const idlePixels = strips(rows, ch => ch === ' ' ? undefined : ink['ABCDEFGHIJKLMNOPQRSTUVWXYZab'.indexOf(ch)])

function paintStrips(ctx: Context, pixels: typeof idlePixels, dx: number, dy: number) {
  for (const [x, y, length, color] of pixels) {
    ctx.fillStyle = color
    ctx.fillRect(x + dx, y + dy, length, 1)
  }
}


export function makeBirdPainter(getSheet: () => CanvasImageSource | undefined): BirdPainter {
  return (ctx, x, y, scale, state, reduced = false) => {
    const { pose, frame, facing, grounded } = state
    const weapon = heldInstrumentArt(state.weaponId)
    const sheet = getSheet()
    const cel = sheet ? selectCel(state) : 'stand'
    const playing = cel === 'pipe' || cel === 'airPipe' || cel === 'pipeRecoil'
    const index = cels[cel], sx = index % 5 * 72, sy = Math.floor(index / 5) * 64
    const breath = reduced ? 0 : [0, .5, 1, .5, 0, -.5, -1, -.5][frame % 8]
    const tapBeat = pose === 'shot' ? [1, .6, .22, 0][Math.min(frame, 3)] : 0
    let stretch = 1, tilt = 0, drift = 0
    if (pose === 'idle' || pose === 'hover' && grounded) stretch += breath * .018
    if (pose === 'charge' || pose === 'ready') stretch += breath * .009
    if (pose === 'hover' && !grounded || pose === 'glide' || pose === 'fall') {
      drift = breath
      tilt = breath * .025
    }
    if ((pose === 'land' || pose === 'rebound') && frame === 0) stretch = .94
    if (pose === 'release' && frame < 2) tilt = -.055

    ctx.save()
    ctx.imageSmoothingEnabled = false
    ctx.translate(Math.round(x), Math.round(y))
    ctx.scale(Math.cos(facing) < 0 ? -scale : scale, scale)
    ctx.translate(0, 8 + drift)
    if (tilt) ctx.rotate(tilt)
    ctx.scale(1, stretch)
    ctx.translate(0, -8)
    if (sheet) ctx.drawImage(sheet, sx, sy, 72, 64, -36, -46, 72, 64)
    else paintStrips(ctx, idlePixels, -36, -46)
    if(!weapon){ctx.restore();return}
    const [hx, hy] = grip[cel]
    ctx.save()
    const contact = playing ? lips[cel] : grip[cel]
    const pivot = playing ? weapon.mouth! : weapon.grip
    ctx.translate(contact[0], contact[1])
    if (playing) ctx.rotate(Math.sin(facing) * .26 - tapBeat * .06)
    else if (weapon.playing === 'blow') ctx.rotate(.55)
    else if (weapon.playing === 'shake') ctx.rotate(pose === 'release' ? (frame < 2 ? -.4 : .22) : -tapBeat * .27)
    else if (weapon.playing === 'pluck' && tapBeat) ctx.rotate(-tapBeat * .16)
    paintInstrument(ctx, weapon, -pivot[0], -pivot[1])
    ctx.restore()

    const hand = beaterHand[cel]
    if (weapon.playing === 'strike' && hand) {
      const dx = hx + weapon.width / 2 - weapon.grip[0] - hand[0]
      const dy = hy + weapon.height / 2 - weapon.grip[1] - hand[1]
      const reach = Math.min(cel === 'soar' ? 24 : 13, Math.hypot(dx, dy))
      ctx.save()
      ctx.translate(hand[0], hand[1])
      const swing = pose === 'release' ? (frame > 1 ? .65 : 0) : -(1 - tapBeat) * .48
      ctx.rotate(Math.atan2(dy, dx) + swing)
      ctx.fillStyle = '#bb8a65'
      ctx.fillRect(0, 0, reach, 1)
      ctx.fillStyle = '#f4d9a5'
      ctx.fillRect(reach - 1, -1, 3, 3)
      ctx.restore()
    }
    // Restore the painted fingers in front of the grip, including the supporting hand on a wind instrument.
    const finger = weapon.playing === 'pluck' ? Math.round(tapBeat) : 0
    if (sheet) ctx.drawImage(sheet, sx + 35 + hx, sy + 45 + hy, 3, 2, hx - 1 + finger, hy - 1 - finger, 3, 2)
    ctx.restore()
  }
}
