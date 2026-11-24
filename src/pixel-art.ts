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
const listeningEyes = sheet(['.EE..E', '..j..j', 'p....p', '...H'])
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
const cupped = sheet([
  '...UFffF', '..FffWffU', '.FffFfffF', 'UffFfffFU',
  'UFfffFFU', '.FFFfFU', '..UFfU', '...UU',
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
// The same little boots have distinct contact, extension and airborne silhouettes.
const bend = sheet([
  '.PP..Pp', '.OP...Pp', '..OP..pP', '...PP.Pp', '..YY..YY',
  '.yr...yr', '.rr...rr', '.yrY..rY', '.ccc..ccc',
])
const pushOff = sheet([
  '..PP.Pp', '..OP..Pp', '.OP...Pp', 'YY.....pP', 'rc.....YY',
  'cc.....rr', '.......rY', '.......ccc',
])
const trailing = sheet([
  '.......Pp.PP', '......pP..OP', '...YYYp...OP', '.ccrr.....YP',
  'cc.......rr', '........ccc',
])
const point = sheet([
  '...Pp.PP', '...Pp.OP', '...pP.OP', '...YY.PO', '..rr..YY',
  '..cc..rr', '......rY', '......rc', '......cc',
])
const seated = sheet([
  '.PPPPP..PP', 'pOOOOp.POP', 'PP...p.PP', 'YY...Y.YY',
  'rr...r.rr', 'rY...r.yr', 'ccc..c.ccc',
])
const armRest = sheet(['tt', 'Ttt', '.tf', '.PO', '..p'])
const armHold = sheet(['Ttt', 'TTtf', '.sFPO', '..fOp'])
const armExtend = sheet(['TTtt', '.TtsTff', '..tTFfPOO', '......pp'])
const armHigh = sheet(['.......PO', '......fOp', '...tsffp', 'TTtttT', '.Tttt'])
const armLow = sheet(['TT', '.Ttt', '..ttst', '...TFff', '.....fPO', '......pO'])
const armListen = sheet(['....PO', '...fOp', '...FO', '..st', 'Ttt', '.t'])
const armBrace = sheet(['.....OO', '...fpOP', '..FFF', 'TTst', '.Tt'])
const armPluck = sheet(['TT', '.Tt', '..FF', '...PP', '....OOO', '......O'])
const pipeHold = sheet(['....PO', '...fOp', 'TtFF', '.ts'])
const malletUp = sheet(['...gg', '...gY', '..y', '.y', 'y'])
const malletDown = sheet(['y', '.y', '..y', '...Yg', '...gg'])

// The far wing curls across the coat on impact, leaving the face visible.
const shelter = sheet(['Ff', 'FffF', 'UFfff', '.FUffF', '..FFff', '...UFF'])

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
// Mouthpiece is (0,0). Five pitches are rasterized on the native pixel grid.
function windPitches(voices: readonly (readonly string[])[], centers: readonly number[]): Paint[][] {
  const pitches = voices.map((rows, i) => sheet(rows).map(([x, y, n, color]): Paint => [x, y - centers[i], n, color]))
  const down = (sprite: Paint[]) => sprite.map(([x, y, n, color]): Paint => [x, -y, n, color])
  return [pitches[2], pitches[1], pitches[0], down(pitches[1]), down(pitches[2])]
}
const reed = windPitches([
  ['.qQqgQqgQqQ', 'QqqqqqqqqqQ'],
  ['........Q', '......qQq', '.....gQq', '....qQq', '..qgQq', '.qQq', 'Qq'],
  ['Qq', 'Qq', 'gq', 'Qq', 'Qq', 'gq', 'Qq', 'Qq', 'q'],
], [1, 6, 8])
const horn = windPitches([
  ['.........Yg', '......YYggY', 'ggYyyYYyggY', '.yyyYYYYyyY', '.........YY'],
  ['......Yg', '......ggY', '.....YggY', '....YgYy', '..YYgY', '.YggY', 'gYy'],
  ['YgggY', 'yYgYy', '.YgY', '.YgY', '..YY', '..Yy', '..Yy', '.Yy', 'gY'],
], [2, 6, 8])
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
  harp: [harp, 3, -9, 0], zither: [zither, 2, -6, 1],
  chime: [chime, 5, -8, 0], drum: [drum, 3, -7, 1],
} satisfies Record<Exclude<ShotVoice, 'reed' | 'horn'>, HeldInstrument>

const wings = { folded, swept, raised, halfOpen, downbeat, cupped }
const legs = { boots, toe, tuck, stride, kick, bend, pushOff, trailing, point, seated }
type Frame = readonly [wing: keyof typeof wings, legs: keyof typeof legs, lean: number, dip: number, hand: number]
const frames = {
  idle: [
    ['folded', 'boots', 0, 0, 0], ['folded', 'boots', 0, 0, 0], ['folded', 'toe', 0, -1, 0],
    ['folded', 'toe', 0, -1, 0], ['folded', 'boots', 0, 0, 0], ['folded', 'boots', 0, 1, 0],
  ],
  lift: [
    ['cupped', 'pushOff', 0, 1, -1], ['raised', 'pushOff', 1, -2, -1], ['downbeat', 'point', 1, -2, 0],
    ['swept', 'trailing', 1, -1, 0], ['halfOpen', 'tuck', 1, 0, 0],
  ],
  bank: [
    ['raised', 'kick', -2, 1, 1], ['halfOpen', 'trailing', 1, 0, 1], ['swept', 'trailing', 3, -1, 0],
    ['swept', 'trailing', 3, 0, 0], ['halfOpen', 'stride', 1, 0, 0],
  ],
  glide: [
    ['swept', 'stride', 1, 0, 0], ['swept', 'stride', 2, -1, 0], ['halfOpen', 'tuck', 2, 0, 0],
    ['raised', 'tuck', 1, 0, -1], ['halfOpen', 'stride', 1, 0, 0], ['downbeat', 'stride', 1, 1, 0],
  ],
  fall: [
    ['halfOpen', 'point', 0, 0, -1], ['raised', 'kick', -1, 0, -1], ['raised', 'point', -1, 1, -1],
    ['halfOpen', 'stride', -1, 1, -1], ['downbeat', 'kick', 0, 0, 0], ['halfOpen', 'point', 0, 0, 0],
  ],
  dive: [['halfOpen', 'kick', 0, 0, -1], ['cupped', 'point', 1, 1, -1], ['cupped', 'point', 1, 2, -1]],
  hover: [
    ['halfOpen', 'kick', 0, 0, -1], ['raised', 'tuck', 0, 0, -1], ['swept', 'tuck', 0, -1, 0],
    ['downbeat', 'kick', 0, -1, 0], ['halfOpen', 'stride', 0, 0, -1], ['swept', 'kick', 0, 1, -1],
  ],
  charge: [
    ['halfOpen', 'tuck', 0, 0, 1], ['cupped', 'tuck', 0, 1, 1], ['folded', 'tuck', 1, 1, 1],
    ['cupped', 'tuck', 1, 0, 1],
  ],
  ready: [['cupped', 'tuck', -1, 1, 1], ['raised', 'tuck', -1, 0, 1], ['raised', 'tuck', -1, -1, 1], ['cupped', 'tuck', -1, 0, 1]],
  shot: [
    ['cupped', 'kick', 1, 0, 2], ['halfOpen', 'trailing', 2, -1, 3], ['downbeat', 'tuck', 1, 0, 3],
    ['raised', 'tuck', 0, 0, 1], ['halfOpen', 'kick', 0, 0, 0],
  ],
  release: [
    ['cupped', 'kick', -3, 2, 4], ['raised', 'pushOff', -3, 0, 5],
    ['raised', 'tuck', -1, -1, 3], ['halfOpen', 'tuck', -1, 0, 1], ['swept', 'kick', 0, 0, 0],
  ],
  rebound: [
    ['downbeat', 'bend', 0, 2, -1], ['halfOpen', 'pushOff', 0, 1, -1], ['raised', 'tuck', 1, -1, 0],
    ['swept', 'stride', 1, -1, 0], ['halfOpen', 'stride', 0, 0, 0],
  ],
  hurt: [
    ['cupped', 'tuck', -3, 3, -1], ['cupped', 'kick', -2, 2, -1],
    ['swept', 'tuck', -1, 0, 0], ['halfOpen', 'stride', 0, 0, 0],
  ],
  land: [
    ['downbeat', 'bend', 1, 4, -1], ['halfOpen', 'bend', 1, 3, -1], ['folded', 'boots', 0, 1, 0],
    ['folded', 'toe', 0, -1, 0], ['folded', 'boots', 0, 0, 0],
  ],
  guard: [['raised', 'tuck', -1, 1, -1], ['cupped', 'tuck', -2, 2, -1], ['cupped', 'kick', -1, 1, -1], ['folded', 'tuck', 0, 0, 0]],
  weary: [['folded', 'seated', 1, 5, -1]],
} satisfies Record<string, readonly Frame[]>

const wingAnchor: Record<keyof typeof wings, readonly [number, number]> = {
  folded: [-14, -11], swept: [-22, -17], raised: [-17, -23], halfOpen: [-15, -13], downbeat: [-15, -12], cupped: [-11, -12],
}

export interface BirdPose {
  pose: keyof typeof frames
  facing: number
  frame: number
  voice?: ShotVoice
  wind?: boolean
  diving?: boolean
  grounded?: boolean
}

function loops(pose: BirdPose['pose']) {
  return pose === 'idle' || pose === 'glide' || pose === 'fall' || pose === 'hover' || pose === 'charge' || pose === 'ready'
}

export function birdFrameAt(pose: BirdPose['pose'], elapsed: number, duration?: number) {
  if (!loops(pose) && duration) return Math.floor(elapsed / duration * frames[pose].length)
  return Math.floor(elapsed / (pose === 'idle' ? 110 : 72))
}

function appearance({ pose, frame, facing, voice, wind, diving, grounded }: BirdPose) {
  const sequence = frames[pose]
  const index = loops(pose) ? frame % sequence.length : Math.min(frame, sequence.length - 1)
  const acting = pose === 'shot' || pose === 'release' || pose === 'charge' || pose === 'ready'
  const rest = pose === 'idle' ? frame % 48 : -1
  return { pose, index, parts: sequence[index], mirror: Math.cos(facing) < 0 ? -1 : 1, diving, grounded, acting,
    blink: pose === 'weary' || pose === 'hurt' && index < 2 || rest === 35,
    glance: rest >= 28 && rest <= 36, listen: rest >= 30 && rest <= 35,
    pitch: acting ? Math.round(Math.asin(Math.sin(facing)) / (Math.PI / 4)) : 0,
    instrument: voice ?? (wind ? 'reed' : 'harp') }
}

function paintBird(ctx: Context, x: number, y: number, scale: number, view: ReturnType<typeof appearance>) {
  const { parts: [wing, frameLeg, lean, dip, hand], mirror, instrument, pitch, pose } = view
  const left = Math.round(x)
  const top = Math.round(y)
  const draw = (sprite: Paint[], dx: number, dy: number) =>
    paint(ctx, sprite, left + mirror * dx * scale, top + dy * scale, scale, mirror)
  const [wingX, wingY] = wingAnchor[wing]
  draw(wings[wing], wingX + lean, wingY + dip)
  const bracing = pose === 'hurt' || pose === 'guard'
  const leg = view.grounded && pose !== 'land' && pose !== 'idle' && pose !== 'weary'
    ? bracing || pose === 'release' ? 'bend' : 'boots' : frameLeg
  const planted = leg === 'boots' || leg === 'toe' || leg === 'bend' || leg === 'seated'
  const tailLifts = !planted && wing !== 'downbeat'
  draw(tailLifts ? sashTrail : sashFall, (tailLifts ? -14 : -10) + lean, -3 + dip)
  draw(legs[leg], (leg === 'trailing' ? -10 : -4) + (planted ? 0 : Math.trunc(lean / 2)),
    leg === 'seated' ? 2 : planted ? -1 : 1 + dip)
  const streaming = leg === 'trailing' || leg === 'stride' || leg === 'tuck' && wing === 'swept'
  draw(streaming ? coatInFlight : coat, -5 + lean, -12 + dip)
  if (bracing) draw(shelter, lean - 5, -10 + dip)
  const headX = -7 + lean + Number(view.listen)
  draw(wing === 'swept' || wing === 'downbeat' || pose === 'dive' ? crestBack : crest, headX + 2, -31 + dip)
  draw(head, headX, -25 + dip)
  const focused = pose === 'charge' || pose === 'ready' || pose === 'release'
  draw(view.blink ? shutEyes : focused ? aimEyes : view.glance ? listeningEyes : eyes, headX + 5, -19 + dip)
  const wind = instrument === 'reed' || instrument === 'horn'
  if (wind) {
    const atMouth = view.acting
    const angle = atMouth ? pitch : 1
    draw((instrument === 'reed' ? reed : horn)[angle + 2], (atMouth ? headX + 9 : lean + 3), (atMouth ? -16 : -9) + dip)
    draw(atMouth ? pipeHold : bracing ? armBrace : armHold, lean + 1, (atMouth ? -15 : -10) + dip)
  } else {
    const [sprite, dx, dy, grip] = instruments[instrument]
    draw(sprite, lean + hand + dx, dip + pitch + dy)
    let arm = hand > 0 || pose === 'weary' ? armHold : armRest
    if (bracing) arm = armBrace
    else if (pose === 'shot' && view.index === 0) arm = armPluck
    else if (hand > 2) arm = pitch < 0 ? armHigh : pitch > 0 ? armLow : armExtend
    const shoulderY = arm === armHigh || arm === armBrace ? -13 : -10
    draw(arm, lean + 1, dip + shoulderY + grip)
    if (view.acting && (instrument === 'drum' || instrument === 'chime')) {
      const striking = (pose === 'shot' || pose === 'release') && view.index < 2
      draw(striking ? malletDown : malletUp, lean + 5, dip + (striking ? -12 : -16))
    }
  }
  if (view.listen) draw(armListen, lean - 4, -15 + dip)
  if (view.diving) {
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
    const key = [view.pose, view.index, view.mirror, view.pitch, view.instrument, +!!view.diving, +!!view.grounded,
      +view.blink, +view.glance, +view.listen].join('/')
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
