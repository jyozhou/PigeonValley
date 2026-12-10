import { rookeryPosition as callPosition, type RookeryCall as FieldCall } from './rookery-calls.ts'
export { rookeryCall as beginCall, rookeryPosition as callPosition, type RookeryCall as FieldCall } from './rookery-calls.ts'

export const fieldSpecies = {
  'spool-shrike':{kind:'spool',name:'牵鸢伯劳',color:'#a0d6b3',hint:'纸鸢停住时可以击落，回收时的铃坠只沿红线飞行。'},
  'ember-redstart':{kind:'cinders',name:'衔炭红尾鸲',color:'#f2a276',hint:'它跑过的炉架会留下炭火。跃过脚印，或用蓄射熄灭炭筐。'},
  'china-sandpiper':{kind:'porcelain',name:'青花矶鹬',color:'#a4e1e5',hint:'白鹬会移步，留在原地的水影可以打碎。水影碎开时，真身短暂露出破绽。'},
} as const
export type FieldSpecies = keyof typeof fieldSpecies
export type CallKind = typeof fieldSpecies[FieldSpecies]['kind']
export const fieldSpeciesFor = (id:string) => Object.prototype.hasOwnProperty.call(fieldSpecies,id) ? fieldSpecies[id as FieldSpecies] : undefined

export function breakableCall(call:FieldCall,tick:number) {
  if(call.kind==='spool' && tick>=call.start+12 && tick<call.release)return callPosition(call,tick)
  if(call.kind==='porcelain' && tick>=call.release+7 && tick<call.impact)return call.origin
}
