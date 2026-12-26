import { gearById } from './content.ts'
import { gearCards, lootStrip, type Game } from './game.ts'
import { drawGearGlyph } from './gear-art.ts'
import type { GearCard } from './loot.ts'
import { drawPortrait, type Artwork, gold, ink, mint, gained, muted, stroke, surface, threat,
  circle, line, plate, rect, ring, sparkle, text, wrappedText } from './paint.ts'

type Context = CanvasRenderingContext2D

export function potionIcon(ctx: Context, x: number, y: number) {
  plate(ctx, x - 7, y - 4, 14, 12, '#9d4c60', '#feb4c4', 3)
  rect(ctx, x - 3, y - 8, 6, 5, '#d2ad8e')
  rect(ctx, x - 1, y - 2, 2, 7, '#ffdfd5')
  rect(ctx, x - 3, y, 6, 2, '#ffdfd5')
}

function lootRow(ctx: Context, game: Game) {
  const { x, y, w, h } = lootStrip
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  for (const tile of game.lootTiles) {
    const { x: left, w: width } = tile.bounds
    const top = y + Number(tile.pressed)
    const selected = tile.selected
    plate(ctx, left, top, width, h - 1, selected ? '#394748' : '#22364c', selected ? gold : stroke)
    if (tile.kind === 'heal') {
      potionIcon(ctx, left + 21, top + 24)
      text(ctx, '血瓶', left + 43, top + 16, 14, threat, 'left', true)
      text(ctx, '恢复 '+tile.amount+' 生命', left + 43, top + 34, 11, ink)
    } else {
      const {slot, id} = tile.offer
      const gear = gearById(slot, id)!
      drawGearGlyph(ctx, left + 21, top + 24, slot, id, gear.color, 29)
      text(ctx, gear.name, left + 43, top + 16, 14, gear.color, 'left', true, width - 48)
      const label = tile.previous ? '换下的装备' : tile.unread ? '新掉落' : selected ? '正在查看' : gear.family
      text(ctx, label, left + 43, top + 34, 11, tile.unread || selected ? gold : muted)
    }
  }
  ctx.restore()
  const max = game.lootMaxScroll
  if (max > 0) {
    const thumb = Math.max(20, w * w / (w + max))
    rect(ctx, x, y + h + 4, w, 3, '#34495d')
    rect(ctx, x + (w - thumb) * game.lootScroll / max, y + h + 4, thumb, 3, mint)
  } else if (game.lootCount === 1) {
    text(ctx, game.potionPreview ? '离开后无法带走血瓶' : '换下的装备会留在本房', 244, y + 24, 12, muted, 'center')
  }
}

function instrument(ctx: Context, gear: GearCard, caption: string, before?: GearCard) {
  const {x, y, w, h} = before ? gearCards.incoming : gearCards.current
  const cx = x + w / 2
  plate(ctx, x, y, w, h, before ? '#243644' : '#1b2d42', before ? '#bea172' : '#48677b', 9)
  text(ctx, caption, cx, y + 18, 12, before ? gold : mint, 'center', true)
  circle(ctx, cx, y + 55, 24, '#142438')
  ring(ctx, cx, y + 55, 24, '#587480')
  drawGearGlyph(ctx, cx, y + 54, gear.slot, gear.id, gear.color, 40)
  text(ctx, gear.name, cx, y + 92, 17, gear.color, 'center', true, w - 18)
  line(ctx, x + 13, y + 108, x + w - 13, y + 108, '#55727c77')
  gear.metrics.forEach((item, i) => {
    // A multi-note attack or a different technique may not land every hit.
    const base = before?.metrics[i]
    const delta = base && base.count === item.count && base.value !== item.value ? Math.sign(item.score - base.score) : 0
    const improvement = item.lowerBetter ? -delta : delta
    const at = y + 123 + i * 21
    const marker = delta > 0 ? '↑ ' : delta < 0 ? '↓ ' : ''
    text(ctx, item.label, x + 11, at, 12, muted)
    text(ctx, marker + item.value, x + w - 11, at, 13, improvement > 0 ? gained : improvement < 0 ? threat : ink, 'right', true, 81)
  })
  if (gear.traits.length <= 2) {
    const technique = gear.attacks[1]
    if (technique) wrappedText(ctx, technique.description, x + 12, y + 251, w - 24, ink, 3, 12)
  }
}

function character(ctx: Context, game: Game, portrait?: Artwork) {
  const {x, y, w, h} = gearCards.incoming
  const cx = x + w / 2
  plate(ctx, x, y, w, h, '#1c3447', '#48677b', 9)
  ring(ctx, cx, y + 109, 63, '#81a7ad52')
  sparkle(ctx, cx - 54, y + 64, 5, '#a8d8c7')
  sparkle(ctx, cx + 54, y + 156, 6, gold)
  if (portrait) drawPortrait(ctx, portrait, { x: x + 6, y: y + 15, w: w - 12, h: 190 })
  text(ctx, '阿翎', cx, y + 221, 19, ink, 'center', true)
  const hp = game.battle?.player.hp ?? game.run?.hp ?? game.maxHp
  text(ctx, '生命  '+hp+' / '+game.maxHp, cx, y + 252, 14, threat, 'center')
  text(ctx, '点按特性查看说明', cx, y + 282, 12, mint, 'center')
}

export function equipmentPage(ctx: Context, game: Game, portrait?: Artwork) {
  const loot = game.scene === 'collection'
  const shop = game.collectionKind === 'shop'
  const { current, incoming } = game.itemCards
  const potion = game.potionPreview
  const hp = game.battle?.player.hp ?? game.run?.hp ?? game.maxHp
  plate(ctx, 10, 10, 340, 622, surface, '#668399', 10)
  text(ctx, shop ? '商店装备' : loot ? '本房掉落' : '角色装备', 23, 42, 22, ink, 'left', true)
  if (shop) text(ctx, '羽币 '+game.purse+'    售价 '+game.shopGearPrice, 333, 42, 14, gold, 'right', true)
  else if (loot) text(ctx, '生命  '+hp+' / '+game.maxHp, 333, 42, 14, threat, 'right', true)
  else text(ctx, current.family, 333, 42, 13, mint, 'right')
  instrument(ctx, current, '已装备')
  if (incoming) instrument(ctx, incoming, shop ? '在售' : '待更换', current)
  else if (potion) {
    const {x, y, w, h} = gearCards.incoming
    plate(ctx, x, y, w, h, '#303246', '#ad7888', 8)
    ctx.save()
    ctx.translate(x + w/2, y + 92)
    ctx.scale(3, 3)
    potionIcon(ctx, 0, 0)
    ctx.restore()
    text(ctx, '血瓶', x + w/2, y + 148, 20, threat, 'center', true)
    const restored = Math.min(game.maxHp, hp + potion.amount)
    text(ctx, hp === restored ? '生命已满' : '生命 '+hp+' → '+restored, x + w/2, y + 194, 15, hp === restored ? muted : gained, 'center')
  } else character(ctx, game, portrait)

  const selected = game.activeTrait
  const focus = selected ? game.itemCards[selected.side]! : incoming ?? current
  const tip = selected?.trait ?? focus.traits.at(-1)
  plate(ctx, 20, 392, 320, 119, '#112236', '#415f70', 7)
  const healing = potion && !selected
  const heading = healing ? '即时恢复' : (tip?.name ?? focus.name)
  text(ctx, heading, 33, 413, 15, healing ? threat : focus.color, 'left', true)
  text(ctx, healing ? '' : focus.name, 325, 413, 12, muted, 'right')
  const detail = healing ? '使用后立刻恢复 '+potion.amount+' 点生命，最多恢复到 '+game.maxHp+' 点。' : tip?.detail ?? focus.detail
  wrappedText(ctx, detail, 33, 439, 294, ink, 4, 14)
  if (!loot) {
    const tap = current.attacks[0]
    if (tap) text(ctx, '点射  ·  '+tap.description, 180, 533, 13, mint, 'center', false, 310)
  } else if (shop) {
    text(ctx, '购买后立即装备，旧装备留在商店旁', 180, 546, 13, muted, 'center')
    if (game.purse < game.shopGearPrice) text(ctx, '还差 '+(game.shopGearPrice-game.purse)+' 羽币', 247, 606, 14, gold, 'center')
  } else {
    lootRow(ctx, game)
    if (potion && hp === game.maxHp) text(ctx, '生命已满', 247, 606, 14, muted, 'center')
  }
}
