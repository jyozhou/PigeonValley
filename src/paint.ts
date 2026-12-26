import type { Rect } from './math.ts'

type Context = CanvasRenderingContext2D
export type Artwork = { image: CanvasImageSource; width: number; height: number }

export function drawPortrait(ctx: Context, art: Artwork, { x, y, w, h }: Rect) {
  const scale = Math.min(w / art.width, h / art.height)
  const width = art.width * scale, height = art.height * scale
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(art.image, x + (w - width) / 2, y + (h - height) / 2, width, height)
  ctx.restore()
}

export const navy = '#101b2c'
export const ink = '#f6ecd6'
export const muted = '#aebccc'
export const gold = '#f7d38d'
export const mint = '#a9e5cf'
export const threat = '#ff9ba4'
export const gained = '#a9efb9'
export const surface = '#17263a'
export const stroke = '#476075'

export function rect(ctx: Context, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

export function line(ctx: Context, ax: number, ay: number, bx: number, by: number, color: string, width = 1) {
  ctx.beginPath()
  ctx.moveTo(ax, ay)
  ctx.lineTo(bx, by)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

export function ring(ctx: Context, x: number, y: number, r: number, color: string, width = 1) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.lineWidth = width
  ctx.strokeStyle = color
  ctx.stroke()
}

export function circle(ctx: Context, x: number, y: number, r: number, color: string) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

export function path(ctx: Context, points: readonly number[], color: string, edge?: string) {
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  if (edge) {
    ctx.strokeStyle = edge
    ctx.lineWidth = 1
    ctx.stroke()
  }
}

export function plate(ctx: Context, x: number, y: number, w: number, h: number, color: string, rim?: string, cut = 5) {
  path(ctx, [x + cut, y, x + w, y, x + w, y + h - cut, x + w - cut, y + h, x, y + h, x, y + cut], color, rim)
}

export function diamond(ctx: Context, x: number, y: number, rx: number, ry: number, color: string, edge?: string) {
  path(ctx, [x, y - ry, x + rx, y, x, y + ry, x - rx, y], color, edge)
}

export function sparkle(ctx: Context, x: number, y: number, r: number, color: string) {
  const arm = r * .22
  path(ctx, [x, y - r, x + arm, y - arm, x + r, y, x + arm, y + arm,
    x, y + r, x - arm, y + arm, x - r, y, x - arm, y - arm], color)
}

export function text(
  ctx: Context, value: string, x: number, y: number, size: number, color = ink,
  align: CanvasTextAlign = 'left', bold = false, width = 320,
) {
  ctx.font = (bold ? 'bold ' : '') + size + 'px sans-serif'
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(value, x, y, width)
}

export function wrappedText(ctx: Context, value: string, x: number, y: number, maxWidth: number, color: string, lines = 3,size=11) {
  ctx.font = size+'px sans-serif'
  const rows: string[] = []
  let row = ''
  for (const char of value) {
    if (row && ctx.measureText(row + char).width > maxWidth) {
      // Keep closing punctuation with its preceding character on small cards.
      const carry = row.length > 1 && '，。！：？、」）'.includes(char) ? row.slice(-1) : ''
      rows.push(row.slice(0, row.length - carry.length))
      row = carry
    }
    row += char
  }
  if (row) rows.push(row)
  rows.slice(0, lines).forEach((line, index) => {
    const display = index === lines - 1 && rows.length > lines ? line.slice(0, -1) + '…' : line
    text(ctx, display, x, y + index * (size+2), size, color, 'left', false, maxWidth)
  })
}

export function feather(ctx: Context, x: number, y: number, size: number, color: string) {
  path(ctx, [x, y, x + size * .24, y - size * .62, x + size, y - size, x + size * .81, y - size * .33, x + size * .33, y], color)
  line(ctx, x - size * .12, y + size * .18, x + size * .72, y - size * .69, navy)
}
