import alingPortrait from '../art/aling-display.png'
import alingCombat from '../art/aling-combat.png'
import { guardianPortrait, guardianPortraits } from './guardian-portraits.ts'
import { flightSheets, hasFlight, paintFlight, type FlightId } from './foe-sprites.ts'
import {nestSheets,paintNest,type NestArtId} from './nest-art.ts'
import {paintNorthboundLetter} from './northbound-letter-art.ts'
import {crossingArt,hasLandmark} from './crossing-art.ts'
import {paintScoreSign,paintSoundPool} from './margin-art.ts'
import { paintManeuver } from './encounter-art.ts'
import { echoEnd, type EchoScore } from './echo-score.ts'
import { moveColors,moveHints,rehearsalHint } from './encounter-motion.ts'
import { paintDevice } from './habitat-device-art.ts'
import { paintFieldCall } from './field-call-art.ts'
import { arrivalCues } from './habitat-devices.ts'
import {isRoadStop,roadHints} from './road-instruments.ts'
import { chapters, habitats, migrationRegion } from './migration-chapters.ts'
import { paintHabitat, paintHabitatPlatforms, paintMigrationFoe } from './migration-art.ts'
import homecomingArt from '../art/homecoming.jpg'
import starKilnArt from '../art/star-kiln.jpg'
import tideCourtArt from '../art/tide-court.jpg'
import windValleyArt from '../art/wind-valley.jpg'
import canopyArt from '../art/gallery/canopy.jpg'
import rimeArt from '../art/gallery/rime.jpg'
import belfryArt from '../art/gallery/belfry.jpg'
import auroraArt from '../art/gallery/aurora.jpg'
import shoreMaterials from '../art/gallery/shore-materials.jpg'
import sparrowMerchant from '../art/gallery/sparrow-merchant.png'
import northernPost from '../art/gallery/northern-post.jpg'
import {birdName,readBlow} from './field-notes.ts'
import type {ObservationBook} from './observation-book.ts'
import {homecoming} from './flight-journal.ts'
import { paintSparrow,sparrowHeight,sparrowPose,sparrowWidth,stalls } from './sparrow-merchant.ts'
import { paintHabitatShell, habitatStone } from './habitat-material.ts'
import type { MigrationRegion } from './migration-chapters.ts'
import type { BattleVisual } from './battle.ts'
import { COMBAT_VIEW, COMBAT_ZOOM, HEIGHT, TICK_MS, WIDTH } from './config.ts'
import { bellPanel, returnBell, roomById, type AttackKind } from './content.ts'
import { paintBellSweep } from './bell-slash-art.ts'
import { railColor, railReplyColor } from './enemy-patterns.ts'
import { paintFloatingTerrain } from './floating-terrain.ts'
import { drawGearGlyph } from './gear-art.ts'
import {cardPaper,paintPostcard} from './postcard-art.ts'
import type {Postcard} from './flight-postcard.ts'
import { affixById, elementArt, elements, type Element } from './gear-effects.ts'
import { gearCards, gearEffectList, gearEffectRowHeight, lootStrip, type Button, type CombatViewport, type Game } from './game.ts'
import { equipmentCard, slotLabels } from './loot.ts'
import { clamp, distance, inside, pad, randomSource, type Point, type Rect } from './math.ts'
import { makeBirdPainter, type BirdPainter } from './aling-art.ts'
import { combatSpriteScale, hurtDiscs, selectCel } from './aling-pose.ts'
import type { RoomCard } from './room-cards.ts'
import { travel, type Drop, type Prop } from './room-world.ts'
import { equipment, type Offer } from './save.ts'
import { paintJoinedTerrain, paintRoomExterior, paintRoomShell, shellArea } from './scene-boundary.ts'
import { paintRoomDepth } from './scene-depth.ts'
import { TIDE_COURT_ID } from './tide-court.ts'

export interface Viewport {
  width: number
  height: number
  ratio: number
  safe?: { left: number; top: number; right: number; bottom: number }
  hudTop?: number
}

type Context = CanvasRenderingContext2D
type Layer = { width: number; height: number; getContext(type: '2d'): Context | null }
type RoomArtwork = { shell?: { layer: Layer; area: Rect }; depth?: Layer; material?: Artwork; landmark?:Artwork; sparrow?:CanvasImageSource }
type Backdrop = keyof typeof environment | MigrationRegion
type Artwork = { image: CanvasImageSource; width: number; height: number }
type ArtLoader = (url: string, ready: (art: Artwork) => void, failed: () => void) => void
const artPaths = { valley: windValleyArt, hollow: starKilnArt, tidal: tideCourtArt, dawn: homecomingArt, aling: alingPortrait, combat: alingCombat,
  canopy: canopyArt, rime: rimeArt, belfry: belfryArt, aurora: auroraArt, north:northernPost, coast:shoreMaterials, merchant:sparrowMerchant, ...guardianPortraits, ...flightSheets,...nestSheets,...crossingArt }
type ArtKey = keyof typeof artPaths
type Effect = BattleVisual & { began: number; duration: number }

const navy = '#101b2c'
const ink = '#f6ecd6'
const muted = '#aebccc'
const gold = '#f7d38d'
const mint = '#a9e5cf'
const threat = '#ff9ba4'
const gained = '#a9efb9'
const surface = '#17263a'
const stroke = '#476075'

function rect(ctx: Context, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function line(ctx: Context, ax: number, ay: number, bx: number, by: number, color: string, width = 1) {
  ctx.beginPath()
  ctx.moveTo(ax, ay)
  ctx.lineTo(bx, by)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function ring(ctx: Context, x: number, y: number, r: number, color: string, width = 1) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.lineWidth = width
  ctx.strokeStyle = color
  ctx.stroke()
}

function circle(ctx: Context, x: number, y: number, r: number, color: string) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

function path(ctx: Context, points: readonly number[], color: string, edge?: string) {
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

function plate(ctx: Context, x: number, y: number, w: number, h: number, color: string, rim?: string, cut = 5) {
  path(ctx, [x + cut, y, x + w, y, x + w, y + h - cut, x + w - cut, y + h, x, y + h, x, y + cut], color, rim)
}

function diamond(ctx: Context, x: number, y: number, rx: number, ry: number, color: string, edge?: string) {
  path(ctx, [x, y - ry, x + rx, y, x, y + ry, x - rx, y], color, edge)
}

function sparkle(ctx: Context, x: number, y: number, r: number, color: string) {
  const arm = r * .22
  path(ctx, [x, y - r, x + arm, y - arm, x + r, y, x + arm, y + arm,
    x, y + r, x - arm, y + arm, x - r, y, x - arm, y - arm], color)
}

function text(
  ctx: Context, value: string, x: number, y: number, size: number, color = ink,
  align: CanvasTextAlign = 'left', bold = false, width = 320,
) {
  ctx.font = (bold ? 'bold ' : '') + size + 'px sans-serif'
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(value, x, y, width)
}

function feather(ctx: Context, x: number, y: number, size: number, color: string) {
  path(ctx, [x, y, x + size * .24, y - size * .62, x + size, y - size, x + size * .81, y - size * .33, x + size * .33, y], color)
  line(ctx, x - size * .12, y + size * .18, x + size * .72, y - size * .69, navy)
}

const sceneryRng = randomSource(1394)
const skyMotifs = Array.from({ length: 96 }, () => ({ x: Math.floor(sceneryRng() * WIDTH), y: 9 + Math.floor(sceneryRng() * 496), bright: sceneryRng() > .89 }))
const peaks = [408, 437, 425, 398, 382, 367, 319, 306, 352, 357, 391, 378, 335, 290, 307, 286, 332, 320, 293, 372, 409, 397, 379, 403, 378, 409, 429, 394, 415, 428]
const environment = {
  title: ['#111c34', '#36445c', '#617881', '#302f48', '#32475b', '#25394b', '#172b43', '#bfd1bb'],
  valley: ['#162839', '#294a55', '#57706d', '#233448', '#2d5360', '#254552', '#1e3443', '#80a498'],
  hollow: ['#181321', '#302238', '#5a333e', '#271c2a', '#503b5d', '#432e50', '#2b263e', '#d29b87'],
  tidal: ['#0c182b', '#273e53', '#3c6270', '#1c3148', '#40586a', '#2b495a', '#142436', '#b4ddd3'],
  dawn: ['#465678', '#d3a290', '#bf9291', '#40516a', '#6e7b8d', '#3f5a71', '#22384e', '#ffedb4'],
  north: ['#586a9b','#c7aed0','#eabb94','#474862','#687a9a','#535e7d','#374a63','#ffe5aa'],
}

function valleyLandmarks(ctx: Context) {
  for (const [x, y, width] of [[0, 333, 97], [59, 369, 87], [249, 317, 78], [290, 356, 72]]) {
    path(ctx, [x, y, x + width, y, x + width - 9, y + 12, x + width - 26, y + 15,
      x + width - 41, y + 63, x + 16, y + 73, x, y + 82], '#304e5d')
    line(ctx, x + 3, y + 2, x + width - 7, y + 2, '#74998563')
    for (let k = 11; k < width - 8; k += 13) {
      rect(ctx, x + k, y + 5, 1, 10 + k % 16, '#233a50')
      rect(ctx, x + k + 3, y - 2, 5, 2, '#94aa8260')
    }
  }
  for (const [x, y, length] of [[88, 350, 54], [278, 331, 66], [318, 368, 40]]) {
    line(ctx, x, y, x, y + length, '#81998c55')
    path(ctx, [x - 5, y + length - 6, x + 4, y + length - 6, x + 7, y + length + 7, x - 7, y + length + 7], '#36596a', '#8caa9466')
    line(ctx, x, y + length + 7, x + 2, y + length + 15, '#c8aa7660')
  }
  const mist = ctx.createLinearGradient(0, 339, 0, 490)
  mist.addColorStop(0, '#a5cec500')
  mist.addColorStop(.48, '#a5cec518')
  mist.addColorStop(1, '#a5cec500')
  ctx.fillStyle = mist
  ctx.fillRect(0, 339, WIDTH, 151)
}

function kilnVault(ctx: Context) {
  const shell = [0, 0, WIDTH, 0, WIDTH, HEIGHT, 336, HEIGHT, 336, 278, 312, 216, 270, 162,
    221, 125, 180, 111, 139, 125, 90, 162, 48, 216, 24, 278, 24, HEIGHT, 0, HEIGHT]
  path(ctx, shell, '#1c182a')
  for (const [left, top, width] of [[30, 150, 300], [69, 214, 222], [108, 286, 144]]) {
    const right = left + width
    const mid = left + width / 2
    const edge = '#85626d43'
    path(ctx, [left - 10, HEIGHT, left - 10, top + 95, left + width * .13, top + 34, mid, top - 12,
      right - width * .13, top + 34, right + 10, top + 95, right + 10, HEIGHT, right - 8, HEIGHT,
      right - 8, top + 96, right - width * .19, top + 47, mid, top + 10,
      left + width * .19, top + 47, left + 8, top + 96, left + 8, HEIGHT], '#392b40', edge)
    for (const x of [left, right]) for (let y = top + 115; y < 620; y += 28) rect(ctx, x - 8, y, 16, 1, '#93747c32')
  }
  const glow = ctx.createLinearGradient(0, 160, 0, 416)
  glow.addColorStop(0, '#f6a47200')
  glow.addColorStop(.47, '#f6a47232')
  glow.addColorStop(1, '#a0556100')
  ctx.fillStyle = glow
  ctx.fillRect(83, 160, 194, 256)
  ring(ctx, 180, 291, 52, '#d17a784d', 2)
  ring(ctx, 180, 291, 41, '#a76a755c')
  diamond(ctx, 180, 291, 30, 43, '#703e53', '#b87371')
  diamond(ctx, 180, 291, 17, 30, '#a95a58')
  sparkle(ctx, 180, 291, 21, '#e7a781')
  for (const x of [47, 90, 270, 313]) {
    rect(ctx, x - 6, 412, 12, 171, '#241e33')
    for (let y = 424; y < 555; y += 33) rect(ctx, x - 3, y, 6, 14, '#be77546a')
  }
  for (const { x, y, bright } of skyMotifs) {
    if (y < 128 || x < 24 || x > 336 || !bright) continue
    sparkle(ctx, x, y, 2, '#efa47c66')
  }
}

function scenery(ctx: Context, key: Backdrop) {
  if (key === 'canopy' || key === 'rime' || key === 'belfry' || key === 'aurora') {
    paintHabitat(ctx, { x:0,y:0,w:WIDTH,h:HEIGHT },key,true)
    return
  }
  const [sky, cloud, glow, floor, far, near, ridge, light] = environment[key]
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT)
  gradient.addColorStop(0, sky)
  gradient.addColorStop(.54, cloud)
  gradient.addColorStop(.79, glow)
  gradient.addColorStop(1, floor)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  if (key === 'hollow') {
    kilnVault(ctx)
    return
  }
  if (key === 'tidal') {
    ring(ctx, 180, 288, 62, '#acced552', 2)
    for (const x of [-23, 255]) {
      path(ctx, [x, 550, x, 348, x + 30, 306, x + 63, 277, x + 99, 306, x + 130, 348, x + 130, 550,
        x + 109, 550, x + 109, 350, x + 63, 304, x + 21, 352, x + 21, 550], far)
      rect(ctx, x, 525, 130, 5, near)
    }
    for (let i = 0; i < 9; i++) line(ctx, 65 + i % 3 * 51, 544 + i * 8, 133 + i % 3 * 57, 544 + i * 8, '#a5c7bf64')
    return
  }
  const moon = key === 'title' ? { x: 180, y: 274, r: 83 } : { x: 275, y: 209, r: 47 }
  circle(ctx, moon.x, moon.y, moon.r + 10, '#ffffff08')
  ring(ctx, moon.x, moon.y, moon.r + 17, '#d9e5df20')
  ring(ctx, moon.x, moon.y, moon.r + 23, '#d9e5df12')
  circle(ctx, moon.x, moon.y, moon.r, key === 'title' ? '#d9d5a9' : light)
  for (const { x, y, bright } of skyMotifs) {
    if ((x - moon.x) ** 2 + (y - moon.y) ** 2 < (moon.r + 3) ** 2) continue
    rect(ctx, x, y, bright ? 2 : 1, bright ? 2 : 1, bright ? '#dbe8d55f' : '#dbe8d52a')
    if (bright && x % 3 === 1) rect(ctx, x - 2, y + 1, 6, 1, '#dbe8d55f')
  }
  const constellation = [[34, 182], [61, 158], [91, 169], [116, 136], [154, 149]]
  constellation.forEach(([x, y], index) => {
    const next = constellation[index + 1]
    if (next) line(ctx, x, y, next[0], next[1], '#b3d2d62e')
    sparkle(ctx, x, y, index === 3 ? 5 : 2.5, '#c1e1e276')
  })
  for (let band = 0; band < 3; band++) {
    const points = [0, HEIGHT]
    for (let i = 0; i < peaks.length; i++) {
      const x = i * 12
      const y = Math.floor((peaks[(i + band * 6) % peaks.length] + band * 57) / 5) * 5
      points.push(x, y, x + 12, y)
    }
    points.push(WIDTH, HEIGHT)
    path(ctx, points, [far, near, ridge][band])
  }
  if (key === 'valley') valleyLandmarks(ctx)
  else {
    for (const [x, y] of [[42, 409], [84, 457], [285, 406], [326, 459]]) {
      rect(ctx, x, y, 2, 68, '#385465')
      line(ctx, x - 15, y + 7, x + 13, y + 7, '#62848568')
      for (let i = 0; i < 5; i++) rect(ctx, x - 13 + i * 5, y + 8, 3, 4 + i % 2, '#7b9c9070')
    }
  }
  const foreground = ctx.createLinearGradient(0, 454, 0, HEIGHT)
  foreground.addColorStop(0, '#14233700')
  foreground.addColorStop(1, '#14233790')
  ctx.fillStyle = foreground
  ctx.fillRect(0, 454, WIDTH, HEIGHT - 454)
}

function platform(ctx: Context, r: Rect, hollow: boolean) {
  const { x, y, w, h } = r
  const rim = hollow ? '#d1a186' : '#a4c298'
  const seam = hollow ? '#332739' : '#25394a'
  const face = hollow ? '#50364a' : '#354e5a'
  const cap = hollow ? '#9b655a' : '#668771'
  rect(ctx, x, y, w, h, face)
  for (let row = 0; row * 16 + 7 < h; row++) {
    const top = y + row * 16 + 6
    const height = Math.min(13, y + h - top - 1)
    const offset = row % 2 ? 16 : 0
    for (let col = -offset, i = 0; col < w; col += 32, i++) {
      const start = Math.max(1, col + 1)
      const end = Math.min(w - 1, col + 30)
      if (end - start < 2) continue
      const tone = (i + row + Math.floor(x / 19)) % 3
      rect(ctx, x + start, top, end - start, height, hollow ? ['#604154', '#54394d', '#6a4858'][tone] :
        ['#3c5863', '#48626d', '#3e5263'][tone])
      rect(ctx, x + start, top + height, end - start, 1, seam)
      if (!hollow && end - start > 16 && height >= 7 && tone === 1) {
        line(ctx, x + start + 3, top + 2, x + start + 8, top + 4, '#65818a')
        line(ctx, x + start + 8, top + 4, x + start + 13, top + 3, '#65818a')
      }
    }
  }
  rect(ctx, x, y + h - 2, w, 2, seam)
  rect(ctx, x, y, w, 2, rim)
  rect(ctx, x, y + 2, w, 4, cap)
  rect(ctx, x, y, w, 1, hollow ? '#e8bb9988' : '#d2e4b69a')
  if (h > 10) {
    rect(ctx, x, y + 6, 1, h - 7, hollow ? '#b0786b65' : '#829b9166')
    rect(ctx, x + w - 1, y + 5, 1, h - 6, '#151d2da0')
    const edgeShade = ctx.createLinearGradient(0, y, 0, y + h)
    edgeShade.addColorStop(0, '#e3c9a21a')
    edgeShade.addColorStop(.24, '#dddfdc06')
    edgeShade.addColorStop(.79, '#16203317')
    edgeShade.addColorStop(1, '#11172564')
    ctx.fillStyle = edgeShade
    ctx.fillRect(x + 1, y + 6, w - 2, h - 7)
  }
  if (hollow) {
    for (let px = x + 9; px < x + w - 8; px += 21) rect(ctx, px, y + 2, 2, 2, '#e1bc92')
    if (h >= 35) for (let py = y + 16; py < y + h - 9; py += 27) {
      rect(ctx, x + 3, py, 4, 8, '#a6686388')
      rect(ctx, x + w - 7, py, 4, 8, '#b2796888')
    }
  } else {
    for (let px = x + 3; px < x + w - 9; px += 15) {
      const depth = 3 + (px + y) % 5
      rect(ctx, px, y + 2, 7, 2, '#829e7d')
      rect(ctx, px + 2, y + 4, 2, Math.min(depth, h - 5), '#6d8c73')
    }
  }
}

function portalLight(game: Game) {
  if (game.portalLocked) return '#e5a17f'
  return (game.energy ?? travel.maxEnergy) < game.portalCost ? '#eed187' : '#a6f0dc'
}

function portalArt(ctx: Context, { x, y }: Point, game: Game, now: number) {
  const region = game.world?.room.region
  const locked = game.portalLocked
  const light = portalLight(game)
  const pulse = game.settings.reducedMotion || locked ? 0 : Math.sin(now / 300) * 2
  const hollow = region === 'hollow', tidal = region === 'tidal'
  const frame = hollow ? '#684657' : tidal ? '#355b69' : '#46616a'
  const edge = hollow ? '#e2ad87' : tidal ? '#8fcac9' : '#bbd0ac'
  const inlay = hollow ? '#b97c6b' : tidal ? '#67a7ad' : '#819c8a'
  const apex = hollow ? y - 33 : tidal ? y - 38 : y - 34
  path(ctx, [x - 27, y + 12, x + 27, y + 12, x + 29, y + 16, x - 29, y + 16], '#192438')
  path(ctx, [x - 23, y + 12, x - 23, y - 20, x - 16, y - 29, x - 6, apex, x + 6, apex,
    x + 16, y - 29, x + 23, y - 20, x + 23, y + 12], frame, edge)
  path(ctx, [x - 16, y + 9, x - 16, y - 17, x - 8, y - 25, x + 8, y - 25, x + 16, y - 17, x + 16, y + 9],
    locked ? '#392833' : '#203944', light + '83')
  for (const side of [-1, 1]) {
    const column = x + side * 19.5
    line(ctx, column, y - 18, column, y + 8, inlay)
    if (hollow) {
      for (const dy of [-17, -7, 3]) rect(ctx, column - 2, y + dy, 4, 2, edge)
      line(ctx, column + side * 6, y + 9, column + side * 3, y + 3, edge)
    } else if (tidal) {
      for (const dy of [-14, -5, 4]) diamond(ctx, column, y + dy, 2.4, 2.8, inlay, edge)
    } else {
      line(ctx, column, y - 25, column + side * 7, y - 15, edge)
      line(ctx, column + side * 6, y - 15, column + side * 6, y - 9, edge)
      path(ctx, [column + side * 6 - 2, y - 9, column + side * 6 + 2, y - 9,
        column + side * 6 + 2.7, y - 5, column + side * 6 - 2.7, y - 5], inlay, edge)
    }
  }
  diamond(ctx, x, apex + 5, tidal ? 4.5 : 3, 3.1, locked ? inlay : light)
  if (locked) {
    for (const dy of [-14, -7, 0, 7]) rect(ctx, x - 15, y + dy, 30, 1.5, inlay)
    diamond(ctx, x, y - 5, 3.4, 5.4, light)
  } else {
    ring(ctx, x, y - 7, 10 + pulse * .6, light + '69')
    ring(ctx, x, y - 7, 7, light + '35')
    diamond(ctx, x, y - 9 - pulse, 4.7, 8.3, light)
    diamond(ctx, x + .5, y - 10 - pulse, 1.6, 4.7, '#f4ffe3')
  }
  line(ctx, x - 16, y + 11, x + 16, y + 11, inlay)
}

function roomProp(ctx: Context, prop: Prop, game: Game, now: number, sparrow?:CanvasImageSource) {
  const { x, y } = prop
  if (prop.kind === 'chest') {
    chest(ctx, x, y + 6, !!game.world?.state.chestOpen)
  } else if (prop.kind === 'portal') {
    portalArt(ctx, prop, game, now)
  } else if (prop.kind === 'shop') {
    const stall=stalls[game.world?.room.region ?? 'wind']
    const lift=game.battle?.result==='clear'?7:0
    rect(ctx, x - 21, y - 22 - lift, 3, 36 + lift, '#9d7566')
    rect(ctx, x + 18, y - 22 - lift, 3, 36 + lift, '#9d7566')
    plate(ctx, x - 25, y - 29 - lift, 50, 10, stall.cloth, stall.stitch, 3)
    for (let i = 0; i < 5; i++) {
      rect(ctx, x - 22 + i * 10, y - 24 - lift, 4, 5, stall.stitch)
      rect(ctx, x - 22 + i * 10, y - 19 - lift, 7, 2, stall.cloth)
    }
    if (game.battle?.result !== 'clear') {
      plate(ctx, x - 20, y - 17, 40, 28, '#574942', '#886e59', 2)
      for (const dy of [-10, -3, 4]) line(ctx, x - 18, y + dy, x + 18, y + dy, '#403b39')
      rect(ctx, x - 7, y - 5, 14, 3, '#ac8764')
      rect(ctx, x - 2, y - 4, 4, 5, stall.stitch)
      return
    }
    const gaze=game.nearestProp===prop ? Math.sign(game.battle.player.x-x) : 0
    paintSparrow(ctx,Math.round(x)-4,Math.round(y)-23,sparrowPose(game.settings.reducedMotion?0:game.battle.tick,gaze),sparrow)
    plate(ctx, x - 19, y + 1, 38, 9, '#785959', '#ca9c76', 2)
    rect(ctx,x-15,y-1,8,2,'#e0ab6f')
    rect(ctx,x-14,y-3,5,2,'#efc682')
    path(ctx,[x+8,y+4,x+15,y+4,x+15,y+11,x+12,y+9,x+8,y+11],stall.cloth)
    line(ctx,x+10,y+5,x+13,y+5,stall.stitch)
  } else if (game.world?.room.region === 'tidal') {
    rect(ctx, x - 13, y + 6, 26, 9, '#365766')
    plate(ctx, x - 9, y - 22, 18, 31, '#2e535d', '#9bd2c8', 4)
    ring(ctx, x, y - 7, 5, '#b2d8c97a')
    diamond(ctx, x, y - 7, 2.2, 5.3, '#9eddd2')
    line(ctx, x - 4, y + 2, x + 4, y + 2, '#a8ced3')
    if (game.world.room.id === 'tide-court' && game.journal.data.profile.tideEcho) sparkle(ctx, x + 10, y - 20, 4, '#daeebb')
  } else {
    rect(ctx, x - 10, y + 5, 20, 9, '#3d5362')
    plate(ctx, x - 8, y - 18, 16, 25, '#486370', mint, 3)
    line(ctx, x + 1, y - 11, x + 1, y + 1, '#d7e5b6', 1.5)
    diamond(ctx, x - 2, y + 1, 3, 2, '#d7e5b6')
  }
}

function echoBells(ctx:Context,score:EchoScore,battle:Battle,reduced:boolean) {
  const {color}=score.study
  const active=score.progress<score.bells.length
  ctx.save()
  if(score.mark && active) {
    const mark=score.mark
    const end=echoEnd(mark,battle.reachableBodyCenter,battle.walls)
    ctx.setLineDash([2,8])
    line(ctx,mark.x,mark.y,end.x,end.y,color+'70',1)
    ctx.setLineDash([])
    circle(ctx,mark.x,mark.y,5,'#344259')
    feather(ctx,mark.x-2,mark.y+3,13,color)
    ring(ctx,mark.x,mark.y,8,color+'b0',1)
  }
  const pulse=score.stroke
  const age=pulse ? battle.tick-pulse.tick : Infinity
  if(pulse && age<28){
    ctx.globalAlpha=1-age/28
    line(ctx,pulse.from.x,pulse.from.y,pulse.to.x,pulse.to.y,pulse.hit?'#f9f4cf':color,reduced?1.5:2.6)
    if(!reduced) {
      const t=Math.min(1,age/9)
      sparkle(ctx,pulse.from.x+(pulse.to.x-pulse.from.x)*t,pulse.from.y+(pulse.to.y-pulse.from.y)*t,4,color)
    }
    ctx.globalAlpha=1
  }
  score.bells.forEach((p,i)=>{
    const sounded=i<score.progress
    const y=p.y+(reduced?0:Math.sin((battle.tick+i*25)/29)*1.25), x=p.x
    const chosen=score.study.figure!=='answer'||i<=score.progress
    const metal=sounded?'#d5c9a2':chosen?color:'#83929f'
    line(ctx,x,y-16,x,y-7,metal,1)
    diamond(ctx,x,y-16,2.5,3.6,metal)
    path(ctx,[x-7,y+4,x-5,y+1,x-4,y-5,x-1,y-8,x+3,y-8,x+5,y-3,x+5,y+1,x+8,y+5], '#394456',metal)
    line(ctx,x-6,y+4,x+6,y+4,metal,1.8)
    circle(ctx,x+1,y+7,1.9,metal)
    for(let j=0;j<=i;j++) feather(ctx,x-2-i*2+j*5,y+14,5,metal)
    if(sounded && age<28 && !reduced)ring(ctx,x,y,9+age*.36,metal+'83',1)
  })
  ctx.restore()
}

function lootArt(ctx: Context, drop: Drop, now: number, reduced: boolean) {
  const { x } = drop
  const y = drop.y + (reduced ? 0 : Math.sin(now / 230 + x) * 2)
  if (drop.kind === 'coin') {
    circle(ctx, x, y, 6, '#544255')
    circle(ctx, x, y, 4.5, '#f3c26b')
    rect(ctx, x - 1, y - 3, 2, 6, '#b27f59')
  } else if (drop.kind === 'energy') {
    diamond(ctx, x, y, 5, 8, '#7ed5dc', '#2b556a')
    diamond(ctx, x - 1, y - 2, 1, 3, '#e1f8d8')
  } else if (drop.kind === 'heal') {
    potionIcon(ctx, x, y)
  } else if (drop.kind === 'gear') {
    const { slot, id } = drop.offer
    const color = equipment(slot, id)?.color ?? gold
    diamond(ctx, x, y, 11, 13, '#8f80b73c')
    plate(ctx, x - 8, y - 8, 16, 16, '#33485e', color, 3)
    drawGearGlyph(ctx, x, y, slot, id, color, 13)
    rect(ctx, x - 1, y - 20, 2, 6, '#fae0aeb0')
  }
}

function potionIcon(ctx: Context, x: number, y: number) {
  plate(ctx, x - 7, y - 4, 14, 12, '#9d4c60', '#feb4c4', 3)
  rect(ctx, x - 3, y - 8, 6, 5, '#d2ad8e')
  rect(ctx, x - 1, y - 2, 2, 7, '#ffdfd5')
  rect(ctx, x - 3, y, 6, 2, '#ffdfd5')
}

function terrainArt(ctx: Context, battle: Battle, hollow: boolean, material?:Artwork) {
  const { bounds, room } = battle
  const local = migrationRegion(room.region)
  if (local) {
    paintHabitatShell(ctx, room, bounds, local,material)
    paintHabitatPlatforms(ctx, room, local)
    return
  }
  const tidal = room.region === 'tidal'
  if (room.attachedPlatforms) paintFloatingTerrain(ctx, room, bounds, hollow, tidal)
  if (room.contour && room.attachedPlatforms) paintJoinedTerrain(ctx, bounds, room.contour, room.attachedPlatforms, hollow, tidal)
  else paintRoomShell(ctx, bounds, room.platforms, hollow, room.contour)
  if (!room.contour) platform(ctx, { x: bounds.x, y: bounds.y + bounds.h, w: bounds.w, h: 16 }, hollow)
  if (!room.attachedPlatforms) for (const block of room.platforms) platform(ctx, block, hollow)
}

function roomAir(ctx: Context, { x, y, w, h }: Rect, hollow: boolean, tidal: boolean, time: number) {
  if (tidal) {
    for (let i = 0; i < 12; i++) {
      const length = 25 + (i % 5) * 13
      const px = x - length + (i * 79 + time / (42 + i * 4)) % (w + length)
      const py = y + h * (.796 + .013 * i) + Math.sin(i * 1.7 + time / 1130) * 3
      line(ctx, px, py, px + length, py, i % 3 === 0 ? '#b5ded545' : '#9ed2d027', i % 4 === 0 ? 1.6 : .8)
    }
    return
  }
  if (hollow) {
    for (let i = 0; i < 16; i++) {
      const fromRight = i % 2 === 0
      const rise = (time / 11 + i * 47) % h
      const edge = 30 + i * 37 % (w * .21) + Math.sin(rise / 59 + i) * 9
      const px = fromRight ? x + w - edge : x + edge
      const py = y + h - rise
      const glow = '#eca77b' + (i % 5 === 0 ? '76' : '48')
      if (i % 4 === 0) line(ctx, px - 1, py + 6, px, py, '#a9725a53')
      rect(ctx, px, py, i % 5 ? 1.5 : 2, i % 5 ? 1.5 : 2, glow)
    }
    return
  }
  for (let i = 0; i < 4; i++) {
    const length = w * (.27 + i * .075)
    const bx = x - length + ((time / (11 + i * 4) + i * 171) % (w + length))
    const by = y + h * (.17 + i * .206)
    ctx.beginPath()
    ctx.moveTo(bx, by + 12)
    ctx.quadraticCurveTo(bx + length * .30, by - 7, bx + length * .51, by + 1)
    ctx.quadraticCurveTo(bx + length * .77, by + 11, bx + length, by - 4)
    ctx.strokeStyle = '#bddbd41b'
    ctx.lineWidth = 7 + i * 2
    ctx.stroke()
    ctx.strokeStyle = '#b6dfd733'
    ctx.lineWidth = 1.2
    ctx.stroke()
  }
  for (let i = 0; i < 8; i++) {
    const px = x - 58 + (time / 34 + i * 71) % (w + 58)
    const py = y + h * (.20 + (i % 5) * .091) + Math.sin(time / 1300 + i) * 7
    line(ctx, px - 7, py - 2, px, py, '#adcab47a', 1.2)
    line(ctx, px, py, px + 5, py - 3, '#adcab47a', 1.2)
  }
}

function roomLayers(ctx: Context, battle: Battle, visible: Rect, hollow: boolean, reduced: boolean, art: RoomArtwork) {
  const { bounds, room } = battle
  const local = migrationRegion(room.region)
  const tidal = room.region === 'tidal'
  paintRoomExterior(ctx, bounds, visible, hollow || local === 'belfry', tidal, local && habitatStone[local].deep)
  ctx.save()
  ctx.beginPath()
  ctx.rect(bounds.x, bounds.y, bounds.w, bounds.h)
  ctx.clip()
  const depth = reduced ? 0 : .33
  ctx.save()
  ctx.translate((visible.x + visible.w / 2 - bounds.x - bounds.w / 2) * depth,
    (visible.y + visible.h / 2 - bounds.y - bounds.h / 2) * depth * .8)
  if (local) ctx.globalAlpha = local === 'rime' ? .10 : local === 'canopy' ? .20 : .14
  if (art.depth) ctx.drawImage(art.depth as unknown as CanvasImageSource, bounds.x, bounds.y, bounds.w, bounds.h)
  else if (local) paintHabitat(ctx,bounds,local)
  else paintRoomDepth(ctx, room, bounds, hollow, tidal)
  if (art.landmark) {
    const {image,width,height}=art.landmark
    const scale=Math.min(bounds.w*.57/width,380/width,bounds.h*.45/height,280/height)
    const cx=bounds.x+bounds.w*(room.start.x<bounds.x+bounds.w/2?.40:.60)
    ctx.globalAlpha=hollow?.61:tidal?.55:.58
    ctx.drawImage(image,cx-width*scale/2,bounds.y+bounds.h*.55-height*scale/2,width*scale,height*scale)
  }
  ctx.restore()
  if (!local) roomAir(ctx, bounds, hollow, tidal, reduced ? 0 : battle.tick * TICK_MS)
  if (battle.skyPressure > 0) {
    const center = battle.bodyCenter
    ctx.save()
    ctx.globalAlpha = .17 + battle.skyPressure * .53
    for (let i = 0; i < 6; i++) {
      const fall = (i * 31 + (reduced ? 0 : battle.tick * 2.1)) % 90
      const x = center.x + (i - 2.5) * 28
      const y = center.y - 54 + fall
      ctx.beginPath()
      ctx.moveTo(x - 12, y - 14)
      ctx.quadraticCurveTo(x + 14, y - 11, x + 9, y + 10)
      ctx.strokeStyle = '#c4e0d091'
      ctx.lineWidth = i % 3 === 0 ? 1.75 : 1
      ctx.stroke()
    }
    ctx.restore()
  }
  ctx.restore()
  for(const pool of battle.pools)paintSoundPool(ctx,pool,battle.tick,reduced)
  if (art.shell) {
    const { layer, area } = art.shell
    ctx.drawImage(layer as unknown as CanvasImageSource, area.x, area.y, area.w, area.h)
  } else terrainArt(ctx, battle, hollow,art.material)
}

function chest(ctx: Context, x: number, y: number, open: boolean) {
  if (open) {
    path(ctx, [x - 15, y - 8, x - 13, y - 16, x + 11, y - 16, x + 16, y - 8,
      x + 13, y - 6, x - 13, y - 6], '#755250', '#e3b37c')
    line(ctx, x - 11, y - 14, x + 10, y - 14, '#eec78ba5')
    path(ctx, [x - 15, y - 8, x + 15, y - 8, x + 15, y - 2, x - 15, y - 2], '#332838', '#9c7055')
    line(ctx, x - 12, y - 4, x + 12, y - 4, '#d6a16b')
    sparkle(ctx, x + .4, y - 15, 5.3, '#ffe0a0')
    diamond(ctx, x + 9, y - 12, 1.1, 2.1, '#aee3d3')
  } else {
    path(ctx, [x - 15, y - 4, x - 15, y - 8, x - 11, y - 12, x + 11, y - 12, x + 15, y - 8, x + 15, y - 4],
      '#9b624d', '#e3b37c')
    line(ctx, x - 10, y - 10, x + 10, y - 10, '#eec78ba5')
  }
  plate(ctx, x - 15, y - 3, 30, 11, '#825449', '#c58c62', 2.7)
  line(ctx, x - 11, y - 1, x + 11, y - 1, '#e9b883')
  line(ctx, x - 10, y + 4, x + 10, y + 4, '#5f3940')
  for (const side of [-1, 1]) {
    rect(ctx, x + side * 11 - 1.5, y - 3, 3, 9, '#e7b480')
    rect(ctx, x + side * 11 - .4, y + 2, 1, 1.5, '#725145')
  }
  diamond(ctx, x, y, 3.7, 4.2, '#f2cb8d', '#8d5d4e')
  rect(ctx, x - .5, y -.8, 1, 2.1, '#604455')
}

const foePalette: Record<string, string> = {
  sentry: '#d2b3dd', skimmer: '#89d4c7', drummer: '#d99b8a', lantern: '#f3be7a',
  needle: '#aebbef', weaver: '#d9a2d6',
  'wind-knot': '#aec78f', 'sail-ray': '#9cdbd7', 'cinder-moth': '#f0a77f',
  'tide-mirror': '#91d9d7', 'porcelain-ray': '#c6ded4',
}

type Battle = NonNullable<Game['battle']>
type Target = Battle['targets'][number]
type Bullet = Battle['bullets'][number]

const attackArt: Record<AttackKind, { edge: string; fill: string }> = {
  fan: { edge: '#422646', fill: '#ffa0b9' },
  ring: { edge: '#502c49', fill: '#ffc27c' },
  burst: { edge: '#46243a', fill: '#ff9386' },
  cross: { edge: '#572e4e', fill: '#ffd094' },
  aimed: { edge: '#4d2942', fill: '#ffb889' },
  arc: { edge: '#3e2956', fill: '#eab3ff' },
  sweep: { edge: '#52364f', fill: '#ffc5eb' },
  rails: { edge: '#552735', fill: railColor },
}

function warningPaths(ctx: Context, trails: readonly (readonly Point[])[], edge: string, fill: string) {
  ctx.beginPath()
  for (const trail of trails) {
    ctx.moveTo(trail[0].x, trail[0].y)
    for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i].x, trail[i].y)
  }
  ctx.strokeStyle = edge + 'de'
  ctx.lineWidth = 3.5
  ctx.stroke()
  ctx.strokeStyle = fill
  ctx.lineWidth = 1.35
  ctx.stroke()
}

function telegraph(ctx: Context, battle: Battle, target: Target) {
  const { x, y, telegraph: warning, data } = target
  if (!warning) return
  const { edge, fill } = attackArt[warning.kind]
  const progress = clamp((battle.tick - warning.startedAt) / (warning.endsAt - warning.startedAt), 0, 1)
  const reach = data.radius + 5
  ctx.save()
  if (warning.notes) {
    const pending = warning.notes.filter(note => battle.tick < warning.endsAt + note.delay)
    const lanes = new Map(pending.map(note => [`${note.origin.x},${note.origin.y},${note.heading}`, note]))
    const offsetReply = data.id === 'tide-owl' && warning.kind === 'rails'
    const toneFor = (wave: 0 | 1) => offsetReply && wave === 1 ? railReplyColor : fill
    const upcoming = [...lanes.values()]
    const firstLanes = offsetReply ? upcoming.filter(note => note.wave === 0) : upcoming
    if (firstLanes.length) warningPaths(ctx, firstLanes.map(note => note.trail), edge, fill + '70')
    if (offsetReply) {
      const replyLanes = upcoming.filter(note => note.wave === 1)
      if (replyLanes.length) warningPaths(ctx, replyLanes.map(note => note.trail), '#143a4b', railReplyColor + 'a6')
    }
    const first = pending[0]
    if (first) {
      const close = warning.endsAt + first.delay - battle.tick <= 10
      warningPaths(ctx, [first.trail], edge, close ? '#fff0cc' : toneFor(first.wave) + 'd8')
      if (warning.kind === 'rails') {
        for (const { origin, wave } of upcoming) {
          if (offsetReply && wave === 1) ring(ctx, origin.x, origin.y, 5, railReplyColor, 1.5)
          else diamond(ctx, origin.x, origin.y, 4.5, 6, edge, toneFor(wave))
        }
        if (close) sparkle(ctx, first.origin.x, first.origin.y, 6, '#fff0cc')
      } else {
        const tx = x + Math.cos(first.heading) * (reach + 11)
        const ty = y + Math.sin(first.heading) * (reach + 11)
        diamond(ctx, tx, ty, 3.5, 4.5, close ? '#fff0cc' : fill, edge)
      }
    }
  } else {
    warningPaths(ctx, warning.trails, edge, fill + (progress > .77 ? 'dc' : '93'))
  }
  circle(ctx, x, y, reach + 1, '#181426b9')
  ring(ctx, x, y, reach + 3, edge, 3)
  ring(ctx, x, y, reach + 3, fill + '8c', 1)
  ctx.beginPath()
  ctx.arc(x, y, reach + 3, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2)
  ctx.lineWidth = 2.6
  ctx.strokeStyle = progress > .77 ? '#fff0ca' : fill
  ctx.stroke()
  for (const heading of warning.notes ? [] : warning.directions) {
    const dx = Math.cos(heading), dy = Math.sin(heading)
    line(ctx, x + dx * (reach + 6), y + dy * (reach + 6),
      x + dx * (reach + 9), y + dy * (reach + 9), fill, 1.5)
  }
  ctx.restore()
}

function foeRecovering(target: Target, tick: number) {
  if (target.firePlan) return tick >= target.firePlan.telegraph.endsAt
  return tick-(target.lastShotAt??-Infinity)<13
}

function wingedFoe(ctx: Context, target: Target, color: string, core: string, tick: number, reduced: boolean) {
  const { id } = target.data
  const warning = target.telegraph
  const lit = warning ? core : color
  const rise = reduced ? 0 : warning ? -4 : Math.round(Math.sin(tick / (id === 'cinder-moth' ? 5 : 9)) * 2.5)
  const ink = '#1c253e'
  if (id === 'porcelain-ray') {
    const recovering = foeRecovering(target, tick)
    const bend = reduced ? 0 : recovering ? 3 : rise
    for (const side of [-1, 1]) {
      path(ctx, [side * 3, -8, side * 8, -11, side * 15, -9, side * 18, -5 + bend, side * 18, 1 + bend,
        side * 15, 6 + bend, side * 10, 9 + bend, side * 6, 7, side * 3, 5], '#385963', ink)
      path(ctx, [side * 4, -7, side * 9, -10, side * 14, -8, side * 17, -4 + bend, side * 16, 2 + bend,
        side * 13, 6 + bend, side * 9, 6 + bend, side * 5, 3], color)
      path(ctx, [side * 8, -7, side * 13, -6, side * 15, -2 + bend, side * 13, 3 + bend,
        side * 10, 4 + bend, side * 12, 0, side * 11, -4], '#7f8ba9')
      if (warning) line(ctx, side * 10, 4 + bend, side * 14, -1 + bend, lit, 1.4)
    }
    path(ctx, [0, -13, 5, -9, 8, -5, 7, 1, 4, 6, 0, 9, -4, 6, -7, 1, -8, -5, -5, -9], '#2d555d', ink)
    path(ctx, [0, -11, 4, -7, 6, -4, 3, -5, 0, -4, -3, -5, -6, -4, -4, -7], '#e2decc')
    line(ctx, -2, 7, 1, 12 + (recovering && !reduced ? 2 : 0), '#a8a5c7', 1.7)
    rect(ctx, -4, -3, 2.5, 1.7, recovering ? '#a98fb9' : lit)
    rect(ctx, 1.5, -3, 2.5, 1.7, recovering ? '#a98fb9' : lit)
    diamond(ctx, 0, 1, warning ? 3.5 : 2, 3.3, warning ? lit : '#9d91bc')
    return
  }
  if (id === 'sail-ray') {
    for (const side of [-1, 1]) {
      path(ctx, [side * 3, -8, side * 10, -7, side * 22, -9 + rise, side * 20, -2 + rise,
        side * 16, 2 + rise, side * 11, 3, side * 7, 9, side * 3, 7], '#244e60', ink)
      path(ctx, [side * 6, -6, side * 11, -5, side * 21, -8 + rise, side * 18, -3 + rise,
        side * 14, -1, side * 9, 3], color)
      line(ctx, side * 9, 0, side * 17, -4 + rise, '#e1f1d2', 1.3)
    }
    path(ctx, [-5, -8, 0, -11, 5, -8, 7, -2, 4, 8, 1, 11, 1, 15, -1, 15, -2, 9, -5, 7, -7, -2],
      '#3b7382', ink)
    path(ctx, [-5, -2, -2, -4, 2, -4, 5, -2, 3, 1, -3, 1], ink)
    rect(ctx, -4, -2, 2.5, 1.5, lit)
    rect(ctx, 1.5, -2, 2.5, 1.5, lit)
    diamond(ctx, 0, 5, warning ? 3.5 : 2, 2.3, lit)
    return
  }
  if (id === 'cinder-moth') {
    for (const side of [-1, 1]) {
      path(ctx, [side * 3, -6, side * 8, -12 + rise, side * 17, -12 + rise, side * 16, -3 + rise,
        side * 11, 1, side * 13, 6, side * 8, 11, side * 4, 5], '#7a4655', ink)
      path(ctx, [side * 5, -4, side * 9, -10 + rise, side * 15, -10 + rise, side * 14, -5 + rise,
        side * 10, -2, side * 12, 4, side * 8, 8, side * 6, 3], color)
      line(ctx, side * 7, -2, side * 12, -7 + rise, '#b26963', 1.6)
      line(ctx, side * 2, -7, side * (warning ? 7 : 5), -15, '#d9b079', 1.45)
      diamond(ctx, side * (warning ? 7 : 5), -15, 1.7, 2.1, lit)
    }
    path(ctx, [-4, -8, 0, -10, 4, -8, 6, -2, 4, 6, 0, 11, -4, 6, -6, -2], '#5d3a4b', ink)
    rect(ctx, -3, -5, 2, 2, '#fff1cf')
    rect(ctx, 1, -5, 2, 2, '#fff1cf')
    diamond(ctx, 0, 3, 2.5, warning ? 5.3 : 3.4, lit)
    return
  }
  if (id === 'weaver') {
    for (const side of [-1, 1]) {
      path(ctx, [side * 3, -6, side * 9, -10, side * 19, -15 + rise, side * 16, -5 + rise,
        side * 10, 0, side * 11, 6, side * 7, 8, side * 4, 4], '#515272', ink)
      path(ctx, [side * 5, -5, side * 17, -13 + rise, side * 14, -6 + rise, side * 10, -3, side * 8, 2], color)
      const end = side * (warning ? 10 : 7)
      path(ctx, [side * 5, 4, side * 8, 6, end, 12 + rise, end - 2 * side, 15 + rise, side * 6, 12 + rise], '#846b9a', color)
      diamond(ctx, end - side, 13 + rise, 1.6, 2.2, lit)
    }
    path(ctx, [0, -13, 6, -8, 7, 0, 4, 7, 0, 12, -4, 7, -7, 0, -6, -8], '#6d547c', ink)
    diamond(ctx, 0, -1, 4.4, 7, '#362744')
    diamond(ctx, 0, -1, warning ? 3.3 : 2.3, 4.9, lit)
    line(ctx, -1, -2, 1, -2, '#fff1dc', 1.4)
    return
  }
  const heading = warning?.directions[Math.floor(warning.directions.length / 2)]
  const face = heading === undefined ? (target.x < target.previous.x ? -1 : 1) : Math.cos(heading) < 0 ? -1 : 1
  path(ctx, [face * -4, -4, face * -8, -9, face * -16, -5 + rise, face * -14, 0 + rise,
    face * -18, 4 + rise, face * -10, 7 + rise, face * -4, 5], '#37596a', ink)
  path(ctx, [face * -5, -3, face * -14, -4 + rise, face * -12, -1 + rise,
    face * -15, 3 + rise, face * -9, 4 + rise], color)
  path(ctx, [face * -6, -5, face * -3, -10, face * 4, -10, face * 7, -7, face * 9, 0,
    face * 5, 6, face * -1, 9, face * -7, 3], '#457986', ink)
  path(ctx, [face * -5, -6, face * -3, -9, face * 4, -9, face * 7, -6, face * 4, -5, face * 1, -6], color)
  path(ctx, [face * 6, -4, face * (warning ? 16 : 12), 0, face * 6, 2], warning ? lit : '#dbc38b', ink)
  rect(ctx, face * 3 - 1.8, -5, 3.6, 2.8, '#253149')
  rect(ctx, face * 3 - .8, -4.5, 1.6, 1.5, '#fff2d6')
}

function stationaryFoe(ctx: Context, target: Target, color: string, core: string, tick: number, reduced: boolean) {
  const { id } = target.data
  const warning = target.telegraph
  const lit = warning ? core : color
  const ink = '#241f35'
  const lift = !reduced && warning ? 2 : 0
  if (id === 'tide-mirror') {
    const recovering = foeRecovering(target, tick)
    const burst = warning?.kind === 'burst'
    const brim = reduced ? 0 : lift - (recovering ? 2 : 0)
    path(ctx, [-13, -4, -9, -11 - brim, -5, -13 - brim, 0, -12 - brim, 5, -13 - brim, 9, -11 - brim,
      13, -4, 12, 4, 9, 10, 4, 13, -4, 13, -9, 10, -12, 4], '#285966', ink)
    path(ctx, [-12, -3, -9, -9 - brim, -6, -11 - brim, 0, -10 - brim, 6, -11 - brim, 9, -9 - brim,
      12, -3, 10, 2, 7, -2, 5, -5, -5, -5, -7, -2, -10, 2], color)
    for (const side of [-1, 1]) {
      line(ctx, side * 9, -6 - brim, side * 11, -2, '#e5eed5', 1.3)
      line(ctx, side * 10, 4, side * 7, 8, '#78b9bb', 1.5)
    }
    path(ctx, [-8, -3, -4, -8, 4, -8, 8, -3, 6, 5, 2, 8, -2, 8, -6, 5], '#2a4464', ink)
    path(ctx, [-6, -3, -3, -6, 3, -6, 6, -3, 4, 4, 1, 6, -1, 6, -4, 4], recovering ? '#496476' : '#4b92ad')
    path(ctx, [-4, -3, -2, -5, 4, -5, 5, -3, -3, 3], '#bddfe2')
    if (warning) {
      ctx.save()
      if (burst) ctx.rotate(warning.directions[Math.floor(warning.directions.length / 2)] ?? 0)
      diamond(ctx, 0, 0, burst ? 7 : 3.5, burst ? 2 : 5.5, lit)
      ctx.restore()
    } else rect(ctx, -2, 9, 4, 1.7, '#4e8191')
    return
  }
  if (id === 'drummer') {
    path(ctx, [-14, -6, -10, -12, 10, -12, 14, -6, 10, 8, 5, 11, -5, 11, -10, 8], '#8b5261', ink)
    path(ctx, [-12, -5, -6, -3, 6, -3, 12, -5, 8, 7, 5, 9, -5, 9, -8, 7], '#a56669')
    for (const x of [-9, -3, 3, 9]) line(ctx, x, -3, x * .71, 8, '#f1bd8b', 1.55)
    path(ctx, [-13, -6, -9, -11 - lift, 9, -11 - lift, 13, -6, 8, -3, -8, -3], '#714560', ink)
    path(ctx, [-10, -6, -7, -9 - lift, 7, -9 - lift, 10, -6, 7, -4, -7, -4], lit)
    diamond(ctx, 0, -6 - lift, warning ? 6 : 3, 2, '#fff0d2')
    return
  }
  if (id === 'wind-knot') {
    const spin = reduced ? 0 : tick / (warning ? 37 : 65)
    circle(ctx, 0, 0, 10, '#33454b')
    ring(ctx, 0, 0, 12 + lift, '#5a7779', 1.5)
    for (let i = 0; i < 3; i++) {
      ctx.save()
      ctx.rotate(spin + i * Math.PI * 2 / 3)
      path(ctx, [-3, -6, 3, -8, 5, -11 - lift, 1, -13 - lift, -5, -12 - lift, -7, -9 - lift, -6, -6],
        '#607d76', ink)
      path(ctx, [-6, -9 - lift, -4, -11 - lift, 1, -12 - lift, 3, -10 - lift, -2, -9, -4, -7], lit)
      ctx.restore()
    }
    diamond(ctx, 0, 0, 4.6, 5.6, '#283849', '#88a78a')
    sparkle(ctx, 0, 0, warning ? 3.8 : 2.8, lit)
    return
  }
  if (id === 'needle') {
    path(ctx, [0, -17, 6, -8, 6, -4, 11, 2, 7, 3, 3, 11, 0, 17, -3, 11, -7, 3, -11, 2, -6, -4, -6, -8],
      '#354265', ink)
    path(ctx, [0, -15, 4, -7, 3, 0, 0, 13, -2, 0, -4, -7], color)
    diamond(ctx, 0, 0, 4.4, 6, '#453753')
    if (warning) {
      ctx.save()
      ctx.rotate(warning.directions[Math.floor(warning.directions.length / 2)] ?? 0)
      path(ctx, [-6, -2, 2, -4, 8 + lift, 0, 2, 4, -6, 2], '#5d495e', ink)
      path(ctx, [-4, -1, 2, -2, 6 + lift, 0, 2, 2, -4, 1], lit)
      ctx.restore()
    } else diamond(ctx, 0, -1, 2, 3.7, '#e2dfeb')
    return
  }
  if (id === 'lantern') {
    const swing = reduced || warning ? 0 : Math.round(Math.sin(tick / 14) * 2)
    ring(ctx, swing, -13 - lift, 3, '#d2a37a', 1.5)
    path(ctx, [-7, -10, 7, -10, 11, -4, 9, 8, 5, 11, -5, 11, -9, 8, -11, -4], '#654657', ink)
    path(ctx, [-6, -7, 6, -7, 8, -3, 6, 7, -6, 7, -8, -3], '#3b314b')
    path(ctx, [-4, 6, -6, 0, -1, -7 - lift, 2, -3, 5, -1, 5, 4, 2, 7], lit)
    path(ctx, [-2, 5, 0, -1 - lift, 2, 1, 3, 4, 1, 6], '#fff2c6')
    line(ctx, -7, -5, -5, 7, '#c39972', 1.4)
    line(ctx, 7, -5, 5, 7, '#c39972', 1.4)
    rect(ctx, -6, 7, 12, 2.4, color)
    return
  }
  path(ctx, [-10, -9, -6, -12, 0, -9, 6, -12, 10, -9, 13, -1, 10, 7, 6, 9, 5, 12, -5, 12, -6, 9, -10, 7, -13, -1],
    '#595578', ink)
  path(ctx, [-10, -7, -6, -9, 0, -6, 6, -9, 10, -7, 8, -1, 4, 2, 0, 1, -4, 2, -8, -1], color)
  path(ctx, [-8, -5, -4, -4, 0, -2, 4, -4, 8, -5, 6, -1, 0, 1, -6, -1], '#352a46')
  rect(ctx, -5, -3, 2.3, 1.6, lit)
  rect(ctx, 2.7, -3, 2.3, 1.6, lit)
  diamond(ctx, 0, 5, warning ? 4 : 2.3, warning ? 3.7 : 2.1, lit)
  line(ctx, -5, 9, 5, 9, '#bf99a4', 1.2)
}

type BossPose = {
  core: string
  phase: number
  charge: number
  motion: number
  flash: boolean
  recovering: boolean
}

function bellKeeper(ctx: Context, { core, phase, charge, motion, flash, recovering }: BossPose) {
  const lit = charge > .65
  const silver = flash ? '#fff7e0' : lit ? '#e2e9ea' : '#aebfc7'
  const bronze = flash ? '#fff7e0' : phase > 1 ? '#e28f5d' : '#b9815c'
  const brass = phase > 1 ? '#f6ca7e' : '#dcb784'
  const dark = '#201b33'
  const crown = charge > 0 ? core : '#95dada'
  const resonance = lit || phase > 1 ? core : '#efd3a0'
  ring(ctx, 0, -4, 18, '#62789288', 1.5)
  for (const sign of [-1, 1]) {
    path(ctx, [sign * 7, -10, sign * 15, -12, sign * 24, -18 - motion, sign * 24, -11 - motion,
      sign * 21, -5 - motion, sign * 19, -6 - motion, sign * 20, -1 - motion, sign * 16, 5 - motion,
      sign * 14, 4 - motion, sign * 12, 8, sign * 7, 4], '#314260', dark)
    path(ctx, [sign * 8, -8, sign * 15, -11, sign * 23, -17 - motion, sign * 21, -10 - motion,
      sign * 17, -7 - motion, sign * 10, -5], silver)
    path(ctx, [sign * 8, -4, sign * 19, -8 - motion, sign * 21, -10 - motion, sign * 19, -4 - motion,
      sign * 16, -1 - motion, sign * 10, 1], '#778fa8')
    path(ctx, [sign * 9, 1, sign * 18, -3 - motion, sign * 16, 3 - motion,
      sign * 13, 6, sign * 9, 5], '#60768e')
    line(ctx, sign * 11, -8, sign * 22, -15 - motion, '#f1e6cf')
    line(ctx, sign * 12, -3, sign * 18, -6 - motion, '#bacacb')
    diamond(ctx, sign * 12, -5, 2.3, 3.2, brass, '#49304a')
  }
  path(ctx, [-7, -15, -4, -20, 0, -22, 4, -20, 7, -15, 4, -11, -4, -11], '#60465b', dark)
  path(ctx, [-5, -15, -3, -19, 0, -20, 3, -19, 5, -15], bronze)
  diamond(ctx, 0, -17, 2, 3, crown, '#5d3d4a')
  path(ctx, [-5, -15, 5, -15, 8, -12, 10, -6, 11, 4, 14, 8, 16, 9, 16, 12,
    11, 15, -11, 15, -16, 12, -16, 9, -14, 8, -11, 4, -10, -6, -8, -12], '#594258', dark)
  path(ctx, [-5, -13, 5, -13, 8, -9, 9, 1, 10, 6, 13, 9, -13, 9, -10, 5, -9, -9], bronze)
  path(ctx, [-6, -11, -3, -12, -5, -7, -6, 2, -8, 7, -11, 8, -8, 3, -8, -6], brass)
  path(ctx, [6, -11, 8, -8, 9, 0, 10, 6, 13, 9, 9, 8, 7, 5, 6, -3], '#835566')
  path(ctx, [-8, -8, -4, -10, 0, -7, 4, -10, 8, -8, 6, -3, 0, -2, -6, -3], '#2e2c4c', '#5d444e')
  path(ctx, [-6, -8, -3, -7, -1, -6, -4, -5, -6, -6], lit ? core : '#e3f3e8')
  path(ctx, [6, -8, 3, -7, 1, -6, 4, -5, 6, -6], lit ? core : '#e3f3e8')
  diamond(ctx, 0, 2, 3.4, 4.1, '#82506a', brass)
  diamond(ctx, 0, 2, 1.9, 2.7, resonance)
  path(ctx, [-15, 9, -10, 8, 10, 8, 15, 9, 15, 11, 11, 12, -11, 12, -15, 11], brass)
  path(ctx, [-12, 12, 12, 12, 9, 14, -9, 14], '#231a33')
  line(ctx, -11, 9, 11, 9, flash ? '#ffffff' : '#ffdfad')
  const clapper = recovering ? 5 : 2 - Math.max(0, motion)
  line(ctx, 0, 13, 0, 14 + clapper, '#ad7c8a', 2.5)
  diamond(ctx, 0, 14 + clapper, 3.4, 3.2, resonance, dark)
}

function kilnChorus(ctx: Context, { core, phase, charge, motion, flash, recovering }: BossPose) {
  const hot = phase > 2
  const dark = '#251829'
  const plating = hot ? '#755172' : '#7c4a51'
  const alloy = flash ? '#fff5e4' : hot ? '#d994b4' : '#d28c75'
  const heat = charge > .2 ? core : hot ? '#efa1df' : phase === 2 ? '#ff936e' : '#e7a27c'
  const lift = Math.round(motion / 2)
  circle(ctx, 0, 0, 16, dark)
  ring(ctx, 0, 0, 17, hot ? '#cb769287' : '#a67d7d7a', 2)
  for (const sign of [-1, 1]) {
    const gap = hot ? 2 : 0
    const flange = sign * (19 + gap)
    path(ctx, [sign * 6, -9, sign * 12, -15 - lift, flange, -15 - lift, flange + sign * 3, -11 - lift,
      flange + sign * 3, -3, sign * 16, 3, sign * 16, 8, flange, 11 + lift, sign * 14, 15 + lift,
      sign * 8, 12, sign * 7, 7], plating, dark)
    path(ctx, [sign * 10, -10, sign * 13, -13 - lift, flange, -13 - lift, flange + sign * 2, -10 - lift,
      flange + sign * 2, -4, sign * 13, 3, sign * 10, 2], '#422640', alloy)
    path(ctx, [sign * 11, 4, sign * 15, 5, sign * 15, 9, flange - sign, 11 + lift,
      sign * 14, 13 + lift, sign * 10, 10], alloy)
    for (let pipe = 0; pipe < 3; pipe++) {
      const x = sign * (13 + pipe * 3 + gap)
      const top = -11 + pipe - lift
      line(ctx, x, top, x, -1 - pipe * 2, '#281928', 2.6)
      line(ctx, x, top + 2, x, -1 - pipe * 2, heat, 1.4)
      rect(ctx, x - 1.2, top, 2.4, 1.3, flash ? '#ffffff' : '#ffdaa1')
    }
    diamond(ctx, sign * 14, 10 + lift, 2, 2.3, hot ? heat : '#5b3653', dark)
    if (hot) {
      path(ctx, [flange - sign, -4, flange + sign * 4, -1, flange, 3, sign * 17, 2], dark)
      line(ctx, flange - sign, -2, flange + sign * 2, -1, heat, 1.8)
    }
  }
  path(ctx, [-4, -14, -4, -20 - lift, 4, -20 - lift, 4, -14, 7, -11, 5, -8, -5, -8, -7, -11], plating, dark)
  line(ctx, -4, -19 - lift, 4, -19 - lift, alloy, 1.4)
  rect(ctx, -2, -17 - lift, 4, 4, dark)
  rect(ctx, -1, -17 - lift, 2, 3, heat)
  path(ctx, [-7, 11, 7, 11, 6, 17 + lift, 3, 19 + lift, -3, 19 + lift, -6, 17 + lift], plating, dark)
  for (const x of [-3, 0, 3]) line(ctx, x, 14, x, 17 + lift, heat, 1.5)
  path(ctx, [0, -16, 5, -10, 10, -10, 9, -4, 14, 0, 9, 4, 10, 10, 5, 10, 0, 16,
    -5, 10, -10, 10, -9, 4, -14, 0, -9, -4, -10, -10, -5, -10], plating, dark)
  path(ctx, [0, -14, 4, -8, 8, -8, 7, -3, 12, 0, 7, 3, 8, 8, 4, 8, 0, 14,
    -4, 8, -8, 8, -7, 3, -12, 0, -7, -3, -8, -8, -4, -8], '#442b4c', alloy)
  diamond(ctx, 0, 0, 8.4, 8.4, dark, hot ? '#a05e86' : '#8a4e67')
  const heart = (hot ? 6.4 : phase > 1 ? 5.6 : 4.6) + charge * 1.4 - (recovering ? 1.4 : 0)
  sparkle(ctx, 0, 0, heart + 1, hot ? '#ae608e' : '#9e5365')
  sparkle(ctx, 0, 0, heart, heat)
  diamond(ctx, 0, 0, 2.2, 3.1, '#fff1d2')
}

function tideOwl(ctx: Context, { core, phase, charge, motion, flash, recovering }: BossPose) {
  const highTide = phase > 1
  const ink = '#152133'
  const enamel = highTide ? '#387d81' : '#315466'
  const shell = flash ? '#fff8df' : highTide ? '#bce5cb' : '#93c1b8'
  const brass = highTide ? '#efc68b' : '#c3a575'
  const glow = charge > .55 ? core : highTide ? '#8af8df' : '#b6e0ca'
  const outer = 21 + Math.round(motion / 2)
  ring(ctx, 0, -1, 17, highTide ? '#83cdb280' : '#50747e80', 1.4)
  for (const side of [-1, 1]) {
    path(ctx, [side * 7, -9, side * 12, -12, side * (outer - 4), -13 - motion,
      side * outer, -18 - motion, side * (outer + 2), -13 - motion, side * (outer + 2), -7 - motion,
      side * (outer - 1), -2 - motion, side * 16, -1 - motion, side * 18, 3 - motion,
      side * 13, 8, side * 8, 7, side * 6, 2], enamel, ink)
    path(ctx, [side * 9, -8, side * 13, -10, side * (outer - 3), -12 - motion,
      side * outer, -16 - motion, side * outer, -9 - motion, side * (outer - 2), -5 - motion,
      side * 15, -3 - motion, side * 12, 0, side * 9, 2], shell)
    path(ctx, [side * 10, -3, side * 14, -7 - motion, side * (outer - 3), -8 - motion,
      side * (outer - 2), -10 - motion, side * (outer - 2), -6 - motion, side * (outer - 5), -4 - motion,
      side * 15, -4 - motion, side * 11, 0], '#3c6874')
    path(ctx, [side * 11, -1, side * 14, -4 - motion, side * (outer - 4), -5 - motion,
      side * (outer - 6), -3 - motion, side * 14, -2 - motion, side * 10, 3], glow)
    line(ctx, side * 11, 5, side * 16, 1 - motion, brass, 1.2)
    if (highTide) diamond(ctx, side * (outer - 1), -13 - motion, 1.7, 2.2, glow)
  }
  const gaugeY = recovering ? 20 : 18
  line(ctx, 0, 11, 0, gaugeY - 2, brass, 2.2)
  circle(ctx, 0, gaugeY, 4.4, ink)
  ring(ctx, 0, gaugeY, 3.5, brass, 1.25)
  line(ctx, 0, gaugeY, motion > 0 ? 1.7 : recovering ? -1.6 : 0, gaugeY - 2.2, glow, 1.2)
  rect(ctx, -.7, gaugeY - .5, 1.4, 1, shell)
  path(ctx, [-10, -6, 10, -6, 12, 1, 9, 9, 5, 13, -5, 13, -9, 9, -12, 1], enamel, ink)
  path(ctx, [-7, 3, -3, 1, 3, 1, 7, 3, 6, 8, 2, 11, -2, 11, -6, 8], '#5c978f', ink)
  path(ctx, [-4, 5, 0, 7, 4, 5, 2, 9, 0, 10, -2, 9], shell)
  diamond(ctx, 0, 8, 2.1, 2.7, highTide ? glow : brass)
  path(ctx, [-12, -19, -6, -15, -2, -16, 2, -16, 6, -15, 12, -19, 12, -13, 14, -8,
    11, -2, 6, 1, 0, 2, -6, 1, -11, -2, -14, -8, -12, -13], '#2e5162', ink)
  path(ctx, [-11, -16, -5, -12, 0, -10, 5, -12, 11, -16, 11, -11, 12, -8, 9, -3,
    5, -2, 0, -4, -5, -2, -9, -3, -12, -8, -11, -11], shell)
  for (const x of [-5.5, 5.5]) {
    circle(ctx, x, -7, 4, '#243044')
    circle(ctx, x, -7, 2.75, glow)
    rect(ctx, x - .7, -8.6, 1.45, 3.3, '#2c5264')
    rect(ctx, x - 1.75, -8.9, 1.45, 1.5, '#fff9d9')
  }
  diamond(ctx, 0, -5, 2.2, 3.6, brass, '#3d3544')
  diamond(ctx, 0, -13, 1.5, 2.2, glow)
}

function enemy(ctx: Context, target: Target, tick: number, reduced: boolean, playerX:number, getFlight:(id:FlightId)=>Artwork|undefined) {
  const { data } = target
  const x = Math.round(target.x)
  const y = Math.round(target.y)
  const r = data.radius
  const color = target.flash > tick ? '#fff6e0' : foePalette[data.id] ?? gold
  if(data.id==='score-stand'){
    const paper=target.flash>tick?'#fff7da':'#e4cf9f'
    line(ctx,x-9,y-12,x-9,y-23,'#9b845f',1.6)
    line(ctx,x+9,y-12,x+9,y-23,'#9b845f',1.6)
    rect(ctx,x-18,y-13,36,3,'#8e714e')
    path(ctx,[x-15,y-11,x-2,y-9,x-2,y+12,x-16,y+9],paper,'#946f57')
    path(ctx,[x-1,y-9,x+15,y-11,x+14,y+9,x-1,y+12],paper,'#946f57')
    for(let i=0;i<Math.ceil(target.hp/data.hp*5);i++){
      const sx=x-12+5.1*i,sy=y-3+(i%2)*3
      rect(ctx,sx,sy,3,2,'#87635a');rect(ctx,sx+2,sy-4,1,5,'#87635a')
    }
    return
  }
  if (data.behavior === 'dummy') {
    line(ctx, x, y - r - 16, x, y - r, color)
    path(ctx, [x - 3, y - r, x + 4, y - r, x + r, y + r - 3, x + r - 3, y + r, x - r + 3, y + r, x - r, y + r - 3], '#724d43', color)
    rect(ctx, x - 2, y - 3, 4, r + 3, color)
    return
  }
  const boss = data.behavior === 'boss'
  const core = target.telegraph ? attackArt[target.telegraph.kind].fill : boss && target.phase > 1 ? '#eaa8f4' : gold
  ctx.save()
  ctx.translate(x, y)
  const scale = r / (boss ? 15 : 13)
  ctx.scale(scale, scale)
  const move = target.move
  const exposed = tick < (target.exposedUntil ?? 0)
  if (exposed) { ctx.rotate(.13); ctx.translate(0,2) }
  const lead = move ? clamp((tick-move.start) / (move.release-move.start), 0, 1) : 0
  const flight = hasFlight(data.id) ? data.id : undefined
  const sheet = flight && getFlight(flight)
  if (flight && sheet) paintFlight(ctx,sheet.image,flight,target,tick,playerX,reduced)
  const custom = !!sheet || paintMigrationFoe(ctx,data.id,{ motion: reduced ? 0 : Math.round(Math.sin(tick/9)*2),
    warning: move && tick < move.release ? lead : 0, recovery: !!move && tick >= move.end, flash: target.flash > tick })
  if (!custom && boss) {
    const warning = target.telegraph
    const charge = warning && tick < warning.endsAt
      ? clamp((tick - warning.startedAt + 1) / (warning.endsAt - warning.startedAt), 0, 1) : 0
    const recovering = charge === 0 && foeRecovering(target, tick)
    const motion = reduced ? 0 : charge > 0 ? Math.ceil(charge * 4) : recovering ? -3 : Math.round(Math.sin(tick / 13) * 2)
    const pose = { core, phase: target.phase, charge, motion, flash: target.flash > tick, recovering }
    if (data.id === 'tide-owl') tideOwl(ctx, pose)
    else if (data.id === 'chorus') kilnChorus(ctx, pose)
    else bellKeeper(ctx, pose)
  }
  else if (!custom && (data.behavior === 'skimmer' || data.behavior === 'weave')) wingedFoe(ctx, target, color, core, tick, reduced)
  else if (!custom) stationaryFoe(ctx, target, color, core, tick, reduced)
  ctx.restore()
  if(exposed){
    const lift=reduced?0:Math.sin(tick*.14)*1.8
    sparkle(ctx,x-r*.68,y-r-4+lift,3.2,'#fff3ab')
    sparkle(ctx,x+r*.46,y-r-9-lift,2.5,'#ebd495')
  }
  if (boss) return
  if (data.hp > 1) {
    rect(ctx, x - r, y + r + 5, r * 2, 3, navy)
    rect(ctx, x - r, y + r + 5, r * 2 * target.hp / data.hp, 2, color)
  }
}

function projectile(ctx: Context, bullet: Bullet, reducedMotion: boolean, tick: number) {
  const x = Math.round(bullet.x)
  const y = Math.round(bullet.y)
  const r = bullet.radius
  if (bullet.phantom) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(Math.atan2(bullet.vy,bullet.vx))
    path(ctx,[-12,3,-2,-3,9,-2,4,2,-3,4], '#6bd3c9')
    path(ctx,[-9,2,0,-2,9,-2,1,1], '#fff7d7')
    ctx.restore()
    return
  }
  if (bullet.hostile) {
    const { style } = bullet
    const art = attackArt[style ?? 'fan']
    const fill = style === 'rails' ? bullet.color : art.fill
    const edge = fill === railReplyColor ? '#143a4b' : art.edge
    if (style === 'ring') {
      circle(ctx, x, y, r + 2, edge)
      ring(ctx, x, y, r - .2, fill, 2)
    } else if (style === 'cross') {
      diamond(ctx, x, y, r + 2, r + 2, edge)
      sparkle(ctx, x, y, r + 1.3, fill)
    } else if (style === 'fan') {
      circle(ctx, x, y, r + 1.5, edge)
      diamond(ctx, x, y, r, r + .7, fill)
    } else if (style === 'rails' || style === 'sweep') {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(Math.atan2(bullet.vy, bullet.vx))
      if (style === 'rails') {
        path(ctx, [-12, 0, -4, -4, 3, -5, 7, 0, 3, 5, -4, 4], edge)
        path(ctx, [-9, 0, -2, -2.8, 3, -3.2, 6, 0, 3, 3.2, -2, 2.8], fill)
      } else {
        path(ctx, [-8, 0, -4, -5, 7, 0, -4, 5], edge)
        path(ctx, [-4, 0, -3, -3.3, 5, 0, -3, 3.3], fill)
      }
      ctx.restore()
    } else {
      const len = style === 'burst' ? 9 : style === 'arc' ? 6 : 7
      const heading = Math.atan2(bullet.vy, bullet.vx)
      if (!reducedMotion) line(ctx, x - bullet.vx * .042, y - bullet.vy * .042, x, y, fill + '85', 2)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(heading)
      path(ctx, [-len, 0, -2, -r, 3, -r, 6.5, 0, 3, r, -2, r], edge)
      path(ctx, [-len + 2, 0, 0, -r + 1, 5, 0, 0, r - 1], fill)
      ctx.restore()
    }
    rect(ctx, x - 1.3, y - 1.3, 2.6, 2.6, '#fff3d7')
    return
  }
  const color = bullet.payload?.critical ? gold : bullet.color
  if (bullet.trace || bullet.needle) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(Math.atan2(bullet.vy,bullet.vx))
    if (bullet.trace) {
      path(ctx,[-10,-1.5,-4,-5,2,-4,5,0,0,2,-6,2],bullet.color+'ce')
      line(ctx,-7,1,4,-1,'#f8e7ed',1.3)
    } else {
      line(ctx,-7,0,5,0,bullet.color,2.4)
      diamond(ctx,4,0,2.8,1.7,'#fff1d4')
      line(ctx,-8,-2,-5,0,bullet.color,1.3)
    }
    ctx.restore()
    return
  }
  if (bullet.nestReady !== undefined) {
    const ready = tick >= bullet.nestReady
    path(ctx, [x-8,y, x-5,y+5, x+4,y+5, x+9,y-1, x+2,y+2, x-2,y+2], '#74634d',color)
    diamond(ctx, x, y-1, ready ? 4 : 2.4, ready ? 6 : 4, color)
    if (ready && (reducedMotion || tick%40 < 20)) rect(ctx, x, y-5, 2, 2, '#fff4db')
    return
  }
  if (bullet.orbit) {
    ring(ctx, x, y, 6.5, color + '96', 1.6)
    sparkle(ctx, x, y, 5, '#fff7df')
    return
  }
  const luminous = bullet.charged || bullet.payload?.critical
  const form = bullet.payload?.form
  const length = Math.min(reducedMotion ? 8 : luminous ? 35 : 21, Math.hypot(bullet.vx, bullet.vy) * (luminous ? .042 : .029))
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.atan2(bullet.vy, bullet.vx))
  if (luminous && !reducedMotion) path(ctx, [-length, 0, 0, -6, 6, 0, 0, 6], color + '44')
  if (form === 'pipe') {
    line(ctx, -length, 0, 3, 0, color, luminous ? 3.4 : 2.4)
    line(ctx, -length * .54, 0, 3, 0, '#fff8db', 1.2)
  } else if (form === 'chime') {
    line(ctx, -length, 0, 0, 0, color + 'bc', 1.4)
    diamond(ctx, 0, 0, 5.5, 4.5, color)
    diamond(ctx, 0, 0, 2.4, 2, '#fff7e4')
  } else {
    const width = luminous ? 3.5 : 2
    path(ctx, [-length, 0, -4, -width, 4, 0, -4, width], color)
    line(ctx, -4, 0, 3, 0, '#fff7e4', 1.2)
  }
  ctx.restore()
}

function elementGlyph(ctx: Context, element: Element, x: number, y: number, size: number) {
  const { color } = elementArt[element]
  if (element === 'fire') {
    path(ctx, [x, y - size * 1.2, x + size * .72, y - size * .26, x + size * .89, y + size * .48,
      x, y + size, x - size * .85, y + size * .53, x - size * .45, y - size * .23], color, '#503142')
    diamond(ctx, x, y + size * .33, size * .32, size * .52, '#ffe1a5')
  } else if (element === 'ice') {
    for (let axis = 0; axis < 3; axis++) {
      const dx = Math.cos(axis * Math.PI / 3) * size
      const dy = Math.sin(axis * Math.PI / 3) * size
      line(ctx, x - dx, y - dy, x + dx, y + dy, color, 1.7)
    }
    diamond(ctx, x, y, size * .32, size * .42, '#f5ffff')
  } else if (element === 'thunder') {
    path(ctx, [x + size * .4, y - size, x - size * .8, y + size * .18, x - size * .05, y + size * .18,
      x - size * .31, y + size, x + size * .93, y - size * .19, x + size * .20, y - size * .19], color, '#564667')
  } else {
    circle(ctx, x - size * .21, y + size * .20, size * .66, '#4d6457')
    ring(ctx, x - size * .21, y + size * .20, size * .66, color, 1.3)
    circle(ctx, x + size * .58, y - size * .47, size * .30, color)
  }
}

function elementImpact(ctx: Context, effect: Effect, t: number, reduced: boolean) {
  const { x, y, end, radius, element, color = gold } = effect
  if (end) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    const dx = end.x - x, dy = end.y - y
    if (!reduced) for (let i = 1; i < 6; i++) {
      const along = i / 6
      const bend = (i % 2 ? -.07 : .07) * Math.sin(along * Math.PI)
      ctx.lineTo(x + dx * along - dy * bend, y + dy * along + dx * bend)
    }
    ctx.lineTo(end.x, end.y)
    ctx.strokeStyle = '#37304f'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.strokeStyle = color
    ctx.lineWidth = 2.6
    ctx.stroke()
    ctx.strokeStyle = '#ffe9fd'
    ctx.lineWidth = 1
    ctx.stroke()
    sparkle(ctx, end.x, end.y, 7 - t * 3, color)
    return
  }
  const wave = 1 - (1 - t) ** 2
  const extent = radius ? 10 + (radius - 10) * wave : 7 + t * 17
  if (radius) ring(ctx, x, y, extent, color, 1.75)
  if (!element) {
    if (!reduced) for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + .2
      line(ctx, x + Math.cos(angle) * extent * .73, y + Math.sin(angle) * extent * .73,
        x + Math.cos(angle) * extent, y + Math.sin(angle) * extent, color)
    }
    return
  }
  if (!radius) elementGlyph(ctx, element, x, y - 7, 5.8 * (1 - .4 * t))
  if (reduced) return
  const count = radius ? 6 : 4
  for (let i = 0; i < count; i++) {
    const angle = effect.tick * .14 + i * Math.PI * 2 / count + t * .26
    const stretch = element === 'fire' || element === 'poison' ? t * 10 : 0
    elementGlyph(ctx, element, x + Math.cos(angle) * extent, y + Math.sin(angle) * extent - stretch, 4.1 - t * 1.6)
  }
}

function hitEffects(ctx: Context, effects: Effect[], now: number, reduced: boolean) {
  for (const effect of effects) {
    const t = clamp((now - effect.began) / effect.duration, 0, 1)
    const { x, y, direction = 0, kind, charged, critical } = effect
    const color = effect.color ?? gold
    if (kind === 'dry' || kind === 'windup' || effect.form === 'spin') continue
    const completeness = 1 - t
    ctx.globalAlpha = completeness * (reduced ? .65 : 1)
    if (kind === 'fire' || kind === 'ricochet') {
      const r = charged ? 17 : 10
      const dx = Math.cos(direction)
      const dy = Math.sin(direction)
      const px = x + dx * 12
      const py = y + dy * 12
      const length = r + r * t
      if (effect.form === 'chime') {
        ring(ctx, x, y, 12 + t * 26, color, 2)
        if (!reduced) ring(ctx, x, y, 9 + t * 17, color + '70')
        sparkle(ctx, px, py, 7 * completeness, '#fff3d5')
      } else if (effect.form === 'pipe') {
        line(ctx, px, py, px + dx * length, py + dy * length, color, charged ? 4 : 2)
        line(ctx, px, py, px + dx * length * .72, py + dy * length * .72, '#fff3d5', 1.2)
        if (charged) ring(ctx, px, py, 5 + t * 15, color)
      } else {
        path(ctx, [px - dy * r * .28, py + dx * r * .28, px + dx * length, py + dy * length,
          px + dy * r * .28, py - dx * r * .28, px + dx * 3, py + dy * 3], color)
        if (charged) {
          ring(ctx, px, py, 5 + t * 17, color)
          if (!reduced) for (const sign of [-1, 1]) diamond(ctx, px + dx * length * .48 + sign * dy * r * .73,
            py + dy * length * .48 - sign * dx * r * .73, 2, 3, color)
        }
      }
    } else if (kind === 'launch' || kind === 'land') {
      if (!reduced) {
        for (let i = -1; i <= 1; i++) {
          const angle = direction + Math.PI + i * .43
          const distance = 12 + t * (i === 0 ? 30 : 19)
          const px = x + Math.cos(angle) * distance
          const py = y + Math.sin(angle) * distance
          feather(ctx, px, py, Math.max(2, 5 - t * 3), mint)
        }
      }
    } else if (kind === 'stomp') {
      const r = 5 + t * 27
      line(ctx, x - r, y - t * 7, x + r, y - t * 7, color, 2)
      if (!reduced) {
        for (const offset of [-1, 0, 1]) {
          diamond(ctx, x + offset * r, y - 5 - t * (16 - Math.abs(offset) * 7), 2, 3, color)
        }
      }
    } else if (kind === 'element') {
      elementImpact(ctx, effect, t, reduced)
    } else {
      const r = effect.radius ? 10 + t * (effect.radius - 10) :
        kind === 'clear' || kind === 'phase' ? 11 + t * 34 : 6 + t * 18
      if (kind !== 'death' || effect.hostile) ring(ctx, x, y, r, color, effect.radius ? 2 : 1)
      if (effect.radius && !reduced) ring(ctx, x, y, r * .75, color + '70')
      if (!reduced && (kind === 'hit' || kind === 'death' || kind === 'phase')) {
        for (let i = 0; i < 4; i++) {
          const angle = i * Math.PI / 2 + .4
          diamond(ctx, x + Math.cos(angle) * r, y + Math.sin(angle) * r, 2, 2, color)
        }
      }
    }
    if (effect.amount) {
      const value = String(Number(effect.amount.toFixed(2)))
      const yText = y - 24 - (reduced ? 0 : t * 24)
      const size = (critical ? 16 : effect.amount >= 4 ? 15 : 13) / COMBAT_ZOOM
      ctx.globalAlpha = Math.min(1, completeness * 2.8)
      ctx.font = 'bold ' + size + 'px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.strokeStyle = '#181523'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 3.7
      ctx.strokeText(value, x, yText)
      text(ctx, value, x, yText, size, color, 'center', true)
      if (critical) sparkle(ctx, x + ctx.measureText(value).width / 2 + 7, yText - 3, 4, gold)
    }
  }
  ctx.globalAlpha = 1
}

function heart(ctx: Context, x: number, y: number, full: boolean) {
  path(ctx, [x - 6, y - 3, x - 4, y - 5, x - 2, y - 5, x, y - 3, x + 2, y - 5, x + 4, y - 5, x + 6, y - 3, x + 6, y, x, y + 5, x - 6, y], full ? '#f591a5' : '#435068')
  if (full) rect(ctx, x - 4, y - 3, 2, 1, '#ffe0cb')
}

function lifeGem(ctx: Context, x: number, y: number, full: boolean) {
  path(ctx, [x, y + 6, x - 6.2, y + .2, x - 6.1, y - 3, x - 4, y - 5.5, x - 1.7, y - 5.5,
    x, y - 3.5, x + 1.7, y - 5.5, x + 4, y - 5.5, x + 6.1, y - 3, x + 6.2, y + .2],
  full ? '#bd627d' : '#223249', full ? '#3b283c' : '#73879a78')
  if (full) {
    path(ctx, [x, y + 4, x - 5.1, y - .4, x - 4.6, y - 3.2, x - 2.8, y - 4.7, x, y - 2.6,
      x + 2.8, y - 4.7, x + 5, y - 2.9, x + 4.7, y - .4], '#f7a9ba')
    line(ctx, x - 4.3, y - 2.7, x - 2.6, y - 3.5, '#ffe2d8')
  }
}

function combatHeader(ctx: Context, game: Game, battle: Battle, view: Rect) {
  const { safe } = game.hud
  const left = safe.x + (game.settings.leftHanded ? 66 : 18)
  const y = safe.y + 25
  const shade = ctx.createLinearGradient(0, view.y, 0, y + 48)
  shade.addColorStop(0, '#09121daf')
  shade.addColorStop(.54, '#09121d65')
  shade.addColorStop(1, '#09121d00')
  ctx.fillStyle = shade
  ctx.fillRect(view.x, view.y, view.w, y + 48 - view.y)
  for (let i = 0; i < battle.maxHp; i++) lifeGem(ctx, left + i * 15, y, battle.player.hp > i)
  const energy = game.energy
  if (energy === undefined) return
  const x = left + battle.maxHp * 15 + 10
  line(ctx, x - 13, y - 6, x - 13, y + 6, '#adbbc449')
  circle(ctx, x, y, 6.3, '#735234')
  ring(ctx, x, y, 5.9, '#d3a765')
  circle(ctx, x + .2, y + .2, 4.3, '#c49552')
  feather(ctx, x - 2.7, y + 3.2, 5.5, '#fff0b9')
  text(ctx, String(game.purse), x + 11, y + .5, 13, '#f6db9f', 'left', true)
  const tone = energy < game.portalCost ? threat : mint
  const ex = x + 49
  line(ctx, ex - 13, y - 6, ex - 13, y + 6, '#adbbc449')
  diamond(ctx, ex, y, 5, 7, '#243f48', tone)
  path(ctx, [ex, y - 5.4, ex + 3.4, y - .3, ex, y + 5, ex - .5, y], tone)
  line(ctx, ex - 2.4, y - .1, ex, y - 4.2, '#e1fff0')
  text(ctx, `${energy}/${travel.maxEnergy}`, ex + 11, y - 1.3, 12, tone, 'left', true)
  rect(ctx, ex + 11, y + 7, 49, 1, '#b6c9ce4d')
  rect(ctx, ex + 11, y + 7, 49 * energy / travel.maxEnergy, 1, tone + 'bb')
  const gain = game.resourceGain
  if (gain && battle.tick - gain.tick < 44) {
    const progress = (battle.tick - gain.tick) / 44
    const offset = game.settings.reducedMotion ? 0 : progress * 4
    ctx.globalAlpha = 1 - progress ** 2
    if (gain.coins) text(ctx, '+' + gain.coins, x + 11, y + 12 - offset, 10, gold)
    if (gain.energy) text(ctx, '+' + gain.energy, ex + 11, y + 16 + offset, 10, mint)
    ctx.globalAlpha = 1
  }
}

function arrowStock(ctx: Context, battle: Battle, x: number, bottom: number) {
  for (let i = 0; i < battle.maxAmmo; i++) {
    const y = bottom - i * 12
    ctx.beginPath()
    ctx.moveTo(x, y - 1)
    ctx.lineTo(x + 3, y - 4)
    ctx.quadraticCurveTo(x + 2, y - 8, x + 7, y - 10)
    ctx.lineTo(x + 6, y - 7)
    ctx.quadraticCurveTo(x + 8, y - 10.5, x + 12, y - 10.5)
    ctx.quadraticCurveTo(x + 11.5, y - 7, x + 8, y - 5.5)
    ctx.lineTo(x + 10, y - 5.5)
    ctx.quadraticCurveTo(x + 7, y - 2, x + 4, y - 3)
    ctx.lineTo(x + 1, y)
    ctx.closePath()
    const opportunity = i === battle.maxAmmo-1 && battle.bellFollowReady
    ctx.fillStyle = opportunity ? '#ffe395' : i < battle.ammo ? '#b9f3dc' : '#8395a066'
    ctx.fill()
    if (opportunity) {
      ring(ctx,x+6,y-5,9,'#ffe5a1',1.2)
      sparkle(ctx,x+13,y-12,2.4,'#fff4cb')
    }
  }
}

function combatBossBar(ctx: Context, target: Target, name: string, center: number, top: number, practicing: boolean, tick:number) {
  const { hp, data } = target
  const left = center - 86, y = top + 45, w = 172
  plate(ctx, left - 9, y, w + 18, 31, '#1b2032ea', '#bca1a976', 5)
  text(ctx, data.id === 'tide-owl' ? '听潮鸮' : name, left + 2, y + 9, 11, '#fcdfd8', 'left', true)
  const exposed=tick<(target.exposedUntil??0)
  if(exposed)text(ctx,'破绽',left+w-35,y+9,9,'#ffe497','right',true)
  for (let i = 0; i < data.phases.length; i++) {
    diamond(ctx, left + w - (data.phases.length - 1 - i) * 9 - 3, y + 9, 2.5, 3.5,
      i === target.phase - 1 ? '#ffe2af' : '#433a52', '#bd8799')
  }
  rect(ctx, left, y + 19, w, 5, '#594254')
  const remaining = w * hp / data.hp
  rect(ctx, left, y + 19, remaining, 5, exposed?'#dfba77':'#ce759b')
  rect(ctx, left, y + 19, remaining, 1, '#ffe0c9')
  for (let i = 1; i < data.phases.length; i++) {
    const x = left + w * data.phases[i].atHp / data.hp
    rect(ctx, x, y + 18, 1.4, 7, '#2d2339')
  }
  const attack = target.telegraph?.kind
  const warning=target.move && tick<target.move.release && tick<target.move.end ? target.move : undefined
  if(warning){
    const [label]=moveHints[warning.kind],color=moveColors[warning.kind]
    plate(ctx,center-39,y+30,78,19,'#202139e8',color+'67',4)
    text(ctx,label,center,y+40,11,color,'center')
    if(practicing){
      plate(ctx,center-109,y+51,218,20,'#162132dd','#7893a065',4)
      text(ctx,rehearsalHint(warning),center,y+61,11,ink,'center',false,207)
    }
  } else if (attack === 'sweep' || attack === 'rails') {
    const color = attackArt[attack].fill
    plate(ctx, center - 43, y + 30, 86, 19, '#202139e8', color + '67', 4)
    const move = attack === 'sweep' ? '钟鸣逆扫' : data.id === 'tide-owl' ? '镜潮涌流' : '炉轨流星'
    text(ctx, move, center, y + 40, 11, color, 'center')
    if (practicing) {
      const tip = attack === 'sweep' ? '先离开扇面，等回扫再切入' : data.id === 'tide-owl' ?
        '先避开金线，再找青线之间的空隙' : '留在亮线之间，等两轮过去'
      plate(ctx, center - 82, y + 51, 164, 20, '#162132dd', '#7893a065', 4)
      text(ctx, tip, center, y + 61, 11, ink, 'center')
    }
  }
}

function battleFooter(ctx: Context, game: Game, battle: Battle) {
  if (!game.inBattle) return
  const { center, confirm } = game.hud
  if (game.isGearTrial && battle.room.id === 'recital-bell') {
    const tip = battle.bellFollowReady ? '追加已就绪 · 点按追敌，或反向短划出斩' :
      battle.bellEye ? '斩击将扫到风眼时亮金，松手出斩' :
      battle.isAiming ? '蓄到一级可回旋，蓄满出现风眼' : '点按射幻刃 · 按住蓄力，松手回旋'
    text(ctx,tip,center,confirm.y+22,12,'#eff4dc','center',true)
    return
  }
  if (game.isGearTrial && battle.tick < 185) {
    plate(ctx, center - 77, confirm.y + 7, 154, 21, '#132331c7', '#a9c8b57a', 4)
    text(ctx, '暂停可' + game.trialReturnLabel, center, confirm.y + 18, 11, mint, 'center')
    return
  }
  if (game.world) {
    const { x, y, w, h } = confirm
    const shade = ctx.createLinearGradient(0, y, 0, y + h)
    shade.addColorStop(0, '#1323317f')
    shade.addColorStop(1, '#081422bf')
    ctx.fillStyle = shade
    ctx.fillRect(x, y, w, h)
    rect(ctx, x, y, w, 1, '#b7cec69d')
    rect(ctx, x, y + 1, w, 1, '#0b1525b9')
    const notice = game.fieldNotice
    if (notice) {
      text(ctx,notice,center,y+46,11,'#e2dfc4','center',false,game.hud.safe.w-24)
    }
    return
  }
  if (battle.room.kind === 'training') {
    const tips = {
      move: ['向下短划，松手起飞', '任意方向短划，会向反方向弹起。'],
      tap: ['点按击中风铃', '地面点按起跳，空中点按自动射击。'],
      charge: ['用回旋斩击中第二只风铃', '飞近风铃，长按到一级后松手。'],
      stomp: ['从上方踩中风铃', '先飞到风铃上方，再松手沿箭头回落。'],
      done: ['练习完成', ''],
    }[battle.tutorial]
    text(ctx, tips[0], center, confirm.y + 8, 15, ink, 'center', true)
    text(ctx, tips[1], center, confirm.y + 29, 11, ink, 'center')
    if (battle.tutorial === 'charge') text(ctx, '向后拉，松手沿反向箭头回旋。', center, confirm.y + 45, 11, mint, 'center')
  }
}

function debugBodies(ctx: Context, battle: Battle) {
  ctx.strokeStyle = '#76ffd280'
  ctx.lineWidth = 1
  for (const solid of battle.walls) ctx.strokeRect(solid.x, solid.y, solid.w, solid.h)
  for (const target of battle.targets) if (target.hp) ring(ctx, target.x, target.y, target.data.radius, '#76ffd2')
  for (const bullet of battle.bullets) ring(ctx, bullet.x, bullet.y, bullet.radius, '#76ffd2')
  const { player, playerPose } = battle
  const facing = Math.cos(playerPose.facing) < 0 ? -1 : 1
  for (const [x, y, radius] of hurtDiscs[selectCel(playerPose)]) {
    ring(ctx, player.x + x * facing * combatSpriteScale, player.y + y * combatSpriteScale, radius * combatSpriteScale, '#76ffd2')
  }
}

function project(point: Point, camera: Point, view: Rect): Point {
  return { x: view.x + (point.x - camera.x) * COMBAT_ZOOM, y: view.y + (point.y - camera.y) * COMBAT_ZOOM }
}

function enemyDirection(ctx: Context, battle: Battle, camera: Point, view: Rect, safe: Rect) {
  const active:readonly Point[] = battle.incomingFlock?.perches ?? battle.targets.filter(target => target.hp > 0)
  if (active.some(target => inside(project(target, camera, view), view))) return
  const center = battle.bodyCenter
  const target = active.reduce<Point | undefined>((nearest, next) =>
    !nearest || distance(next, center) < distance(nearest, center) ? next : nearest, undefined)
  if (!target) return
  const spot = project(target, camera, view)
  const x = clamp(spot.x, safe.x + 17, safe.x + safe.w - 17)
  const y = clamp(spot.y, safe.y + 61, safe.y + safe.h - 66)
  const angle = Math.atan2(spot.y - y, spot.x - x)
  const dx = Math.cos(angle), dy = Math.sin(angle)
  ring(ctx, x, y, 10, '#422e43')
  path(ctx, [x + dx * 7, y + dy * 7, x - dx * 5 - dy * 4, y - dy * 5 + dx * 4,
    x - dx * 5 + dy * 4, y - dy * 5 - dx * 4], battle.incomingFlock ? lightTitle : threat)
}

const aimDial = { radius: 31, extendAfterDrag: 17, white: '#fffdf7', charged: '#ffac42' }

function chargeDial(ctx: Context, battle: Battle, center: Point) {
  const { chargeLevel, maxCharge } = battle
  const { radius, white, charged } = aimDial
  const full = chargeLevel === maxCharge
  ring(ctx, center.x, center.y, radius, full ? charged : white, .9)
  const mark = (tier: number, color: string) => {
    const angle = -Math.PI / 2 + 2 * Math.PI * tier / maxCharge
    const dx = Math.cos(angle), dy = Math.sin(angle)
    line(ctx, center.x + (radius - 4) * dx, center.y + (radius - 4) * dy,
      center.x + (radius + 4) * dx, center.y + (radius + 4) * dy, color, 3)
  }
  if (!full) mark(chargeLevel + battle.nextChargeProgress, white)
  // Draw reached nodes last so the crossing itself reads as a level-up.
  for (let tier = 1; tier <= maxCharge; tier++) mark(tier, tier <= chargeLevel ? charged : white)
}

function combat(ctx: Context, game: Game, battle: Battle, camera: Point, view: Rect,
    effects: Effect[], now: number, hollow: boolean, art: RoomArtwork, playerPainter: BirdPainter, getFlight:(id:FlightId|NestArtId)=>Artwork|undefined) {
  const { player, bodyCenter } = battle
  const reduced = game.settings.reducedMotion
  const bounds = battle.bounds
  const { safe, center, confirm } = game.hud
  const visible = { ...camera, w: view.w / COMBAT_ZOOM, h: view.h / COMBAT_ZOOM }
  const nearView = pad(visible, 64)
  ctx.save()
  ctx.translate(view.x, view.y)
  ctx.scale(COMBAT_ZOOM, COMBAT_ZOOM)
  ctx.translate(-camera.x, -camera.y)
  roomLayers(ctx, battle, visible, hollow, reduced, art)
  if (battle.device) paintDevice(ctx, battle.device, battle.tick, reduced)
  if(battle.northboundLetter && !battle.result)paintNorthboundLetter(ctx,battle.northboundLetter,bodyCenter,
    visible,battle.tick,reduced,getFlight('nest-starling')?.image)
  const world = game.world
  if (world) {
    for (const prop of world.props) if (inside(prop, nearView)) roomProp(ctx, prop, game, now,art.sparrow)
    if(world.score && battle.result==='clear')echoBells(ctx,world.score,battle,reduced)
    if(world.nest)paintNest(ctx,world.nest,world.state.nest,bodyCenter,battle.tick,reduced,nearView,
      getFlight(`nest-${world.nest.species.bird}`)?.image)
    for (const drop of world.state.drops) if (inside(drop, nearView)) lootArt(ctx, drop, now, reduced)
    const nearest = game.inBattle ? game.nearestProp : undefined
    if (nearest) {
      const tone = nearest.kind === 'portal' ? portalLight(game) : mint
      for (let part = 1; part < 9; part += 2) {
        const from = part / 9, to = (part + 1) / 9
        line(ctx, bodyCenter.x + (nearest.x - bodyCenter.x) * from, bodyCenter.y + (nearest.y - bodyCenter.y) * from,
          bodyCenter.x + (nearest.x - bodyCenter.x) * to, bodyCenter.y + (nearest.y - bodyCenter.y) * to, tone + '8c')
      }
    }
  } else if (battle.room.id === 'gate') chest(ctx, 176, 676, battle.result === 'clear')
  if(battle.incomingFlock){
    const progress=1-(battle.incomingFlock.at-battle.tick)/84, color=battle.room.card?.color??lightTitle
    ctx.save()
    for(const p of battle.incomingFlock.perches){
      if(!inside(p,nearView))continue
      ctx.globalAlpha=.53+progress*.41
      const span=reduced?12:7+11*progress
      for(const side of [-1,1]){
        line(ctx,p.x,p.y+1,p.x+side*7,p.y-6,color,2.3)
        line(ctx,p.x+side*7,p.y-6,p.x+side*span,p.y-8,color,2)
      }
      line(ctx,p.x-6,p.y+7,p.x+6,p.y+7,color,1.5)
    }
    ctx.restore()
  }
  for (const target of battle.targets) {
    if (!target.hp) continue
    if (battle.room.kind === 'training' && battle.tutorial === 'stomp') {
      const { x, y } = target
      const top = y - 83
      const aligned = Math.abs(player.x - x) < target.data.radius
      const color = aligned ? '#f5dfa3' : '#b5ded3bb'
      ring(ctx, x, top, 10, color, 1.6)
      for (let i = 0; i < 4; i++) line(ctx, x, top + 16 + i * 10, x, top + 21 + i * 10, color, 1.6)
      line(ctx, x - 6, y - 37, x, y - 31, color, 1.6)
      line(ctx, x, y - 31, x + 6, y - 37, color, 1.6)
    }
    // A foe outside the camera can still warn of a shot that crosses the visible room.
    telegraph(ctx, battle, target)
    if (target.move) paintManeuver(ctx, target.move, battle.tick, battle.walls, battle.bounds)
    if (target.call) paintFieldCall(ctx,target.call,battle.tick)
    if (!inside(target, nearView)) continue
    enemy(ctx, target, battle.tick, reduced, player.x, getFlight)
    if ((target.phantomUntil ?? 0) > battle.tick) {
      const x = target.x, y = target.y-target.data.radius-9
      path(ctx,[x-4,y+4,x-2,y-2,x+5,y-6,x+3,y,x,y+2], '#c5f4de','#447c80')
      line(ctx,x-3,y+4,x+3,y-3,'#fff7c5',1)
    }
    if (target.elements) {
      let index = 0
      for (const element of elements) {
        if ((target.elements[element] ?? 0) > battle.tick) {
          elementGlyph(ctx, element, target.x - 11 + index++ * 7.4, target.y - target.data.radius - 8, 2.9)
        }
      }
    }
  }
  const dash = battle.bellDestination
  if (battle.bellEye) {
    const {x,y} = battle.bellEye
    const primed = dash?.throughEye || battle.bellSlash?.throughEye
    const heading = reduced ? -.5 : battle.tick * .055
    for (const side of [0,Math.PI]) {
      const a = heading+side
      ctx.beginPath()
      ctx.arc(x,y,returnBell.eyeRadius,a,a+2.4)
      ctx.lineWidth=battle.bellSlash ? 3 : 2
      ctx.strokeStyle=primed ? '#fff2b8' : '#a6f3d9'
      ctx.stroke()
      sparkle(ctx,x+Math.cos(a)*returnBell.eyeRadius,y+Math.sin(a)*returnBell.eyeRadius,2.6,primed?'#fff4ce':'#dcfff1')
    }
    diamond(ctx,x,y,2.6,4,primed?'#fff2b8':'#c9f7e5')
  }
  if (battle.bellSweep) paintBellSweep(ctx,battle.bellSweep,battle.walls,bounds,reduced)
  for(const mark of battle.marks)if(inside(mark.bird,nearView))paintScoreSign(ctx,mark,battle.tick,reduced)
  for(const bell of battle.bells){
    if(!inside(bell,nearView))continue
    const {x,y,color}=bell,voice=bell.spec.voice
    ctx.save()
    ctx.globalAlpha=Math.min(1,(bell.expires-battle.tick)/18)
    line(ctx,x,y-7,x+1,y-12,'#ddc8a6',1.2)
    line(ctx,x+1,y-12,x+4,y-13,'#ddc8a6',1.2)
    if(voice==='crossing'){
      ctx.fillStyle='#638589';ctx.fillRect(x-4,y-4,8,9)
      ctx.fillStyle=color;ctx.fillRect(x-3,y-3,6,6);ctx.fillRect(x-2,y-7,4,3)
      line(ctx,x-1,y-1,x+1,y-2,'#fff1da',1.3)
    }else{
      ctx.fillStyle='#705554';ctx.fillRect(x-5,y,10,4)
      ctx.fillStyle=color;ctx.fillRect(x-4,y-2,8,5);ctx.fillRect(x-2,y-5,4,5);ctx.fillRect(x-6,y+3,12,2)
      if(voice==='peal'){ctx.fillStyle='#ff9b70';ctx.fillRect(x-3,y,6,2)}
      else line(ctx,x+2,y-1,x+1,y-3,'#fff0c9')
    }
    diamond(ctx,x,y+7,1.8,2.3,color)
    ctx.restore()
  }
  for (const slot of ['tap','charge'] as const) {
    const thread = battle.strings[slot]
    if (thread) {
      const ink = battle.stats[slot].color
      if (thread.start) {
        line(ctx,thread.start.x,thread.start.y,thread.end.x,thread.end.y,ink+'a5',1.65)
        diamond(ctx,thread.start.x,thread.start.y,2.7,3.8,ink)
      }
      diamond(ctx,thread.end.x,thread.end.y,3.6,5,ink)
      line(ctx,thread.end.x-1,thread.end.y,thread.end.x+1,thread.end.y-2,'#fff1d6',1)
    }
    const echo = battle.echoes[slot]
    if (!echo || !inside(echo,nearView)) continue
    const color = battle.stats[slot].color
    diamond(ctx,echo.x,echo.y,6,8,color + '70')
    line(ctx,echo.x+1,echo.y+1,echo.x+1,echo.y-7,color,1.6)
    line(ctx,echo.x+1,echo.y-7,echo.x+5,echo.y-5,color,1.6)
    circle(ctx,echo.x-1.5,echo.y+1.5,2.4,color)
  }
  for (const bullet of battle.bullets) if (!bullet.hostile && inside(bullet, nearView)) projectile(ctx, bullet, reduced, battle.tick)
  hitEffects(ctx, effects, now, reduced)
  const manualAim = battle.aimAngle
  const automatic = battle.isAiming && manualAim === undefined ? battle.automaticAim : undefined
  const face = manualAim ?? automatic?.angle ?? player.face
  if (battle.isAiming) {
    const origin = bodyCenter
    const level = battle.chargeLevel, stages = battle.maxCharge
    const recovery = battle.chargeRecovery
    const full = level === stages
    const aimColor = recovery > 0 ? '#b4b4c5' : full ? gold : level > 0 ? battle.stats.charge.color : mint
    const unitX = Math.cos(face)
    const unitY = Math.sin(face)
    const rim = aimDial.radius
    const base = rim + 18 + battle.charge * 25
    let tip = base
    if (manualAim !== undefined) {
      // Gesture lengths are screen units. Stop the guide just inside the visible playfield.
      const edgeX = unitX > 0 ? visible.x + visible.w : visible.x
      const edgeY = unitY > 0 ? visible.y + visible.h : visible.y
      const edge = Math.min(unitX ? (edgeX - origin.x) / unitX : Infinity, unitY ? (edgeY - origin.y) / unitY : Infinity)
      const drag = Math.max(0, battle.aimDragDistance - aimDial.extendAfterDrag)
      tip = Math.min(base + 1.8 * drag / COMBAT_ZOOM, edge - 6)
    }
    const prediction = battle.ricochetAim
    const reply=battle.wallAnswerAim
    if(reply){
      const {turn,tips}=reply
      tip=Math.min(tip,distance(origin,turn))
      for(const point of tips)line(ctx,turn.x,turn.y,point.x,point.y,aimColor+'a6',1.5)
    }
    if (prediction) tip = Math.min(tip, distance(prediction[0], prediction[1]))
    const tail = rim + .24 * Math.max(0, tip - base)
    if (prediction) {
      const [start, turn, end] = prediction
      const firstLeg = distance(start, turn)
      ctx.save()
      ctx.setLineDash?.([8, 6])
      if (firstLeg > tail) line(ctx, origin.x + tail * unitX, origin.y + tail * unitY, turn.x, turn.y, '#b5dcff95', 1.45)
      line(ctx, turn.x, turn.y, end.x, end.y, '#9cd3ffb8', 1.65)
      ctx.restore()
    }
    if (dash) {
      const length=distance(dash.from,dash.to)
      if (length > rim) {
        ctx.save()
        ctx.translate(dash.to.x,dash.to.y)
        ctx.rotate(face+Math.PI)
        line(ctx,rim-length,0,-5,0,dash.throughEye?'#ffdf958a':'#a8ead469',1.25)
        path(ctx,[-8,-4,0,0,-8,4,-5,0],dash.throughEye?'#ffe69b':'#d8f7df')
        ctx.restore()
      }
    } else if (manualAim !== undefined) {
      ctx.save()
      const behind = rim + 13
      ctx.translate(origin.x - unitX * behind, origin.y - unitY * behind)
      ctx.rotate(face + Math.PI)
      path(ctx, [-8, -6, -1, 0, -8, 6, -4, 6, 3, 0, -4, -6], '#a1dcce9e')
      path(ctx, [2, -5, 8, 0, 2, 5, 5, 5, 11, 0, 5, -5], '#d0efe1')
      ctx.restore()
    }
    if (battle.stats.charge.id && battle.stats.charge.mode !== 'guard') {
      const color = automatic?.target && !automatic.visible ? '#a7b3c59c' : aimColor
      if (tip > tail) {
        line(ctx, origin.x + tail * unitX, origin.y + tail * unitY, origin.x + tip * unitX, origin.y + tip * unitY, color, 1.5)
      }
      if (automatic?.target) {
        const { x, y, data } = automatic.target
        const reach = data.radius + 6
        ctx.beginPath()
        for (let corner = 0; corner < 4; corner++) {
          const heading = (corner + .25) * Math.PI / 2
          ctx.moveTo(x + Math.cos(heading) * reach, y + Math.sin(heading) * reach)
          ctx.arc(x, y, reach, heading, heading + .48)
        }
        ctx.lineWidth = 1.35
        ctx.strokeStyle = color
        ctx.stroke()
      }
    }
  }
  if (player.hp > 0) {
    if (player.invulnerable && !battle.stompProtected && !reduced && battle.tick % 11 < 4) ctx.globalAlpha = .67
    playerPainter(ctx, player.x, player.y, combatSpriteScale, battle.playerPose, reduced)
    ctx.globalAlpha = 1
    const slot = battle.isAiming ? 'charge' : 'tap'
    const accent = battle.stats[slot].accent
    const beat=battle.beatLight
    if(beat?.visible){
      const x=bodyCenter.x+(Math.cos(battle.playerPose.facing)<0?-16:16),y=bodyCenter.y+9
      const tip=x-3+6*beat.position
      line(ctx,x-4,y,x+4,y,'#c5c5ba91')
      line(ctx,tip,y,tip,y-4,beat.open?'#fff2be':beat.color)
      diamond(ctx,tip-1,y+1,beat.answered?3.1:1.9,beat.open?2.7:1.5,beat.open?'#ffedb2':beat.color)
    }
    if (accent && battle.accentCount[slot] === accent.every - 1) {
      sparkle(ctx, bodyCenter.x + (Math.cos(battle.playerPose.facing) < 0 ? -13 : 13), bodyCenter.y + 2, 3.5, battle.stats[slot].color)
    }
    if (battle.isAiming) chargeDial(ctx, battle, bodyCenter)
    if (battle.stompProtected) ring(ctx, bodyCenter.x, bodyCenter.y, 21, '#ffe39d9e')
    if (battle.shieldActive) ring(ctx, bodyCenter.x, bodyCenter.y, 29, '#99e8ee', 2.5)
    if (battle.parryActive) ring(ctx, bodyCenter.x, bodyCenter.y, 30, '#d5a4ff', 2.5)
  }
  for (const bullet of battle.bullets) if (bullet.hostile && inside(bullet, nearView)) projectile(ctx, bullet, reduced, battle.tick)
  if (game.debug) debugBodies(ctx, battle)
  ctx.restore()
  if (!game.inBattle) return
  combatHeader(ctx, game, battle, view)
  enemyDirection(ctx, battle, camera, view, safe)
  if (game.scene === 'field' && world) {
    const portal = world.props.find(prop => prop.kind === 'portal')
    if (portal) {
      const point = project(portal, camera, view)
      if (!inside(point, view)) {
        const x = clamp(point.x, safe.x + 24, safe.x + safe.w - 24)
        const y = clamp(point.y, safe.y + 59, safe.y + safe.h - 66)
        const tone = portalLight(game)
        diamond(ctx, x, y, 8, 9, '#254d55', tone)
        text(ctx, '门', x, y, 9, tone, 'center')
      }
    }
  }
  const boss = battle.targets.find(target => target.hp && target.data.behavior === 'boss')
  if (boss) combatBossBar(ctx, boss, battle.room.name, center, safe.y, game.isBossPractice || game.isGearTrial,battle.tick)
  const regionArrival = battle.room.id === 'gate' || battle.room.id === 'kiln' || chapters.some(chapter => chapter.sites[0].id === battle.room.id)
  const local = migrationRegion(battle.room.region)
  const stop=isRoadStop(battle.device)?battle.device:undefined
  const arrivalCue = battle.room.secondFlock ? '两队接唱。见到羽影，第二队就要到了。' : world?.nest ? '雏鸟在等你。蓄一声，带它回风门。' : stop ? roadHints[stop.kind] : regionArrival && local && battle.device ? arrivalCues[local] : undefined
  const arrivalDuration = arrivalCue ? 207 : 105
  const card = battle.room.card
  if ((regionArrival || card || stop) && game.scene === 'battle' && battle.tick < arrivalDuration) {
    const y = safe.y + 68
    const tidal = battle.room.region === 'tidal'
    const title = local ? habitats[local].title : tidal ? '潮镜' : hollow ? '星窑' : '风谷'
    ctx.globalAlpha = clamp((arrivalDuration - battle.tick) / 25, 0, 1)
    plate(ctx, center - 64, y - 17, 128, 34, '#1c2436ed', '#ac94a880', 5)
    sparkle(ctx, center - 49, y, 4, card?.color ?? (tidal ? '#80dcca' : hollow ? '#edbba1' : mint))
    text(ctx, (!regionArrival && card?.title) || title + ' · ' + battle.room.name, center + 7, y, 12, '#f9dfcc', 'center', true, 95)
    if (arrivalCue) {
      plate(ctx, center - 118, y + 20, 236, 21, '#162632de', '#92b6ac72', 4)
      text(ctx, arrivalCue, center, y + 31, 11, '#ebe8d5', 'center', false, 226)
    }
    ctx.globalAlpha = 1
  }
  if (game.isGearTrial && !boss && battle.tick < 155) {
    plate(ctx, center - 61, safe.y + 51, 122, 29, '#1d2e43ef', '#9cc9c28a', 5)
    text(ctx, battle.room.name, center, safe.y + 66, 13, mint, 'center', true)
    if(stop){
      plate(ctx,center-116,safe.y+83,232,19,'#162632de','#92b6ac72',4)
      text(ctx,roadHints[stop.kind],center,safe.y+93,11,ink,'center',false,222)
    }
  }
  if (player.hp > 0) arrowStock(ctx, battle, safe.x + 6, confirm.y - 50)
  if (game.debug) {
    text(ctx, `帧 ${battle.tick} · ${game.touchPhase} · 弹体 ${battle.bullets.length}`, safe.x + 18, safe.y + 72, 11, '#76ffd2')
    if (game.run) text(ctx, `种子 ${game.run.seed} · ${bounds.w}×${bounds.h}`, safe.x + 18, safe.y + 89, 11, '#76ffd2')
  }
  battleFooter(ctx, game, battle)
}

function drawPortrait(ctx: Context, art: Artwork, { x, y, w, h }: Rect) {
  const scale = Math.min(w / art.width, h / art.height)
  const width = art.width * scale, height = art.height * scale
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.drawImage(art.image, x + (w - width) / 2, y + (h - height) / 2, width, height)
  ctx.restore()
}

function titleArt(ctx: Context, now: number, reduced: boolean, drawBird: BirdPainter, portrait?: Artwork) {
  const drift = reduced ? 0 : Math.sin(now / 850)
  const headline = '鸽 谷'
  line(ctx, 93, 78, 126, 78, '#c1cbbf88')
  line(ctx, 234, 78, 266, 78, '#c1cbbf88')
  text(ctx, 'PIGEON VALLEY', 180, 78, 12, mint, 'center', true)
  text(ctx, headline, 180, 118, 54, '#172438', 'center', true)
  text(ctx, headline, 180, 114, 54, ink, 'center', true)
  diamond(ctx, 180, 145, 5, 3, lightTitle)
  ctx.globalAlpha = .6
  feather(ctx, 82 + drift * 2, 281 + drift * 4, 13, '#f1e1b4')
  feather(ctx, 266 - drift * 2, 226 + drift * 5, 8, '#f1e1b4')
  ctx.globalAlpha = 1
  if (portrait) drawPortrait(ctx, portrait, { x: 77, y: 156 + drift * 2, w: 205, h: 193 })
  else drawBird(ctx, 188, 288 + drift * 3, 2.3, { pose: 'idle', frame: reduced ? 0 : Math.floor(now / 115), facing: 0 })
  text(ctx, '风钟失声之后', 180, 357, 11, '#e2d9b5', 'center')
}

const lightTitle = '#d9d8b6'

function header(ctx: Context, value: string, y: number, detail?: string) {
  line(ctx, 60, y, 80, y, '#9aadba80')
  line(ctx, 280, y, 300, y, '#9aadba80')
  diamond(ctx, 54, y, 2, 3, mint)
  diamond(ctx, 306, y, 2, 3, mint)
  text(ctx, value, 180, y, 23, ink, 'center', true, 193)
  if (detail) text(ctx, detail, 180, y + 29, 12, muted, 'center', false, 274)
}

function wrappedText(ctx: Context, value: string, x: number, y: number, maxWidth: number, color: string, lines = 3,size=11) {
  ctx.font = size+'px sans-serif'
  const rows: string[] = []
  let row = ''
  for (const char of value) {
    if (row && ctx.measureText(row + char).width > maxWidth) {
      rows.push(row)
      row = ''
    }
    row += char
  }
  if (row) rows.push(row)
  rows.slice(0, lines).forEach((line, index) => {
    const display = index === lines - 1 && rows.length > lines ? line.slice(0, -1) + '…' : line
    text(ctx, display, x, y + index * (size+2), size, color, 'left', false, maxWidth)
  })
}

function equipmentItem(ctx: Context, { x, y, w, h }: Rect, gear: ReturnType<typeof equipmentCard>, candidate = false,
    changed?: readonly boolean[], selected = false, label = candidate ? '待替换' : '当前装备') {
  const accent = candidate ? gold : mint
  plate(ctx, x, y, w, h, selected ? '#2d434d' : '#233449', selected ? accent : stroke, 8)
  if (selected) {
    rect(ctx, x + 3, y + 15, 2, h - 30, accent)
    sparkle(ctx, x + w - 12, y + 13, 4, accent)
  }
  drawGearGlyph(ctx, x + 15, y + 15, gear.slot, gear.id, gear.color, 15)
  text(ctx, `${label} · ${gear.family}`, x + 24, y + 15, 11, accent, 'left', false, w - 43)
  text(ctx, gear.name, x + 12, y + 37, 18, gear.color, 'left', true, w - (gear.pattern ? 60 : 24))
  const pattern = gear.pattern
  if (pattern) {
    const px = x + w - 48
    const origin = px + (pattern.radial ? 18 : 6)
    plate(ctx, px, y + 25, 36, 24, '#152435', '#526b7b', 3)
    ctx.save()
    ctx.beginPath()
    ctx.rect(px + 1, y + 26, 34, 22)
    ctx.clip()
    if(pattern.wallAnswer){
      const ice=pattern.wallAnswer==='icicle',cy=y+(ice?30:44)
      line(ctx,px+6,cy,px+31,cy,'#78949c')
      line(ctx,px+8,y+(ice?44:30),px+18,cy,gear.color)
      for(const dx of ice?[-6,0,6]:[-11,11]){
        const dy=ice?11:-3
        line(ctx,px+18,cy,px+18+dx,cy+dy,gear.color)
        diamond(ctx,px+18+dx,cy+dy,1.2,1.5,gear.color)
      }
    }else if (pattern.phrase || pattern.falling) {
      const cy = y + 37, elbow = px + 18
      line(ctx, origin, cy, elbow, cy, gear.color + '90')
      if (pattern.phrase === 'nest') {
        diamond(ctx,elbow,cy,3,5,gear.color)
        line(ctx,elbow-5,cy+6,elbow+5,cy+6,gear.color)
        ring(ctx,elbow,cy,8,gear.color+'75',1)
      } else if (pattern.phrase === 'bloom' || pattern.phrase === 'fork') {
        const angles = pattern.phrase === 'bloom' ? [0, 1, 2, 3, 4, 5].map(i => i * Math.PI / 3) : [-.48, .48]
        for (const angle of angles) {
          const end = { x: elbow + 10 * Math.cos(angle), y: cy + 9 * Math.sin(angle) }
          line(ctx, elbow, cy, end.x, end.y, gear.color)
          diamond(ctx, end.x, end.y, 1.4, 1.4, gear.color)
        }
      } else {
        ctx.beginPath()
        ctx.moveTo(elbow, cy)
        const endX = pattern.phrase === 'return' ? origin + 3 : px + 33
        const endY = cy + (pattern.phrase === 'seek' ? -7 : 7)
        ctx.quadraticCurveTo(px + 33, cy - 1, endX, endY)
        ctx.strokeStyle = gear.color
        ctx.lineWidth = 1.3
        ctx.stroke()
        diamond(ctx, endX, endY, 1.7, 2, gear.color)
      }
    } else if (pattern.ricochet) {
      const mirrorX = px + 29
      line(ctx, mirrorX + 1, y + 29, mirrorX + 1, y + 46, '#769aa8')
      line(ctx, origin, y + 42, mirrorX, y + 37, gear.color)
      line(ctx, mirrorX, y + 37, origin + 7, y + 30, gear.color)
      diamond(ctx, mirrorX, y + 37, 2, 2.5, '#f2e9cf')
    } else for (const [index, angle] of pattern.headings.entries()) {
      const reach = pattern.radial ? 12 : pattern.sequential ? 24 - index * Math.min(5, 17 / pattern.headings.length) : 23
      const curve = pattern.curves?.[index] ?? pattern.curve
      const rise = Math.sin(angle) * (pattern.radial ? 8 : 14)
      const tip = { x: origin + Math.cos(angle) * reach, y: y + 37 + rise + curve * reach * .22 }
      if (curve) {
        ctx.beginPath()
        ctx.moveTo(origin, y + 37)
        ctx.quadraticCurveTo(origin + (tip.x - origin) * .58, y + 37 + rise, tip.x, tip.y)
        ctx.strokeStyle = gear.color + '80'
        ctx.lineWidth = 1
        ctx.stroke()
      } else if (!pattern.sequential) line(ctx, origin, y + 37, tip.x, tip.y, gear.color + '80')
      if (pattern.splash) ring(ctx, tip.x, tip.y, 5.4, gear.color + '90')
      diamond(ctx, tip.x, tip.y, 1.5, 2, gear.color)
    }
    if (pattern.aimed) line(ctx, origin, y + 37, px + 33, y + 37, '#fff3d6')
    ctx.restore()
  }
  line(ctx, x + 12, y + 52, x + w - 12, y + 52, '#6f82978c')
  gear.attributes.forEach((value, index) => text(ctx, value, x + 12, y + 64 + index * 14, 11, accent, 'left', false, w - 24))
  const detailY = y + 64 + gear.attributes.length * 14
  const detailBottom = y + h - (gear.affixes.length ? 42 : 13)
  const detailLines = Math.min(5, Math.max(1, 1 + Math.floor((detailBottom - detailY) / 13)))
  wrappedText(ctx, gear.detail, x + 12, detailY, w - 24, ink, detailLines)
  gear.affixes.forEach((value, index) => {
    const row = y + h - 25 + index * 15
    const color = changed?.[index] ? candidate ? gained : threat : gold
    if (changed?.[index]) text(ctx, candidate ? '+' : '−', x + 15, row, 12, color, 'center', true)
    else diamond(ctx, x + 15, row, 2, 3, color)
    text(ctx, value, x + 23, row, 11, color, 'left', false, w - 34)
    if (changed?.[index] && !candidate) line(ctx, x + 23, row, x + 23 + Math.min(w - 34, ctx.measureText(value).width), row, color)
  })
}

function lootIcon(ctx: Context, offer: Offer, x: number, y: number, color: string) {
  plate(ctx, x - 11, y - 11, 22, 22, '#101c2f', undefined, 3)
  drawGearGlyph(ctx, x, y, offer.slot, offer.id, color, 17)
}

function roomLootStrip(ctx: Context, game: Game) {
  const { x, y, w, h } = lootStrip
  rect(ctx, x, y, w, h, '#101d3066')
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  for (const tile of game.lootTiles) {
    const { selected, pressed } = tile
    const left = tile.bounds.x
    const top = y + Number(pressed)
    plate(ctx, left, top, tile.bounds.w, h - 1, selected ? '#3a4349' : '#22364c', selected ? gold : stroke)
    if (tile.kind === 'heal') {
      potionIcon(ctx, left + 17, top + 15)
      text(ctx, '血瓶', left + 33, top + 18, 12, threat, 'left', true)
      text(ctx, `恢复 ${tile.amount} 生命`, left + 7, top + 40, 10, ink)
      continue
    }
    const { offer } = tile
    const gear = equipment(offer.slot, offer.id)!
    lootIcon(ctx, offer, left + 17, top + 15, gear.color)
    text(ctx, slotLabels[offer.slot], left + 33, top + 10, 9, muted, 'left', false, 47)
    text(ctx, gear.name, left + 33, top + 23, 12, gear.color, 'left', true, 47)
    if (tile.unread) {
      plate(ctx, left + 73, top + 2, 11, 13, gold, undefined, 2)
      text(ctx, '!', left + 78.5, top + 8, 10, '#253248', 'center', true, 8)
    }
    const badges = offer.affixes ?? []
    if (offer.id === returnBell.id) {
      const { damage, hastePercent } = bellPanel(offer.weaponRoll)
      text(ctx,`攻 ${damage.toFixed(1)} · 蓄 +${hastePercent}%`,left+7,top+40,10,ink)
    } else if (!badges.length) text(ctx, '无词条', left + 7, top + 40, 10, muted)
    badges.forEach((id, index) => {
      const affix = affixById(id)!
      const badgeX = left + 5 + index * 39
      const tint = affix.element ? elementArt[affix.element.element].color : mint
      rect(ctx, badgeX, top + 33, 37, 14, tint + '24')
      text(ctx, affix.badge, badgeX + 18.5, top + 40, 10, tint, 'center', true, 33)
    })
  }
  ctx.restore()
  if (!game.lootCount) text(ctx, '本房已无掉落', x + w / 2, y + h / 2, 12, muted, 'center')
  const max = game.lootMaxScroll
  if (max > 0) {
    const thumb = Math.max(20, w * w / (w + max))
    rect(ctx, x, y + h + 4, w, 3, '#34495d')
    rect(ctx, x + (w - thumb) * game.lootScroll / max, y + h + 4, thumb, 3, mint)
  }
}


const attributeColors = ['#dee9eb', '#ffb082', '#d9c4ff', '#a6e0e3']

function instrumentEmblem(ctx: Context, gear: ReturnType<typeof equipmentCard>) {
  const { x, y, w, h } = gearCards.incoming
  const cx = x + w / 2, cy = y + h / 2
  plate(ctx, x, y, w, h, '#162638', '#3d576d', 8)
  ring(ctx, cx, cy, 51, '#607f9550')
  ring(ctx, cx, cy, 40, '#7190a040')
  sparkle(ctx, cx - 43, cy - 38, 5, '#86acba')
  sparkle(ctx, cx + 48, cy + 25, 6, gold)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) feather(ctx, cx + side * (40 + i * 7), cy + 30 - i * 8, 8, '#6887967f')
  }
  drawGearGlyph(ctx, cx, cy, gear.slot, gear.id, gear.color, 68)
}

function attributePanel(ctx: Context, game: Game) {
  const { before, after, effects } = game.attributeView
  const x = 31, right = 156
  plate(ctx, 20, 174, 146, 336, '#1b2b40', '#59728a', 8)
  text(ctx, '角色总属性', x, 190, 13, ink, 'left', true)
  text(ctx, '武器点射', right, 190, 10, muted, 'right')
  let y = 213
  before.groups.forEach((group, groupIndex) => {
    line(ctx, x, y - 10, right, y - 10, '#6f8b9b55')
    const color = attributeColors[groupIndex]
    group.forEach(({ label, value, score }, index) => {
      const next = after?.groups[groupIndex][index]
      text(ctx, label, x, y, 11, color, 'left', false, 67)
      const labelWidth = ctx.measureText(label).width
      const changed = next && next.value !== value
      const improved = next && (Number.isNaN(score) || next.score > score)
      const reduced = next && (Number.isNaN(next.score) || next.score < score)
      text(ctx, changed ? `${value} → ${next.value}` : value, right, y, 12,
        changed && improved ? gained : changed && reduced ? threat : color,
        'right', true, right - x - labelWidth - 5)
      y += 16
    })
    y += 4
  })
  if (!effects.length) return
  line(ctx, x, y - 9, right, y - 9, '#6f8b9b55')
  text(ctx, '特殊效果', x, y + 2, 11, gold, 'left', true)
  const pane = gearEffectList
  const rowHeight = gearEffectRowHeight
  const { effectScroll: scroll, effectMaxScroll: maxScroll } = game
  const width = right - x - (maxScroll ? 8 : 0)
  ctx.save()
  ctx.beginPath()
  ctx.rect(pane.x, pane.y, pane.w, pane.h)
  ctx.clip()
  const start = Math.floor(scroll / rowHeight)
  for (let index = start; index < effects.length; index++) {
    const top = pane.y + index * rowHeight - scroll
    if (top >= pane.y + pane.h) break
    const { label, added, lost } = effects[index]
    const middle = top + rowHeight / 2
    const color = added ? gained : lost ? threat : ink
    if (index % 2 === 1) rect(ctx, pane.x + 1, top, pane.w - (maxScroll ? 8 : 2), rowHeight, '#26384a80')
    text(ctx, added ? '+ ' + label : label, x, middle, 11, color, 'left', false, width)
    if (lost) line(ctx, x, middle, x + Math.min(width, ctx.measureText(label).width), middle, color)
  }
  ctx.restore()
  if (!maxScroll) return
  const thumb = pane.h ** 2 / (effects.length * rowHeight)
  rect(ctx, right - 1, pane.y, 2, pane.h, '#3a5268')
  rect(ctx, right - 1, pane.y + (pane.h - thumb) * scroll / maxScroll, 2, thumb, '#a1c9c0')
}

function equipmentPage(ctx: Context, game: Game, drawBird: BirdPainter, portrait?: Artwork) {
  const loot = game.scene === 'reward'
  const decision = game.scene === 'gearDecision'
  const shop = game.scene === 'shopPreview'
  plate(ctx, 11, 10, 338, loot || shop ? 625 : 510, surface, '#668399', 10)
  text(ctx, shop ? '商店装备' : decision ? '附近装备' : '角色装备', 23, 40, 23, ink, 'left', true)
  line(ctx, 121, 41, decision || shop ? 327 : 162, 41, '#728b9c66')
  sparkle(ctx, decision || shop ? 331 : 166, 41, 4, gold)
  plate(ctx, 20, 67, 320, 44, '#223850', '#4b6880', 8)
  for (let i = 0; i < 3; i++) line(ctx, 188, 79 + i * 7, 328, 79 + i * 7, '#77969b29')
  sparkle(ctx, 295, 79, 4, '#89b5c499')
  sparkle(ctx, 312, 92, 3, '#e2bd7aaa')
  circle(ctx, 51, 89, 17, '#345269')
  const loadout = game.equipmentLoadout
  const comparison = shop || decision || game.comparesEquipment ? game.rewardPreview : undefined
  const compareStats = comparison && (!decision || game.gearChoice === 'incoming')
  const shown = compareStats ? comparison.replacement : loadout
  const weaponId = shown.weapon
  drawBird(ctx, 54, 102, .91, { pose: 'idle', facing: 0, frame: 0, weaponId })
  text(ctx, '阿翎', 85, 80, 16, ink, 'left', true)
  const hp = game.battle?.player.hp ?? game.run?.hp ?? game.maxHp
  for (let i = 0; i < game.maxHp; i++) heart(ctx, 90 + i * 13, 97, hp > i)
  if (loot && !game.viewingFieldLoot) text(ctx, '战利品对比', 325, 90, 12, gold, 'right', true)
  if (shop) text(ctx, `羽币 ${game.purse}`, 325, 90, 12, gold, 'right', true)

  const potion = game.potionPreview
  if (decision) {
    const instruction = game.gearChoice === 'current' ? '再点上方装备，确认保留' : game.gearChoice === 'incoming' ?
      '再点下方装备，确认替换' : '点选装备后，再点同一个框确认'
    plate(ctx, 20, 119, 320, 45, '#203449', stroke, 8)
    text(ctx, instruction, 180, 141, 13, game.gearChoice ? gold : ink, 'center', true)
  } else if (shop) {
    const affordable = game.purse >= game.shopGearPrice
    plate(ctx, 20, 119, 320, 45, '#203449', stroke, 8)
    text(ctx, affordable ? '购买后可在商店旁拾取装备' : '羽币不足', 180, 141, 13, affordable ? ink : threat, 'center', true)
  }
  const current = comparison?.current ?? equipmentCard(loadout, game.equipmentSlot)
  equipmentItem(ctx, gearCards.current, current, false,
    compareStats ? comparison.affixChanges.lost : undefined, game.gearChoice === 'current')
  if (comparison) {
    equipmentItem(ctx, gearCards.incoming, comparison.incoming, true,
      compareStats ? comparison.affixChanges.gained : undefined, !decision || game.gearChoice === 'incoming', shop ? '在售装备' : undefined)
  } else if (potion) {
    const { x, y, w, h } = gearCards.incoming
    plate(ctx, x, y, w, h, '#27374a', gold, 8)
    potionIcon(ctx, x + 24, y + 29)
    text(ctx, '血瓶', x + 44, y + 30, 18, threat, 'left', true)
    const restored = Math.min(game.maxHp, hp + potion.amount)
    text(ctx, hp === restored ? '生命已满' : `生命 ${hp} → ${restored}`, x + 16, y + 66, 14, hp === restored ? muted : gained)
    if (hp === restored) text(ctx, '血瓶留在原地', x + 16, y + 88, 11, muted)
  } else if (loot) {
    const { x, y, w, h } = gearCards.incoming
    plate(ctx, x, y, w, h, '#182839', '#456176', 8)
    sparkle(ctx, x + w / 2, y + 58, 13, '#628799')
    text(ctx, game.lootCount ? '点选下方掉落查看' : '本房已无掉落', x + w / 2, y + 94, 12, muted, 'center')
  } else if (portrait) {
    const { x, y, w, h } = gearCards.incoming
    plate(ctx, x, y, w, h, '#182c3f', '#496d78', 8)
    ring(ctx, x + w / 2, y + 73, 51, '#81a7ad52')
    sparkle(ctx, x + 28, y + 60, 4, '#a8d8c774')
    sparkle(ctx, x + w - 27, y + 103, 5, '#e7c9959b')
    drawPortrait(ctx, portrait, { x: x + 8, y: y + 7, w: w - 16, h: h - 14 })
  } else instrumentEmblem(ctx, current)
  attributePanel(ctx, game)
  if (loot) roomLootStrip(ctx, game)
  if (game.viewingFieldLoot && comparison && !game.canTryGear)
    text(ctx, '换下的装备留在原处', 263, 606, 11, muted, 'center', false, 146)
}

function defeatArt(ctx: Context, drawBird: BirdPainter, weaponId: string) {
  const glow = ctx.createRadialGradient(180, 177, 18, 180, 177, 119)
  glow.addColorStop(0, '#ad827260')
  glow.addColorStop(.54, '#4763666f')
  glow.addColorStop(1, '#16253800')
  ctx.fillStyle = glow
  ctx.fillRect(54, 55, 252, 245)
  ring(ctx, 180, 177, 83, '#a6b9af30')
  ring(ctx, 180, 177, 74, '#ddcb9a35')
  path(ctx, [119, 235, 134, 228, 233, 228, 242, 235, 228, 243, 145, 243], '#314e58', '#8ca19a')
  line(ctx, 147, 242, 224, 242, '#172738')
  drawBird(ctx, 187, 211, 2.7, { pose: 'weary', frame: 0, facing: 0, weaponId })
  feather(ctx, 216, 222, 15, '#e5bc89')
  sparkle(ctx, 120, 161, 3, '#d3daba87')
  sparkle(ctx, 249, 137, 4, '#c5d5b989')
}

function birdBook(ctx:Context,book:ObservationBook,view:Rect,art:(id:FlightId)=>Artwork|undefined) {
  const {bird,page}=book,tone=page.color
  const paint=(id:string,cel:number,x:number,y:number,side:number)=>{
    const sheet=hasFlight(id)?art(id):undefined
    if(!sheet){feather(ctx,x-7,y+6,15,tone);return}
    const unit=sheet.width/3
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(sheet.image,cel*unit,0,unit,unit,Math.round(x-side/2),Math.round(y-side/2),side,side)
  }
  rect(ctx,view.x,view.y,view.w,view.h,'#14262ab3')
  plate(ctx,18,27,324,585,'#182d31ed',tone+'aa',8)
  text(ctx,'谷中鸟谱',180,39,11,tone,'center',true)
  text(ctx,page.title,180,70,23,ink,'center',true,180)
  line(ctx,33,98,327,98,tone+'60')
  page.birds.forEach((entry,i)=>{
    const {x,y,w,h}=book.tile(i),selected=i===book.index
    plate(ctx,x,y,w,h,selected?'#455343':'#243a3e',selected?tone:'#476061',4)
    paint(entry.foe,0,x+w/2,y+h/2,40)
    if(selected)rect(ctx,x+6,y+h-3,w-12,2,tone)
  })
  plate(ctx,31,170,298,176,'#dfddbd','#abb79e',5)
  const grid='#a0ad9240'
  for(let i=0;i<5;i++)line(ctx,43,208+i*22,317,208+i*22,grid)
  paint(bird.foe,book.pose,109,257,133)
  const origin=roomById(bird.room)!
  text(ctx,book.name,181,225,21,'#283b39','left',true,135)
  text(ctx,book.caption,182,251,12,'#59694e')
  text(ctx,origin.name,182,277,14,'#364c49','left',false,133)
  text(ctx,book.phrases,182,302,11,'#516258','left',false,134)
  plate(ctx,31,405,298,136,'#263c3c','#53685f',4)
  wrappedText(ctx,bird.appearance,45,429,270,ink,2,14)
  line(ctx,45,468,315,468,tone+'55')
  wrappedText(ctx,bird.tactic,45,489,270,tone,3,14)
}

function flightJournal(ctx: Context, book: NonNullable<Game['flightBook']>) {
  const chapter = book.pages[book.page]
  const { color } = chapter
  plate(ctx,24,35,312,135,'#152637e9',color+'93',7)
  feather(ctx,43,65,12,color)
  text(ctx,'航路手记',63,60,13,ink,'left',true)
  text(ctx,'种子 '+book.seed,315,60,11,muted,'right')
  text(ctx,chapter.title,44,103,26,'#fff1d7','left',true)
  text(ctx,(book.page+1)+' / '+book.pages.length,315,104,14,color,'right',true)
  const breakAt = chapter.line.indexOf('，') + 1
  text(ctx,chapter.line.slice(0,breakAt),45,135,12,'#ccddd9','left',false,267)
  text(ctx,chapter.line.slice(breakAt),45,153,12,'#ccddd9','left',false,267)
  plate(ctx,24,184,312,301,'#142536ee','#647783aa',7)
  const rowY = (i: number) => 217+i*69
  const lastRow = rowY(chapter.entries.length-1)
  line(ctx,53,217,53,lastRow,color+'88',1.6)
  chapter.entries.forEach((entry,i)=>{
    const y = rowY(i), secret = entry.kind === 'secret'
    if (i) line(ctx,77,y-25,312,y-25,'#78909336')
    if (entry.kind === 'room') {
      circle(ctx,53,y,5.4,'#213747')
      ring(ctx,53,y,5.2,color,1.5)
    } else {
      diamond(ctx,53,y,7,9,secret ? '#dfbce9' : color)
      diamond(ctx,53,y,2.6,4,'#233245')
    }
    text(ctx,entry.name,78,y,17,ink,'left',true,158)
    text(ctx,entry.detail,79,y+21,11,secret ? '#efcce8' : muted,'left',false,164)
    const latest = entry.depth === book.depth
    const stage = latest ? ({win:'归巢',loss:'止步',active:'所在房间'} as const)[book.state] : undefined
    text(ctx,'第 '+(entry.depth+1)+' 间',312,y,12,color,'right')
    if (stage) text(ctx,stage,312,y+20,11,book.state==='loss' ? '#e8b3a6' : color,'right')
  })
  if(book.lastBlow && book.page===book.pages.length-1){
    const {name}=readBlow(book.lastBlow)
    text(ctx,'最后一击　'+name,44,468,12,'#f2beaa','left',false,272)
  }
}

function overlay(ctx: Context, game: Game, view: Rect, coda: ReturnType<typeof homecoming>|undefined, drawBird: BirdPainter, portrait?: Artwork, boss?: Artwork, merchant?:Artwork) {
  const illustratedEnding=!!coda?.art
  if (illustratedEnding) {
    const top = view.y + view.h * .37
    const shade = ctx.createLinearGradient(0, top, 0, view.y + view.h)
    shade.addColorStop(0, '#141e3500')
    shade.addColorStop(.63, '#14213991')
    shade.addColorStop(1, '#111b33dc')
    ctx.fillStyle = shade
    ctx.fillRect(view.x, top, view.w, view.y + view.h - top)
  } else rect(ctx, view.x, view.y, view.w, view.h,
    game.scene==='chapterBook' ? '#101a2b28' : game.scene==='flightBook' ? '#101a2b55' : '#101a2bd9')
  const run = game.run
  if (game.error) {
    plate(ctx, 25, 235, 310, 251, surface, stroke, 8)
    header(ctx, game.error, 284, game.checkpointHint)
  } else if (game.scene === 'equipment' || game.scene === 'reward' || game.scene === 'gearDecision' || game.scene === 'shopPreview') {
    equipmentPage(ctx, game, drawBird, portrait)
  } else if (game.scene === 'flightBook' && game.flightBook) {
    flightJournal(ctx,game.flightBook)
  } else if (game.scene === 'route') {
    const charted=!!game.routePreview[0]?.map
    const top=charted?29:323
    plate(ctx, 25, top, 310, charted?112:307, surface, stroke, 8)
    header(ctx, '选择下一间房', top+31)
    text(ctx, '生命 ' + (game.battle?.player.hp ?? run?.hp) + ' / ' + game.maxHp, 120, top+59, 13, mint, 'center')
    diamond(ctx, 190, top+59, 3, 4, gold)
    text(ctx, '羽币 ' + game.purse, 200, top+59, 13, gold)
    if (game.energy !== undefined) {
      const short = game.energy < game.portalCost
      text(ctx, short ? `门能 ${game.energy}/${game.portalCost} · 消耗 1 生命，下一房暂时封门` : `传送消耗 ${game.portalCost} 能量`,
        180, top+80, 11, short ? threat : muted, 'center', false, 290)
      const notice = game.departureNotice
      if (notice) text(ctx, notice, 180, top+98, 11, gold, 'center', false, 290)
    }
    if(charted){
      if(game.routePreview.length===1){
        const hint=roomById(game.routePreview[0].id)?.hint
        if(hint){
          plate(ctx,35,403,290,72,'#182932e6','#667e78',5)
          wrappedText(ctx,hint,48,424,264,ink,3,13)
        }
      }
      const answers=game.routePreview.some(r=>r.map?.arrival!==undefined)
      const left=answers?91:123
      diamond(ctx,left,535,3,4,mint);text(ctx,'起点',left+9,535,12,ink)
      circle(ctx,left+65,535,2.7,'#ff9b85');text(ctx,answers?'先到':'敌人',left+74,535,12,ink)
      if(answers){ring(ctx,left+128,535,3,'#ffe5ac',1.3);text(ctx,'接唱',left+137,535,12,ink)}
    }
  } else if (game.scene === 'shop') {
    const stall=stalls[game.world?.room.region ?? 'wind']
    plate(ctx,25,69,310,499,'#282d30',stall.stitch,8)
    plate(ctx,30,74,300,143,stall.cloth,undefined,5)
    if(merchant) {
      const frame=merchant.height
      ctx.save()
      ctx.imageSmoothingEnabled=true
      ctx.drawImage(merchant.image,frame*game.merchantPose,0,frame,merchant.height,33,77,140,140)
      ctx.restore()
    } else {
      ctx.save();ctx.translate(58,104);ctx.scale(5,5)
      paintSparrow(ctx,0,0,1);ctx.restore()
    }
    plate(ctx,161,81,164,127,'#223133e8',undefined,4)
    text(ctx,game.shopName,173,106,19,ink,'left',true,143)
    text(ctx,'麻雀行商',173,131,11,stall.stitch)
    const words=game.merchantPose===1 ? ['收好呀。','路上再见。'] : stall.greeting
    words.forEach((words,i)=>text(ctx,words,173,157+i*21,12,ink,'left',false,142))
    text(ctx,`羽币 ${game.purse}`,60,233,13,gold,'left',true)
    text(ctx,`门能 ${game.energy ?? 0}`,298,233,13,mint,'right')
    text(ctx,game.notice ?? '轻点货架选购补给',180,256,11,muted,'center')
  } else if (game.scene === 'story') {
    plate(ctx, 25, 207, 310, 304, surface, stroke, 8)
    header(ctx, '谷中记事', 253)
    game.storyLines.forEach((line, i) => text(ctx, line, 180, 300 + i * 33, 13, i === 0 ? gold : ink, 'center', false, 278))
  } else if (game.scene === 'ending') {
    const { ending } = game
    const won = ending?.result === 'win'
    const blow=ending?.lastBlow && readBlow(ending.lastBlow)
    if (ending?.result === 'loss') defeatArt(ctx, drawBird, ending.loadout.weapon)
    plate(ctx, 25, 306, 310, 307, illustratedEnding ? '#18273be9' : surface, illustratedEnding ? '#e1c494aa' : stroke, 8)
    const chapter=game.rehearsingChapter
    const title=chapter?chapter.title+(won?' · 排演完成':' · 排演止步'):coda?.title
    header(ctx,title ?? '挑战结束',336,coda?.line ?? (blow?'最后一击　'+blow.name:chapter?'本章的最后一声，有了回音。':'风声暂歇，羽弦仍有余音。'))
    if(blow)text(ctx,blow.tip,180,380,11,'#dbceba','center',false,282)
    if (ending) {
      const progress = ending.challenge ? '单生命 · ' : ''
      const reached = progress + '到达第 ' + (ending.depth + 1) + ' 间'
      const progressLine=chapter?`种子 ${ending.seed} · 行经 ${ending.trail.length} / 4 房`:`种子 ${ending.seed} · ${reached} · 回声 +${ending.feathers}`
      text(ctx,progressLine,180,395,12,won?gold:mint,'center',false,275)
      const kit = (['weapon', 'accessory'] as const).map(slot => equipment(slot, ending.loadout[slot])?.name)
      text(ctx, kit.filter(Boolean).join(' · '), 180, 468, 11, '#add5ce', 'center', false, 275)
    }
  } else if (game.scene === 'settings') {
    plate(ctx, 25, 128, 310, 503, surface, stroke, 8)
    const { wins, losses, bestDepth, tideEcho } = game.journal.data.profile
    header(ctx, '设置与战绩', 176, '通过 ' + wins + ' 局　·　失利 ' + losses + ' 局')
    text(ctx, bestDepth ? '最远到达第 ' + bestDepth + ' 间' : '本地暂无挑战记录', 180, 231, 12, mint, 'center')
    if (tideEcho) {
      diamond(ctx, 151, 274, 3.5, 5, '#a7e2df', '#487486')
      text(ctx, '潮镜回声', 160, 274, 11, '#ade1dd')
    }
  } else if (game.scene === 'chapterBook') {
    const page=game.selectedChapter
    plate(ctx,24,42,312,48,'#14252be8',page.color,6)
    text(ctx,'分章排演',41,65,17,ink,'left',true)
    text(ctx,(game.chapterPage+1)+' / 6',314,65,13,page.color,'right')
    if(boss)drawPortrait(ctx,boss,{x:198,y:99,w:128,h:149})
    plate(ctx,24,254,312,362,'#15262bed',page.color,7)
    text(ctx,page.title,44,290,28,'#fff0cf','left',true)
    const split=page.line.indexOf('，')+1
    text(ctx,page.line.slice(0,split)||page.line,45,321,13,ink,'left',false,272)
    if(split)text(ctx,page.line.slice(split),45,342,13,ink,'left',false,272)
    text(ctx,roomById(page.entry)!.name+'  →  双岔路  →  '+roomById(page.boss)!.name,45,374,12,page.color,'left',true,269)
    text(ctx,'携当前配装走四房。排演进度只在本次保留。',45,396,11,muted,'left',false,268)
  } else if (game.scene === 'practice') {
    plate(ctx, 25, 61, 310, 550, surface, stroke, 8)
    header(ctx, '首领训练', 97, game.practiceStatus ?? (game.run?'使用本局配装':'使用初始配装'))
    const { feathers } = game.journal.data.profile
    const count=game.practiceRooms.length
    text(ctx, '回声 ' + feathers, 44, 160, 12, gold)
    if(!count)text(ctx,'在旅途中遇见首领后，就能在这里再会。',180,281,12,muted,'center')
    else text(ctx,'已相遇 '+count+' 位　·　'+(game.practicePage+1)+' / '+Math.ceil(count/3),315,160,11,muted,'right')
  } else {
    if (boss) {
      const tone = game.battle?.room.region === 'tidal' ? mint : game.battle?.room.region === 'hollow' ? '#edb8ce' : gold
      const light = ctx.createRadialGradient(180, 138, 13, 180, 138, 89)
      light.addColorStop(0, tone + '36')
      light.addColorStop(1, tone + '00')
      ctx.fillStyle = light
      ctx.fillRect(88, 46, 184, 184)
      ring(ctx, 180, 138, 74, tone + '4d')
      ring(ctx, 180, 138, 80, tone + '23')
      diamond(ctx, 100, 138, 4, 6, tone + '87')
      diamond(ctx, 260, 138, 4, 6, tone + '87')
      drawPortrait(ctx, boss, { x: 100, y: 58, w: 160, h: 160 })
    }
    const paused = game.scene === 'paused'
    if (paused && game.battle?.room.kind === 'combat' && game.world) pausedRoomMap(ctx, game, game.battle)
    plate(ctx, 25, 234, 310, paused ? 282 : 314, surface, stroke, 8)
    if (game.isGearTrial) {
      header(ctx, paused ? '试奏暂停' : game.battle?.result === 'clear' ? '试奏完成' : '试奏结束', 268,game.battle?.room.name)
      text(ctx,game.trialResultLine,180,321,12,mint,'center')
    }
    else header(ctx, paused ? '暂停' : '练习完成', 276, paused ? game.battle?.room.name : '可以前往风门挑战。')
  }
}

function controls(ctx: Context, game: Game, flight:(id:FlightId)=>Artwork|undefined, practiceArt?: readonly (Artwork | undefined)[]) {
  const buttons = game.buttons()
  const active = game.scene === 'route' && !game.error ? game.routePreview : []
  buttons.forEach((button, i) => {
    const pressed = game.pressedButton === button.title
    if(game.scene==='practice' && button.detail && i<game.practicePageRooms.length){
      const {x,y,w,h}=button.bounds,top=y+(pressed?2:0)
      plate(ctx,x,top,w,h,pressed?'#354752':'#233541','#708585',5)
      const portrait=practiceArt?.[i]
      if(portrait)drawPortrait(ctx,portrait,{x:x+4,y:top+3,w:48,h:48})
      text(ctx,button.title,x+57,top+17,15,ink,'left',true,w-69)
      text(ctx,button.detail,x+57,top+37,11,muted,'left',false,w-69)
      return
    }
    if(active[i]?.map){
      flightCard(ctx,button,active[i],pressed,flight)
      return
    }
    if (!button.card) buttonArt(ctx, button, pressed, active[i], game.confirmProgress)
    if (button.icon === 'loot' && game.hasUnreadLoot) {
      const { x, y, w } = button.bounds
      diamond(ctx, x + w - 9, y + 7, 3.8, 4.7, gold, '#283146')
      if (game.battle?.room.id === 'gate') {
        const left = game.settings.leftHanded ? x + w - 5 : x - 87
        plate(ctx, left, y + 12, 90, 19, '#16263ae6', '#a9c7c390', 4)
        text(ctx, '点宝箱查看掉落', left + 45, y + 22, 10, mint, 'center')
      }
    }
  })
}

function interactionIcon(ctx: Context, target: Button['target'], x: number, y: number) {
  if (target === 'heal') { potionIcon(ctx, x, y); return }
  if (target === 'chest') {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(.57, .57)
    chest(ctx, 0, 1, false)
    ctx.restore()
    return
  }
  if (target === 'portal') {
    plate(ctx, x - 7, y - 9, 14, 17, '#264153', mint, 4)
    diamond(ctx, x, y - 1, 3, 5, mint)
  } else if (target === 'shop') {
    plate(ctx, x - 8, y - 3, 16, 11, '#584554', gold, 2)
    rect(ctx, x - 9, y - 7, 18, 4, gold)
  } else if (target === 'echo') {
    plate(ctx, x - 6, y - 9, 12, 17, '#344b5d', mint, 2)
    line(ctx, x - 2, y - 3, x + 2, y - 3, ink)
    line(ctx, x - 2, y + 1, x + 2, y + 1, ink)
  } else sparkle(ctx, x, y, 8, gold)
}

type MapTerrain = Pick<NonNullable<Game['routePreview'][number]['map']>, 'bounds' | 'platforms' | 'contour'>

function paintRoomMap(ctx: Context, { bounds, platforms, contour }: MapTerrain, area: Rect) {
  const factor = Math.min(area.w / bounds.w, area.h / bounds.h)
  const w = bounds.w * factor, h = bounds.h * factor
  const x = area.x + (area.w - w) / 2
  const y = area.y + (area.h - h) / 2
  rect(ctx, x, y, w, h, '#131f32')
  if (contour) {
    for (const wall of contour) rect(ctx, x + (wall.x - bounds.x) * factor, y + (wall.y - bounds.y) * factor,
      wall.w * factor, wall.h * factor, '#63808b')
  } else {
    line(ctx, x, y, x + w, y, '#678091a8')
    line(ctx, x, y + h, x + w, y + h, '#93b2bab0')
  }
  for (const wall of platforms) rect(ctx, x + (wall.x - bounds.x) * factor, y + (wall.y - bounds.y) * factor,
    Math.max(1, wall.w * factor), Math.max(1, wall.h * factor), '#8ca5ab')
  return (point: Point) => ({ x: x + (point.x - bounds.x) * factor, y: y + (point.y - bounds.y) * factor })
}

function flightCard(ctx:Context,button:Button,route:Game['routePreview'][number],pressed:boolean,flight:(id:FlightId)=>Artwork|undefined) {
  const {x,y:base,w,h}=button.bounds,y=base+(pressed?2:0),map=route.map!
  const tone=route.card?.color ?? (route.risk==='risky'?threat:mint)
  plate(ctx,x,y,w,h,pressed?'#314851':'#20343d',tone+'99',6)
  if(route.card)routeSigil(ctx,route.card,x+22,y+28)
  else feather(ctx,x+14,y+37,19,tone)
  text(ctx,route.card?.title ?? route.name,x+44,y+20,17,tone,'left',true,w-150)
  text(ctx,route.detail,x+45,y+41,11,ink,'left',false,w-60)
  const risk=route.risk==='risky'?'高风险':route.risk==='safe'?'低风险':'普通'
  text(ctx,route.landmarkLabel ?? risk,x+w-13,y+19,11,route.landmarkLabel?mint:muted,'right',true)
  line(ctx,x+12,y+54,x+w-12,y+54,tone+'56')
  plate(ctx,x+11,y+61,86,64,'#15272d','#4c6569',3)
  const locate=paintRoomMap(ctx,map,{x:x+16,y:y+65,w:76,h:56})
  for(const [i,seat] of map.spawns.entries()){
    const p=locate(seat)
    if(map.arrival!==undefined && i>=map.arrival)ring(ctx,p.x,p.y,2.4,'#ffe5ac',1.2)
    else circle(ctx,p.x,p.y,2.2,'#ff9b85')
  }
  const start=locate(map.start)
  diamond(ctx,start.x,start.y,2.8,3.4,mint)
  const flock=route.flock ?? [], cols=flock.length>3?2:1, rows=Math.ceil(flock.length/cols)
  const step=Math.min(26,74/Math.max(1,rows))
  flock.forEach(({foe,count},i)=>{
    const cx=x+115+(i%cols)*98,cy=y+93+(Math.floor(i/cols)-(rows-1)/2)*step
    const sheet=hasFlight(foe)?flight(foe):undefined
    if(sheet){const cell=sheet.width/3;ctx.drawImage(sheet.image,0,0,cell,cell,cx-14,Math.round(cy)-14,29,29)}
    else feather(ctx,cx-5,cy+4,10,tone)
    text(ctx,birdName(foe)+(count>1?' ×'+count:''),cx+17,cy,12,ink,'left',false,cols===1?162:66)
  })
  line(ctx,x+12,y+132,x+w-12,y+132,tone+'56')
  if(route.reward)text(ctx,route.reward,x+13,y+148,11,gold,'left',true,w-66)
  text(ctx,'前往 ›',x+w-13,y+148,12,mint,'right',true)
}

type MapMarker = 'bird' | 'chick' | 'enemy' | 'portal' | 'shop' | 'echo'

function pausedMapMarker(ctx: Context, kind: MapMarker, { x, y }: Point, locked: boolean) {
  if (kind === 'shop') {
    rect(ctx, x - 4, y - 3, 8, 7, navy)
    rect(ctx, x - 3, y - 1, 6, 4, locked ? '#796b64' : '#e9bf93')
    rect(ctx, x - 4, y - 3, 8, 2, locked ? muted : '#ed997e')
    if (locked) rect(ctx, x - 2, y, 4, 1, navy)
  } else if (kind === 'echo') {
    plate(ctx, x - 3.2, y - 4.8, 6.4, 9.6, '#9984b4', navy, 1.2)
    line(ctx, x - 1.6, y - 1, x + 1.6, y - 1, '#f5e7f7')
  } else if(kind==='chick'){
    rect(ctx,x-3,y-1,6,4,'#f4b9a6');rect(ctx,x+1,y-3,3,4,'#f4b9a6');rect(ctx,x+4,y-2,2,1,gold)
  } else if (kind === 'enemy') circle(ctx, x, y, 2.65, threat)
  else diamond(ctx, x, y, kind === 'portal' ? 3.4 : 3.8, 4.5, kind === 'bird' ? gold : locked ? muted : mint, navy)
}

function pausedRoomMap(ctx: Context, game: Game, battle: Battle) {
  plate(ctx, 55, 62, 250, 151, '#142537ed', '#668391', 8)
  const { bounds, room } = battle
  const contour = room.contour && room.attachedPlatforms ? [...room.contour, ...room.attachedPlatforms] : room.contour
  const locate = paintRoomMap(ctx, { bounds, platforms: room.platforms, contour }, { x: 69, y: 73, w: 222, h: 107 })
  const props = game.world?.props ?? []
  const locked = (kind: MapMarker) => kind === 'shop' ? battle.result !== 'clear' : kind === 'portal' && !!game.portalLocked
  for (const prop of props) {
    if (prop.kind !== 'chest') pausedMapMarker(ctx, prop.kind, locate(prop), locked(prop.kind))
  }
  for (const target of battle.targets) if (target.hp) {
    pausedMapMarker(ctx, 'enemy', locate(target), false)
  }
  pausedMapMarker(ctx, 'bird', locate(battle.bodyCenter), false)
  const chick=game.world?.state.nest!=='home' && game.world?.nest
  if(chick)pausedMapMarker(ctx,'chick',locate(chick.bird),false)
  line(ctx, 69, 189, 291, 189, '#66839166')
  const legend = [['bird', '阿翎'], ['enemy', '敌人'], ['portal', '出口'],
    ['shop', '商店'], ['echo', '记事碑'],['chick','雏鸟']] as const
  const shown = legend.filter(([kind]) => kind === 'bird' || kind === 'enemy' || kind==='chick'&&!!chick || props.some(prop => prop.kind === kind))
  shown.forEach(([kind, name], index) => {
    const space = 222 / shown.length
    const x = 69 + index * space + (space - (name.length * 10 + 11)) / 2
    pausedMapMarker(ctx, kind, { x: x + 4, y: 201 }, locked(kind))
    text(ctx, name, x + 11, 201, 10, ink)
  })
}

function routeSigil(ctx: Context, card: RoomCard, x: number, y: number) {
  const color = card.color
  plate(ctx, x - 13, y - 22, 26, 44, '#152333', color + '83', 4)
  line(ctx, x - 8, y + 14, x + 8, y + 14, color + '75')
  if (card.id === 'star-tower') {
    path(ctx, [x - 6, y + 11, x - 3, y - 10, x, y - 15, x + 3, y - 10, x + 6, y + 11], color + '4f', color)
    sparkle(ctx, x, y - 12, 4, color)
  } else if (card.id === 'choir') {
    for (const side of [-1, 1]) {
      const cx = x + side * 5
      path(ctx, [cx - 5, y + 5, cx - 3, y - 3, cx, y - 7, cx + 3, y - 3, cx + 5, y + 5], color + '60', color)
      circle(ctx, cx, y + 8, 1.5, color)
    }
  } else if (card.id === 'moon-road') {
    circle(ctx, x, y - 3, 9, color)
    circle(ctx, x + 4, y - 6, 7.8, '#152333')
    sparkle(ctx, x + 6, y + 5, 2.6, color)
  } else if (card.id === 'wayfarer') {
    line(ctx, x - 7, y - 7, x + 7, y - 7, color, 1.5)
    plate(ctx, x - 5, y - 6, 10, 15, color + '45', color, 2)
    diamond(ctx, x, y + 2, 2.5, 5, color)
  } else if (card.id === 'murmuration') {
    for (const [dx, dy] of [[-5, 0], [3, -7], [4, 5]]) {
      line(ctx, x + dx - 4, y + dy - 2, x + dx, y + dy, color)
      line(ctx, x + dx, y + dy, x + dx + 4, y + dy - 2, color)
    }
  } else if (card.id === 'gold-kite') {
    diamond(ctx, x, y - 3, 7, 10, color + '55', color)
    line(ctx, x, y + 7, x + 3, y + 12, color)
    sparkle(ctx, x, y - 3, 4, color)
  } else if (card.id === 'perched-reed') {
    line(ctx, x - 8, y + 9, x + 7, y + 4, color)
    line(ctx, x - 3, y + 7, x + 2, y - 8, color)
    feather(ctx, x - 7, y + 1, 11, color)
    sparkle(ctx, x + 6, y - 9, 2.8, color)
  } else if (card.id === 'silver-gust') {
    path(ctx, [x - 10, y - 5, x - 1, y - 10, x + 9, y - 6, x + 4, y - 2,
      x + 1, y + 3, x - 4, y + 8, x - 2, y + 1], color + '64', color)
    line(ctx, x - 4, y - 4, x + 5, y - 6, color)
    line(ctx, x + 3, y + 6, x + 9, y + 3, color)
  } else if (card.id === 'embers-rest') {
    path(ctx, [x - 8, y + 8, x - 6, y - 3, x, y - 8, x + 6, y - 3, x + 8, y + 8], color + '40', color)
    diamond(ctx, x, y + 2, 3.7, 5, color)
    circle(ctx, x + 5, y - 10, 1.3, color)
  } else if (card.id === 'star-cradle') {
    sparkle(ctx, x + 1, y - 7, 6, color)
    path(ctx, [x - 9, y + 1, x - 4, y + 7, x + 4, y + 7, x + 9, y + 1,
      x + 6, y + 11, x - 6, y + 11], color + '58', color)
  } else if (card.id === 'moon-reflection') {
    ctx.beginPath()
    ctx.arc(x, y - 4, 5, Math.PI, 0)
    ctx.fillStyle = color + 'a0'
    ctx.fill()
    for (const [offset, width] of [[0, 9], [4, 6], [8, 3]]) line(ctx, x - width, y + offset, x + width, y + offset, color)
  } else if (card.id === 'feather-key') {
    diamond(ctx, x, y - 6, 4, 6, color + '58', color)
    line(ctx, x, y, x, y + 10, color, 1.6)
    line(ctx, x, y + 5, x + 5, y + 5, color, 1.6)
    line(ctx, x, y + 9, x + 3, y + 9, color, 1.6)
  } else {
    feather(ctx, x - 7, y + 7, 15, color)
  }
}

function buttonArt(ctx: Context, button: Button, pressed: boolean, route?: Game['routePreview'][number], progress = 0) {
  const { x, y: top, w, h } = button.bounds
  const y = top + (pressed ? 2 : 0)
  const { title, detail, primary } = button
  const compact = w < 80
  if(button.ware){
    const {item,name,detail,price,sold}=button.ware
    const cy=y+h/2,cx=x+24
    plate(ctx,x,y,w,h,sold?'#292e30':pressed?'#404236':'#343a38',primary?'#a79d74':'#5d6661',4)
    plate(ctx,x+5,y+5,39,h-10,'#242d2e',undefined,3)
    if(item==='medicine')potionIcon(ctx,cx,cy)
    else if(item==='crystal'){
      diamond(ctx,cx,cy,8,12,'#559995','#bbefda')
      path(ctx,[cx,cy-9,cx+5,cy,cx,cy+6],mint)
    } else drawGearGlyph(ctx,cx,cy,item.slot,item.id,equipment(item.slot,item.id)!.color,28)
    text(ctx,name,x+54,y+17,15,sold?muted:ink,'left',true,w-137)
    text(ctx,detail,x+54,y+35,11,muted,'left',false,w-123)
    text(ctx,sold?'售罄':price+' 羽币',x+w-13,cy,13,sold?muted:gold,'right',true)
    return
  }
  if (route) {
    const riskColor = route.risk === 'risky' ? threat : route.risk === 'safe' ? mint : gold
    plate(ctx, x, y + 3, w, h, '#0a1425', undefined, 7)
    plate(ctx, x, y, w, h, '#24364b', route.card ? route.card.color + '8e' : stroke, 7)
    if (route.card) routeSigil(ctx, route.card, x + 23, y + h / 2)
    else rect(ctx, x + 4, y + 9, 3, h - 18, riskColor)
    const inset = route.card ? 45 : 17
    text(ctx, route.card?.title ?? title, x + inset, y + 17, 17, route.card?.color ?? ink, 'left', true, w - inset - 66)
    const label = route.landmarkLabel ?? (route.risk === 'risky' ? '高风险' : route.risk === 'safe' ? '低风险' : '普通')
    text(ctx, label, x + w - 14, y + 16, 10, route.landmarkLabel ? mint : riskColor, 'right', true)
    const available = w - inset - (route.map ? 69 : 14)
    text(ctx, route.detail, x + inset, y + 35, 11, muted, 'left', false, available)
    if (route.reward) text(ctx, route.reward, x + inset, y + 51, 11, gold, 'left', false, available)
    return
  }
  if (button.icon === 'pause') {
    const cx = x + w / 2, cy = y + h / 2 - 1
    circle(ctx, cx, cy, 13.4, '#0d192bb3')
    ring(ctx, cx, cy, 12.7, '#a5c3c278')
    ring(ctx, cx, cy, 10.7, '#8198a942')
    rect(ctx, cx - 4.2, cy - 5, 2.2, 10, ink)
    rect(ctx, cx + 2.2, cy - 5, 2.2, 10, ink)
    return
  }
  if (button.icon === 'loot') {
    const cx = x + w / 2
    const cy = y + 21
    path(ctx, [cx, cy - 18, cx + 19, cy - 6, cx + 19, cy + 10, cx, cy + 19, cx - 19, cy + 10, cx - 19, cy - 6],
      '#111e30c7', '#c8a577b3')
    path(ctx, [cx, cy - 14, cx + 15, cy - 5, cx + 15, cy + 8, cx, cy + 15, cx - 15, cy + 8, cx - 15, cy - 5],
      '#203347a6', '#79949c91')
    ctx.save()
    ctx.translate(cx, cy + 4)
    ctx.scale(.83, .83)
    chest(ctx, 0, 0, true)
    ctx.restore()
    return
  }
  if (button.hold) {
    if (!button.target) return
    ctx.font = 'bold 13px sans-serif'
    const labelWidth = Math.min(w - 45, ctx.measureText(title).width)
    const left = x + (w - labelWidth - 28) / 2
    interactionIcon(ctx, button.target, left + 9, y + 26)
    text(ctx, title, left + 25, y + 27, 13, '#112033', 'left', true, labelWidth)
    text(ctx, title, left + 25, y + 26, 13, ink, 'left', true, labelWidth)
    if (progress > 0) {
      rect(ctx, x, top, w * progress, 2, mint)
      sparkle(ctx, x + w * progress, top + .5, 3.2, '#e1f8d9')
    }
    return
  }
  plate(ctx, x, y + 3, w, h, '#0a1425', undefined, 6)
  plate(ctx, x, y, w, h, primary ? '#ced9a6' : '#26394e', primary ? '#e7dfb7' : '#587184', 6)
  if (!compact) {
    line(ctx, x + w - 33, y + 10, x + w - 15, y + 10, primary ? '#98aa7d' : '#7291997d')
    diamond(ctx, x + w - 12, y + 10, 2, 3, primary ? '#597860' : '#a4c2bb')
  }
  text(ctx, title, x + w / 2, y + (detail ? h * .38 : h / 2), compact ? 14 : 16, primary ? '#273549' : ink, 'center', true, w - 12)
  if (detail) text(ctx, detail, x + w / 2, y + h * .78, 11, primary ? '#36495b' : muted, 'center', false, w - 16)
}

export class Renderer {
  private scale = 1
  private left = 0
  private top = 0
  private ratio = 1
  private width = 1
  private height = 1
  private viewport: CombatViewport = { screen: COMBAT_VIEW, safe: COMBAT_VIEW }
  private effects: Effect[] = []
  private camera: Point = { x: 0, y: 0 }
  private previousBattle?: Battle
  private renderedTick = -1
  private readonly backdrops = new Map<Backdrop, Layer>()
  private readonly artwork = new Map<ArtKey, Artwork>()
  private readonly requests = new Map<ArtKey, { retryAt: number; attempts: number }>()
  private scenery?: { room: Battle['room']; art: RoomArtwork }
  private readonly playerPainter: BirdPainter
  private readonly sparrow?: CanvasImageSource
  private readonly flight = (id:FlightId|NestArtId) => this.image(id)

  constructor(private readonly canvas: { width: number; height: number }, private readonly ctx: Context,
      private readonly makeLayer?: () => Layer, private readonly loadArt?: ArtLoader) {
    this.playerPainter = makeBirdPainter(() => this.image('combat')?.image)
    // Minify each complete pose so adjacent pixel runs keep their shared edges.
    this.sparrow=this.rasterize({x:0,y:0,w:4*sparrowWidth,h:sparrowHeight},1,ctx=>{
      for(let pose=0;pose<4;pose++)paintSparrow(ctx,pose*sparrowWidth,0,pose)
    }) as CanvasImageSource | undefined
  }

  resize({ width, height, ratio, safe, hudTop }: Viewport) {
    const before = this.terrainResolution()
    this.width = width
    this.height = height
    this.ratio = Math.min(3, Math.max(1, ratio))
    const area = safe ?? { left: 0, top: 0, right: width, bottom: height }
    const top = clamp(hudTop ?? area.top, area.top, Math.max(area.top, area.bottom - 1))
    const w = Math.max(1, area.right - area.left)
    const h = Math.max(1, area.bottom - top)
    this.scale = Math.min(w / WIDTH, h / HEIGHT)
    this.left = area.left + (w - WIDTH * this.scale) / 2
    this.top = top + (h - HEIGHT * this.scale) / 2
    const pixelsWide = Math.round(width * this.ratio)
    const pixelsHigh = Math.round(height * this.ratio)
    if (this.canvas.width !== pixelsWide) this.canvas.width = pixelsWide
    if (this.canvas.height !== pixelsHigh) this.canvas.height = pixelsHigh
    if (this.terrainResolution() !== before) this.scenery = undefined
    this.viewport = {
      screen: { ...this.point(0, 0), w: width / this.scale, h: height / this.scale },
      safe: { ...this.point(area.left, top), w: w / this.scale, h: h / this.scale },
    }
    return this.viewport
  }

  point(x: number, y: number): Point { return { x: (x - this.left) / this.scale, y: (y - this.top) / this.scale } }

  draw(game: Game) {
    const ctx = this.ctx
    const now = Date.now()
    const scale = this.ratio * this.scale
    const view = this.viewport.screen
    const chapterEnding=game.scene==='ending' && game.rehearsingChapter && game.ending?.result==='win'
    const coda=game.scene==='ending' && game.ending?.result==='win' && !chapterEnding ? homecoming(game.ending,!!game.journal.data.profile.tideEcho):undefined
    const illustratedEnding=!!coda?.art
    const watching=game.scene==='birdBook'?game.observation:undefined
    const battle = illustratedEnding || watching || chapterEnding ? undefined : game.battle
    const room = battle?.room ?? (game.run && (game.scene === 'reward' || game.scene === 'route') ? roomById(game.run.room) : undefined)
    const book = game.flightBook
    const place = watching?.page.region ?? book?.pages[book.page].place ??
      (game.scene==='chapterBook' ? game.selectedChapter.region : chapterEnding ? game.rehearsingChapter?.region : undefined)
    const key = place ? place === 'wind' ? 'valley' : place : coda?.art ? coda.art : room?.region === 'hollow' || room?.region === 'tidal' ? room.region :
      migrationRegion(room?.region) ?? (room ? 'valley' : 'title')
    if (battle) this.follow(battle, battle !== this.previousBattle)
    else this.scenery = undefined
    const cover = illustratedEnding ? this.height / HEIGHT : Math.max(this.width / WIDTH, this.height / HEIGHT)
    if (illustratedEnding && cover * WIDTH < this.width) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      rect(ctx, 0, 0, this.canvas.width, this.canvas.height, '#203149')
    }
    ctx.setTransform(this.ratio * cover, 0, 0, this.ratio * cover,
      this.ratio * (this.width - WIDTH * cover) / 2, this.ratio * (this.height - HEIGHT * cover) / 2)
    ctx.imageSmoothingEnabled = false
    if (battle && !book && !game.settings.reducedMotion) {
      const { x, y, w, h } = battle.bounds
      const dx = (this.camera.x + view.w / (2 * COMBAT_ZOOM) - x) / w - .5
      const dy = (this.camera.y + view.h / (2 * COMBAT_ZOOM) - y) / h - .5
      ctx.save()
      ctx.translate(WIDTH / 2 - clamp(dx * 31, -15, 15), HEIGHT / 2 - clamp(dy * 42, -21, 21))
      ctx.scale(1.1, 1.1)
      ctx.translate(-WIDTH / 2, -HEIGHT / 2)
      this.backdrop(key)
      ctx.restore()
    } else this.backdrop(key)
    ctx.setTransform(scale, 0, 0, scale, this.ratio * this.left, this.ratio * this.top)
    this.updateEffects(battle, now)
    const onTitle = game.scene === 'title' || game.scene === 'settings' || game.scene === 'practice'
    const portrait = (onTitle || game.scene === 'equipment') ? this.image('aling') : undefined
    const boss = game.scene==='chapterBook' ? this.bossPortrait(game.selectedChapter.boss) :
      game.scene === 'paused' && battle ? this.bossPortrait(battle.room.id) : undefined
    const trainingArt = game.scene === 'practice' ? game.practicePageRooms.map(arena => this.bossPortrait(arena.id)) : undefined
    const enclosed = key === 'hollow' || key === 'tidal'
    if (battle && !book) combat(ctx, game, battle, this.camera, view, this.effects, now,
      enclosed, this.roomArtwork(battle, enclosed), this.playerPainter, this.flight)
    else if (onTitle) titleArt(ctx, now, game.settings.reducedMotion, this.playerPainter, portrait)
    if(book?.card && !game.error){
      rect(ctx,view.x,view.y,view.w,view.h,'#14232cd9')
      ctx.save();ctx.translate(20,59)
      paintPostcard(ctx,book.card,this.image(book.card.picture))
      ctx.restore()
      if(book.cardMessage)text(ctx,book.cardMessage,180,536,12,ink,'center',false,306)
    }else if(watching && !game.error)birdBook(ctx,watching,view,this.flight)
    else if (game.error || (game.scene !== 'title' && !game.inBattle) || game.scene === 'training' && game.battle?.result)
      overlay(ctx, game, view, coda, this.playerPainter, portrait, boss, game.scene==='shop' ? this.image('merchant') : undefined)
    controls(ctx, game, this.flight, trainingArt)
    if (game.saving) {
      const { safe, center } = game.hud
      const y = safe.y + safe.h - 41
      plate(ctx, center - 42, y, 84, 24, '#132134ee', '#9ec2b987', 4)
      text(ctx, '正在保存', center, y + 12, 12, mint, 'center')
    }
    const transition = game.settings.reducedMotion ? 0 : game.transition
    if (transition) {
      ctx.globalAlpha = transition * .42
      rect(ctx, view.x, view.y, view.w, view.h, navy)
      ctx.globalAlpha = 1
    }
    if (game.journal.recovered && game.scene === 'title' && !game.error) {
      text(ctx, '已恢复本地记录', 180, 625, 11, muted, 'center')
    }
  }

  private image(key: ArtKey) {
    const loaded = this.artwork.get(key)
    if (loaded || !this.loadArt) return loaded
    const previous = this.requests.get(key)
    if (!previous || Date.now() >= previous.retryAt) {
      const request = { retryAt: Infinity, attempts: (previous?.attempts ?? 0) + 1 }
      this.requests.set(key, request)
      const failed = () => { request.retryAt = Date.now() + Math.min(60000, 1500 * 2 ** Math.min(6, request.attempts - 1)) }
      this.loadArt(artPaths[key], art => {
        if (art.width > 0 && art.height > 0) this.artwork.set(key, art)
        else failed()
      }, failed)
    }
    return this.artwork.get(key)
  }

  drawPostcard(canvas:Layer,card:Postcard) {
    canvas.width=cardPaper.w*3
    canvas.height=cardPaper.h*3
    const ctx=canvas.getContext('2d')
    if(!ctx)throw Error('无法生成明信片')
    ctx.setTransform(3,0,0,3,0,0)
    paintPostcard(ctx,card,this.image(card.picture))
  }

  private bossPortrait(room: string) {
    const key = guardianPortrait(room)
    return key && this.image(key)
  }

  private backdrop(key: Backdrop) {
    const art = this.image(key === 'title' ? 'valley' : key)
    if (art) {
      const scale = Math.max(WIDTH / art.width, HEIGHT / art.height)
      const w = art.width * scale, h = art.height * scale
      const ctx = this.ctx
      ctx.save()
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(art.image, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h)
      if (key === 'title') rect(ctx, 0, 0, WIDTH, HEIGHT, '#0c17294f')
      const region = migrationRegion(key)
      if (region) rect(ctx, 0, 0, WIDTH, HEIGHT, region === 'aurora' ? '#17234538' : '#1828384a')
      ctx.restore()
      return
    }
    let layer = this.backdrops.get(key)
    if (!layer && this.makeLayer) {
      const created = this.makeLayer()
      created.width = WIDTH
      created.height = HEIGHT
      const ctx = created.getContext('2d')
      if (ctx) {
        scenery(ctx, key)
        this.backdrops.set(key, created)
        layer = created
      }
    }
    if (layer) this.ctx.drawImage(layer as unknown as CanvasImageSource, 0, 0)
    else scenery(this.ctx, key)
  }

  private rasterize(area: Rect, resolution: number, paint: (ctx: Context) => void) {
    const layer = this.makeLayer?.()
    if (!layer) return
    const { x, y, w, h } = area
    layer.width = Math.ceil(w * resolution)
    layer.height = Math.ceil(h * resolution)
    const ctx = layer.getContext('2d')
    if (!ctx) return
    const sx = layer.width / w, sy = layer.height / h
    ctx.setTransform(sx, 0, 0, sy, -x * sx, -y * sy)
    paint(ctx)
    return layer
  }

  private terrainResolution() { return clamp(this.ratio * this.scale * COMBAT_ZOOM, 1, 1.6) }

  private roomArtwork(battle: Battle, hollow: boolean): RoomArtwork {
    const region = migrationRegion(battle.room.region)
    const material = region ? this.image('coast') : undefined
    const landmark=hasLandmark(battle.room.id)?this.image(battle.room.id):undefined
    const previous = this.scenery?.room===battle.room ? this.scenery.art : undefined
    if (previous && previous.material===material) {
      previous.landmark=landmark
      return previous
    }
    const area = shellArea(battle.bounds)
    const resolution = this.terrainResolution()
    const shell = this.rasterize(area, resolution, ctx => terrainArt(ctx, battle, hollow,material))
    const depth = previous?.depth ?? this.rasterize(battle.bounds, .84, ctx => region ? paintHabitat(ctx,battle.bounds,region) :
      paintRoomDepth(ctx, battle.room, battle.bounds, hollow, battle.room.region === 'tidal'))
    const art = { shell: shell ? { layer: shell, area } : undefined, depth,material,landmark,sparrow:this.sparrow }
    this.scenery = { room: battle.room, art }
    return art
  }

  private follow(battle: Battle, reset: boolean) {
    const { bodyCenter, bounds } = battle
    const { screen, safe } = this.viewport
    const w = screen.w / COMBAT_ZOOM, h = screen.h / COMBAT_ZOOM
    const cameraAxis = (origin: number, length: number, span: number, focus: number, previous: number,
      bias: number, leading: number, trailing: number) => {
      const first = origin - leading / COMBAT_ZOOM
      const last = origin + length + trailing / COMBAT_ZOOM - span
      if (first >= last) return origin + length * bias - span * bias
      const desired = reset ? focus - span * bias : clamp(previous, focus - span * .72, focus - span * .28)
      return clamp(desired, first, last)
    }
    this.camera.x = cameraAxis(bounds.x, bounds.w, w, bodyCenter.x, this.camera.x, .5,
      safe.x - screen.x + 16, screen.x + screen.w - safe.x - safe.w + 16)
    this.camera.y = cameraAxis(bounds.y, bounds.h, h, bodyCenter.y, this.camera.y, .63,
      safe.y - screen.y + 49, screen.y + screen.h - safe.y - safe.h + 69)
  }

  private updateEffects(battle: Battle | undefined, now: number) {
    if (battle !== this.previousBattle) {
      this.previousBattle = battle
      this.renderedTick = -1
      this.effects.length = 0
    }
    this.effects = this.effects.filter(effect => now - effect.began < effect.duration)
    if (!battle || battle.tick <= this.renderedTick) return
    for (const event of battle.visuals) {
      if (event.tick <= this.renderedTick || event.kind === 'windup' || event.kind === 'chargeLevel') continue
      if (event.kind === 'hurt' || event.kind === 'guard') continue
      if (event.kind === 'hit' && event.amount && event.subject !== undefined) {
        const previous = this.effects.find(effect => effect.kind === 'hit' && effect.subject === event.subject && effect.amount)
        if (previous?.amount) {
          if (now - previous.began < 115) {
            previous.amount += event.amount
            if (!previous.critical || event.critical) previous.color = event.color
            previous.critical ||= event.critical
            continue
          }
          previous.amount = undefined
        }
      }
      const duration = event.amount ? 560 : event.end ? 145 : event.kind === 'element' ? 315 :
        event.kind === 'fire' || event.kind === 'ricochet' ? 160 : event.kind === 'clear' || event.kind === 'phase' ? 420 : 210
      this.effects.push({ ...event, began: now, duration })
    }
    if (this.effects.length > 24) this.effects.splice(0, this.effects.length - 24)
    this.renderedTick = battle.tick
  }
}
