import { FIELD, HEIGHT, MAX_HP, WIDTH } from './config.ts'
import { instrumentById } from './content.ts'
import { type Game } from './game.ts'
import { randomSource, type Point, type Rect } from './math.ts'

export interface Viewport {
  width: number
  height: number
  ratio: number
  safe?: { left: number; top: number; right: number; bottom: number }
}

type Context = CanvasRenderingContext2D
const ink = '#ece7d0'
const muted = '#9fbabb'
const gold = '#f5d593'
const teal = '#a6e9ce'
const shadow = '#101a28'
const enemyColors: Readonly<Record<string, string>> = {
  sentry: '#b6adce', skimmer: '#a0d7c5', drummer: '#e1b087',
  lantern: '#e8ce8e', needle: '#b7c8ef', weaver: '#d1abdc',
  keeper: '#b8a9e1', chorus: '#e2a9cf',
}

function rect(ctx: Context, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function text(ctx: Context, value: string, x: number, y: number, size: number, color = ink, align: CanvasTextAlign = 'left', bold = false) {
  ctx.font = (bold ? 'bold ' : '') + size + 'px sans-serif'
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(value, x, y)
}

function circle(ctx: Context, x: number, y: number, r: number, color: string, stroke = false) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  if (stroke) {
    ctx.strokeStyle = color
    ctx.stroke()
  } else {
    ctx.fillStyle = color
    ctx.fill()
  }
}

function line(ctx: Context, a: Point, b: Point, color: string, width = 1) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.stroke()
  ctx.lineWidth = 1
}

const decor = randomSource(1394)
const stars = Array.from({ length: 86 }, () => ({ x: decor() * WIDTH, y: 12 + decor() * 441, size: decor() > 0.92 ? 2 : 1 }))
const ridges = [35, 58, 71, 67, 90, 104, 110, 87, 71, 63, 55, 78, 105, 129, 145, 122, 106, 93, 107, 137, 159, 145, 126, 115]
const palette: Record<string, string> = {
  n: '#192838', w: '#fff0d2', b: '#c4dacf', p: '#94cdbc', s: '#edb988', t: '#778baf', o: '#f5cc86', k: '#36475b',
}
const sprite = [
  '......nw.nw.....', '.....nwwnwwn....', '....nbwwwwbn....', '...nbbbbwwwwn...',
  '...nbnssnwwwn...', '....nswsowwn....', '.....nsssnn.....', '...nwnppwnn.....',
  '..nwwpbpwnsn....', '..nwbpppbonon...', '..nbwbttooon....', '...nptttnnn.....',
  '...nbtttbnn.....', '....nksknn......', '....nsnkn.......', '...no.nsn.......',
]

function playerSprite(ctx: Context, x: number, y: number, scale: number, flipped = false) {
  const left = Math.round(x - 8 * scale)
  const top = Math.round(y - 8 * scale)
  for (let row = 0; row < sprite.length; row++) {
    for (let col = 0; col < sprite[row].length; col++) {
      const color = palette[sprite[row][col]]
      if (color) rect(ctx, left + (flipped ? 15 - col : col) * scale, top + row * scale, scale, scale, color)
    }
  }
}

function background(ctx: Context, title: boolean, hollow: boolean) {
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  gradient.addColorStop(0, hollow ? '#211e38' : '#122332')
  gradient.addColorStop(0.63, hollow ? '#4b3550' : '#20434a')
  gradient.addColorStop(1, hollow ? '#2a213c' : '#14252e')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  for (const { x, y, size } of stars) rect(ctx, Math.floor(x), Math.floor(y), size, size, size === 2 ? '#83aeb0' : '#4b737c')
  const moon = title ? { x: 180, y: 280, r: 67 } : { x: 274, y: 181, r: 42 }
  circle(ctx, moon.x, moon.y, moon.r + 11, hollow ? '#523c59' : '#294c50')
  circle(ctx, moon.x, moon.y, moon.r, title ? '#e5d9a9' : hollow ? '#7e536d' : '#406369')
  for (let band = 0; band < 3; band++) {
    ridges.forEach((ridge, index) => {
      const y = 500 + band * 47 - ridges[(index + band * 7) % ridges.length] * (1 - band * 0.09)
      const colors = hollow ? ['#533f62', '#443650', '#2f2946'] : ['#2e575c', '#24424b', '#172e39']
      rect(ctx, index * 15, Math.floor(y / 4) * 4, 15, HEIGHT - y + 5, colors[band])
    })
  }
}

function platform(ctx: Context, r: Rect) {
  rect(ctx, r.x, r.y + 3, r.w, r.h + 2, '#142b35')
  rect(ctx, r.x, r.y, r.w, 3, '#89ac9d')
  rect(ctx, r.x + 2, r.y + 3, r.w - 4, 4, '#547d79')
  for (let x = r.x + 8; x < r.x + r.w - 3; x += 14) rect(ctx, x, r.y + 7, 2, 3, '#436263')
}

function panel(ctx: Context, y: number, h: number) {
  rect(ctx, 24, y, 312, h, '#122331')
  rect(ctx, 24, y, 312, 2, '#58857a')
  rect(ctx, 24, y + h - 2, 312, 2, '#365d5d')
}

function drawChest(ctx: Context, x: number, y: number, open: boolean) {
  rect(ctx, x - 14, y - 3, 28, 11, '#493830')
  rect(ctx, x - 12, y - 2, 24, 7, '#ab7850')
  if (open) {
    rect(ctx, x - 14, y - 13, 28, 4, '#d4a36a')
    rect(ctx, x - 12, y - 9, 24, 4, '#654637')
    rect(ctx, x - 2, y - 23, 4, 7, teal)
  } else {
    rect(ctx, x - 14, y - 8, 28, 6, '#d4a36a')
    rect(ctx, x - 2, y - 5, 4, 6, gold)
  }
}

function renderButtons(ctx: Context, game: Game) {
  for (const { bounds: r, title, detail, primary } of game.buttons()) {
    const small = r.w < 80
    rect(ctx, r.x, r.y + (small ? 3 : 4), r.w, r.h, '#0b1922')
    rect(ctx, r.x, r.y, r.w, r.h, primary ? '#c4e5cb' : '#213b47')
    rect(ctx, r.x, r.y, r.w, 2, primary ? '#e2f1d5' : '#507a76')
    const center = r.x + r.w / 2
    text(ctx, title, center, r.y + (detail ? 20 : r.h / 2), small ? 13 : 17, primary ? '#18332f' : ink, 'center', true)
    if (detail) text(ctx, detail, center, r.y + 43, 12, primary ? '#36574c' : muted, 'center')
  }
}

function renderBattle(ctx: Context, game: Game) {
  const battle = game.battle
  if (!battle) return
  const { player } = battle
  const left = 22
  text(ctx, battle.room.name, left, 63, 18, ink, 'left', true)
  for (let i = 0; i < MAX_HP; i++) {
    const x = left + i * 17
    rect(ctx, x, 82, 12, 5, i < player.hp ? '#f09a8c' : '#43505a')
    if (i < player.hp) rect(ctx, x, 82, 10, 1, '#ffe1c6')
  }
  rect(ctx, FIELD.x, FIELD.y, 1, FIELD.h, '#618781')
  rect(ctx, FIELD.x + FIELD.w - 1, FIELD.y, 1, FIELD.h, '#618781')
  rect(ctx, FIELD.x, FIELD.y, FIELD.w, 1, '#618781')
  platform(ctx, { x: FIELD.x, y: FIELD.y + FIELD.h, w: FIELD.w, h: 13 })
  for (const r of battle.room.platforms) platform(ctx, r)
  if (battle.room.id === 'gate') drawChest(ctx, 278, 365, battle.result === 'clear')

  for (const target of battle.targets) {
    if (!target.hp) continue
    const { x, y, data } = target
    const r = data.radius
    const idleColor = enemyColors[data.id] ?? gold
    const color = target.flash > battle.tick ? '#ffffff' : target.warning ? '#ffaf87' : idleColor
    const pixels = data.behavior === 'boss' ? 4 : 2
    if (target.warning) {
      circle(ctx, x, y, r + 5, '#ffad8d', true)
      const spread = target.warningSpread
      if (spread === 360) {
        circle(ctx, x, y, r + 12, '#ffad8d', true)
      } else {
        const offsets = spread > 12 ? [-spread / 2, 0, spread / 2] : [0]
        for (const offset of offsets) {
          const angle = target.aim + offset * Math.PI / 180
          line(ctx, target, { x: x + Math.cos(angle) * 46, y: y + Math.sin(angle) * 46 }, '#ffad8d')
        }
      }
    }
    if (data.behavior === 'dummy') line(ctx, { x, y: y - 24 }, { x, y: y - 8 }, '#a6b39f')
    rect(ctx, Math.round(x) - r, Math.round(y) - r + pixels * 2, r * 2, (r - pixels * 2) * 2, '#242b3b')
    rect(ctx, Math.round(x) - r + pixels * 2, Math.round(y) - r, (r - pixels * 2) * 2, r * 2, color)
    rect(ctx, Math.round(x) - r / 2, Math.round(y) - pixels, r, pixels * 2, '#243144')
    rect(ctx, Math.round(x) - pixels, Math.round(y) - pixels, pixels * 2, pixels * 2, '#fff5d4')
    if (data.behavior === 'boss') {
      rect(ctx, Math.round(x) - r / 2, Math.round(y) - r - 4, r, 4, idleColor)
      if (data.alternate) rect(ctx, Math.round(x) - pixels, Math.round(y) - r - 9, pixels * 2, 5, '#f7dbac')
    } else if (data.behavior === 'skimmer' || data.behavior === 'patrol' || data.behavior === 'weave') {
      rect(ctx, Math.round(x) - r - 4, Math.round(y) - 3, 6, 3, idleColor)
      rect(ctx, Math.round(x) + r - 2, Math.round(y) - 3, 6, 3, idleColor)
    }
    if (data.hp > 1) {
      rect(ctx, x - r, y + r + 7, r * 2, 3, '#18232d')
      rect(ctx, x - r, y + r + 7, r * 2 * target.hp / data.hp, 3, color)
    }
  }
  for (const bullet of battle.bullets) {
    const x = Math.floor(bullet.x)
    const y = Math.floor(bullet.y)
    const r = bullet.radius
    if (bullet.hostile) {
      rect(ctx, x - r, y - r, 2 * r, 2 * r, '#552d43')
      rect(ctx, x - r + 1, y - r + 1, 2 * r - 2, 2 * r - 2, bullet.color)
    } else {
      line(ctx, { x: x - bullet.vx * 0.021, y: y - bullet.vy * 0.021 }, { x, y }, bullet.color, bullet.charged ? 3 : 1)
    }
    rect(ctx, x - 1, y - 1, 2, 2, '#fff7d3')
  }
  for (const effect of battle.effects) circle(ctx, effect.x, effect.y, 6 + (15 - effect.expires + battle.tick) * 0.9, effect.color, true)
  if (battle.chargeSince !== undefined) {
    const a = battle.aim
    const length = 27 + battle.charge * 41
    line(ctx, player, { x: player.x + Math.cos(a) * length, y: player.y + Math.sin(a) * length }, teal)
    circle(ctx, player.x, player.y, 17 + battle.charge * 6, teal, true)
  }
  if (!player.invulnerable || Math.floor(player.invulnerable / 4) % 2 === 0) {
    playerSprite(ctx, player.x, player.y, 2, Math.cos(player.face) < 0)
  }
  if (game.debug) {
    circle(ctx, player.x, player.y, player.radius, '#57ffbb', true)
    for (const target of battle.targets) if (target.hp) circle(ctx, target.x, target.y, target.data.radius, '#57ffbb', true)
    for (const bullet of battle.bullets) circle(ctx, bullet.x, bullet.y, bullet.radius, '#57ffbb', true)
    ctx.strokeStyle = '#57ffbb'
    for (const platform of battle.room.platforms) ctx.strokeRect(platform.x, platform.y, platform.w, platform.h)
    text(ctx, '帧 ' + battle.tick + ' · ' + game.touchPhase + ' · 弹体 ' + battle.bullets.length, left, 125, 11, '#57ffbb')
    if (game.run) text(ctx, '种子 ' + game.run.seed, left, 143, 11, '#57ffbb')
  }

  if (battle.room.kind === 'training') {
    const tips = {
      move: ['短划起飞', '沿想移动的方向短划。飞行中再划可以变向。'],
      tap: ['点射风铃', '点一下屏幕，音弹会瞄向风铃。'],
      charge: ['蓄射第二只风铃', '长按后向目标方向拖动，松手蓄射。'],
      done: ['练习完成', ''],
    }[battle.tutorial]
    text(ctx, tips[0], 180, 568, 18, ink, 'center', true)
    text(ctx, tips[1], 180, 596, 12, muted, 'center')
  } else {
    text(ctx, battle.instrument.name + ' · ' + battle.instrument.family, left, 566, 15, gold)
    text(ctx, battle.room.region === 'hollow' ? '星窑' : '风门', 336, 566, 13, muted, 'right')
    text(ctx, '短划移动  /  点按点射  /  长按蓄射', left, 594, 12, muted)
  }
}

function overlay(ctx: Context, game: Game) {
  rect(ctx, 0, 0, WIDTH, HEIGHT, 'rgba(10, 22, 31, 0.78)')
  if (game.error) {
    panel(ctx, 235, 275)
    text(ctx, game.error, 180, 288, 22, ink, 'center', true)
    text(ctx, '检查本地存储后重试。', 180, 321, 13, muted, 'center')
    return
  }
  const run = game.run
  if (game.scene === 'reward' && run?.phase === 'reward') {
    const offer = instrumentById(run.offer)!
    const current = instrumentById(run.instrument)!
    panel(ctx, 191, 303)
    const rewardTitle = run.depth === 0 ? '打开了风门宝箱' : run.room === 'bell' ? '钟守已倒下 · 恢复生命' : '回收了敌人的掉落'
    text(ctx, rewardTitle, 180, 220, 19, gold, 'center', true)
    text(ctx, offer.name + ' · ' + offer.family, 42, 259, 15, offer.color, 'left', true)
    text(ctx, offer.notes, 42, 281, 12, ink)
    text(ctx, '当前装备 · ' + current.name, 42, 312, 13, muted)
    text(ctx, current.notes, 42, 333, 12, muted)
  } else if (game.scene === 'route') {
    panel(ctx, 232, 275)
    text(ctx, '选择下一间房', 180, 271, 23, ink, 'center', true)
    text(ctx, '剩余生命 ' + run?.hp + ' / ' + MAX_HP, 180, 306, 13, muted, 'center')
  } else if (game.scene === 'ending') {
    panel(ctx, 218, 276)
    const win = game.ending?.result === 'win'
    const fullWin = win && game.ending?.campaign === 'valley'
    text(ctx, fullWin ? '归音' : win ? '风门之外' : '挑战结束', 180, 263, 25, win ? gold : ink, 'center', true)
    const line = fullWin ? '窑火渐息。山谷又响起了归鸟的歌。' :
      win ? '钟声渐远，去往山谷深处的路打开了。' : '回到风门，开始下一次挑战。'
    text(ctx, line, 180, 305, 13, muted, 'center')
    text(ctx, '种子 ' + game.ending?.seed, 180, 332, 12, muted, 'center')
  } else if (game.scene === 'settings') {
    panel(ctx, 199, 270)
    text(ctx, '设置与战绩', 180, 246, 25, ink, 'center', true)
    const { wins, losses } = game.journal.data.profile
    text(ctx, '通过 ' + wins + ' 局  ·  失利 ' + losses + ' 局', 180, 294, 14, muted, 'center')
  } else {
    panel(ctx, 234, 313)
    const paused = game.scene === 'paused'
    text(ctx, paused ? '暂停' : '练习完成', 180, 283, 25, ink, 'center', true)
    if (!paused) text(ctx, '现在可以前往风门挑战。', 180, 321, 14, muted, 'center')
  }
}

export class Renderer {
  private scale = 1
  private left = 0
  private top = 0
  private ratio = 1
  private width = 1
  private height = 1
  constructor(private readonly canvas: { width: number; height: number }, private readonly ctx: Context) {}

  resize({ width, height, ratio, safe }: Viewport) {
    this.width = width
    this.height = height
    this.ratio = Math.min(3, Math.max(1, ratio))
    const area = safe ?? { left: 0, top: 0, right: width, bottom: height }
    const w = Math.max(1, area.right - area.left)
    const h = Math.max(1, area.bottom - area.top)
    this.scale = Math.min(w / WIDTH, h / HEIGHT)
    this.left = area.left + (w - WIDTH * this.scale) / 2
    this.top = area.top + (h - HEIGHT * this.scale) / 2
    this.canvas.width = Math.round(width * this.ratio)
    this.canvas.height = Math.round(height * this.ratio)
  }

  point(x: number, y: number): Point { return { x: (x - this.left) / this.scale, y: (y - this.top) / this.scale } }

  draw(game: Game) {
    const ctx = this.ctx
    const scale = this.ratio * this.scale
    ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
    rect(ctx, 0, 0, this.width, this.height, shadow)
    ctx.save()
    ctx.setTransform(scale, 0, 0, scale, this.ratio * this.left, this.ratio * this.top)
    ctx.imageSmoothingEnabled = false
    ctx.beginPath()
    ctx.rect(0, 0, WIDTH, HEIGHT)
    ctx.clip()
    const title = !game.battle
    background(ctx, title, game.battle?.room.region === 'hollow')
    if (title) {
      text(ctx, 'P I G E O N   V A L L E Y', 180, 127, 12, teal, 'center')
      text(ctx, '鸽谷', 180, 175, 63, '#112633', 'center', true)
      text(ctx, '鸽谷', 180, 171, 63, ink, 'center', true)
      playerSprite(ctx, 180, 289, 5)
      platform(ctx, { x: 144, y: 329, w: 72, h: 11 })
    } else {
      renderBattle(ctx, game)
    }
    if (game.error || (game.scene !== 'title' && !game.inBattle) || game.battle?.result) overlay(ctx, game)
    renderButtons(ctx, game)
    if (game.journal.recovered && game.scene === 'title' && !game.error) text(ctx, '已检查本地存档并恢复可读取的记录', 180, 581, 12, muted, 'center')
    ctx.restore()
  }
}
