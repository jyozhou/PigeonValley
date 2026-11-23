import { ink, rows } from './aling-idle.ts'
import type { ShotVoice } from './sound-cues.ts'

type Context = CanvasRenderingContext2D
// Each cel has its own painted silhouette. Its registration point is shared by
// the character, the costume and the instrument. Boot contact is y = 8.
const cels = {
  stand: 0, listen: 1, crouch: 2, spring: 3,
  turn: 4, soar: 5, descend: 6, dive: 7,
  pluck: 8, follow: 9, gather: 10, recoil: 11,
  pipe: 12, shield: 13, flinch: 14, sit: 15,
  airPluck: 16, airFollow: 17, airGather: 18, airReady: 19, airRecoil: 20,
  airPipe: 21, pipeRecoil: 22, firstFoot: 23, plantedReady: 24,
} as const
type Cel = keyof typeof cels
const actions = {
  idle: ['stand'], hover: ['soar'], glide: ['soar'], fall: ['descend'], dive: ['dive'],
  lift: ['spring', 'spring', 'spring', 'soar'], bank: ['turn', 'turn', 'turn', 'soar'],
  land: ['firstFoot', 'crouch', 'crouch', 'stand'], rebound: ['crouch', 'spring', 'spring', 'soar'],
  charge: ['gather'], ready: ['gather'], shot: ['pluck', 'follow', 'follow', 'pluck'],
  release: ['recoil', 'recoil', 'follow', 'pluck'], guard: ['shield', 'shield', 'shield', 'stand'],
  hurt: ['flinch', 'flinch', 'flinch', 'shield'], weary: ['sit'],
} satisfies Record<string, Cel[]>

export interface BirdPose {
  pose: keyof typeof actions
  frame: number
  facing: number
  voice?: ShotVoice
  grounded?: boolean
  diving?: boolean
}
export type BirdPainter = (ctx: Context, x: number, y: number, scale: number, pose: BirdPose) => void

export function birdFrameAt(pose: BirdPose['pose'], elapsed: number, duration?: number) {
  if (duration) return Math.min(3, Math.floor(elapsed / duration * 4))
  return Math.floor(elapsed / (pose === 'idle' ? 115 : 80))
}

// The grip is measured on the painted glove. Pipe playing uses the mouthpiece
// instead, so turning the barrel never moves it away from her lips.
const grip: Record<Cel, readonly [number, number]> = {
  stand: [3,-12], listen: [3,-13], crouch: [0,-6], spring: [-4,-14],
  turn: [-2,-10], soar: [-5,-14], descend: [-5,-15], dive: [-8,-11],
  pluck: [5,-14], follow: [-1,-15], gather: [5,-16], recoil: [14,-16],
  pipe: [5,-28], shield: [8,-22], flinch: [4,-18], sit: [4,-5],
  airPluck: [6,-13], airFollow: [10,-10], airGather: [5,-10], airReady: [7,-16], airRecoil: [10,-13],
  airPipe: [4,-16], pipeRecoil: [2,-18], firstFoot: [1,-10], plantedReady: [7,-9],
}
const colors: Record<string,string> = {
  a:'#694b52', w:'#aa7967', y:'#d3a469', g:'#f6d39a', f:'#faead2',
  t:'#558681', m:'#96c8af', l:'#ac9cc9', d:'#ab695c',
}
const instruments = {
  harp: ['.........gy','........yfg','......gg..y','..y..gy.g.y','..g.yy.g..y',
    '..yyyy.g.gg','..y.y.g.gfy','...g.y.gffy','...yfggffw','....yffyw','.....yyw'],
  zither: ['..........yl','.......gylly','....gyllllly','.gllllllllgy','ywggyyyyyya','awwyywwaaa'],
  chime: ['..g','..y','..y','..gy','..ygg','.ygfgy','ygggggy','.wwwww','...g'],
  drum: ['.yggggy','yffffffy','wdydydyw','wdyydydw','.yyyyyy','.awwwwa'],
  reed: ['.........m..m','gttmttmttmttmg','.mttmttmttmtt'],
  horn: ['..........yg','.........ygf','......yyyffg','gyyyygfffggg','.wwyyyyyyayg','..........ww'],
} satisfies Record<ShotVoice, string[]>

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
const gearPixels = Object.fromEntries(Object.entries(instruments).map(([voice, lines]) =>
  [voice, strips(lines, ch => colors[ch])])) as Record<ShotVoice, typeof idlePixels>

function paintStrips(ctx: Context, pixels: typeof idlePixels, dx: number, dy: number) {
  for (const [x, y, length, color] of pixels) {
    ctx.fillStyle = color
    ctx.fillRect(x + dx, y + dy, length, 1)
  }
}

function selectCel({pose, frame, grounded, voice = 'harp'}: BirdPose): Cel {
  const winding = voice === 'horn' || voice === 'reed'
  if (winding && (pose === 'shot' || pose === 'charge' || pose === 'ready' || pose === 'release')) {
    if (grounded) return 'pipe'
    return pose === 'release' || pose === 'shot' && frame === 1 ? 'pipeRecoil' : 'airPipe'
  }
  if (pose === 'idle') return frame % 44 >= 32 && frame % 44 < 38 ? 'listen' : 'stand'
  if (pose === 'hover' && grounded) return 'stand'
  if (pose === 'ready' && grounded && voice === 'harp') return 'plantedReady'
  if (!grounded) {
    if (pose === 'charge') return 'airGather'
    if (pose === 'ready') return 'airReady'
    if (pose === 'release') return frame < 3 ? 'airRecoil' : 'airFollow'
    if (pose === 'shot') return voice === 'harp' && frame === 0 ? 'airPluck' : 'airFollow'
  }
  const sequence = actions[pose]
  return sequence[Math.min(frame, sequence.length - 1)]
}

export function makeBirdPainter(getSheet: () => CanvasImageSource | undefined): BirdPainter {
  return (ctx, x, y, scale, state) => {
    const { pose, frame, facing, grounded, voice = 'harp' } = state
    const wind = voice === 'reed' || voice === 'horn'
    const sheet = getSheet()
    const cel = sheet ? selectCel(state) : 'stand'
    const playing = cel === 'pipe' || cel === 'airPipe' || cel === 'pipeRecoil'
    const integratedLyre = cel === 'airPluck' || cel === 'plantedReady'
    const index = cels[cel], sx = index % 5 * 72, sy = Math.floor(index / 5) * 64
    const breath = [0, .5, 1, .5, 0, -.5, -1, -.5][frame % 8]
    let stretch = 1, tilt = 0, drift = 0
    if (pose === 'idle' || pose === 'hover' && grounded) stretch += breath * .018
    if (pose === 'charge' || pose === 'ready') stretch -= (1 + breath) * (pose === 'ready' ? .02 : .012)
    if (pose === 'hover' && !grounded || pose === 'glide' || pose === 'fall') {
      drift = breath
      tilt = breath * .025
    }
    if ((pose === 'land' || pose === 'rebound') && frame === 0) stretch = .94
    if (pose === 'release' && frame < 2) tilt = -.055
    if (pose === 'shot' && playing && frame === 1) tilt = -.035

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
    const [hx, hy] = grip[cel]
    ctx.save()
    ctx.translate(hx, hy)
    if (wind) {
      const angle = playing ? Math.atan2(Math.sin(facing), Math.abs(Math.cos(facing))) : .95
      ctx.rotate(angle)
      paintStrips(ctx, gearPixels[voice], 0, voice === 'horn' ? -3 : -1)
    } else if (!integratedLyre) {
      const tucked = cel === 'flinch' || cel === 'shield' || cel === 'sit'
      if (tucked) ctx.rotate(.32)
      paintStrips(ctx, gearPixels[voice], -2, voice === 'harp' ? -6 : -3)
      if ((voice === 'drum' || voice === 'chime') && (pose === 'shot' || pose === 'release')) {
        const raised = frame > 1
        ctx.fillStyle = colors.w
        for (let i = 0; i < 4; i++) ctx.fillRect(i, -3 + (raised ? -i : i), 2, 1)
        ctx.fillStyle = colors.g
        ctx.fillRect(4, raised ? -7 : 0, 2, 2)
      }
    }
    ctx.restore()
    // Put the gripping fingers in front of the instrument at close range.
    if (sheet && !playing && !integratedLyre) ctx.drawImage(sheet, sx + 36 + hx, sy + 46 + hy, 2, 2, hx, hy, 2, 2)
    if (state.diving) {
      ctx.fillStyle = '#ffe2a0'
      ctx.fillRect(-6, 13, 12, 1)
      ctx.fillRect(-3, 15, 6, 1)
    }
    ctx.restore()
  }
}
