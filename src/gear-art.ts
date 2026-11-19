import type { Offer } from './save.ts'

// Twelve-pixel silhouettes leave the surrounding card or drop marker free for affix labels.
const glyphs = {
  harp: [
    '........xx',
    '.......xAAx',
    '......xAHdx',
    '...xxxAAxdx',
    '..xHAAAddx',
    '.xAxdhdAx',
    '.xAdhdAHx',
    '..xAAAHAx',
    '...xAHAx',
    '....xAx',
    '.....x',
  ],
  zither: [
    '........',
    '...xxxx',
    '..xHAHAxx',
    '..xAdhHAxx',
    '.xAdhhdAAxx',
    '.xAdddhAAAxx',
    'xAhdhddhAHx',
    'xddAAAAAAx',
    '.xAAAAAAAAx',
    '..xxxxxxxx',
  ],
  reed: [
    '........xxx',
    '.......xHAx',
    '......xAHx',
    '.....xAxx',
    '....xAHx',
    '...xAxx',
    '..xAHx',
    '.xAxx',
    'xAHx',
    'xAx',
    'xx',
  ],
  horn: [
    '........xxxx',
    '.......xHAAx',
    '.......xAHdx',
    '......xAHdxx',
    '.....xAAdx',
    '....xAHxx',
    '.xxxAHAx',
    'xHAAHAx',
    'xAdAAx',
    '.xAAx',
    '..xx',
  ],
  ocarina: [
    '.........xx',
    '........xHAx',
    '......xxAAx',
    '...xxxAAAx',
    '..xHHAAAAx',
    '.xAxAxAAAx',
    '.xAAAxAAdx',
    '.xAAdAdAx',
    '..xAAAAx',
    '...xxxx',
  ],
  whistle: [
    '....xxx',
    '...xHAHxx',
    '..xHAxHAAxxx',
    '..xHAAAAAAAx',
    '..xAHxxxxxx',
    '..xAHx',
    '..xAdx',
    '..xHAx',
    '.xAHx',
    '.xAx',
    '..x',
  ],
  bell: [
    '.....xx',
    '....xHAx',
    '....xAxx',
    '...xHAAAx',
    '..xAHdAAx',
    '..xAHdAAdx',
    '.xHAAdAAdx',
    '.xAAAAAAAAx',
    '..xxxxxxxx',
    '.....xAx',
    '......x',
  ],
  tideGong: [
    '........xxx',
    '.......xh.x',
    '.......xHxx',
    '......xHAx',
    '.....xHAAdx',
    '....xAHhdAdx',
    '...xAHhAAAdx',
    '..xAHAAHAdx',
    '.xAAdAAAxx',
    '.xAAAdxx',
    '..xxx.xHx',
    '.......x',
  ],
  rattle: [
    '.....xx',
    '..xx.xx.xx',
    '..xHxxxxHx',
    '...xHAAHx',
    'xxxAAHAAxxxx',
    'xHAAdHdAAAHx',
    'xxxAAHAAxxxx',
    '...xHAAHx',
    '..xHxxxxHx',
    '..xx.xx.xx',
    '.....xx',
  ],
  starSeed: [
    '.....x',
    '....xHx',
    '....xAx',
    '..xxHAHxx',
    '.xHAAhAAHx',
    '..xHdAdHx',
    '...xAHAx',
    '...xAxAx',
    '....xxx',
    '.....xAx',
    '......x',
  ],
  drum: [
    '...xxxxxx',
    '..xHHHHAHx',
    '.xAAAAAAAAx',
    '.xdddAddddx',
    '..xHAHAAAx',
    '..xAHAdAdx',
    '..xAAdAdAx',
    '.xHAAAAAAAx',
    '..xxxxxxxx',
  ],
  wickDrum: [
    '......x',
    '.....xHx',
    '....xHAx',
    '....xAAHx',
    '..xxAAHAxx',
    '.xHHAAAAAHx',
    '..xAddAAdx',
    '...xHAHAx',
    '...xAHAdx',
    '..xAAAAAAx',
    '...xxxxxx',
  ],
  laurelHarp: [
    '.xxx....xxx',
    'xHAx....xAHx',
    'xAAx....xAAx',
    '.xHAx..xAHx',
    '.xAAxhxAAx',
    '..xAAHAAx',
    '..xAHHHAx',
    '...xAHAx',
    '...xAAAx',
    '....xHx',
    '.....x',
  ],
  clasp: [
    '....xxxx',
    '...xHAAHx',
    '..xAxxxxAx',
    '.xHAx..xAHx',
    '.xAx...xAAx',
    '.xHAx.xHAAx',
    '..xAdxAAdx',
    '...xHAAHx',
    '....xxxx',
  ],
  pouch: [
    '.....xxxx',
    '....xHAHAx',
    '..xxxAAAxxx',
    '.xHAAHHAAAx',
    '.xHAAddddAx',
    '.xAAdHAAdAx',
    '.xAAAHAAdAx',
    '.xAAAdAAdAx',
    '..xAAAAAAx',
    '...xxxxxx',
  ],
  feather: [
    '........xxx',
    '......xxHAx',
    '.....xHAAx',
    '....xHAHdx',
    '...xAAHAx',
    '...xAHAdx',
    '..xAHAdx',
    '..xHAAx',
    '.xAxxx',
    'xHx',
    'xx',
  ],
  sash: [
    '....xxxxxx',
    '...xHHAAHAx',
    '..xHAAdAAAx',
    '..xAAAAAHx',
    '...xxHAAx',
    '...xAAHAAx',
    '..xHAxAxHAx',
    '.xHAxxAxAAx',
    '.xAx.xAx.x',
    '.xx...x',
  ],
  anklet: [
    '...xxxxxx',
    '..xHAAAAHx',
    '.xAx....xAx',
    '.xHAxxxxAHx',
    '..xHAAAAHx',
    '...xxAAxx',
    '....xHAx',
    '..xxAHAAxx',
    '..xHAHAAHx',
    '...xAHAx',
    '....xxx',
  ],
  tollCord: [
    '....x.xx',
    '...xAxHAx',
    '...xHAHxx',
    '....xAx',
    '...xHAHxx',
    '..xHAAAAdx',
    '.xHAdHdAAx',
    '.xAAdHdAdx',
    '..xAAHAAdx',
    '...xxAAxx',
    '.....xx',
  ],
} as const

type Glyph = keyof typeof glyphs
type Paint = 'x' | 'd' | 'A' | 'h' | 'H'
type Span = readonly [column: number, row: number, length: number, paint: Paint]

const shapes = {
  plucked: 'harp', twin: 'harp', zither: 'zither', reed: 'reed', overtone: 'reed', fir: 'reed',
  horn: 'horn', bellmouth: 'ocarina', resonator: 'drum', sunwheel: 'rattle', moonchime: 'bell', veilpipe: 'reed',
  plain: 'clasp', 'wing-guard': 'clasp', 'spare-reed': 'pouch', 'quick-spool': 'rattle', tailwind: 'feather',
  'near-note': 'clasp', 'turn-chime': 'bell', 'last-feather': 'feather', 'sky-knot': 'clasp', 'heel-bell': 'bell',
  'empty-roost': 'clasp', 'full-roost': 'pouch', throughwind: 'feather',
  'star-seed': 'starSeed', 'laurel-harp': 'laurelHarp', 'heron-whistle': 'whistle', 'wick-drum': 'wickDrum', aftertone: 'tideGong',
  'dawn-sash': 'sash', 'ground-star': 'anklet', 'toll-cord': 'tollCord',
} satisfies Record<string, Glyph>

const byId: ReadonlyMap<string, Glyph> = new Map(Object.entries(shapes))
const fallback = { tap: 'harp', charge: 'bell', accessory: 'clasp', pair: 'harp' } satisfies Record<Offer['slot'], Glyph>

function compile(rows: readonly string[]) {
  const spans: Span[] = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const ink = row[x]
      let width = 1
      while (row[x + width] === ink) width++
      if (ink !== '.') spans.push([x, y, width, ink as Paint])
      x += width
    }
  })
  return spans
}

const pixels = new Map(Object.entries(glyphs).map(([shape, rows]) => [shape, compile(rows)]))

export function drawGearGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, slot: Offer['slot'], id: string, color: string, size: number) {
  const glyph = byId.get(id) ?? fallback[slot]
  const ink: Record<Paint, string> = { x: '#152234', d: '#64798b', A: color, h: '#a9bbb8', H: '#fff1d4' }
  const step = size / 12
  const left = x - size / 2
  const top = y - size / 2
  const previous = ctx.fillStyle
  for (const [column, row, length, paint] of pixels.get(glyph)!) {
    ctx.fillStyle = ink[paint]
    ctx.fillRect(left + column * step, top + row * step, length * step, step)
  }
  ctx.fillStyle = previous
}
