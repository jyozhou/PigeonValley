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
  side: number
  heading: number
  powerful: boolean
  climax: boolean
  mount?: Point
  returnLane?: number
  windColumns?: number[][]
  twinPath?: { from: Point; to: Point }
  caughtEcho?: Point
  waveLimits?: number[]
}

export interface ResonantDeck { x:number; y:number; w:number; delay:number }

const times: Record<EncounterMotion, readonly [warning: number, action: number, recovery: number]> = {
  dive: [42, 37, 32], quake: [53, 32, 25], pendulum: [51, 67, 23], undertow: [62, 104, 24],
  shadow: [49, 42, 25], chord: [52, 50, 25], forge: [64, 44, 25], tide: [52, 52, 27],
}
export const moveColors: Record<EncounterMotion,string> = {
  dive: '#f4d483', quake: '#b6eaff', pendulum: '#ffc184', undertow: '#a6efdf', shadow: '#dfb5ff',
  chord: '#fbe1a2', forge: '#ff996c', tide: '#8de5e4',
}
export const moveHints: Record<EncounterMotion,readonly [string,string]> = {
  dive:['折翼俯冲','引蜂后撞向花台，趁她停歇时追击'],
  quake:['叩冰','跳过冰震，悬冰砸中鹤会打断叩击'],
  pendulum:['悬摆报时','离开摆弧，也可蓄射击中摆锤'],
  undertow:['候鸟侧风','飞出亮带，经羽邮灯转送音弹还击'],
  shadow:['迟来的双影','旧位置将依次响起，留意影子经过的虚线'],
  chord:['钟口共鸣','靠平台挡住声浪，双圈会接连抵达'],
  forge:['重燃炉台','先离开发光台面，再看另一座炉台'],
  tide:['回汐印','第一声留下水印，躲开随后亮起的位置'],
}
export function rehearsalHint(move:EncounterMove){
  if(move.valves)return '选一层炉台，火起前蓄射它的铜轮'
  if(move.climax){
    if(move.kind==='chord')return '在掩体背面蓄到一级，接住钟浪'
    if(move.kind==='tide')return '先引开两印，再飞回亮绿的足迹'
    if(move.kind==='shadow')return '飞离原地，从上方踩住追来的残影'
  }
  return moveHints[move.kind][1]
}
export function makeMove(kind: EncounterMotion, tick: number, from: Point, player: Point, bounds: Rect,
    terrain: readonly Rect[], powerful: boolean, side: number, climax = false): EncounterMove {
  const [lead, span, rest] = times[kind]
  const release = tick + lead
  const origin = { x: from.x, y: from.y }, aim = { x: player.x, y: player.y }
  const reach = powerful ? 210 : 125
  const move: EncounterMove = { kind, start: tick, release, end: release + span, recover: release + span + rest,
    origin, aim, reach, side, heading: angleTo(origin, aim), powerful, climax, marks: [aim], decks: [] }
  if (kind === 'dive') {
    const limit=(powerful?490:390)*span/60
    const end={x:origin.x+Math.cos(move.heading)*limit,y:origin.y+Math.sin(move.heading)*limit}
    const radius=powerful?26:12
    move.reach=limit*Math.min(1,...terrain.map(w=>segmentRect(origin,end,pad(w,radius-.2))))
  }
  if (kind === 'pendulum' && powerful) {
    const proposed = clamp(aim.x + side*37,bounds.x+25,bounds.x+bounds.w-25)
    const x = terrain.some(r=>proposed>=r.x && proposed<=r.x+r.w && aim.y>=r.y && aim.y<=r.y+r.h) ? aim.x : proposed
    const ceiling = terrain.reduce((low,r)=>x>=r.x && x<=r.x+r.w && r.y+r.h<=aim.y-17 ? Math.max(low,r.y+r.h) : low,bounds.y)
    move.mount = { x,y:ceiling+2 }
    move.origin = { x,y:Math.max(ceiling+3,aim.y-(climax?173:143)) }
    move.heading = angleTo(move.origin,aim)
  }
  if (kind === 'undertow' && climax) {
    const offset = aim.y > bounds.y+bounds.h/2 ? -106 : 106
    move.returnLane = clamp(aim.y+offset,bounds.y+48,bounds.y+bounds.h-48)
  }
  if (kind === 'undertow') {
    const rows = move.returnLane === undefined ? [aim.y] : [aim.y,move.returnLane]
    move.windColumns = rows.map((y,i)=>{
      const columns:number[]=[]
      for(let x=bounds.x;x<bounds.x+bounds.w;x+=39) {
        const center={x:x+18,y}, upwind={x:center.x-105*(i?-side:side),y}
        if(terrain.every(w=>segmentRect(upwind,center,w)>=1))columns.push(x)
      }
      return columns
    })
  }
  if (kind === 'chord') {
    const maximum = waveRadius(move,1) + 3
    move.waveLimits = Array.from({length:64},(_,i)=>{
      const angle=i*Math.PI/32
      const to={x:origin.x+Math.cos(angle)*maximum,y:origin.y+Math.sin(angle)*maximum}
      return maximum*Math.min(1,...terrain.map(w=>segmentRect(origin,to,w)))
    })
    if (climax) { move.end+=23;move.recover+=23 }
  }
  if (kind === 'quake' || kind === 'forge') {
    const floor = { x: bounds.x, y: bounds.y + bounds.h, w: bounds.w, h: 1 }
    const overFoot = [...terrain, floor].filter(rect => player.x >= rect.x - 1 && player.x <= rect.x + rect.w + 1 &&
      rect.y >= player.y - 6).sort((a,b) => a.y - b.y)
    const under = overFoot[0] ?? floor
    const add = (rect: Rect, delay: number) => {
      const center = clamp(player.x, rect.x, rect.x + rect.w)
      move.decks.push(...surfaceRun(rect,center,reach,[...terrain,floor],bounds,delay))
    }
    add(under,0)
    if (kind === 'forge') {
      const other = terrain.filter(r => r.w >= 55 && r !== under && Math.abs(r.y - under.y) > 45 &&
        Math.abs(r.y - player.y) < 260).sort((a,b) => distance(a, player) - distance(b, player))[0]
      if (other) add(other,19)
    }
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

export function deckSounds(move:EncounterMove,deck:ResonantDeck,x:number,tick:number) {
  if (deck.delay===move.ventedDelay) return false
  const traveling = move.kind==='quake' && move.climax
  const delay = deck.delay + (traveling ? Math.floor(Math.abs(x-move.aim.x)/12) : 0)
  const age=tick-move.release-delay
  return age>=0 && tick<move.end && (!traveling || age<17)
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
export function windLane(move:EncounterMove,tick:number) {
  const returning=move.returnLane!==undefined && tick>=move.release+55
  return {y:returning?move.returnLane!:move.aim.y,side:returning?-move.side:move.side,columns:move.windColumns?.[returning?1:0]}
}
export function fixTwinPath(move:EncounterMove,walls:readonly Rect[]) {
  const from=move.marks[0],goal=move.marks[move.marks.length-1]
  if(distance(from,goal)<24)return
  const fraction=Math.min(1,...walls.map(wall=>segmentRect(from,goal,pad(wall,7))))
  const to={x:from.x+(goal.x-from.x)*fraction,y:from.y+(goal.y-from.y)*fraction}
  if(distance(from,to)>=24)move.twinPath={from,to}
}
export function twinPosition(move:EncounterMove,tick:number) {
  if(!move.twinPath || tick<move.release+7 || tick>move.release+34)return
  const {from,to}=move.twinPath,t=(tick-move.release-7)/27
  return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t}
}
export function pendulumPoint(move: EncounterMove, fraction: number, walls: readonly Rect[]): Point {
  const sweep = (clamp(fraction, 0, 1) - .5) * 2.35 * move.side
  const heading = move.heading + sweep
  const length = Math.min(move.reach, Math.max(52, distance(move.origin, move.aim)))
  const dx = Math.cos(heading) * length, dy = Math.sin(heading) * length
  const free = { x: move.origin.x + dx, y: move.origin.y + dy }
  let t = 1
  for (const wall of walls) t = Math.min(t, segmentRect(move.origin, free, wall))
  return { x: move.origin.x + dx * t, y: move.origin.y + dy * t }
}

export function echoBeat(move: EncounterMove, index: number, tick: number) {
  const at = move.release + index * (move.kind === 'tide' ? 25 : 14)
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
