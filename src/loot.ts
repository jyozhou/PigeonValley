import {markNames,poolNames} from './score-margins.ts'
import {bellTerms} from './answering-bells.ts'
import { refrainNames } from './songbook-gear.ts'
import { SHOWCASE_CAMPAIGN } from './campaign.ts'
import { feel, TICK_MS } from './config.ts'
import { accessories, resolveLoadout, shotCurve, shotHeadings, shotOutput, tapAttacks, type GearSlot, type Loadout, type Room, type Shot } from './content.ts'
import { affixById, elementArt } from './gear-effects.ts'
import { randomSource } from './math.ts'
import { equipment, gearSlots, type Offer, type Run } from './save.ts'

export const slotLabels = { weapon: '武器', tap: '点射', charge: '蓄射', accessory: '饰品' }

export function applyOffer(loadout: Loadout, offer: Offer): Loadout {
  const { affixes: old, ...base } = loadout
  const rolls = { ...old }
  if (offer.slot === 'weapon') base.weaponRoll = offer.weaponRoll
  delete rolls[offer.slot]
  if (offer.affixes?.length) rolls[offer.slot] = [...offer.affixes]
  return { ...base, [offer.slot]: offer.id, ...(Object.keys(rolls).length ? { affixes: rolls } : {}) }
}

const decimal = (value: number) => Number(value.toFixed(2))
const shotRange = (shot: Shot) => Math.round(shot.speed * (shot.life ?? 165) * TICK_MS / 1000)

export function equipmentCard(loadout: Readonly<Loadout>, slot: Offer['slot']) {
  const stats = resolveLoadout(loadout)
  const definition = equipment(slot, loadout[slot])
  if (!definition) return { id:'', slot, name:'未装备', family:'空栏', detail:'', color:'#abb7bf', attributes:[] as string[], affixes:[] as string[], pattern:undefined }
  const shot = slot !== 'accessory' ? stats.tap.shot : undefined
  const attributes = shot ? [
    `点射幻刃 ${decimal(shot.damage)} · 射程 ${shotRange(shot)}`,
    `蓄力回旋 ${decimal(stats.charge.shot.damage)} 起 · 满蓄穿眼可追加`,
    `首级 ${stats.chargeTimes[0]} ms · 满蓄 ${stats.chargeTimes.at(-1)} ms`,
  ] : []
  const headings = shot && shotHeadings(0, shot)
  const pattern = shot && headings ? { headings, sequential: shot.gap > 0, radial: shot.spread === 360,
    phrase: shot.phrase?.kind, falling: !!shot.gravity,
    curve: shot.curve ?? 0, curves: shot.mirrorCurve ? headings.map((_, index) => shotCurve(shot, index)) : undefined,
    splash: !!shot.splash, ricochet: !!shot.ricochet,wallAnswer:shot.wallAnswer, aimed: false } : undefined
  const labels = (loadout.affixes?.[slot] ?? []).map(id => affixById(id)!.label)
  return { id: definition.id, slot, name: definition.name, family: definition.family, detail: definition.notes,
    color: definition.color, attributes, pattern, affixes: labels }
}

export function loadoutAttributes(loadout: Readonly<Loadout>, slot: GearSlot) {
  const stats = resolveLoadout(loadout)
  const percent = (value: number) => Math.round(value * 100) + '%'
  const attribute = (label: string, score: number, value = Number.isNaN(score) ? '—' : String(decimal(score))) => ({ label, score, value })
  const shot = stats.tap.id ? stats.tap.shot : undefined
  const groups = [
    [attribute('攻击力', stats.charge.id ? stats.charge.shot.damage : NaN), attribute('弹速', shot?.speed ?? NaN), attribute('射程', shot ? shotRange(shot) : NaN)],
    [attribute('暴击率', stats.critChance, percent(stats.critChance)), attribute('暴击伤害', stats.critPower, percent(stats.critPower))],
    [attribute('蓄力等级上限', stats.chargeTimes.length, `${stats.chargeTimes.length} 级`), attribute('蓄力速度', stats.chargeSpeed, percent(stats.chargeSpeed))],
    [attribute('箭矢最大值', stats.maxAmmo), attribute('箭矢补充速度', -stats.ammoRegenTicks, percent(28 / stats.ammoRegenTicks))],
  ] as const
  const critical = { 'low-life': '残血必暴击', jump: '起跳必暴击', stomp: '踩踏后必暴击', 'low-ammo': '少弹必暴击', 'full-ammo': '满弹必暴击' }
  const effects = [
    loadout.weapon === 'return-bell' && '幻刃命中标记 3 秒',
    loadout.weapon === 'return-bell' && '满蓄留下三秒风眼，回旋斩扫中可追加一次最强普通斩',
    stats.accessory.critical && critical[stats.accessory.critical],
    stats.accessory.refrain && refrainNames[stats.accessory.refrain],
    ...([['点射', stats.tap.shot], ['蓄射', stats.charge.shot]] as const).flatMap(([slot, shot]) => {
      const words = { return: '折返', fork: '分叉', bloom: '绽放', seek: '转向追敌', nest: '伏音' }
      return [shot.phrase && slot + words[shot.phrase.kind], shot.gravity && slot + '抛射',
        shot.wallAnswer && slot+(shot.wallAnswer==='rim'?'沿壁分响':'触顶落冰'),
        shot.passes && slot + '接传 ' + shot.passes + ' 次']
    }),
    ...([['点射',stats.tap], ['蓄射',stats.charge]] as const).flatMap(([name, gear]) =>
      [gear.accent && name + '每 ' + gear.accent.every + ' 次重拍', gear.echoOrigin && name + '琴影应答',
        gear.rhythm && name+'合拍 '+gear.rhythm.gaps.map(g=>decimal(g/60)).join('、')+' 秒',
        gear.bell && name+'悬铃 · '+bellTerms[gear.bell.voice],
        gear.impression && name+(gear.impression.kind==='mark'?'谱签 · '+markNames[gear.impression.voice]:'声场 · '+poolNames[gear.impression.voice]),
        gear.retrace && name + '倒奏航迹',gear.shot.tie && name + '架弦 · 跨距 ' + gear.shot.tie.span]),
    stats.charge.hush && (stats.charge.hush.reflect ? '回吹敌弹 ' : '消去敌弹 ') + stats.charge.hush.count + ' 枚',
    stats.charge.conduct && (stats.charge.conduct.way==='home'?'召回':'转向')+stats.charge.conduct.count+' 枚在途点射音',
    stats.tap.shot.ricochet && '点射反弹 1 次',
    stats.accessory.trait === 'near-note' && '近敌点射增伤', stats.accessory.trait === 'turn-chime' && '转向后蓄射贯穿',
    stats.charge.mode === 'ring' && '蓄射环射', stats.charge.mode === 'orbit' && '蓄射环绕',
    stats.charge.notesPerTier && `满蓄最多 ${shotOutput(stats.charge.shot, stats.chargeTimes.length, stats.charge.notesPerTier).count} 枚音弹`,
    stats.tap.shot.splash && `点射震击 ${decimal(stats.tap.shot.damage * stats.tap.shot.splash.scale)}`,
    stats.tap.shot.mirrorCurve && '点射双弧', stats.tap.shot.spread === 360 && '点射环射',
    stats.charge.shot.splash && `蓄射震击 ${decimal(stats.charge.shot.damage * stats.charge.shot.splash.scale)}`,
    stats.charge.shot.curve && '蓄射弧线',
    stats.charge.shot.ricochet && '蓄射反弹 1 次',
    stats.tap.shot.pierce > 0 && `点射贯穿 ${stats.tap.shot.pierce}`,
    stats.charge.mode !== 'guard' && stats.charge.shot.pierce > 0 && `蓄射贯穿 ${stats.charge.shot.pierce}`,
    stats.shield > 0 && `蓄力护盾 ${stats.shield} 层`, stats.parry && '蓄力闪避',
    stats.invulnerableTicks !== feel.invulnerableTicks && `受击保护 ${decimal(stats.invulnerableTicks / 60)} 秒`,
    stats.flightScale !== 1 && `飞行速度 ${percent(stats.flightScale)}`,
    stats.jumpShot > 0 && '起跳追音', stats.revenge > 0 && '受击反响', stats.stompBurst > 0 && '踩踏震波',
    stats.coinsBonus > 0 && `羽币收益 +${percent(stats.coinsBonus)}`, stats.bargain > 0 && `服务费 −${stats.bargain}`,
  ].filter((effect): effect is string => typeof effect === 'string')
  const effectNames = { inflict: '附着', bonus: '增伤', rupture: '爆发' }
  for (const source of ['tap', 'charge'] as const) {
    for (const { element, kind } of source === 'tap' ? stats.tapElements : stats.chargeElements) {
      effects.push(`${slotLabels[source]}${elementArt[element].name}${effectNames[kind]}`)
    }
  }
  return { groups, effects: [...new Set(effects)] }
}

export function previewOffer(loadout: Loadout, offer: Offer) {
  const replacement = applyOffer(loadout, offer)
  const currentIds = loadout.affixes?.[offer.slot] ?? []
  const incomingIds = offer.affixes ?? []
  const affixChanges = { lost: currentIds.map(id => !incomingIds.includes(id)), gained: incomingIds.map(id => !currentIds.includes(id)) }
  return { slot: offer.slot, slotLabel: slotLabels[offer.slot], current: equipmentCard(loadout, offer.slot),
    incoming: equipmentCard(replacement, offer.slot), replacement, affixChanges }
}

/** A white weapon can drop again with a different, seed-stable roll. */
export function buildOffers(run: Run, room: Room, bonus: number, previous: readonly Offer[] = []): Offer[] {
  const rng = randomSource(run.seed ^ Math.imul(run.depth + 1, 0x9e3779b1) ^ (previous.length ? 0x4a97c82e : 0))
  if (run.campaign !== SHOWCASE_CAMPAIGN) {
    const alternatives = room.rewardIds.filter(id => id !== run.loadout.weapon)
    const items = alternatives.length ? alternatives : room.rewardIds
    return items.length ? [{ slot: 'weapon', id: items[Math.floor(rng() * items.length)] }] : []
  }
  const catalog = { weapon: tapAttacks, accessory: accessories }
  const common = gearSlots.flatMap(slot => catalog[slot].filter(item => !item.chestOnly)
    .map(item => ({slot,id:item.id})))
  const distinct = (items: typeof common) => items.filter(item => !previous.some(old => old.slot === item.slot && old.id === item.id))
  const pick = (items: typeof common) => items.length ? items[Math.floor(rng() * items.length)] : undefined
  const firstPool = distinct(common)
  const first = pick(firstPool.length ? firstPool : common)
  if (!first) return []
  const withRolls = (offer: typeof first): Offer => {
    return offer.slot === 'weapon' ? { ...offer, weaponRoll: Math.floor(rng() * 20) } : offer
  }
  if (room.kind !== 'boss' && !bonus && previous.length < 2) return [withRolls(first)]
  const otherSlot = (offer: Offer) => offer.slot !== first.slot
  const second = pick(firstPool.filter(otherSlot))
  return (second ? [first, second] : [first]).map(withRolls)
}
