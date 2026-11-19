type Context = CanvasRenderingContext2D
type Paint = readonly [x: number, y: number, length: number, color: string]
const palette: Record<string, string> = {
  x: '#152138', d: '#293953', b: '#435574', a: '#6c8d9e', i: '#a7c4c9', w: '#d7e4da', W: '#fff1d3',
  H: '#a96364', p: '#e89e83', P: '#ffd0a5', O: '#ffe8c4', E: '#144650', j: '#478e8c',
  k: '#1d4b58', t: '#2e7078', T: '#58a6a1', s: '#96cbb1', c: '#a76669', r: '#d98a7b',
  y: '#ab743d', Y: '#e7b368', g: '#ffe29d',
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

// The flight poses all use the same anchor beneath the collar.
const head = sheet([
  '......xxx.........xxx',
  '.....xwWix.......xwWix',
  '.....xaWwix.....xwWwix',
  '......xiwWix...xwiwix',
  '.......xiwWixxxxwwix',
  '....xxxxaiwiiiiiwixxx',
  '...xawwWWWWwwwwwwwwwix',
  '..xaiwWWWWwwwwwwwwwwaix',
  '.xbaiwWWwwwwwiwwwwwwiiix',
  '.xbaiwWwwwwwiwwwwwiwiaix',
  'xbaaiwwwwwwiwwiwwiwiiaax',
  'xbaaiwwwwwiwiwiwiiiaiiix',
  'xbaaiwwwwiaiwaiiaPawiiix',
  '.xbaiwwwiaaiwiiPPPOaiiix',
  '.xbaawwiaaaiiOPPOOOPaiix',
  '.xbaiwiaaiiPOOOOOOOPaiix',
  '..xbaiiaaiPOOOOOPPOPabx',
  '..xdaiiabppPOOOOOOPPabx',
  '...xdaiacPppPOOOOPPPax',
  '....xbaaapppPPppPOPaix',
  '....xddaaixHppPPPPaix',
  '...xdbbaiaxxHppppax',
  '...xdbbiabx..xxxxx',
  '....xxbbax',
  '.....xxxx',
])
const eyes = sheet([
  '.xx....xx',
  'xWx...xWx',
  'xEj...xEj',
  '.j.....j',
  '........',
  '....H',
])
const blink = sheet(['........', '........', 'xxx...xxx', '........', '........', '....H'])
const coat = sheet([
  '.......xxxxx',
  '.....xxPPPOx',
  '....xsTxxwwxx',
  '...xiaTwwYYwx',
  '..xbisTTwggixx',
  '..xbtTTTsiiTtkx',
  '.xbktTTTsTTTttx',
  '.xbtkkTTTTTttkx',
  '.xbsaTkkkkttkdx',
  'xbiwsaTTTTtkkdx',
  'xbisTsaTTTTkdbx',
  'xaisTttsaTtkdbx',
  'xswsyTttsTTkdx',
  '.xxTtsTskkdbx',
  '...xxTtkddbx',
  '.....xxxxxxx',
])

const folded = sheet([
  '...............xxx',
  '.............xxiwwx',
  '............xwwWwix',
  '..........xxiWwWiax',
  '.........xiwWwWiiabx',
  '.......xxiwWwWiwiaax',
  '.....xxiwwiwwiwiaabx',
  '...xxiwwiwiiwiwaabx',
  '..xwWwiwiiwiwaaabx',
  '.xwWwiwiiwiaabbbx',
  'xiwiiwiwiiabbbxx',
  'xxbiiwiiaabbbx',
  '..xxbiiaabbxx',
  '....xxxxxxx',
])
const swept = sheet([
  '..................xxxx',
  '...............xxxwWwix',
  '............xxxiwwWwiix',
  'x........xxxiwwWwWiiiax',
  'xix....xxxiwwWwWwiwiaabx',
  'xWwixxxiwWWwWwiwiwiiaabx',
  '.xWwWwwWWwwiiwiiwiiiaabx',
  '.xwwWWwwiwwiwwiiwiaaabbx',
  'xaiwwiiwiiwiiwiiaaabdbx',
  'xWwwiwwiwwiiwiaaabddbx',
  '.xwiwiwwiiwwiaaabddbx',
  '..xxawiiwiwaabbbbxx',
  '...xiwiiiaabbbdxx',
  '....xxaaabddxxx',
  '......xxxxxx',
])
const raised = sheet([
  'xx',
  'xWxx',
  'xwWixx',
  '.xwWwixxx',
  '.xiWwWwwixx',
  '..xawWwWwwixxx',
  'xx.xiwWwWwwiwwix',
  'xwxxaiwwWwwiwwiaxx',
  '.xwWxiwiwwiwwiwiiax',
  '..xwWiwwiiwiwwiiiaax',
  '...xwWwiwwiiwiiwiaabx',
  '....xiwwaawiwiwiaaabx',
  '....xiiwiwaaawiaaaabx',
  '.....xxiwiiabaaaabbx',
  '.......xxaabbbabbdx',
  '.........xxbbdddx',
  '...........xxxxx',
])
const downbeat = sheet([
  '............xxxxx',
  '.........xxxiwwWix',
  '.......xxiwwWwwiiax',
  '......xiwwWwWiwiaax',
  '.....xiwwWwiwiwiabx',
  '....xiwwWwiwiwiabx',
  '...xiwwWwiwiwiabx',
  '..xiwWwWiwiiiabx',
  '..xiwWwiwiwiibx',
  '.xiwWwiwiwiibx',
  '.xiwWwiwiaabx',
  'xiwwiiwiabx',
  'xiwwiwiaax',
  'xiwiiiaax',
  'xiwiabxx',
  '.xiabx',
  '.xabx',
  '..xx',
])

const boots = sheet(['xPdxPx', 'xPdxPx', 'xydxyx', 'xYdxYx', 'xYdxyx', 'xyxxxxyx', 'xydxxxydx', 'xxxxxxxxx'])
const tuck = sheet(['..xPdxPx', '.xPdxPdx', 'xydxPdx', 'xYdxyx', 'xxxYdxx', '.xydxx', '..xxxx'])
const kick = sheet(['..xPdxPdx', '..xPdxPdx', '..xydxPdx', '.xYdxydx', '.xydxYdx', 'xydxydx', 'xxxxydx', '...xxxx'])
const armClose = sheet(['xxttx', 'xtTtkx', '.xTTkdx', '..xTPPPx', '...xpPPPx', '....xxxxx'])
const armExtend = sheet(['xxttx', 'xTTTtkkxx', '.xxTtPPOOxxx', '...xxxpPOPPx', '......xxppx'])
const strings = sheet(['..........xxx', '........xxgYx', '.......xYgYyx', '......xYgYyxx', '....xxYyYgYx', '..xxYgyggyxx',
  '.xgYyYYgYyx', 'xgYyOOYgyx', 'xYygYYgyx', 'xyYgYgyx', '.xyyyxx', '..xxxx'])
const pipes = sheet(['.......xxxx', '......xggYx', '.....xgYyx', '....xgYyxx', '...xgYyxx', '..xgYyxx', '.xgYyxx', 'xgYyxx', 'xxyxx', '.xxx'])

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
  folded: [-22, -2], swept: [-31, -9], raised: [-23, -21], downbeat: [-20, -5],
}

export interface BirdPose {
  pose: keyof typeof frames
  facing: number
  frame: number
  wind?: boolean
  diving?: boolean
}

export function drawBird(ctx: Context, x: number, y: number, scale: number, { pose, frame, facing, wind, diving }: BirdPose) {
  const sequence = frames[pose]
  const loop = pose === 'idle' || pose === 'lift' || pose === 'glide' || pose === 'fall' || pose === 'hover' || pose === 'charge'
  const [wing, leg, lean, dip, hand] = sequence[loop ? frame % sequence.length : Math.min(frame, sequence.length - 1)]
  const mirror = Math.cos(facing) < 0 ? -1 : 1
  const left = Math.round(x)
  const top = Math.round(y)
  const draw = (sprite: Paint[], dx: number, dy: number) =>
    paint(ctx, sprite, left + mirror * dx * scale, top + dy * scale, scale, mirror)
  const [wingX, wingY] = wingAnchor[wing]
  draw(wings[wing], wingX + lean, wingY + dip)
  draw(legs[leg], -5, leg === 'boots' ? 0 : 5 + dip)
  draw(coat, -8 + lean, -11 + dip)
  draw(head, -13 + lean, -30 + dip)
  draw(pose === 'hurt' || (pose === 'idle' && frame % 43 > 40) ? blink : eyes, -1 + lean, -16 + dip)
  if (pose !== 'hurt') {
    const pitch = pose === 'shot' || pose === 'release' || pose === 'charge' ? Math.round(Math.sin(facing) * 3) : 0
    draw(hand > 2 ? armExtend : armClose, 0 + lean, -9 + dip + pitch)
    draw(wind ? pipes : strings, 5 + hand + lean, -11 + dip + pitch)
  }
  if (diving) {
    ctx.fillStyle = palette.g
    ctx.fillRect(left - 6 * scale, top + 13 * scale, 12 * scale, scale)
    ctx.fillRect(left - 3 * scale, top + 15 * scale, 6 * scale, scale)
  }
}
