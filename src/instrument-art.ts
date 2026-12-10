import { bellEdition, returnBell, chargeAttacks, tapAttacks } from './content.ts'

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
const models:Record<string,ReturnType<typeof model>> = {
  'swallow-whistle': model('blow',[4,4],[
    '........A.m', '.....tAAmmt', '...tAffAmt.', 'ggYAfftAt..', 'bYYmAtmmt..',
    '...tmAYgt..', '....tgg....', '.....Y.....',
  ],[0,3]),
  'prism-fork': model('strike',[3,8],[
    '....lA...Af', '....sA..dAl', '....sA..dl.', '....sA.dAl.', '....sllAl..',
    '.....dls...', '....gYg....', '...gYg.....', '..wYg......', '.bw........',
  ]),
  'ember-drum': model('strike',[1,5],[
    '...ggYYg...', '..gffffYg..', '.gYffYYYwg.', '.wYAAwwgbb.', '.bgwgbYgwb.',
    '.wgAwgAwgb.', '..ggYYYYg..', '...bwwbb...', '....Y..g...', '....A......',
  ]),
  'gale-fan': model('shake',[3,7],[
    '...mAffm...', '.tAmAfmAAm.', 'tAmYmAYmmAt', '.tmYmfYmmAt', '..tmYYgYmt.',
    '...tgYggt..', '....gYg....', '...gY......', '..bg.......', '..m........',
  ]),
  'return-bell': model('shake', [4, 2], [
    '....gY...', '...gfg...', '...Yg..tm', '..sAAAmt.', '..AfAY...', '.sAffAY..',
    '.sAAAYg..', 'gYYYYYYg.', '...gY....', '....t....', '....m....',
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
const library = new Map<string,InstrumentArt>()
for (const id of equipment.keys()) {
  const item = models[bellEdition(id) ? returnBell.id : id]
  if (item) library.set(id,compile(id,item))
}
export const instrumentArt = (id: string) => library.get(id)
export function heldInstrumentArt(id?:string) {
  return id ? library.get(id) : undefined
}

export function paintInstrument(ctx: CanvasRenderingContext2D, art: InstrumentArt, x: number, y: number, scale = 1) {
  for (const [dx, dy, length, color] of art.pixels) {
    ctx.fillStyle = color
    ctx.fillRect(x + dx * scale, y + dy * scale, length * scale, scale)
  }
}
