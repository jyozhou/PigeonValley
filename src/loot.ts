import { SHOWCASE_CAMPAIGN } from './campaign.ts'
import { TICK_MS } from './config.ts'
import { gearById, gearCatalog, gearSlots, instrumentById, pickGear, resolveLoadout, returnBell, shotOutput, type GearSlot, type Loadout, type Shot } from './content.ts'
import { randomSource } from './math.ts'
import type { Offer, Run } from './save.ts'

export const slotLabels = { weapon: '武器', accessory: '饰品' }

export function equippedOffer(loadout: Readonly<Loadout>, slot: GearSlot): Offer {
  return { slot, id: loadout[slot], ...(slot === 'weapon' ? { weaponRoll: loadout.weaponRoll } : {}) }
}

export function applyOffer(loadout: Loadout, offer: Offer): Loadout {
  return { ...loadout, [offer.slot]: offer.id, ...(offer.slot === 'weapon' ? { weaponRoll: offer.weaponRoll } : {}) }
}

const decimal = (value: number) => Number(value.toFixed(2))
const shotRange = (shot: Shot) => Math.round(shot.speed * (shot.life ?? 165) * TICK_MS / 1000)

export function equipmentCard(loadout: Readonly<Loadout>, slot: Offer['slot']) {
  const stats = resolveLoadout(loadout)
  const definition = gearById(slot, loadout[slot])
  if (!definition) return { id:'', slot, name:'未装备', family:'空栏', detail:'', color:'#abb7bf', attributes:[], attacks:[], traits:[] as GearTrait[], metrics:[] as GearMetric[], fullChargeTime:'' }
  const shot = slot !== 'accessory' ? stats.tap.shot : undefined
  const weapon = shot && instrumentById(definition.id)
  const charge = stats.charge.shot.damage
  const full = stats.bellRank ? { count: 1, damage: charge * returnBell.damageSteps.at(-1)! } :
    shotOutput(stats.charge.shot, stats.chargeTimes.length, stats.charge.notesPerTier)
  const damageRange = `${decimal(charge)}–${decimal(full.damage)}`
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
  const traits = stats.bellRank && weapon ? bellTraits.slice(0, stats.bellRank) :
    definition.notes ? [{ name: weapon?.traitName ?? definition.name, detail: definition.notes }] : []
  const metrics: GearMetric[] = shot ? [
    { label:'点射伤害', score:shot.damage, value:String(decimal(shot.damage)) },
    { label:'点射间隔', score:stats.tap.cooldown, lowerBetter:true, value:decimal(stats.tap.cooldown * TICK_MS / 1000)+' 秒' },
    { label:'满蓄伤害', score:full.damage, count:full.count, value:decimal(full.damage)+(full.count > 1 ? ' × '+full.count : '') },
    { label:'满蓄耗时', score:stats.chargeTimes.at(-1)!, lowerBetter:true, value:fullChargeTime },
  ] : []
  return { id: definition.id, slot, name: definition.name, family: definition.family, detail: definition.notes,
    color: definition.color, attacks, fullChargeTime, attributes, traits, metrics }
}

interface GearMetric { label: string; score: number; value: string; count?: number; lowerBetter?: boolean }
export type GearCard = ReturnType<typeof equipmentCard>
export interface GearTrait { name: string; detail: string }
const bellTraits: readonly GearTrait[] = [
  { name: '风眼回声', detail: '铃羽命中留下 3 秒羽印。满蓄出现风眼，回旋斩擦过风眼，可免蓄追加一次最强普通斩。' },
  { name: '惊羽破印', detail: '起跳时射出铃羽。回旋斩击中带羽印的敌人会消耗羽印，追加两倍基础攻击伤害。' },
  { name: '五羽齐鸣', detail: '回旋斩穿过风眼时，风眼向四周散出五枚铃羽，命中也能留下羽印。' },
  { name: '余音叠奏', detail: '满蓄松手额外存一次普通斩。每斩首次命中有 20% 概率存一次超级斩。最多存两次普通斩和一次超级斩，超级斩优先。' },
  { name: '风眼续鸣', detail: '穿眼后收招时，身旁会再开一枚持续 1.5 秒的风眼。让下一斩经过，就能接续。' },
]
/** Another copy of a weapon may have a different, seed-stable roll. */
export function buildOffers(run: Run, previous: readonly Offer[] = []): Offer[] {
  if (run.campaign !== SHOWCASE_CAMPAIGN) return []
  const rng = randomSource(run.seed ^ Math.imul(run.depth + 1, 0x9e3779b1) ^ (previous.length ? 0x4a97c82e : 0))
  const common = gearSlots.flatMap(slot => gearCatalog[slot].map(item => ({slot,id:item.id})))
  const available = common.filter(item => !previous.some(old => old.slot === item.slot && old.id === item.id))
  const item = pickGear(available.length ? available : common, rng)
  if (!item) return []
  return [item.slot === 'weapon' ? { ...item, weaponRoll: Math.floor(rng() * 20) } : item]
}
