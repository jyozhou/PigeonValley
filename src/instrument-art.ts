import { chargeAttacks, tapAttacks } from './content.ts'
import type { ShotVoice } from './sound-cues.ts'

type Point = readonly [x: number, y: number]
type Playing = 'pluck' | 'blow' | 'strike' | 'shake'
const materials = {
  k: '#493844', b: '#805454', w: '#b87f5d', g: '#bd8b50', Y: '#eecc84', f: '#fff0d5',
  t: '#598a82', m: '#98c7ac', s: '#687b93', l: '#afaccc', d: '#785e87',
}
type Span = readonly [x: number, y: number, length: number, color: string]

function model(playing: Playing, grip: Point, rows: string[], mouth?: Point) {
  return { playing, grip, mouth, rows }
}

// Both the hand and the equipment card draw the same native pixels. A is the
// equipment's accent. Grip and mouthpiece are actual pixels on each instrument.
const models = {
  plucked: model('pluck', [3,8], [
    '..........YYg', '.........Yfgg', '.......ggg..Y', '.Y....g.g..gY', '.Yg..g..g..gY',
    '.wggg..g..g.Y', '..g.g..g..gYf', '..wg..g..gYff', '...wg.g.YAffg', '...wgggAfffg',
    '....wAAffwg', '.....wwwg',
  ]),
  twin: model('pluck', [6,9], [
    'fA........Af', 'fAw......wAf', '.AAg....gAA', '.wfgY..Ygfw', '..wggYYggw',
    '..w.g..g.w', '...wg..gw', '...wg..gw', '....gAAg', '....gYYg', '.....ww', '.....bg',
  ]),
  zither: model('pluck', [3,5], [
    '............sAf', '.........ssAffl', '......ssAfAllds', '...ssAfAllldds',
    '.sfAAlllddfds', 'slAlllddfdds', 'sdlllddfdds', '.sdddddds', '..sssss',
  ]),
  'laurel-harp': model('pluck', [6,9], [
    '..m........Yf', '.mmt......YAg', '.tYg.....gAAg', '...gY...YgYg', '..mggY.Yg.g',
    '.mmtggYg..g', '....gg.g.g', '.....g.g.g', '....wggggw', '....wYAYgw', '.....wgYw', '......ww',
  ]),
  reed: model('blow', [5,3], [
    '..........mm.t', '.........mAtt', '.gmm.....tt.....g', 'YAtmtmttmttmttmYA',
    '.tmtmtmttmttmttg', '...........t', '...........m',
  ], [0,3]),
  overtone: model('blow', [4,3], [
    '...........mAAf', '.......mmAAAmt', '.....mAAmttt', 'YmttAtmtmt',
    '.ttmttAAt', '.....tmt', '.....mt',
  ], [0,3]),
  fir: model('blow', [5,2], [
    '...Y.....Y......Y', 'gwwgwwbwwgwbwwwgA', 'YAbgwwbwwgwbbwwgA',
    '.bbgbbbbbgbbbbbg', '..........t', '..........m', '.........mm',
  ], [0,2]),
  horn: model('blow', [5,5], [
    '............Ygg', '...........gYAg', '.........ggAAAw', '........gAAggbw',
    '...wwwggAYgg..w', 'YggwAAAYggb...Y', '.bwAAYgww', '..bwwwb',
  ], [0,5]),
  bellmouth: model('blow', [4,4], [
    '....ggYYg', '..ggAYAYgg', '.YwAAYgAAgw', 'YwwAAwAAwAgw', '.wAAgAAAgAAw',
    '..wAAAAwgAgw', '...wggAAgww', '....wwwww', '......t', '......m',
  ], [0,3]),
  veilpipe: model('blow', [4,3], [
    '.......f..A', '......ff.AAt', '.....tfmAAtt', 'YAggmtAtmtAAY', '.twwttmttmtg',
    '......tmmt', '......mAt', '......mt',
  ], [0,3]),
  'heron-whistle': model('blow', [4,4], [
    '......ff', '.....fAfs', '....sAAs', '...sAAslfffAAAAf', 'YssAAsAAAllsss',
    '.sllllsss', '...sls', '....sY',
  ], [0,4]),
  'star-seed': model('shake', [5,8], [
    '.....Y', '....gfg', '..dgdAdgd', '...dAAAd', 'ggdAfAAdgY', '..dAAAdg',
    '..dgdAd', '.....g', '.....Y', '.....w', '....mm',
  ]),
  resonator: model('strike', [5,0], [
    '....gYg', '....g.g', '...g..g', '..dAA..g', '.dAfAA.dA',
    'dAAldAAlAf', '.dldsAAAds', '.....dAlds', '......dds', '.......d',
  ]),
  sunwheel: model('shake', [6,10], [
    '..Y...Y...Y', '...gYYYYYg', '..gYAfAfAYg', '.gYA.....AYg', 'YgY...Y...YgY',
    '.gYA.....AYg', '..gYAfAfAYg', '...gYYYYYg', '..Y...g...Y', '......g', '......w', '.....ww',
  ]),
  moonchime: model('shake', [5,1], [
    '....gg', '....gYg', '.....g', '...lsAl', '..lAfAAs', '.lAAAsAs', '.sAlAAls',
    'sAAAAllAs', 'lffAAAAll', '....g..s', '....Y..ls', '......sll', '.......l',
  ]),
  'wick-drum': model('strike', [2,5], [
    '......f', '.....YAg', '......w', '..ggYYYYgg', '.gffAAAAffg', '.wYYYggYYYw',
    '..wAwwwAwg', '..wwAwwAwg', '..wAwAAwgg', '..gYYYYYYg', '...gwwwwg',
  ]),
  aftertone: model('strike', [6,1], [
    '.....gYg', '....g.g.g', '...g..g..g', '...sllAAlls', '..sAAfffAAls',
    '.sAflsssAAls', 'sAfls..sAAAs', '.sls..sAAls', '.....sAAls', '....sAAls',
    '.....ssl', '.......Y',
  ]),
}

const equipment = new Map([...tapAttacks, ...chargeAttacks].map(item => [item.id, item]))
function compile(id: string, item: ReturnType<typeof model>) {
  const color = equipment.get(id)!.color
  const inks: Record<string, string> = { ...materials, A: color }
  const pixels: Span[] = []
  item.rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      let end = x + 1
      while (row[end] === row[x]) end++
      if (row[x] !== '.') pixels.push([x, y, end - x, inks[row[x]]])
      x = end
    }
  })
  return { id, playing: item.playing, grip: item.grip, mouth: item.mouth, pixels,
    width: Math.max(...item.rows.map(row => row.length)), height: item.rows.length }
}
export type InstrumentArt = ReturnType<typeof compile>
const library = new Map(Object.entries(models).map(([id, item]) => [id, compile(id, item)]))
export const instrumentArt = (id: string) => library.get(id)
const byVoice: Record<ShotVoice, keyof typeof models> = {
  harp: 'plucked', zither: 'zither', reed: 'reed', horn: 'horn', drum: 'wick-drum', chime: 'moonchime',
}
export function heldInstrumentArt(id?: string, voice: ShotVoice = 'harp') {
  return (id && library.get(id)) || library.get(byVoice[voice])!
}

export function paintInstrument(ctx: CanvasRenderingContext2D, art: InstrumentArt, x: number, y: number, scale = 1) {
  for (const [dx, dy, length, color] of art.pixels) {
    ctx.fillStyle = color
    ctx.fillRect(x + dx * scale, y + dy * scale, length * scale, scale)
  }
}
