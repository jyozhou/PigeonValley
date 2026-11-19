import type { ShotVoice } from './sound-cues.ts'

type Context = CanvasRenderingContext2D
type Paint = readonly [x: number, y: number, length: number, color: string]
const palette: Record<string, string> = {
  a: '#776b88', i: '#aa9ab5', w: '#d4c2d7', W: '#f0e4e6',
  H: '#bd726f', p: '#d79685', P: '#f1ae95', O: '#ffd4b3',
  E: '#144650', j: '#70b8a8',
  k: '#36545e', t: '#527777', T: '#6e9c92', s: '#9ccfc1',
  c: '#795866', r: '#a67a7b', y: '#b48157', Y: '#dbab72', g: '#ffe2a0',
  V: '#667789', U: '#9daab7', F: '#c7c8cb', f: '#f4e6cc',
  L: '#c5b4e4', l: '#8b79b0', q: '#5d9a97', Q: '#bde2ba', R: '#d98d7a',
}

function sheet(rows: readonly string[]) {
  const paints: Paint[] = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const key = row[x]
      let length = 1
      while (row[x + length] === key) length++
      if (palette[key]) paints.push([x, y, length, palette[key]])
      x += length
    }
  })
  return paints
}

function paint(ctx: Context, sprite: Paint[], X: number, Y: number, scale: number, mirror: number) {
  for (const [x, y, length, color] of sprite) {
    ctx.fillStyle = color
    ctx.fillRect(X + (mirror > 0 ? x : -x - length) * scale, Y + y * scale, length * scale, scale)
  }
}

const crest = sheet([
  '.f',
  '.Ff....f',
  '..Ff..Ff',
  '..UFf.Fff',
  '...UFfiFf',
  '....UFiF',
  '.....iia',
])
const crestBack = sheet([
  'f',
  'Fff...f',
  '.UFff.Ff',
  '..UFFfFf',
  '...UUFiF',
  '.....iia',
])
const head = sheet([
  '.....aaa',
  '...aaiWWia',
  '..aiWWWWWia',
  '.aiWWWwiWWia',
  '.aiWWwOwWWiia',
  'aiWWwOOOOwWia',
  'aiWwPOOOOOiWa',
  'aiWipOOOOOOia',
  'aiwwPOOOOOPOa',
  '.aiwPPOOOOPa',
  '.aiwwPOOOpa',
  '..aiiPPPPp',
  '..aiia.pp',
  '...aa',
])
const eyes = sheet([
  '.E..E',
  'jE..Ej',
  'pO...p',
  '...H',
])
const aimEyes = sheet([
  '.a..a',
  '.E..EE',
  '.j..j',
  '...p',
])
const shutEyes = sheet([
  '',
  'aa..aa',
  'p....p',
  '...H',
])
const coat = sheet([
  '....PP',
  '...fFff',
  '..TfWsft',
  '..sTggTt',
  '.tsTTTtt',
  '.tTTsttt',
  '.ttYggYt',
  '.kTTsTTk',
  'ttTsTTTtt',
  'tTsTTtTtt',
  'kTsTTtTTtk',
  '.TgTTTgTt',
  '.kTtttTk',
  '..kkkkk',
])
const coatInFlight = sheet([
  '.....PP',
  '....fFff',
  '...TfWsft',
  '...sTggTt',
  '..tsTTTtt',
  '..tTTsttt',
  '.ttYggYt',
  '.kTTsTTk',
  'tTsTTTtt',
  'tsTTtTtt',
  'kTTTtTTk',
  '.TgTTgTk',
  '.kTttkk',
  '...kk',
])
const sashTrail = sheet([
  '.......sskk',
  '....sssTsTt',
  '..sTTTTttt',
  '.sTTTttkk',
  'TTttkk',
  '.kk',
])
const sashFall = sheet([
  '.....sTt',
  '....sTTt',
  '....sTtk',
  '...sTTt',
  '..sTTk',
  '.sTtk',
  '.Ttk',
  'tk',
])

const folded = sheet([
  '......FU',
  '....FfffF',
  '...FffWffF',
  '..FffFfffU',
  '..FffFffFU',
  '.UffFffFU',
  '.UffFffFU',
  '.UFffFFU',
  'UFfFfFU',
  'UFfFFU',
  'UFfFU',
  'UFfU',
  'VFU',
  '.U',
])
const swept = sheet([
  '............FFffF',
  '.........FFffWffFU',
  '......FFfffWWfffFU',
  '...FFFfffWffFfffU',
  '.FFfffffffFFffFU',
  'UffffFFfffffffU',
  'UUFFFFFFFfffFU',
  '...UFFFFFFfFU',
  '....UUFFfFFU',
  '......UFFFU',
  '.......UUU',
])
const raised = sheet([
  '...f',
  '..FffF',
  '.FffWffF',
  'UFfffWffF',
  'UFfffFfffF',
  '.UFfffFfffFU',
  '..UFffffFffFU',
  '...UFFfffFffFU',
  '....UFFfffffFU',
  '.....UFFfffFU',
  '......UFFFU',
  '.......UUU',
])
const halfOpen = sheet([
  '......FFFF',
  '...FFfffffFU',
  '..FfffffffFU',
  '.FfffFffffU',
  'UFffFffffU',
  'UFfFfffFU',
  '.UFfffFU',
  '.UFffFU',
  '..UFFU',
  '...UU',
])
const downbeat = sheet([
  '.........FU',
  '.......FfffF',
  '.....FffWffF',
  '...FffWfffFU',
  '..FfffffffFU',
  '.FfffFfffFU',
  'UFfffFffFU',
  'UFffFffFU',
  'UFffFfFU',
  '.UFffFU',
  '.UFfFU',
  '..UFU',
  '..UFU',
  '...U',
])

const boots = sheet([
  '..P.P',
  '..O.P',
  '..O.P',
  '..P.p',
  '..Y.Y',
  '..r.r',
  '..y.r',
  '.yr.Yr',
  '.cc.cc',
])
const toe = sheet([
  '..P.P',
  '..O.P',
  '..O.P',
  '..P.p',
  '..Y.y',
  '..r.r',
  '..y.Yc',
  '.yr.cc',
  '.cc',
])
const tuck = sheet([
  '....P.P',
  '...PP.P',
  '..PP.Yp',
  '.Yr..rc',
  '.cc.rYc',
  '....ccc',
])
const stride = sheet([
  '...P.P',
  '..PP..O',
  '.P....P',
  'Yy.....P',
  'rc.....Y',
  'c.....rc',
  '......cc',
])
const kick = sheet([
  '..P.P',
  '..O.P',
  '.P..P',
  '.P..Y',
  '.Y..r',
  '.r..r',
  'Yr..Yc',
  'cc..cc',
])
const armRest = sheet(['tt', 'Ttt', '.tf', '.PO', '..p'])
const armHold = sheet(['Ttt', 'TTtf', '.sFPO', '..fOp'])
const armExtend = sheet(['TTtt', '.TtsTff', '..tTFfPOO', '......pp'])
const armHigh = sheet(['.......PO', '......fOp', '...tsffp', 'TTtttT', '.Tttt'])
const armLow = sheet(['TT', '.Ttt', '..ttst', '...TFff', '.....fPO', '......pO'])
const armBare = sheet(['tt', 'TTt', '.tFPO', '...Pp'])

const harp = sheet([
  '......Yg',
  '.....YgY',
  '...YgY.Y',
  '..Yg.y.Y',
  '.YgYyY.Y',
  'Ygy.y.YY',
  'gyYy.YY',
  '.yYgYg',
  '..YY',
])
const zither = sheet([
  '........Lg',
  '.....LLgLl',
  '..LLLgLgLl',
  'gLgLgLgLl',
  'lLLLllll',
  '.lll',
])
const reed = sheet([
  '.......qQ',
  '.....qQgQ',
  '...qQgQq',
  '.qQgQq',
  'qQqq',
  '.q',
])
const horn = sheet([
  '.......Yg',
  '......YggY',
  '....YYygY',
  '.YYYygYY',
  'gYgYyy',
  '.YY',
])
const chime = sheet([
  '..Y',
  '.YgY',
  '..g',
  '.YgY',
  '.YgYy',
  'gYggY',
  '.yyyy',
  '..g',
])
const drum = sheet([
  '.YYgYYY',
  'YfgfgfgY',
  'YgfgfgfY',
  '.RyyRyy',
  '.yRyRyY',
  '..yyyY',
])

type HeldInstrument = readonly [sprite: Paint[], x: number, y: number, grip: number]
const instruments = {
  harp: [harp, 3, -9, 0], zither: [zither, 2, -6, 1], reed: [reed, 3, -12, -1],
  horn: [horn, 3, -11, -1], chime: [chime, 5, -8, 0], drum: [drum, 3, -7, 1],
} satisfies Record<ShotVoice, HeldInstrument>

const wings = { folded, swept, raised, halfOpen, downbeat }
const legs = { boots, toe, tuck, stride, kick }
type Frame = readonly [wing: keyof typeof wings, legs: keyof typeof legs, lean: number, dip: number, hand: number]
const frames = {
  idle: [
    ['folded', 'boots', 0, 0, 0], ['folded', 'boots', 0, 0, 0], ['folded', 'toe', 0, -1, 0],
    ['folded', 'toe', 0, -1, 0], ['folded', 'boots', 0, 0, 0], ['folded', 'boots', 0, 1, 0],
  ],
  lift: [
    ['folded', 'stride', 0, 2, -1], ['raised', 'tuck', 1, 1, -1], ['halfOpen', 'tuck', 1, -1, 0],
    ['downbeat', 'stride', 1, -1, 0], ['swept', 'tuck', 1, 0, 0], ['halfOpen', 'tuck', 0, 0, 0],
  ],
  bank: [
    ['halfOpen', 'stride', -2, 1, 1], ['raised', 'tuck', -2, 0, 1], ['swept', 'stride', -1, 0, 0],
    ['downbeat', 'tuck', 0, -1, 0], ['swept', 'stride', 1, 0, 0],
  ],
  glide: [
    ['swept', 'stride', 1, 0, 0], ['swept', 'stride', 2, -1, 0], ['halfOpen', 'tuck', 2, 0, 0],
    ['raised', 'tuck', 1, 0, -1], ['halfOpen', 'stride', 1, 0, 0], ['downbeat', 'stride', 1, 1, 0],
  ],
  fall: [
    ['halfOpen', 'kick', 0, 0, -1], ['raised', 'kick', -1, 0, -1], ['raised', 'stride', -1, 1, -1],
    ['swept', 'stride', -1, 1, -1], ['swept', 'kick', 0, 0, 0], ['halfOpen', 'kick', 0, 0, 0],
  ],
  hover: [
    ['halfOpen', 'kick', 0, 0, -1], ['raised', 'tuck', 0, 0, -1], ['swept', 'tuck', 0, -1, 0],
    ['downbeat', 'kick', 0, -1, 0], ['halfOpen', 'stride', 0, 0, -1], ['swept', 'kick', 0, 1, -1],
  ],
  charge: [
    ['halfOpen', 'tuck', 0, 0, 1], ['raised', 'tuck', -1, 0, 1], ['raised', 'stride', -1, -1, 2],
    ['swept', 'tuck', -1, -1, 2], ['halfOpen', 'tuck', 0, 0, 1], ['downbeat', 'tuck', 0, 0, 1],
  ],
  shot: [
    ['halfOpen', 'kick', 0, 0, 2], ['swept', 'stride', 1, -1, 4], ['downbeat', 'tuck', 1, 0, 3],
    ['raised', 'tuck', 0, 0, 1], ['halfOpen', 'kick', 0, 0, 0],
  ],
  release: [
    ['downbeat', 'stride', -2, 1, 5], ['swept', 'stride', -2, 0, 5],
    ['raised', 'tuck', -1, -1, 3], ['halfOpen', 'tuck', -1, 0, 1], ['swept', 'kick', 0, 0, 0],
  ],
  rebound: [
    ['downbeat', 'kick', 0, 2, -1], ['halfOpen', 'tuck', 0, 1, -1], ['raised', 'tuck', 1, -1, 0],
    ['swept', 'stride', 1, -1, 0], ['halfOpen', 'stride', 0, 0, 0],
  ],
  hurt: [
    ['downbeat', 'tuck', -2, 1, -1], ['raised', 'kick', -2, 0, -1],
    ['swept', 'tuck', -1, 0, 0], ['halfOpen', 'stride', 0, 0, 0],
  ],
  land: [
    ['downbeat', 'boots', 0, 3, -1], ['halfOpen', 'boots', 1, 2, -1], ['folded', 'toe', 0, 1, 0],
    ['folded', 'toe', 0, -1, 0], ['folded', 'boots', 0, 0, 0],
  ],
} satisfies Record<string, readonly Frame[]>

const wingAnchor: Record<keyof typeof wings, readonly [number, number]> = {
  folded: [-14, -11], swept: [-22, -17], raised: [-17, -23], halfOpen: [-15, -13], downbeat: [-15, -12],
}

export interface BirdPose {
  pose: keyof typeof frames
  facing: number
  frame: number
  voice?: ShotVoice
  wind?: boolean
  diving?: boolean
}

function loops(pose: BirdPose['pose']) {
  return pose === 'idle' || pose === 'lift' || pose === 'glide' || pose === 'fall' || pose === 'hover' || pose === 'charge'
}

export function birdFrameAt(pose: BirdPose['pose'], elapsed: number, duration?: number) {
  if (!loops(pose) && duration) return Math.floor(elapsed / duration * frames[pose].length)
  return Math.floor(elapsed / (pose === 'idle' ? 110 : 72))
}

function appearance({ pose, frame, facing, voice, wind, diving }: BirdPose) {
  const sequence = frames[pose]
  const index = loops(pose) ? frame % sequence.length : Math.min(frame, sequence.length - 1)
  return { index, parts: sequence[index], mirror: Math.cos(facing) < 0 ? -1 : 1, diving,
    blink: pose === 'hurt' || (pose === 'idle' && frame % 37 === 35), focused: pose === 'charge' || pose === 'release',
    pitch: pose === 'shot' || pose === 'release' || pose === 'charge' ? Math.round(Math.sin(facing) * 3) : 0,
    instrument: pose === 'hurt' ? undefined : voice ?? (wind ? 'reed' : 'harp') }
}

function paintBird(ctx: Context, x: number, y: number, scale: number, view: ReturnType<typeof appearance>) {
  const { parts: [wing, leg, lean, dip, hand], mirror, blink, focused, instrument, pitch, diving } = view
  const left = Math.round(x)
  const top = Math.round(y)
  const draw = (sprite: Paint[], dx: number, dy: number) =>
    paint(ctx, sprite, left + mirror * dx * scale, top + dy * scale, scale, mirror)
  const [wingX, wingY] = wingAnchor[wing]
  draw(wings[wing], wingX + lean, wingY + dip)
  const grounded = leg === 'boots' || leg === 'toe'
  const tailLifts = !grounded && wing !== 'downbeat'
  draw(tailLifts ? sashTrail : sashFall, (tailLifts ? -14 : -10) + lean, -3 + dip)
  draw(legs[leg], -4 + (grounded ? 0 : Math.trunc(lean / 2)), grounded ? -1 : 1 + dip)
  const streaming = leg === 'stride' || leg === 'tuck' && wing === 'swept'
  draw(streaming ? coatInFlight : coat, -5 + lean, -12 + dip)
  const headX = -7 + lean
  draw(wing === 'swept' || wing === 'downbeat' ? crestBack : crest, headX + 2, -31 + dip)
  draw(head, headX, -25 + dip)
  draw(blink ? shutEyes : focused ? aimEyes : eyes, headX + 5, -19 + dip)
  if (instrument) {
    const [sprite, dx, dy, grip] = instruments[instrument]
    draw(sprite, lean + hand + dx, dip + pitch + dy)
    let arm = hand > 0 ? armHold : armRest
    if (hand > 2) arm = pitch < -1 ? armHigh : pitch > 1 ? armLow : armExtend
    const shoulderY = arm === armHigh ? -13 : -10
    draw(arm, lean + 1, dip + shoulderY + grip)
  } else {
    draw(armBare, lean + 1, -11 + dip)
  }
  if (diving) {
    ctx.fillStyle = palette.g
    ctx.fillRect(left - 6 * scale, top + 13 * scale, 12 * scale, scale)
    ctx.fillRect(left - 3 * scale, top + 15 * scale, 6 * scale, scale)
  }
}

export function drawBird(ctx: Context, x: number, y: number, scale: number, pose: BirdPose) {
  paintBird(ctx, x, y, scale, appearance(pose))
}

type Layer = { width: number; height: number; getContext(type: '2d'): Context | null }

export function makeBirdPainter(makeLayer?: () => Layer): typeof drawBird {
  if (!makeLayer) return drawBird
  const columns = 8, rows = 8, width = 64, height = 56
  const anchorX = 32, anchorY = 36
  const slots = new Map<string, number>()
  const occupants: string[] = []
  let next = 0
  let canvas: Layer | undefined
  let ink: Context | null = null
  return (ctx, x, y, scale, pose) => {
    const view = appearance(pose)
    if (!canvas) {
      canvas = makeLayer()
      canvas.width = columns * width
      canvas.height = rows * height
      ink = canvas.getContext('2d')
    }
    if (!ink) {
      paintBird(ctx, x, y, scale, view)
      return
    }
    const key = `${pose.pose}/${view.index}/${view.mirror}/${Number(view.blink)}/${view.pitch}/${view.instrument}/${Number(!!view.diving)}`
    const saved = slots.get(key)
    const slot = saved ?? next
    const left = slot % columns * width, top = Math.floor(slot / columns) * height
    if (saved === undefined) {
      const previous = occupants[slot]
      if (previous !== undefined) slots.delete(previous)
      slots.set(key, slot)
      occupants[slot] = key
      next = (next + 1) % (columns * rows)
      ink.clearRect(left, top, width, height)
      paintBird(ink, left + anchorX, top + anchorY, 1, view)
    }
    ctx.drawImage(canvas as unknown as CanvasImageSource, left, top, width, height,
      Math.round(x) - anchorX * scale, Math.round(y) - anchorY * scale, width * scale, height * scale)
  }
}
