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
}
const hazards={...patterns,...moveHints,...calls}
const names: Record<string,string> = {
  practice:'风铃靶',sentry:'谷口哨兵',skimmer:'掠风翼',keeper:'回音钟守',drummer:'星鼓手',lantern:'巡灯',
  needle:'针羽哨',weaver:'织音翼','wind-knot':'风绳结','sail-ray':'帆翼鳐','cinder-moth':'炭翅蛾',chorus:'星窑和鸣',
  'tide-owl':'听潮鸮','tide-mirror':'潮镜哨','porcelain-ray':'白瓷鳐',
  ...Object.fromEntries(Object.entries(fieldSpecies).map(([id,s])=>[id,s.name])),
}
export type Danger = AttackKind|EncounterMotion|CallKind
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
  return {name:source ? source+' · '+move : move,tip}
}
