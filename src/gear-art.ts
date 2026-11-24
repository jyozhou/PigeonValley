import { heldInstrumentArt, paintInstrument } from './instrument-art.ts'
import { charmSilhouettes } from './charm-silhouettes.ts'
import type { Offer } from './save.ts'

// Twelve-pixel silhouettes leave the surrounding card or drop marker free for affix labels.
const glyphs = {
  lens: ['..xxxxx','..xHAAdx','.xHhhAdx','.xHhhAdx','..xHAAx','...xxAdx','.....xAdx','......xAdx','.......xx'],
  stamp: ['....xxxx','...xHAAAx','...xAAAdx','....xAdx','....xAdx','..xxHAdxx','.xHHAAAAAx','.xAAAAAAdx','.xdddddddx','..xxxxxxx'],
  lantern: ['....xxxx','...xH..Hx','..xxHHHHxx','..xhdAAdhx','..xHAHHAAx','..xHAHAAdx','..xHAAAAhx','..xxhhhhxx','....xAdx','.....xx'],
  patch: ['....xx','..xxHHxxx','.xHHAAHAAx','xHAAhAAHAdx','xAAHAhAAAdx','.xAHAHHAdx','..xAhAAdx','...xHAdx','....xxx'],
  eye: ['....xxxx','..xxHAAHxx','.xHAhhhAAdx','xHAAhxxhAAdx','.xHAhxxhAdx','..xAAhhAdx','...xHAAHx','....xAdx','.....xx'],
  braid: ['..xx..xx','.xHAxxAdx','..xHAAdx','...xAHx','..xHAAdx','..xAHAdx','...xAHx','..xHAdx','.xHAdx','..xxx'],
  spring: ['....xxx','...xHAAdx','..xx..xAx','...xxHAx','..xHAAdx','..xx..xAx','...xxHAdx','..xHAAdx','...xxHxx','....xx'],
  thimble: ['....xxxx','...xHAAdx','..xHAAAdx','..xAhAhAdx','.xHAAAAAdx','.xAhAhAAdx','.xHAAAAAdx','xHHHHHHHAdx','.xxxxxxxxx'],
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
type Paint = 'x' | 'd' | 'A' | 'h' | 'H' | 'b' | 'g' | 'G' | 'c' | 's'
type Span = readonly [column: number, row: number, length: number, paint: Paint]

const shapes = {
  plain: 'clasp', 'spare-reed': 'pouch', tailwind: 'feather', 'turn-chime': 'bell',
  'dawn-sash': 'sash', 'ground-star': 'anklet', 'toll-cord': 'tollCord',
  'thistle-coat': 'rattle',
  'hocket-loop':'braid','perch-patch':'patch','loft-lens':'lens','branch-stamp':'stamp','late-lantern':'lantern',
  'return-spring':'spring','silver-thimble':'thimble','ember-eye':'eye',
} satisfies Record<string, Glyph>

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

const pixels = new Map([
  ...Object.entries(shapes).map(([id,glyph])=>[id,compile(glyphs[glyph])] as const),
  ...Object.entries(charmSilhouettes).map(([id,rows])=>[id,compile(rows)] as const),
])

export function drawGearGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, slot: Offer['slot'], id: string, color: string, size: number) {
  if (slot !== 'accessory') {
    const art = heldInstrumentArt(id)
    const scale = size / Math.max(art.width, art.height)
    const previous = ctx.fillStyle
    paintInstrument(ctx, art, x - art.width * scale / 2, y - art.height * scale / 2, scale)
    ctx.fillStyle = previous
    return
  }
  const ink: Record<Paint, string> = { x: '#29353b', d: '#64798b', A: color, h: '#a9bbb8', H: '#fff1d4',
    b:'#967152',g:'#b58b57',G:'#f2cb82',c:'#75b9c7',s:'#806d81' }
  const step = size / 12
  const left = x - size / 2
  const top = y - size / 2
  const previous = ctx.fillStyle
  for (const [column, row, length, paint] of pixels.get(id) ?? pixels.get('plain')!) {
    ctx.fillStyle = ink[paint]
    ctx.fillRect(left + column * step, top + row * step, length * step, step)
  }
  ctx.fillStyle = previous
}
