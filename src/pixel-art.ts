import type { ShotVoice } from './sound-cues.ts'

type Context = CanvasRenderingContext2D
type Paint = readonly [x: number, y: number, length: number, color: string]
const palette: Record<string, string> = {
  x: '#292031', d: '#493747', b: '#65566a', a: '#88788a', i: '#ac9ba8', w: '#d8c4c3', W: '#f8e4cd',
  H: '#a45e5b', p: '#df947e', P: '#f2aa90', O: '#ffd3b6', E: '#144650', j: '#6d998d', z: '#eff4de',
  k: '#283e43', t: '#3d5961', T: '#658783', s: '#9ebfb6',
  c: '#654248', r: '#9d6958', y: '#ac734d', Y: '#e0ae75', g: '#ffe0a4',
  B: '#637383', G: '#98a2aa', F: '#e0c9b1', U: '#b8a69f', V: '#454a5b',
  L: '#c6b7e8', l: '#8875ab', q: '#77b7ae', Q: '#c4e6bf', R: '#dc8d72',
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

// A-Ling's head and wing layers start from masked, downsampled crops of her portrait.
// At gameplay scale the face, feather edges and instrument need their own hard pixels.
const head = sheet([
  '......xx',
  '.....xBbx',
  '..x..xBGx',
  '.xBx.xBGixx',
  '.xBGxxxGiWFx',
  '..xGiiwbiWWFx',
  '..xaiWWFFiUWFx.xxx',
  '..xbGWWWWFUaFxxbaix',
  '...xaiWWFFUiibbwiaaxx',
  '....xxUUdbbUaiUwwUUUax',
  '......xxxayTYUFFwWwUFax',
  '.......xawiYgUwFWWwwbFax',
  '.....xxawFiiTYYwwwwwiaUbx',
  '....xaaiiFbatsUwiwPwwaUix',
  '...xaxaUWibatisaaPpOOPOaax',
  '...xxxaaVbiitiFPPpOOOOObix',
  '..xixbiabwiwtaiPPOOOOOOOx',
  '.xaUwUiabVVaiPPPPPOOOOPOx',
  'xaUaUwUHybUiaiPPOOOOOOOOx',
  'xabaaabbbUwaaipOPOOOOOPPx',
  '.xxaUaaawwiaiapppPOOOPPx',
  '..xaaaaUaUbapbiapPPPOOOx',
  '..xababaaaabaUHUbapPOPPbx',
  '...xxbbbbababdxbxxpPpbxx',
  '.....xbbbaxxxxxppyxxxx',
  '......xxxxx....xxx',
])
const eyes = sheet([
  '........xx',
  '.xxx...xzx',
  'xzEx...xEj',
  'xEjx...xj',
  '.jj..PP',
  'PPP..Hp',
  '......H',
])
const aimEyes = sheet([
  '.........x',
  '.xxx....xx',
  'xzEx...xEj',
  '.xj....xj',
  '.....HH',
])
const shutEyes = sheet([
  '........',
  '.......x.x',
  'x..x....x',
  '.xx',
  '.....pH',
])
const coat = sheet([
  '......xx',
  '....xxPPx',
  '...xWFxWFxx',
  '..xFWFwFWFdx',
  '..xiWwFFWgiix',
  '.xkkiFWigYFktx',
  '.xktkUiTFstktx',
  '.xktkTTTtTtkxx',
  '.xYcyyyYykbdx',
  '.xyYygYyyxkdx',
  'xkYctTttTkkbdx',
  'xktyTTsTtTkbxx',
  'xktTsTTTtTkkbx',
  '.xTTTttTktkbx',
  '...xxxxkkxxx',
])
const collar = sheet([
  '.xx.....xx',
  'xWFx...xFWx',
  '.xWWxgxWFx',
  '..xFgwgFx',
  '....xUx',
])
const sashTrail = sheet([
  '........xxxx',
  '......xxsTtx',
  '...xxxsTTtx',
  '.xxTTsTTtx',
  'xsTTTTtxx',
  'xxTTtxx',
  '..xxx',
])
const sashFall = sheet([
  '....xxxx',
  '...xsTtx',
  '..xsTtx',
  '..xTTkx',
  '.xsTtx',
  '.xTTkx',
  'xsTTx',
  'xTtx',
  'xxx',
])
const folded = sheet([
  '......xxxx',
  '....xxFFWWx',
  '...xUUFWFWx',
  '...xiUFFWWx',
  '..xBUFWFUWFx',
  '.xBBiUFWFFWxx',
  '..xGwFFFWFFFix',
  '.xBGFUiUFFFUUx',
  '.xBGiUFUUFUUix',
  'xBBBwFFFUiUix',
  'xVxGUFFUUUxx',
  '.xBGiFUxxx',
  '.xBBGix',
  '.xBVxx',
  '.xBx',
  '..x',
])

const swept = sheet([
  '..........xxxxxxxxxx',
  '........xxBBBBFFUFFUxx',
  '.......xVBBGGiiWWWFFWUx',
  '.......xxxVBUwUUFFWWFWx',
  '.....xxVBGiiiUWWWFFWWWBx',
  '....xVBBGiUwFUUFFUFWWBx',
  '...xBBBBGwFFFFWWWUWWFx',
  '....xxxBBBiiiUFFFUFWx',
  '...xxBBGUFFFUiUWWUFWx',
  '..xBBBGUwFFFFUUFFUWWx',
  '.xBBBBBGwFFFFUUFFFUWx',
  'xVBBVBBwFFFFFFiFFFUFix',
  'xBVxxViUUBFUUUUiUUFUUx',
  '.xx..xxxxxxBUiUUUBUUUBx',
  '...........xxxiiUiBxxx',
  '..............xxxxx',
])

const raised = sheet([
  '............x',
  '...........xVxx',
  '.......xxxxxBBBxx',
  '......xBBBBBxBGBix',
  '..xxxxxxVGGGGBUiiFxx',
  '.xVBBBBBBVUwUUiwUWFix',
  'xVBBBBBGiiBFFFUFUFWWx',
  '.xxxdBBiwFFiUFUWWFWWFx',
  '....xBUFFFFUiFWFFFFWFFx',
  '.....xUFFFFFUUFWFFWFWUx',
  '......xxUFFFUWWFUWWWWUx',
  '.......xiUFFUFFFFWFUxx',
  '........xUUUUFFUWWxx',
  '.........xUUUFFUWx',
  '.........xUUiUFFFx',
  '..........xiUiUUix',
  '...........xxiUUx',
  '.............xxix',
  '...............x',
])

const downbeat = sheet([
  '.........xxxx',
  '.......xxFWWUx',
  '......xUWFFWFx',
  '.....xFFWWFWFx',
  '....xUFWWFWWWx',
  '...xUFWFFFWFWx',
  '...xBBiUWFUFWWxx',
  '..xBGUUWWFFUFWWUxx',
  '.xVBiUUFUWWFUFFWUBx',
  '.xBGBBUUFWFWFUUUUUix',
  'xBBdBUFFWUFWFFFFUix',
  '.xxBGUFFBiUiFFUFUix',
  '..xBGwFiUUUiUFiiBx',
  '.xVBiFBUFFFFUiUUUx',
  '.xBBBBUFFFFFUUUUx',
  '.xBBVGwFFFFFFiix',
  '.xBxBGwFFFFiUxx',
  '.xVxBGUUFUUxx',
  '..xxBGGUFxx',
  '..xVBBBiix',
  '..xVBBBBx',
  '..xVBBVx',
  '..xVBVx',
  '...xBx',
  '...xBx',
  '....x',
])

const boots = sheet([
  '..xPdxPx',
  '..xPdxPx',
  '..xYdxYx',
  '..xrdxrx',
  '..xydxyx',
  '.xYrdxyrx',
  'xrrcxxxrcx',
  'xxxxxxxxxx',
])
const tuck = sheet(['..xPdxPx', '.xPdxPdx', 'xYdxPdx', 'xrdxyx', 'xxxYdxx', '.xrcxx', '..xxxx'])
const kick = sheet(['..xPdxPdx', '..xPdxPdx', '..xydxPdx', '.xYdxydx', '.xrdxYdx', 'xYdxrcx', 'xxxxrcx', '...xxxx'])
const armClose = sheet(['xxkkx', 'xTTtdx', '.xWFkx', '..xFPPOx', '...xpPOx', '....xxxx'])
const armExtend = sheet(['xxkkx', 'xTtTtkkxx', '.xxWFPOOxxx', '...xxxpPOPPx', '......xxxxx'])
const strings = sheet([
  '........xx',
  '.......xYgx',
  '......xyYxWx',
  '...xxxgYxdWx',
  '..xyYgygyFWx',
  '.xYygdgdyFWx',
  'xyydgdgYFWWx',
  'xYcgYgYFWWUx',
  '.xyrFUWUx',
  '..xyrYgx',
  '...xyyx',
  '....xx',
])
const zither = sheet([
  '...........xxx',
  '........xxxLgLx',
  '.....xxxLgLgLlx',
  '..xxxLgLgLgLlx',
  'xxLgLgLgLgLlx',
  'xYLgLgLgLLlx',
  'xllllLLLxxx',
  '.xxxxxxx',
])
const reed = sheet([
  '...........xxxx',
  '.........xxQgQx',
  '.......xxQqgQx',
  '.....xxQqkQxx',
  '...xxQqkQxx',
  '.xxQqkQxx',
  'xQqQQxx',
  'xxxQx',
  '..xx',
])
const horn = sheet([
  '..........xxxx',
  '.........xgYgYx',
  '........xgYdYx',
  '......xxgYdgx',
  '....xxYgYdYxx',
  'xxxyYgYYYxx',
  'xYgYgYYxx',
  '.xYyYxx',
  '..xxxx',
])
const chime = sheet([
  '...xxx',
  '..xYgYx',
  '..xYxYx',
  '...xgx',
  '..xggYx',
  '..xgYyYx',
  '.xgYYyyYx',
  'xggYgYgYYx',
  '.xxxxxxxx',
  '....xYx',
  '.....x',
])
const drum = sheet([
  '...xxxxxxxx',
  '..xgWgWgWgYx',
  '.xgWgRgRgWgYx',
  'xYYYYYYYYYYYx',
  '.xRyrRyRyrRx',
  '.xRyrRyRyrRx',
  '..xRRYRRRRx',
  '..xgyYYygYx',
  '...xxxxxxx',
])

type HeldInstrument = readonly [sprite: Paint[], x: number, y: number, grip: number]
const instruments = {
  harp: [strings, 4, -11, 0], zither: [zither, 3, -8, 1], reed: [reed, 4, -13, 0],
  horn: [horn, 4, -12, 0], chime: [chime, 6, -11, -1], drum: [drum, 4, -9, 1],
} satisfies Record<ShotVoice, HeldInstrument>

type Wing = 'folded' | 'swept' | 'raised' | 'downbeat'
type Legs = 'boots' | 'tuck' | 'kick'
type Frame = readonly [wing: Wing, legs: Legs, lean: number, height: number, hand: number]
const frames = {
  idle: [['folded', 'boots', 0, -3, 0], ['folded', 'boots', 0, -3, 0], ['folded', 'boots', 0, -4, 0], ['folded', 'boots', 0, -3, 0]],
  lift: [['raised', 'tuck', 1, 1, -1], ['swept', 'tuck', 2, 0, -1], ['downbeat', 'tuck', 2, 0, 0], ['swept', 'tuck', 1, 0, 0]],
  glide: [['swept', 'tuck', 2, 0, 0], ['swept', 'tuck', 1, 0, 0], ['raised', 'tuck', 1, 0, -1], ['swept', 'tuck', 2, 0, 0]],
  fall: [['swept', 'kick', 0, 0, 0], ['raised', 'kick', -1, 1, 0], ['raised', 'kick', 0, 1, 0], ['swept', 'kick', 0, 0, 0]],
  hover: [['swept', 'tuck', 0, 0, -1], ['raised', 'tuck', 0, 0, -1], ['swept', 'tuck', 0, -1, -1], ['downbeat', 'tuck', 0, 0, -1]],
  charge: [['raised', 'tuck', 0, 0, 1], ['raised', 'tuck', 0, -1, 2], ['swept', 'tuck', 0, -1, 1], ['swept', 'tuck', 0, 0, 0]],
  shot: [['swept', 'tuck', 1, 0, 4], ['swept', 'tuck', 2, 0, 3], ['raised', 'tuck', 1, 0, 1], ['swept', 'tuck', 0, 0, 0]],
  release: [['downbeat', 'tuck', -2, 1, 5], ['swept', 'tuck', -1, 0, 5], ['raised', 'tuck', -1, -1, 3], ['raised', 'tuck', 0, 0, 1], ['swept', 'tuck', 0, 0, 0]],
  rebound: [['downbeat', 'kick', 0, 2, -1], ['downbeat', 'tuck', 0, 0, -1], ['raised', 'tuck', 1, -2, -1], ['swept', 'tuck', 1, -1, 0]],
  hurt: [['downbeat', 'tuck', -3, 1, -1], ['raised', 'kick', -2, 0, -1], ['swept', 'tuck', -1, 0, 0]],
  land: [['downbeat', 'boots', 0, 0, -1], ['folded', 'boots', 0, -1, -1], ['folded', 'boots', 0, -3, 0]],
} satisfies Record<string, readonly Frame[]>

const wings = { folded, swept, raised, downbeat }
const legs = { boots, tuck, kick }
const wingAnchor: Record<Wing, readonly [number, number]> = {
  folded: [-19, -13], swept: [-27, -19], raised: [-22, -23], downbeat: [-24, -18],
}

export interface BirdPose {
  pose: keyof typeof frames
  facing: number
  frame: number
  voice?: ShotVoice
  wind?: boolean
  diving?: boolean
}

function appearance({ pose, frame, facing, voice, wind, diving }: BirdPose) {
  const sequence = frames[pose]
  const loop = pose === 'idle' || pose === 'lift' || pose === 'glide' || pose === 'fall' || pose === 'hover' || pose === 'charge'
  const index = loop ? frame % sequence.length : Math.min(frame, sequence.length - 1)
  return { index, parts: sequence[index], mirror: Math.cos(facing) < 0 ? -1 : 1, diving,
    blink: pose === 'hurt' || (pose === 'idle' && frame % 43 > 40), focused: pose === 'charge' || pose === 'release',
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
  const tailLifts = leg !== 'boots' && wing !== 'downbeat'
  draw(tailLifts ? sashTrail : sashFall, (tailLifts ? -16 : -11) + lean, -1 + dip)
  draw(legs[leg], -6, leg === 'boots' ? 0 : 5 + dip)
  draw(coat, -8 + lean, -11 + dip)
  draw(head, -13 + lean, -30 + dip)
  draw(collar, -5 + lean, -8 + dip)
  draw(blink ? shutEyes : focused ? aimEyes : eyes, 2 + lean, -15 + dip)
  if (instrument) {
    const [sprite, dx, dy, grip] = instruments[instrument]
    draw(sprite, lean + hand + dx, dip + pitch + dy)
    draw(hand > 2 ? armExtend : armClose, lean + hand, -9 + dip + pitch + grip)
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
