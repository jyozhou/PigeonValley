import type { Room } from './content.ts'
import { randomSource, type Rect } from './math.ts'

type Context = CanvasRenderingContext2D
const size = 640

function rect(ctx: Context, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function shape(ctx: Context, points: readonly number[], color: string) {
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function stroke(ctx: Context, color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function line(ctx: Context, ax: number, ay: number, bx: number, by: number, color: string, width = 1) {
  ctx.beginPath()
  ctx.moveTo(ax, ay)
  ctx.lineTo(bx, by)
  stroke(ctx, color, width)
}

function diamond(ctx: Context, x: number, y: number, width: number, height: number, color: string) {
  shape(ctx, [x, y - height, x + width, y, x, y + height, x - width, y], color)
}

function belfry(ctx: Context, x: number, y: number, scale: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  shape(ctx, [-41, 11, 31, 11, 46, 19, 22, 25, 18, 41, 4, 41, -6, 77, -26, 65, -42, 44], '#233d4b9e')
  shape(ctx, [-27, 14, -13, 20, -17, 53, -26, 65, -42, 44, -42, 13], '#304e5690')
  rect(ctx, -24, 1, 60, 7, '#203942a5')
  rect(ctx, -21, -55, 12, 58, '#213843bc')
  rect(ctx, 20, -56, 11, 58, '#213843bc')
  rect(ctx, -20, -56, 2, 54, '#9eb39555')
  rect(ctx, 20, -56, 1.5, 54, '#9eb39544')
  shape(ctx, [-32, -54, -25, -61, -5, -67, 4, -82, 12, -72, 35, -62, 40, -55], '#233b48d5')
  line(ctx, -29, -55, 37, -55, '#8ba58a6b', 2)
  line(ctx, -24, -57, 30, -59, '#5d84776c')
  line(ctx, 4, -79, 4, -94, '#7897917a')
  diamond(ctx, 4, -95, 3.5, 6, '#b9b08775')
  line(ctx, 4, -55, 4, -38, '#a1917a9b', 2)
  shape(ctx, [-2, -39, 10, -39, 12, -26, 17, -20, -9, -20, -4, -26], '#4e5d589e')
  line(ctx, -8, -20, 16, -20, '#c3a77c7a', 1.8)
  diamond(ctx, 4, -15, 1.7, 4, '#c3a77c82')
  for (const [px, py, length] of [[-19, 8, 12], [-6, 10, 7], [12, 7, 18], [23, 8, 11]]) {
    line(ctx, px, py, px - 2, py + length, '#9eb2905b')
  }
  ctx.restore()
}

function windway(ctx: Context, x: number, y: number, toward: number, length: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(toward, 1)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(length * .52, 30, length, 8)
  stroke(ctx, '#9cb29c64', 1.8)
  for (const [index, fraction] of [.16, .3, .46, .63, .78].entries()) {
    const x = fraction * length
    const y = 60 * fraction * (1 - fraction) + 8 * fraction * fraction
    const drop = index % 2 === 0 ? 19 : 13
    line(ctx, x, y - .5, x, y + 8, '#aeba9d84')
    shape(ctx, [x - 6, y + 6, x + 4, y + 8, x + 6, y + drop, x - 1, y + drop - 4, x - 5, y + drop + 3],
      index % 2 === 0 ? '#a9bc9b78' : '#bd98786b')
    line(ctx, x - 3, y + 8, x + 2, y + drop - 2, '#b6c5a34a')
  }
  line(ctx, length, 8, length, 32, '#77989373', 1.8)
  diamond(ctx, length, 5, 2.6, 3.8, '#c5b58e7a')
  ctx.restore()
}

function windDepth(ctx: Context, roll: () => number, boss: boolean) {
  const primary = 84 + roll() * 46
  const height = (boss ? 210 : 303) + roll() * 105
  const farX = 478 + roll() * 78
  const farY = 350 + roll() * 139

  belfry(ctx, farX, farY, .53 + roll() * .21)
  windway(ctx, farX - 12, farY - 26, -1, 84 + roll() * 30)
  belfry(ctx, primary, height, .92 + roll() * .2)
  windway(ctx, primary + 17, height - 40, 1, 111 + roll() * 33)

  const haze = ctx.createLinearGradient(0, 485, 0, 615)
  haze.addColorStop(0, '#bdd6c300')
  haze.addColorStop(.62, '#aacabb18')
  haze.addColorStop(1, '#aacabb00')
  shape(ctx, [0, 529, 100, 512, 202, 522, 309, 557, 473, 536, 640, 550, 640, 601, 500, 604, 338, 585, 196, 589, 47, 559, 0, 565],
    '#afccba15')
  ctx.fillStyle = haze
  ctx.fillRect(0, 485, size, 130)
}

function flue(ctx: Context, x: number, y: number, joinY: number, side: number, length: number) {
  const elbow = 17
  const fromAbove = joinY > y ? 1 : -1
  const turn = x + side * elbow
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x, joinY - fromAbove * elbow)
  ctx.quadraticCurveTo(x, joinY, turn, joinY)
  ctx.lineTo(x + length * side, joinY)
  stroke(ctx, '#211c2ba8', 19)
  stroke(ctx, '#60404c91', 12)
  stroke(ctx, '#9f69586b', 3)
  for (let i = 28; i + 8 < Math.abs(joinY - y); i += 34) {
    const py = y + fromAbove * i
    rect(ctx, x - 8, py - 5, 16, 8, '#382737c5')
    rect(ctx, x - 6, py - 4, 3, 6, '#b077627d')
    rect(ctx, x + 3, py - 4, 2, 6, '#8353636f')
  }
}

function starForge(ctx: Context, x: number, y: number, scale: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  shape(ctx, [-40, 86, -40, -25, -27, -51, 0, -73, 27, -51, 40, -25, 40, 86,
    27, 86, 27, -21, 14, -41, 0, -53, -14, -41, -27, -21, -27, 86], '#261f31cb')
  ctx.beginPath()
  ctx.moveTo(-33, 72)
  ctx.lineTo(-33, -23)
  ctx.quadraticCurveTo(-31, -46, 0, -62)
  ctx.quadraticCurveTo(31, -46, 33, -23)
  ctx.lineTo(33, 72)
  stroke(ctx, '#9a6c7167', 2)
  line(ctx, 0, -55, 0, -29, '#ae8b776c')
  for (const side of [-1, 1]) {
    shape(ctx, [side * 35, -1, side * 47, 14, side * 46, 38, side * 32, 52, side * 27, 43, side * 35, 32], '#523544bc')
    line(ctx, side * 36, 8, side * 44, 20, '#ab756970', 2)
    for (let i = 0; i < 3; i++) rect(ctx, side * 35 - 4, 64 + i * 8, 8, 2, '#b37d635c')
  }
  const glow = ctx.createRadialGradient(0, 11, 1, 0, 11, 45)
  glow.addColorStop(0, '#e69a5a61')
  glow.addColorStop(.38, '#cd785832')
  glow.addColorStop(1, '#b6615800')
  ctx.fillStyle = glow
  ctx.fillRect(-45, -34, 90, 90)
  ctx.beginPath()
  ctx.arc(0, 10, 22, 0, Math.PI * 2)
  stroke(ctx, '#b984705e', 2)
  diamond(ctx, 0, 9, 15, 29, '#6f48578b')
  shape(ctx, [0, -14, 4, 3, 16, 9, 4, 13, 0, 31, -4, 13, -16, 9, -4, 3], '#c48b6ba6')
  diamond(ctx, 0, 9, 2.8, 9, '#eec595b5')
  ctx.restore()
}

function kilnDepth(ctx: Context, roll: () => number, boss: boolean) {
  const kilnX = 132 + roll() * 37
  const kilnY = (boss ? 219 : 310) + roll() * 68
  const ribs = [kilnX, 496 + roll() * 40]
  for (const [index, x] of ribs.entries()) {
    const firstY = index === 0 ? kilnY : 355 + roll() * 76
    const side = index === 0 ? -1 : 1
    flue(ctx, x + 35 * side, 15, firstY + 8, -side, 44)
    flue(ctx, x - 48 * side, 626, firstY + 34, side, 57)
    starForge(ctx, x, firstY, index === 0 ? 1 : .66)
  }

  const troughY = 456 + roll() * 60
  ctx.beginPath()
  ctx.moveTo(0, troughY + 36)
  ctx.quadraticCurveTo(108, troughY, 222, troughY + 41)
  ctx.quadraticCurveTo(288, troughY + 60, 339, troughY + 40)
  stroke(ctx, '#402b4082', 8)
  stroke(ctx, '#8a504e7a', 2.2)
  for (const x of [36, 64, 99, 139, 181, 219, 258]) {
    diamond(ctx, x, troughY + 22 + (x - 116) ** 2 / 740, 1.7, 2.8, '#c284696c')
  }
}

function tideDepth(ctx: Context, roll: () => number, form: Room['form']) {
  const basin = 510 + Math.floor(roll() * 28)
  if (form === 'wide') {
    // Beyond the playable spans, a row of arches crosses a moonlit spillway.
    ctx.fillStyle = '#91c9c34b'
    ctx.beginPath()
    ctx.arc(320, 278, 41, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(40, basin - 117)
    ctx.lineTo(600, basin - 117)
    stroke(ctx, '#4d777b71', 12)
    stroke(ctx, '#a1cfc44f', 2)
    for (const x of [53, 180, 307, 434]) {
      ctx.beginPath()
      ctx.moveTo(x, basin + 15)
      ctx.lineTo(x, basin - 61)
      ctx.quadraticCurveTo(x + 51, basin - 159, x + 105, basin - 61)
      ctx.lineTo(x + 105, basin + 15)
      stroke(ctx, '#263f547e', 11)
      stroke(ctx, '#83b3b450', 1.8)
    }
  } else if (form === 'shaft') {
    // The old water lock is seen from inside its counterweight well.
    ctx.beginPath()
    ctx.moveTo(217, 155)
    ctx.lineTo(424, 155)
    stroke(ctx, '#50768178', 13)
    stroke(ctx, '#a5c0bc66', 1.5)
    for (const x of [241, 400]) {
      line(ctx, x, 59, x, basin + 69, '#385763a0', 13)
      line(ctx, x - 2, 72, x - 2, basin + 24, '#a0c2b353', 1.7)
      for (let y = 108; y < basin + 54; y += 34) line(ctx, x - 7, y, x + 7, y + 3, '#64858969', 2.6)
    }
    for (const x of [287, 351]) line(ctx, x, 83, x, basin - 105, '#91b4af62', 2.8)
    ctx.fillStyle = '#4769708c'
    ctx.fillRect(276, basin - 159, 86, 60)
    diamond(ctx, 319, basin - 134, 10, 15, '#9bc6bd88')
    diamond(ctx, 319, basin - 134, 4, 7, '#c3e1cb77')
  }
  const haze = ctx.createLinearGradient(0, basin - 85, 0, basin + 105)
  haze.addColorStop(0, '#355b6800')
  haze.addColorStop(.46, '#638e932a')
  haze.addColorStop(.57, '#35606a4b')
  haze.addColorStop(1, '#182d4152')
  ctx.fillStyle = haze
  ctx.fillRect(0, basin - 85, size, 190)
  const beams = [88 + roll() * 38, 486 + roll() * 39]
  for (const [index, x] of beams.entries()) {
    const height = 285 + index * 78 + roll() * 45
    const side = index === 0 ? 1 : -1
    ctx.beginPath()
    ctx.moveTo(x, basin + 4)
    ctx.lineTo(x, height)
    ctx.quadraticCurveTo(x + side * 16, height - 43, x + side * 44, height - 52)
    ctx.quadraticCurveTo(x + side * 70, height - 42, x + side * 87, height)
    ctx.lineTo(x + side * 87, basin + 4)
    stroke(ctx, '#162c3e70', 17)
    stroke(ctx, '#585b624d', 7)
    stroke(ctx, '#92b7b02e', 1.8)
    const lensX = x + side * 44
    line(ctx, lensX, height - 46, lensX, height - 14, '#a7b6aa52')
    diamond(ctx, lensX, height - 6, 7, 11, '#4b76796c')
    diamond(ctx, lensX, height - 7, 2.9, 6, '#a4c6b5a0')
    for (let mark = 0; mark < 6; mark++) {
      const y = basin - mark * 15
      line(ctx, x - 3, y, x + 3 + mark % 2 * 4, y, '#a1b9a958', 1.25)
    }
    for (let glint = 0; glint < 5; glint++) {
      const y = basin + 12 + glint * 11
      const length = 9 + roll() * 19
      line(ctx, lensX - length / 2, y, lensX + length / 2, y, '#86bdb264')
    }
  }
}

export function paintRoomDepth(ctx: Context, room: Room, bounds: Rect, hollow: boolean, tidal = false) {
  let seed = 17
  for (const char of room.id) seed = Math.imul(seed, 31) ^ char.charCodeAt(0)
  const roll = randomSource(seed ^ Math.imul(bounds.w, 683) ^ Math.imul(bounds.h, 947))
  ctx.save()
  ctx.beginPath()
  ctx.rect(bounds.x, bounds.y, bounds.w, bounds.h)
  ctx.clip()
  ctx.translate(bounds.x, bounds.y)
  ctx.scale(bounds.w / size, bounds.h / size)
  if (roll() < .5) { ctx.translate(size, 0); ctx.scale(-1, 1) }
  if (tidal) tideDepth(ctx, roll, room.form)
  else if (hollow) kilnDepth(ctx, roll, room.kind === 'boss')
  else windDepth(ctx, roll, room.kind === 'boss')
  ctx.restore()
}
