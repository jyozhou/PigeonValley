import { angleTo, clamp, distance, pad, segmentRect, type Point, type Rect } from './math.ts'
import type { EncounterMotion } from './migration-chapters.ts'

export interface EncounterMove {
  kind: EncounterMotion
  start: number
  release: number
  end: number
  recover: number
  origin: Point
  aim: Point
  marks: Point[]
  decks: ResonantDeck[]
  valves?: (Point & {delay:number})[]
  ventedDelay?: number
  reach: number
  heading: number
  powerful: boolean
  climax: boolean
  caughtEcho?: Point
  waveLimits?: number[]
}

export interface ResonantDeck { x:number; y:number; w:number; delay:number }

const times: Record<EncounterMotion, readonly [warning: number, action: number, recovery: number]> = {
  chord: [52, 50, 25], forge: [64, 44, 25], tide: [52, 52, 27],
}
export const moveColors: Record<EncounterMotion,string> = {
  chord: '#fbe1a2', forge: '#ff996c', tide: '#8de5e4',
}
export const moveHints: Record<EncounterMotion,readonly [string,string]> = {
  chord:['钟口共鸣','靠平台挡住声浪，双圈会接连抵达'],
  forge:['重燃炉台','先离开发光台面，再看另一座炉台'],
  tide:['回汐印','第一声留下水印，躲开随后亮起的位置'],
}
export function rehearsalHint(move:EncounterMove){
  if(move.valves)return '选一层炉台，火起前蓄射它的铜轮'
  if(move.climax){
    if(move.kind==='chord')return '在掩体背面蓄到一级，接住钟浪'
    if(move.kind==='tide')return '先引开两印，再飞回亮绿的足迹'
  }
  return moveHints[move.kind][1]
}
export function makeMove(kind: EncounterMotion, tick: number, from: Point, player: Point, bounds: Rect,
    terrain: readonly Rect[], powerful: boolean, climax = false): EncounterMove {
  const [lead, span, rest] = times[kind]
  const release = tick + lead
  const origin = { x: from.x, y: from.y }, aim = { x: player.x, y: player.y }
  const reach = powerful ? 210 : 125
  const move: EncounterMove = { kind, start: tick, release, end: release + span, recover: release + span + rest,
    origin, aim, reach, heading: angleTo(origin, aim), powerful, climax, marks: [aim], decks: [] }
  if (kind === 'chord') {
    const maximum = waveRadius(move,1) + 3
    move.waveLimits = Array.from({length:64},(_,i)=>{
      const angle=i*Math.PI/32
      const to={x:origin.x+Math.cos(angle)*maximum,y:origin.y+Math.sin(angle)*maximum}
      return maximum*Math.min(1,...terrain.map(w=>segmentRect(origin,to,w)))
    })
    if (climax) { move.end+=23;move.recover+=23 }
  }
  if (kind === 'forge') {
    const floor = { x: bounds.x, y: bounds.y + bounds.h, w: bounds.w, h: 1 }
    const overFoot = [...terrain, floor].filter(rect => player.x >= rect.x - 1 && player.x <= rect.x + rect.w + 1 &&
      rect.y >= player.y - 6).sort((a,b) => a.y - b.y)
    const under = overFoot[0] ?? floor
    const add = (rect: Rect, delay: number) => {
      const center = clamp(player.x, rect.x, rect.x + rect.w)
      move.decks.push(...surfaceRun(rect,center,reach,[...terrain,floor],bounds,delay))
    }
    add(under,0)
    const other = terrain.filter(r => r.w >= 55 && r !== under && Math.abs(r.y - under.y) > 45 &&
        Math.abs(r.y - player.y) < 260).sort((a,b) => distance(a, player) - distance(b, player))[0]
    if (other) add(other,19)
  }
  return move
}

// Trace the exposed top in each interval between real edges. Gradual floor steps carry a
// vibration. A gap, column, or jump in elevation splits the sounding surface.
export function surfaceRun(start: Rect, center: number, reach: number, walls: readonly Rect[], bounds: Rect, delay: number) {
  const left=Math.max(bounds.x,center-reach),right=Math.min(bounds.x+bounds.w,center+reach)
  const nearby=walls.filter(r=>r.x+r.w>=left && r.x<=right)
  const edges=[...new Set([left,center,right,...nearby.flatMap(r=>[r.x,r.x+r.w]).filter(x=>x>left && x<right)])].sort((a,b)=>a-b)
  const split=edges.indexOf(center)
  const result:ResonantDeck[]=[]
  for(const direction of [-1,1]){
    let elevation=start.y
    for(let i=split;i+direction>=0 && i+direction<edges.length;i+=direction){
      const lo=Math.min(edges[i],edges[i+direction]),hi=Math.max(edges[i],edges[i+direction])
      const x=(lo+hi)/2,cross=nearby.filter(r=>x>r.x && x<r.x+r.w)
      const top=cross.filter(r=>Math.abs(r.y-elevation)<=9 &&
        !cross.some(other=>other.y<r.y && other.y+other.h>=r.y)).sort((a,b)=>Math.abs(a.y-elevation)-Math.abs(b.y-elevation))[0]
      if(!top)break
      elevation=top.y
      result.push({x:lo,y:elevation,w:hi-lo,delay})
    }
  }
  const merged:ResonantDeck[]=[]
  for(const step of result.sort((a,b)=>a.x-b.x)){
    const previous=merged[merged.length-1]
    if(previous && previous.y===step.y && previous.x+previous.w===step.x)previous.w+=step.w
    else merged.push(step)
  }
  return merged
}

export function deckSounds(move:EncounterMove,deck:ResonantDeck,tick:number) {
  if (deck.delay===move.ventedDelay) return false
  return tick >= move.release + deck.delay && tick < move.end
}
// The stop wheel belongs to the sounding surface. Fit both wheels before offering a choice.
export function fitFurnaceValves(move:EncounterMove, terrain:readonly Rect[]) {
  const wheels:(Point & {delay:number})[]=[]
  for(const delay of [0,19]){
    const row=move.decks.filter(d=>d.delay===delay).sort((a,b)=>b.w-a.w)
    let wheel
    for(const deck of row){
      if(deck.w<22)continue
      for(const part of [.5,.25,.75]){
        const p={x:deck.x+deck.w*part,y:deck.y-23,delay}
        if(terrain.every(w=>segmentRect(p,p,pad(w,10))===Infinity)){wheel=p;break}
      }
      if(wheel)break
    }
    if(!wheel)return
    wheels.push(wheel)
  }
  move.valves=wheels
}
export function valveOpen(move:EncounterMove,delay:number,tick:number){
  return move.ventedDelay===undefined && tick>=move.start && tick<move.release+delay
}
export function chordWaves(move:EncounterMove,tick:number) {
  const age=tick-move.release
  return (move.climax?[age,age-23]:[age]).filter(t=>t>=0 && t<50).map(t=>waveRadius(move,t/50))
}
export function echoBeat(move: EncounterMove, index: number, tick: number) {
  const at = move.release + index * 25
  return { at, live: tick >= at && tick < at + 9, radius: move.powerful ? 43 : 31 }
}
export function tideFootprint(move:EncounterMove){
  if(move.kind==='tide'&&move.climax&&move.marks.length>=2&&distance(move.marks[0],move.marks[1])>=76)return move.marks[0]
}
export function tideReturnOpen(move:EncounterMove,tick:number){
  if(!tideFootprint(move))return false
  const second=echoBeat(move,1,tick)
  return tick>=second.at-12 && tick<second.at+9 && tick<move.end
}
export const waveRadius = (move: EncounterMove, at: number) => 18 + clamp(at,0,1) * move.reach * 1.45
