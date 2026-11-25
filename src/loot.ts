import { expeditionGearIds } from './armory-additions.ts'
import { counterpointIds, regionalInstruments } from './counterpoint-gear.ts'
import { localWayfarerGear, wayfarerIds } from './wayfarer-gear.ts'
import {localTempoGear,tempoIds} from './tempo-gear.ts'
import {ensembleIds,localEnsembles} from './ensemble-gear.ts'
import {marginIds,localMargins} from './margin-gear.ts'
import {markNames,poolNames} from './score-margins.ts'
import {bellTerms} from './answering-bells.ts'
import { refrainNames, songbookGearIds } from './songbook-gear.ts'
import { SHOWCASE_CAMPAIGN } from './campaign.ts'
import { feel, TICK_MS } from './config.ts'
import { accessories, chargeAttacks, chargeById, loadoutFromInstrument, resolveLoadout, shotCurve, shotHeadings, shotOutput, tapAttacks, type GearSlot, type Loadout, type Room, type Shot } from './content.ts'
import { affixById, affixes, elementArt } from './gear-effects.ts'
import { randomSource } from './math.ts'
import { COUNTERPOINT_LAYOUT, ENSEMBLE_LAYOUT, EXPEDITION_LAYOUT, MARGIN_LAYOUT, SONGBOOK_LAYOUT, TEMPO_LAYOUT, WAYFARER_LAYOUT } from './room-cards.ts'
import { equipment, gearSlots, type Offer, type Run } from './save.ts'

export const slotLabels = { tap: '点射', charge: '蓄射', accessory: '饰品', pair: '整套乐器' }

export function applyOffer(loadout: Loadout, offer: Offer): Loadout {
  const { affixes: old, ...base } = loadout
  const rolls = { ...old }
  if (offer.slot === 'pair') {
    delete rolls.tap
    delete rolls.charge
    return { ...loadoutFromInstrument(offer.id), accessory: base.accessory,
      ...(Object.keys(rolls).length ? { affixes: rolls } : {}) }
  }
  delete rolls[offer.slot]
  if (offer.affixes?.length) rolls[offer.slot] = [...offer.affixes]
  return { ...base, [offer.slot]: offer.id, ...(Object.keys(rolls).length ? { affixes: rolls } : {}) }
}

const ms = (ticks: number) => Math.round(ticks * TICK_MS)
const decimal = (value: number) => Number(value.toFixed(2))
const shotRange = (shot: Shot) => Math.round(shot.speed * (shot.life ?? 165) * TICK_MS / 1000)

export function equipmentCard(loadout: Readonly<Loadout>, slot: Offer['slot']) {
  const stats = resolveLoadout(loadout)
  const definition = equipment(slot, slot === 'pair' ? loadout.tap : loadout[slot])!
  const attack = slot === 'charge' ? stats.charge : stats.tap
  const guard = slot === 'charge' && stats.charge.mode === 'guard'
  const defense = [stats.shield ? `盾 ${stats.shield}` : '', stats.parry ? '闪' : ''].filter(Boolean).join('/')
  const times = `首级 ${stats.chargeTimes[0]} ms · 满蓄 ${stats.chargeTimes[stats.chargeTimes.length - 1]} ms`
  const shot = slot === 'tap' || slot === 'charge' && !guard ? attack.shot : undefined
  const attributes = []
  if (shot) {
    const mode = slot === 'charge' ? stats.charge.mode : undefined
    const volley = decimal(shot.damage) + ' × ' + shot.count
    const damage = mode === 'ring' ? `${volley} + ${decimal(shot.damage + 1)}` : volley
    const range = mode === 'orbit' ? `环绕半径 28 · 射程 ${shotRange(shot)}` :
      shot.ricochet ? `射程 ${shotRange(shot)} · 反弹 1 次` :
      shot.splash ? `射程 ${shotRange(shot)} · 震击 ${decimal(shot.damage * shot.splash.scale)}` :
      `射程 ${shotRange(shot)} · 贯穿 ${shot.pierce}`
    attributes.push(`${slot === 'charge' ? '一级' : ''}伤害 ${damage}`, range,
      slot === 'tap' ? `耗弹 ${stats.tap.ammoCost} · 间隔 ${ms(attack.cooldown)} ms` : times)
  } else if (guard) attributes.push(defense, times)
  const headings = shot && shotHeadings(0, shot)
  const pattern = shot && headings ? { headings, sequential: shot.gap > 0, radial: shot.spread === 360,
    phrase: shot.phrase?.kind, falling: !!shot.gravity,
    curve: shot.curve ?? 0, curves: shot.mirrorCurve ? headings.map((_, index) => shotCurve(shot, index)) : undefined,
    splash: !!shot.splash, ricochet: !!shot.ricochet,wallAnswer:shot.wallAnswer, aimed: slot === 'charge' && stats.charge.mode === 'ring' } : undefined
  const labels = slot === 'pair' ? [] : (loadout.affixes?.[slot] ?? []).map(id => affixById(id)!.label)
  return { id: definition.id, slot, name: definition.name, family: definition.family, detail: definition.notes,
    color: definition.color, attributes, pattern, affixes: labels }
}

export function loadoutAttributes(loadout: Readonly<Loadout>, slot: GearSlot) {
  const stats = resolveLoadout(loadout)
  const percent = (value: number) => Math.round(value * 100) + '%'
  const attribute = (label: string, score: number, value = Number.isNaN(score) ? '—' : String(decimal(score))) => ({ label, score, value })
  const shot = slot === 'charge' ? stats.charge.mode === 'guard' ? undefined : stats.charge.shot : stats.tap.shot
  const groups = [
    [attribute('攻击力', shot?.damage ?? NaN), attribute('弹速', shot?.speed ?? NaN), attribute('射程', shot ? shotRange(shot) : NaN)],
    [attribute('暴击率', stats.critChance, percent(stats.critChance)), attribute('暴击伤害', stats.critPower, percent(stats.critPower))],
    [attribute('蓄力等级上限', stats.chargeTimes.length, `${stats.chargeTimes.length} 级`), attribute('蓄力速度', stats.chargeSpeed, percent(stats.chargeSpeed))],
    [attribute('箭矢最大值', stats.maxAmmo), attribute('箭矢补充速度', -stats.ammoRegenTicks, percent(28 / stats.ammoRegenTicks))],
  ] as const
  const critical = { 'low-life': '残血必暴击', jump: '起跳必暴击', stomp: '踩踏后必暴击', 'low-ammo': '少弹必暴击', 'full-ammo': '满弹必暴击' }
  const effects = [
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
  const currentIds = offer.slot === 'pair' ? [] : loadout.affixes?.[offer.slot] ?? []
  const incomingIds = offer.affixes ?? []
  const affixChanges = { lost: currentIds.map(id => !incomingIds.includes(id)), gained: incomingIds.map(id => !currentIds.includes(id)) }
  return { slot: offer.slot, slotLabel: slotLabels[offer.slot], current: equipmentCard(loadout, offer.slot),
    incoming: equipmentCard(replacement, offer.slot), replacement, affixChanges }
}

/** Generate room rewards from stable IDs, skipping equipped gear and offers being replaced. */
export function buildOffers(run: Run, room: Room, bonus: number, previous: readonly Offer[] = []): Offer[] {
  const rng = randomSource(run.seed ^ Math.imul(run.depth + 1, 0x9e3779b1) ^ (previous.length ? 0x4a97c82e : 0))
  if (run.campaign !== SHOWCASE_CAMPAIGN) {
    const alternatives = room.rewardIds.filter(id => id !== run.loadout.tap)
    const items = alternatives.length ? alternatives : room.rewardIds
    return items.length ? [{ slot: 'pair', id: items[Math.floor(rng() * items.length)] }] : []
  }
  if (run.depth === 0 && !previous.length) return [{ slot: 'tap', id: 'reed' }, { slot: 'charge', id: 'reed' }]

  const catalog = { tap: tapAttacks, charge: chargeAttacks, accessory: accessories }
  const allowed = (gear: { id: string; chestOnly?: true }) => !gear.chestOnly &&
    ((run.layout ?? 0) >= EXPEDITION_LAYOUT || !expeditionGearIds.has(gear.id)) &&
    ((run.layout ?? 0) >= SONGBOOK_LAYOUT || !songbookGearIds.has(gear.id)) &&
    ((run.layout ?? 0) >= COUNTERPOINT_LAYOUT || !counterpointIds.has(gear.id)) &&
    ((run.layout ?? 0) >= WAYFARER_LAYOUT || !wayfarerIds.has(gear.id)) &&
    ((run.layout ?? 0) >= TEMPO_LAYOUT || !tempoIds.has(gear.id)) &&
    ((run.layout ?? 0) >= ENSEMBLE_LAYOUT || !ensembleIds.has(gear.id)) &&
    ((run.layout ?? 0) >= MARGIN_LAYOUT || !marginIds.has(gear.id))
  const common = gearSlots.flatMap(slot => catalog[slot].filter(item => (run.depth >= 2 || item.id !== run.loadout[slot]) &&
    allowed(item) && (slot === 'accessory' ? item.id !== 'plain' : room.rewardIds.includes(item.id)))
    .map(item => ({ slot, id: item.id })))
  const advanced = gearSlots.flatMap(slot => catalog[slot].filter(item => item.id !== run.loadout[slot] && allowed(item) &&
    !common.some(offer => offer.slot === slot && offer.id === item.id) && (slot !== 'accessory' || item.id !== 'plain'))
    .map(item => ({ slot, id: item.id })))
  const distinct = (items: typeof common) => items.filter(item => !previous.some(old => old.slot === item.slot && old.id === item.id))
  const pick = (items: typeof common) => items.length ? items[Math.floor(rng() * items.length)] : undefined
  const firstPool = distinct(common)
  const reserve = distinct(advanced)
  const regional = (run.layout ?? 0) >= COUNTERPOINT_LAYOUT
  const region = room.region ?? 'wind'
  const local = regional && run.depth >= 2 ? [...(regionalInstruments[region] ?? []),
    ...((run.layout ?? 0) >= WAYFARER_LAYOUT ? localWayfarerGear[region] ?? [] : []),
    ...((run.layout ?? 0) >= TEMPO_LAYOUT ? localTempoGear[region] ?? [] : []),
    ...((run.layout ?? 0) >= ENSEMBLE_LAYOUT ? localEnsembles[region] ?? [] : []),
    ...((run.layout ?? 0) >= MARGIN_LAYOUT ? localMargins[region] ?? [] : [])] : undefined
  const favored = local && rng() < .46 ? pick([...firstPool,...reserve].filter(offer=>local.includes(offer.id))) : undefined
  const first = favored ?? pick(run.depth === 1 ? firstPool.filter(offer => offer.slot === 'accessory') :
    run.depth > 1 && rng() < .4 ? reserve : firstPool) ?? pick(firstPool) ?? pick(reserve)
  if (!first) return []
  const withRolls = (offer: typeof first): Offer => {
    const guard = offer.slot === 'charge' && chargeById(offer.id)?.mode === 'guard'
    const paired = regional ? resolveLoadout(applyOffer(run.loadout, offer)) : undefined
    const innate = paired && offer.slot !== 'accessory' ? paired[offer.slot === 'tap' ? 'tapElements' : 'chargeElements'] : []
    const options = affixes.filter(affix => affix.slots.includes(offer.slot) &&
      !(affix.element?.kind === 'inflict' && innate.some(effect => effect.kind === 'inflict' && effect.value >= 1 && effect.element === affix.element!.element)) &&
      (!guard || !affix.element && !affix.stats?.attack && !affix.stats?.chargeLevels && !affix.stats?.parry))
    const available = gearSlots.filter(slot => slot !== offer.slot).flatMap(slot => run.loadout.affixes?.[slot] ?? [])
      .map(id => affixById(id)?.element).filter(effect => effect?.kind === 'inflict')
    if (paired) available.push(...[...paired.tapElements,...paired.chargeElements].filter(effect => effect.kind === 'inflict'))
    const usable = (pool: typeof options, added?: typeof options[number]) => pool.filter(affix =>
      affix !== added && (affix.element?.kind !== 'bonus' ||
        available.some(effect => effect?.element === affix.element?.element) ||
        added?.element?.kind === 'inflict' && added.element.element === affix.element.element))
    const primary = usable(options)
    const initial = primary[Math.floor(rng() * primary.length)]
    const selected = [initial]
    if (run.depth >= 3 || bonus) {
      const pool = usable(options, initial)
      const compatible = initial.element?.kind === 'inflict'
        ? pool.filter(affix => affix.element?.element === initial.element?.element) : []
      const candidates = compatible.length && rng() < .5 ? compatible : pool
      selected.push(candidates[Math.floor(rng() * candidates.length)])
    }
    const equipped = run.loadout.affixes?.[offer.slot]
    if (offer.id === run.loadout[offer.slot] && equipped?.length === selected.length && selected.every(affix => equipped.includes(affix.id))) {
      const keep = selected.length > 1 ? initial : undefined
      const alternative = usable(options, keep).find(affix => !equipped.includes(affix.id))
      if (alternative) selected[selected.length - 1] = alternative
    }
    return { ...offer, affixes: selected.map(affix => affix.id) }
  }
  if (room.kind !== 'boss' && !bonus && previous.length < 2) return [withRolls(first)]
  const otherSlot = (offer: Offer) => offer.slot !== first.slot
  const second = pick(reserve.filter(otherSlot)) ?? pick(firstPool.filter(otherSlot))
  return (second ? [first, second] : [first]).map(withRolls)
}
