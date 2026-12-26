import type { BirdPainter } from './aling-art.ts'
import type { Button } from './game.ts'
import { circle, diamond, drawPortrait, feather, gold, ink, line, mint, navy, path, ring, sparkle, text, type Artwork } from './paint.ts'

type Context = CanvasRenderingContext2D

export function titleArt(ctx: Context, now: number, reduced: boolean, drawBird: BirdPainter, portrait?: Artwork, status?: string) {
  const drift = reduced ? 0 : Math.sin(now / 960)
  const moon = ctx.createRadialGradient(179, 238, 8, 179, 238, 157)
  moon.addColorStop(0, '#fff3bb5c')
  moon.addColorStop(.7, '#9de3d42e')
  moon.addColorStop(1, '#b7f0fc00')
  ctx.fillStyle = moon
  ctx.fillRect(18, 80, 324, 320)
  ring(ctx, 180, 247, 99, '#e8ecc25e')
  ring(ctx, 180, 247, 106, '#bfddc92e')
  for (let i = 0; i < 18; i++) {
    const a = Math.PI * (i / 9 + .055) + drift * .025
    const r = i % 2 ? 114 : 126
    const x = 180 + Math.cos(a) * r
    const y = 247 + Math.sin(a) * r
    if (i % 4 === 0) feather(ctx, x - 6, y + 4, 10, '#ffedc997')
    else sparkle(ctx, x, y, i % 3 ? 2 : 4, '#f6dfabda')
  }
  for (const side of [-1, 1]) {
    line(ctx, 180 + side * 73, 49, 180 + side * 106, 49, '#c1cbbf88')
    diamond(ctx, 180 + side * 111, 49, 2, 3, gold)
  }
  text(ctx, 'P I G E O N   V A L L E Y', 180, 49, 11, mint, 'center', true)
  ctx.save()
  ctx.font = 'bold 62px "STKaiti", "KaiTi", "Songti SC", serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#132436'
  ctx.fillText('鸽 谷', 180, 104)
  ctx.fillStyle = '#fff0ce'
  ctx.fillText('鸽 谷', 180, 100)
  ctx.restore()
  if (portrait) drawPortrait(ctx, portrait, { x: 59, y: 137 + drift * 4, w: 242, h: 221 })
  else drawBird(ctx, 188, 288 + drift * 3, 2.3, { pose: 'idle', frame: reduced ? 0 : Math.floor(now / 115), facing: 0 })
  text(ctx, status ?? '敲响风钟，带候鸟回家', 180, 377, 13, status ? mint : ink, 'center', false, 312)
  line(ctx, 60, 570, 166, 570, '#bdd5c64d')
  line(ctx, 194, 570, 300, 570, '#bdd5c64d')
  sparkle(ctx, 180, 570, 5, '#f3d9989e')
}

export function titleButton(ctx: Context, button: Button, pressed: boolean) {
  const { x, y, w, h } = button.bounds
  const cx = x + w / 2, cy = y + h / 2 + (pressed ? 2 : 0)
  if (button.primary) {
    const banner = (offset: number, inset: number, fill: string, border?: string) => {
      const l = x + inset, r = x + w - inset, t = cy - h / 2 + inset + offset, b = cy + h / 2 - inset + offset
      path(ctx, [l+18,t, r-18,t, r,cy+offset, r-18,b, l+18,b, l,cy+offset], fill, border)
    }
    banner(4, 0, '#121f30b5')
    banner(0, 0, pressed ? '#d4bf83' : '#f5dda6', '#fff1cc')
    banner(0, 4, '#00000000', '#ae874eaa')
    feather(ctx, 94, cy + 8, 17, '#6b5738')
    text(ctx, button.title, cx, cy, 20, '#26303b', 'center', true)
    path(ctx, [249,cy-7,259,cy,249,cy+7,252,cy], '#6b5738')
    return
  }
  const tone = pressed ? gold : '#d7e7da'
  const iy = cy - 12
  circle(ctx, cx, iy, 19, pressed ? '#4e4c40' : '#122338ca')
  ring(ctx, cx, iy, 18.5, pressed ? gold : '#8fb3adac')
  if (button.icon === 'practice') {
    for (const side of [-1,1]) {
      path(ctx, [cx,iy-5,cx+side*5,iy-8,cx+side*11,iy-8,cx+side*11,iy+6,cx+side*5,iy+6,cx,iy+9], tone)
      line(ctx,cx+side*4,iy-2,cx+side*8,iy-3,navy)
    }
    line(ctx,cx,iy-5,cx,iy+8,navy)
  } else if (button.icon === 'gear') {
    ring(ctx,cx,iy-8,3,tone,1.6)
    path(ctx,[cx-10,iy+6,cx-7,iy+1,cx-6,iy-4,cx,iy-7,cx+6,iy-4,cx+7,iy+1,cx+10,iy+6],tone)
    circle(ctx,cx,iy+8,2.2,gold)
    line(ctx,cx-5,iy+2,cx+5,iy+2,navy)
  } else {
    for (const i of [-1,0,1]) {
      const row = iy + i * 7
      line(ctx,cx-9,row,cx+9,row,tone,1.6)
      circle(ctx,cx + (i ? -3 : 4),row,3.1,tone)
    }
  }
  text(ctx, button.title, cx, cy + 21, 13, pressed ? gold : ink, 'center', true)
}
