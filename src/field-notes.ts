import type { AttackKind } from './content.ts'
import {moveHints} from './encounter-motion.ts'
import {fieldSpecies,type CallKind} from './field-calls.ts'
import type {EncounterMotion} from './migration-chapters.ts'

const patterns:Record<AttackKind,readonly [string,string]> = {
  aimed:['瞄准音','看见预警后，向射线侧面飞开。'],
  fan:['扇音','拉开一点距离，让扇面之间露出空隙。'],
  burst:['连音','等最后一枚通过，再横穿刚才的射线。'],
  cross:['十字音','留在相邻两条射线之间。'],
  ring:['环音','在两枚音弹之间穿过，或绕到平台后面。'],
  arc:['弧音','留意预警末端的弯曲方向，再选落点。'],
  sweep:['回扫','第一轮过后，给回扫留一条横向退路。'],
  rails:['双轨齐鸣','看第二组预警线，先穿过已经响过的空隙。'],
}
const calls:Record<CallKind,readonly [string,string]>={
  spool:['收鸢铃','纸鸢伸出后，横穿红线或提前射落鸢头。'],
  cinders:['炭屐脚印','飞离发亮的炭屑。蓄射直接命中红尾鸲会熄灭整串炭火。'],
  porcelain:['碎瓷水纹','击碎留在原地的浅色水影，或在水影鸣响前飞开。'],
  pod:['金穗沿台开花','点破花苞，或在开花时跃离台面。'],
  shard:['剪冰','冰锥下落前可以击碎，碎冰会沿台面向两侧滑出。'],
  spring:['铜簧回响','发条合拢时，蓄射能将它震开。'],
  letter:['掠灯投信','先飞出发亮的邮路，再从侧面还击。'],
}
const hazards={...patterns,...moveHints,...calls,'falling-ice':['悬冰坠落','悬冰闪过三次就会落下，离开它的正下方。'] as const}
const names: Record<string,string> = {
  practice:'风铃靶',sentry:'谷口哨兵',skimmer:'掠风翼',keeper:'回音钟守',drummer:'星鼓手',lantern:'巡灯',
  needle:'针羽哨',weaver:'织音翼','wind-knot':'风绳结','sail-ray':'帆翼鳐','cinder-moth':'炭翅蛾',chorus:'星窑和鸣',
  'tide-owl':'听潮鸮','tide-mirror':'潮镜哨','porcelain-ray':'白瓷鳐','wax-bee':'蜡翅蜂','seed-wren':'种荚鹪鹩','gall-moth':'栎瘿蛾',
  'sleet-piper':'霰笛鸟','ice-skate':'滑冰鳐','shard-fly':'薄冰蜉蝣',escapement:'擒纵雀','wheel-martin':'轮轴燕','reed-gauge':'簧尺鸟',
  'prism-pipit':'棱光鹨','ribbon-kite':'彩带鸢','dusk-ray':'暮光鳐','comb-queen':'百房蜂后','keel-crane':'叩冰龙骨鹤',
  'dial-heron':'无针报时鹭','eclipse-twin':'黑刻双影','north-albatross':'领航信天翁',
  ...Object.fromEntries(Object.entries(fieldSpecies).map(([id,s])=>[id,s.name])),
}
export type Danger = AttackKind|EncounterMotion|CallKind|'falling-ice'
export function birdName(foe:string){return names[foe]??foe}
export function attackName(kind:Danger){return hazards[kind][0]}
export interface LastBlow {kind:Danger;foe?:string;tick:number}
export function validBlow(value:unknown):value is LastBlow {
  if(!value || typeof value!=='object')return false
  const {kind,foe,tick}=value as Partial<LastBlow>
  return typeof kind==='string' && Object.prototype.hasOwnProperty.call(hazards,kind) &&
    (foe===undefined || typeof foe==='string' && Object.prototype.hasOwnProperty.call(names,foe)) &&
    typeof tick==='number' && Number.isSafeInteger(tick) && tick>=0
}
export function readBlow(blow:LastBlow) {
  const [move,tip]=hazards[blow.kind]
  const source=blow.foe ? names[blow.foe] : undefined
  const ordinaryDive=blow.kind==='dive' && blow.foe!=='comb-queen'
  return {name:source ? source+' · '+move : move,tip:ordinaryDive?'飞离瞄准线，等它收翼后再追击。':tip}
}
