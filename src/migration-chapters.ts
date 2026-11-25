import { FIELD } from './config.ts'
import type { AttackKind, EnemyDefinition, Room } from './content.ts'
import type { RoomCard, RoomForm } from './room-cards.ts'
import { flywayById, flywayLandmarks, flywaySites } from './flyway-sites.ts'

export type MigrationRegion = 'canopy' | 'rime' | 'belfry' | 'aurora'
type StageCast = readonly [string, string, string]
export const habitats = {
  canopy: { title: '苇海悬圃', color: '#a9d38c', dark: '#263e40', light: '#ecdf9c', foes: ['wax-bee', 'seed-wren', 'gall-moth'],
    cards: ['栖叶小调', '花海来信', '攀藤之歌', '摇篮小径'], song: '绿浪托起小舟，织巢鸟把花房系在最高的芦苇上。' },
  rime: { title: '霜玻海峡', color: '#9ae0eb', dark: '#263854', light: '#dcf5fe', foes: ['sleet-piper', 'ice-skate', 'shard-fly'],
    cards: ['冰纹留白', '蓝潮断层', '霜羽之梯', '解冻航线'], song: '旧渡口传来冰层松裂的细响，雪雁依着水底的音高辨认深浅。' },
  belfry: { title: '无针钟城', color: '#e4b283', dark: '#3c3143', light: '#ffe6a3', foes: ['escapement', 'wheel-martin', 'reed-gauge'],
    cards: ['铜雀短笺', '百钟同昼', '悬摆之塔', '旅匠长街'], song: '钟匠走后，铜雀轮流用喙报时。没有指针的钟仍记得黄昏。' },
  aurora: { title: '极昼迁台', color: '#d1afea', dark: '#2c3254', light: '#b7eee1', foes: ['prism-pipit', 'ribbon-kite', 'dusk-ray'],
    cards: ['一羽极光', '群星渡海', '天阶回旋', '归航长歌'], song: '最后一座候鸟驿站只挂白灯。风肯回答的时候，所有羽色都会回来。' },
} as const

export function migrationRegion(region?: string): MigrationRegion | undefined {
  if (region === 'canopy' || region === 'rime' || region === 'belfry' || region === 'aurora') return region
}

export type EncounterMotion = 'dive' | 'quake' | 'pendulum' | 'undertow' | 'shadow' | 'chord' | 'forge' | 'tide'
export const bossChapters: Record<string, { depth: number; hidden?: true }> = {
  bell: { depth: 3 }, 'tide-court': { depth: 6, hidden: true }, heart: { depth: 7 },
  'apiary-crown': { depth: 11 }, 'glacier-keel': { depth: 15 }, 'zero-bell': { depth: 19 },
  'black-hour': { depth: 18, hidden: true }, 'return-beacon': { depth: 23 },
}

function phrase(kind: AttackKind, count: number, spread: number, gap: number, speed: number, cycle: number, windup: number, curve?: number) {
  return { kind, cycle, windup, offset: 0, shot: { count, spread, gap, speed, curve, life: 135, damage: 1, pierce: 0 } }
}
const seedSpray = phrase('fan', 3, 47, 4, 149, 132, 36)
const droplet = phrase('aimed', 1, 0, 0, 230, 98, 39)
const chattering = phrase('burst', 3, 12, 9, 182, 138, 37)
const crescent = phrase('arc', 3, 64, 5, 165, 128, 42, .86)
const clockCross = phrase('cross', 4, 360, 0, 158, 118, 41)
const halo = phrase('ring', 8, 360, 0, 143, 148, 44)

function foe(id: string, behavior: EnemyDefinition['behavior'], hp: number, radius: number, speed: number,
    period: number | undefined, attacks: EnemyDefinition['phases'][number]['attacks'], maneuver?: EncounterMotion): EnemyDefinition {
  return { id, behavior, hp, radius, speed, period, maneuver, phases: [{ atHp: hp, attacks }] }
}
function guardian(id: string, hp: number, maneuver: EncounterMotion, first: typeof seedSpray, second: typeof seedSpray): EnemyDefinition {
  return { id, hp, radius: 26, speed: 100, period: 8.2, behavior: 'boss', maneuver,
    phases: [{ atHp: hp, attacks: [first] }, { atHp: Math.ceil(hp * .48), attacks: [second, first] }] }
}
const northGuardian=guardian('north-albatross',92,'undertow',halo,crescent)
export const migrationEnemies: EnemyDefinition[] = [
  foe('spool-shrike','patrol',6,12,78,6.1,[droplet]),
  foe('ember-redstart','weave',7,12,69,6.7,[seedSpray]),
  foe('china-sandpiper','patrol',7,12,73,6.4,[crescent]),
  foe('basket-sower','patrol',8,13,63,7.1,[droplet]),
  foe('shear-gull','weave',8,12,81,6.2,[droplet]),
  foe('brass-luthier','turret',9,14,0,undefined,[chattering]),
  foe('lantern-swift','patrol',8,12,98,5.2,[crescent]),
  foe('wax-bee', 'skimmer', 6, 12, 66, undefined, [seedSpray], 'dive'),
  foe('seed-wren', 'turret', 7, 13, 0, undefined, [seedSpray, crescent]),
  foe('gall-moth', 'weave', 7, 14, 89, 5.7, [halo]),
  foe('sleet-piper', 'turret', 8, 14, 0, undefined, [droplet, chattering]),
  foe('ice-skate', 'patrol', 7, 15, 123, 4.6, [droplet], 'quake'),
  foe('shard-fly', 'weave', 6, 12, 109, 5.2, [crescent, droplet]),
  foe('escapement', 'turret', 8, 15, 0, undefined, [clockCross, droplet]),
  foe('wheel-martin', 'patrol', 8, 14, 112, 7.2, [chattering], 'pendulum'),
  foe('reed-gauge', 'weave', 6, 12, 95, 5.9, [clockCross]),
  foe('prism-pipit', 'turret', 8, 13, 0, undefined, [crescent, clockCross], 'shadow'),
  foe('ribbon-kite', 'skimmer', 9, 15, 78, undefined, [seedSpray], 'dive'),
  foe('dusk-ray', 'weave', 8, 15, 107, 6.4, [halo, droplet]),
  guardian('comb-queen', 67, 'dive', seedSpray, crescent),
  guardian('keel-crane', 73, 'quake', droplet, chattering),
  guardian('dial-heron', 78, 'pendulum', clockCross, chattering),
  guardian('eclipse-twin', 64, 'shadow', crescent, clockCross),
  {...northGuardian,phases:[...northGuardian.phases,{atHp:26,
    attacks:[phrase('fan',2,68,8,154,152,43),droplet]}]},
]

// Coordinates in the authored room are scaled and mirrored as a unit, preserving the passages inside each landmark.
type Deck = readonly [left: number, top: number, width: number, height: number]
const landmarks = {
  ...flywayLandmarks,
  'leaf-cups': [[.05,.53,.24,.045], [.38,.67,.22,.038], [.67,.41,.25,.044], [.46,.28,.13,.037]],
  'hanging-vines': [[.06,.71,.24,.04], [.43,.54,.26,.038], [.65,.31,.28,.043], [.24,.24,.13,.055]],
  'broken-floes': [[.02,.64,.25,.055], [.35,.54,.16,.043], [.60,.65,.14,.056], [.78,.43,.19,.052]],
  'ice-arch': [[.12,.41,.28,.05], [.53,.42,.26,.053], [.52,.47,.075,.16], [.75,.71,.19,.05]],
  'clock-teeth': [[.08,.62,.21,.053], [.28,.43,.09,.19], [.53,.27,.22,.053], [.72,.56,.16,.055]],
  'bell-tower': [[.03,.74,.25,.05], [.55,.60,.26,.049], [.14,.42,.22,.055], [.65,.27,.28,.05]],
  'ribbon-spans': [[.05,.57,.23,.035], [.32,.36,.19,.032], [.58,.61,.17,.032], [.77,.43,.20,.036]],
  'open-stars': [[.10,.70,.19,.038], [.36,.54,.14,.04], [.60,.34,.19,.038], [.78,.74,.15,.038]],
} as const satisfies Record<string, readonly Deck[]>

interface Site {
  id: string; name: string; form: RoomForm; landmark: keyof typeof landmarks; hint: string
  cast: StageCast | string; prize?: Room['chestGear']
}
type Chapter = { region: MigrationRegion; sites: readonly [Site, Site, Site, Site, Site, Site]; secret?: Site }
function site(id: string, name: string, form: RoomForm, landmark: Site['landmark'], hint: string, cast: Site['cast'], prize?: Site['prize']): Site {
  return { id, name, form, landmark, hint, cast, prize }
}
const leaf = habitats.canopy.foes, ice = habitats.rime.foes, brass = habitats.belfry.foes, stars = habitats.aurora.foes
export const chapters: readonly Chapter[] = [
  { region: 'canopy', sites: [
    site('reed-estuary','苇海渡口','flat','leaf-cups','穿过芦叶下面的空隙，听木蜂收翅。',leaf),
    site('honey-gallery','蜜房长廊','wide','leaf-cups','从花托间的低处引开俯冲。',[leaf[0],leaf[2],leaf[0]]),
    site('vine-stair','巢藤天梯','shaft','hanging-vines','沿交错藤架攀高，留意另一侧的种子。',[leaf[1],leaf[0],leaf[1]]),
    site('pollen-library','花粉书室','compact','hanging-vines','花粉落在背风处，停一步再出手。',[leaf[2],leaf[1],leaf[2]]),
    site('finch-ferry','织雀浮渡','wide','hanging-vines','横过芦海，两只蜂会依次离巢。',[leaf[0],leaf[1],leaf[0]],{ slot:'tap',id:'bud-castanet' }),
    site('apiary-crown','百房蜂后','wide','leaf-cups','引她俯冲撞上花台，在王冠松动时追击。','comb-queen'),
  ] },
  { region: 'rime', sites: [
    site('blue-sill','蓝冰门槛','flat','broken-floes','落在不同高度的冰沿，观察震纹。',ice),
    site('floe-field','鲸息浮冰','wide','broken-floes','留出起跳空隙，冰面会提前泛光。',[ice[1],ice[0],ice[1]]),
    site('prism-flue','棱冰烟道','shaft','ice-arch','贴着拱脚上升，冰盖能挡住远处的快音。',[ice[0],ice[2],ice[0]]),
    site('snowblind-niche','背雪凹湾','compact','ice-arch','绕冰拱后沿重新瞄准。',[ice[2],ice[0],ice[1]]),
    site('thaw-mere','开冰湖','flat','broken-floes','冰面裂缝逐一闪过。',[ice[1],ice[2],ice[2]],{ slot:'tap',id:'frost-quill' }),
    site('glacier-keel','叩冰龙骨鹤','wide','broken-floes','跃过沿冰面传开的震纹。用悬冰击中鹤，可以打断叩击。','keel-crane'),
  ] },
  { region: 'belfry', sites: [
    site('brass-post','铜雀报时所','flat','clock-teeth','先过短齿，再决定从摆锤哪一侧穿行。',brass),
    site('minute-works','黄铜分轮','wide','clock-teeth','借齿轮的阴影挡住十字音。',[brass[0],brass[2],brass[0]]),
    site('missing-hour','失刻暗梯','shaft','bell-tower','塔背漏走了一刻，走逆时方向的楼梯能找回来。',[brass[1],brass[2],brass[1]]),
    site('bellows-yard','风箱后院','flat','clock-teeth','穿过炉齿之间的短道。',[brass[1],brass[0],brass[2]]),
    site('scribe-loft','抄谱阁楼','compact','bell-tower','抄谱人把一面音叉挂在最后一道横梁上。',[brass[2],brass[1],brass[0]],{ slot:'tap',id:'storm-fork' }),
    site('zero-bell','无针报时鹭','shaft','bell-tower','站到摆幅外。用蓄射击中有裂纹的摆锤，可以震停报时鹭。','dial-heron'),
  ], secret: site('black-hour','黑刻双影','compact','clock-teeth','前一次留下的影痕会迟一拍亮起。离开自己的旧位置。','eclipse-twin',{ slot:'charge',id:'lark-mirror' }) },
  { region: 'aurora', sites: [
    site('polar-wharf','白昼空港','wide','ribbon-spans','越过悬空泊位，听远方信标换调。',stars),
    site('ribbon-meridian','光带子午线','shaft','ribbon-spans','沿错开的光桥上升，先引开滑翔的翼鸢。',[stars[1],stars[0],stars[2]]),
    site('white-orchard','白夜星园','compact','open-stars','留意地面投下的旧影。',[stars[0],stars[2],stars[0]]),
    site('star-steps','群星踏级','flat','open-stars','跨过分散的星台再发起下一次射击。',[stars[2],stars[1],stars[0]]),
    site('homing-berth','回航泊位','wide','ribbon-spans','离开泊位前，候鸟会回答最后一声。',[stars[0],stars[1],stars[1]],{ slot:'charge',id:'swallow-call' }),
    site('return-beacon','领航信天翁','wide','open-stars','越过亮带避风。让羽邮灯转送的音弹击中信天翁，可以打散风道。','north-albatross'),
  ] },
]

export function migrationCard(room: Pick<Room, 'id' | 'region' | 'form' | 'kind'>): RoomCard | undefined {
  const region = migrationRegion(room.region)
  if (!region || !room.form || room.kind !== 'combat') return
  const habitat = habitats[region]
  const visit = flywayById.get(room.id)
  if (visit) return { id:`song-${room.form}`, color:habitat.color, form:room.form, ...visit.card }
  const forms = ['compact','wide','shaft','flat'] as const
  const index = forms.indexOf(room.form)
  return { id: `song-${room.form}`, title: habitat.cards[index], form: room.form, color: habitat.color,
    foes: room.form === 'wide' ? [4,5] : [3,4], kind: room.form === 'wide' ? 'risk' : room.form === 'flat' ? 'recovery' : 'regular',
    ...[{ chestHeal: 2 }, { extraGear: true as const }, { energyRate: 2 }, { healing: 1, shop: true as const }][index] }
}

const point = (u: number, v: number) => ({ x: Math.round(FIELD.x + u * FIELD.w), y: Math.round(FIELD.y + v * FIELD.h) })
export function landmarkPlatforms(id: keyof typeof landmarks) {
  return landmarks[id].map(([x,y,w,h]) => ({ ...point(x,y), w: Math.round(w * FIELD.w), h: Math.round(h * FIELD.h) }))
}
function makeRoom(region: MigrationRegion, site: Site): Room {
  const platforms = landmarkPlatforms(site.landmark)
  const layout = [[.25,.17], [.76,.21], [.47,.81]] as const
  const spawns = typeof site.cast === 'string' ? [{ enemy: site.cast, ...point(.51,.18) }] :
    site.cast.map((enemy, i) => ({ enemy, ...point(layout[i][0], layout[i][1]) }))
  return { id: site.id, name: site.name, hint: site.hint, kind: typeof site.cast === 'string' ? 'boss' : 'combat',
    region, form: site.form, start: point(.15,.86), platforms, spawns, rewardIds: ['reed','horn','zither'], chestGear: site.prize }
}
export const migrationRooms = chapters.flatMap(chapter => [...chapter.sites, ...(chapter.secret ? [chapter.secret] : []),
  ...flywaySites[chapter.region]].map(s => makeRoom(chapter.region, s)))
