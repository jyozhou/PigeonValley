import { SHOWCASE_CAMPAIGN } from './campaign.ts'
import { TICK_MS } from './config.ts'
import { accessories, bellEdition, instrumentById, pickGear, resolveLoadout, returnBell, shotCurve, shotHeadings, shotOutput, STARTER_LOADOUT, tapAttacks, type GearSlot, type Loadout, type Room, type Shot } from './content.ts'
import { affixById } from './gear-effects.ts'
import { randomSource } from './math.ts'
import { equipment, gearSlots, type Offer, type Run } from './save.ts'

export const slotLabels = { weapon: '武器', tap: '点射', charge: '蓄射', accessory: '饰品' }

export function equippedOffer(loadout: Readonly<Loadout>, slot: GearSlot): Offer {
  const affixes = loadout.affixes?.[slot]
  return { slot, id: loadout[slot], ...(slot === 'weapon' ? { weaponRoll: loadout.weaponRoll } : {}),
    ...(affixes?.length ? { affixes: [...affixes] } : {}) }
}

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
  if (!definition) return { id:'', slot, name:'未装备', family:'空栏', detail:'', color:'#abb7bf', attributes:[], attacks:[], fullChargeTime:'', affixes:[] as string[], pattern:undefined }
  const shot = slot !== 'accessory' ? stats.tap.shot : undefined
  const weapon = shot && instrumentById(definition.id)
  const charge = stats.charge.shot.damage
  const maxPower = stats.bellRank ? charge * returnBell.damageSteps[returnBell.damageSteps.length-1] :
    shotOutput(stats.charge.shot,stats.chargeTimes.length).damage
  const damageRange = `${decimal(charge)}–${decimal(maxPower)}`
  const attacks = weapon && shot ? [
    { label:'点射', description:weapon.techniques.tap, damage:String(decimal(shot.damage)) },
    { label:'蓄力', description:weapon.techniques.charge, damage:damageRange },
  ] : []
  const fullChargeTime = decimal(stats.chargeTimes.at(-1)!/1000)+' 秒'
  const attributes = shot ? [
    ...(shot.shape?.kind==='beam' || shot.shape?.kind==='fan' ? [{label:'点射距离',value:String(shot.shape.reach)}] :
      [{label:'弹速',value:`${decimal(shot.speed)} / 秒`}, {label:'射程',value:String(shotRange(shot))}]),
    {label:'首级蓄力',value:decimal(stats.chargeTimes[0]/1000)+' 秒'}, {label:'满蓄耗时',value:fullChargeTime},
    ...(stats.bellRank ? [{label:'普通斩距离',value:String(returnBell.ordinary.reach)},{label:'超级斩距离',value:String(returnBell.super.reach)}] : []),
  ] : []
  const headings = shot && shotHeadings(0, shot)
  const pattern = shot && headings ? { headings, sequential: shot.gap > 0, radial: shot.spread === 360,
    phrase: shot.phrase?.kind, falling: !!shot.gravity,
    curve: shot.curve ?? 0, curves: shot.mirrorCurve ? headings.map((_, index) => shotCurve(shot, index)) : undefined,
    splash: !!shot.splash, ricochet: !!shot.ricochet,wallAnswer:shot.wallAnswer, aimed: false } : undefined
  const labels = (loadout.affixes?.[slot] ?? []).map(id => affixById(id)!.label)
  return { id: definition.id, slot, name: definition.name, family: definition.family, detail: definition.notes,
    color: definition.color, attacks, fullChargeTime, attributes, pattern, affixes: labels }
}

export function loadoutAttributes(loadout: Readonly<Loadout>) {
  const stats = resolveLoadout(loadout)
  const percent = (value: number) => Math.round(value * 100) + '%'
  const attribute = (label: string, score: number, value = Number.isNaN(score) ? '—' : String(decimal(score))) => ({ label, score, value })
  const base = instrumentById(loadout.weapon)?.charge.damage
  const ratio = base ? stats.charge.shot.damage / base : 1
  const groups = [
    [attribute('攻击力', ratio, percent(ratio))],
    [attribute('暴击率', stats.critChance, percent(stats.critChance)), attribute('暴击伤害', stats.critPower, percent(stats.critPower))],
    [attribute('蓄力等级上限', stats.chargeTimes.length, `${stats.chargeTimes.length} 级`), attribute('蓄力速度', stats.chargeSpeed, percent(stats.chargeSpeed))],
    [attribute('箭矢最大值', stats.maxAmmo), attribute('箭矢补充速度', -stats.ammoRegenTicks, percent(28 / stats.ammoRegenTicks))],
  ] as const
  return { groups }
}

export interface GearTrait { name: string; detail: string }
const bellTraits: readonly GearTrait[] = [
  { name: '风眼回声', detail: '铃羽命中留下 3 秒羽印。满蓄出现风眼，回旋斩擦过风眼，可免蓄追加一次最强普通斩。' },
  { name: '惊羽破印', detail: '起跳时射出铃羽。回旋斩击中带羽印的敌人会消耗羽印，追加两倍基础攻击伤害。' },
  { name: '五羽齐鸣', detail: '回旋斩穿过风眼时，风眼向四周散出五枚铃羽，命中也能留下羽印。' },
  { name: '余音叠奏', detail: '满蓄松手额外存一次普通斩。每斩首次命中有 20% 概率存一次超级斩。最多存两次普通斩和一次超级斩，超级斩优先。' },
  { name: '风眼续鸣', detail: '穿眼后收招时，身旁会再开一枚持续 1.5 秒的风眼。让下一斩经过，就能接续。' },
]
const neutralGroups = loadoutAttributes(STARTER_LOADOUT).groups

export function itemSummary(offer: Offer) {
  const { slot, id } = offer
  const item = equipment(slot, id)
  const traits: GearTrait[] = []
  const stats: { label: string; value: string }[] = []
  if (item) {
    const rank = bellEdition(id)?.rank
    if (rank) traits.push(...bellTraits.slice(0, rank))
    else if (item.notes) traits.push({ name: instrumentById(id)?.traitName ?? item.name, detail: item.notes })
    for (const id of offer.affixes ?? []) {
      const affix = affixById(id)
      if (affix) traits.push({ name: affix.badge, detail: affix.label })
    }
    const isolated = loadoutAttributes(applyOffer(STARTER_LOADOUT, offer))
    isolated.groups.forEach((group, i) => group.forEach((row, j) => {
      const base = neutralGroups[i][j]
      if (slot === 'weapon' && (row.label === '攻击力' || row.label === '蓄力速度')) stats.push(row)
      else if (row.value !== base.value) {
        const delta = parseFloat(row.value) - parseFloat(base.value)
        stats.push({ label: row.label, value: (delta > 0 ? '+' : '') + decimal(delta) + (row.value.includes('%') ? '%' : '') })
      }
    }))
  }
  return { id, slot, name: item?.name ?? '未装备', color: item?.color ?? '#abb7bf', stats, traits }
}

/** Another copy of a weapon may have a different, seed-stable roll. */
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
  const pick = (items: typeof common) => pickGear(items,rng)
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
