import type { Room } from './content.ts'
import {isRoadStop,mountRoadStop,roadContact,type RoadStop} from './road-instruments.ts'
import { clamp, distance, inside, pad, segmentCircle, segmentRect, type Point, type Rect } from './math.ts'

interface ReedSpring extends Point { kind: 'reed'; halfWidth: number; lastBounce: number }
export interface IceChime extends Point {
  kind: 'ice'; floor: number; travelTicks: number; struck: number; touched: Set<number>; struckPlayer: boolean
}
interface BeatCurtain extends Rect { kind: 'curtain'; offset: number }
interface PostLights { kind: 'post'; first: Point; second: Point; lastPass: number }
export type HabitatDevice = ReedSpring | IceChime | BeatCurtain | PostLights | RoadStop

export const deviceHints = {
  canopy: '金穗苇叶受力会弹起，双脚落在浅色叶面即可借力。',
  rime: '击中悬冰，它会在三声闪光后坠落，砸冻沿途的敌人。',
  belfry: '黄铜音帘合拢时会吸收敌弹。可穿过铜帘，或留在帘后还击。',
  aurora: '让音弹穿过一盏羽邮灯，它会从另一盏灯沿原方向飞出。',
}

export const arrivalCues = {
  canopy: '踩在金穗之间，苇叶会托你起飞。',
  rime: '射落悬冰，让霜晶落进敌群。',
  belfry: '铜帘合时挡住敌弹，收起后会露出空隙。',
  aurora: '射入羽邮灯，音弹会从另一盏灯飞出。',
}

// Choose a real platform top or underside. Attachments use exactly the generated terrain of this visit.
export function habitatDevice(room: Room, walls: readonly Rect[]): HabitatDevice | undefined {
  const { bounds, region } = room
  if(bounds && room.roadInstrument)return mountRoadStop(room.roadInstrument,[...room.platforms,...room.attachedPlatforms??[]],walls,bounds)
  if (!bounds || !region || !(region in deviceHints)) return
  const decks=room.decks?.map(deck=>deck.bounds) ?? room.platforms
  const shelves = decks.filter(shelf => shelf.w >= 38 && shelf.w > shelf.h * 1.5)
  const inAir = (p: Point, clearance: number) => inside(p, pad(bounds, -clearance)) &&
    walls.every(wall => !inside(p, pad(wall, clearance)))
  const centerX = (r: Rect) => r.x + r.w / 2
  const anchor = { x: bounds.x + bounds.w / 2, y: bounds.y + bounds.h * .53 }
  const candidates = shelves.slice().sort((a, b) =>
    distance({ x: centerX(a), y: a.y }, anchor) - distance({ x: centerX(b), y: b.y }, anchor))
  const floatingCount = candidates.length
  // A tall room can join almost every shelf to its wall. Those ledges still have usable tops and undersides.
  candidates.push(...decks.filter(shelf => !shelves.includes(shelf) && shelf.w >= 42),
    ...(room.attachedPlatforms ?? []).filter(shelf => shelf.w >= 46))
  if (region === 'canopy') {
    for (const shelf of candidates) {
      const x = centerX(shelf), y = shelf.y
      if (!inAir({ x, y: y - 17 }, 10) || !inAir({ x, y: y - 61 }, 12)) continue
      return { kind: 'reed', x, y, halfWidth: Math.min(37, shelf.w / 2 - 4), lastBounce: -100 }
    }
  }
  if (region === 'rime' || region === 'belfry') {
    for (const shelf of candidates) {
      const x = centerX(shelf), y = shelf.y + shelf.h + 16
      if (!inAir({ x, y }, 10)) continue
      const floor = walls.reduce((top, wall) => wall.y > y && x >= wall.x - 8 && x <= wall.x + wall.w + 8
        ? Math.min(top, wall.y) : top, bounds.y + bounds.h)
      if (floor - y < 91) continue
      if (region === 'rime') return { kind: 'ice', x, y, floor, travelTicks: Math.ceil(Math.sqrt((floor - 10 - y) / .105)),
        struck: -1000, touched: new Set(), struckPlayer: false }
      return { kind: 'curtain', x: x - 5, y: y - 10, w: 10, h: Math.min(164, floor - y + 4),
        offset: Math.floor(x + y) % 61 }
    }
  }
  if (region === 'aurora') {
    for (const count of [floatingCount,candidates.length]) {
      const points = candidates.slice(0,count).map(shelf => ({ x: centerX(shelf), y: shelf.y - 39 })).filter(p => inAir(p, 21))
      let best: PostLights | undefined, longest = 0
      for (const [i, a] of points.entries()) for (const b of points.slice(i + 1)) {
        const length = distance(a, b)
        if (length > longest && length >= 95) {
          longest = length
          best = { kind: 'post', first: a, second: b, lastPass: -100 }
        }
      }
      if (best) return best
    }
  }
}

export const iceWarning = 32
export const iceRest = 189
export const iceImpact = (ice: IceChime) => ice.struck + iceWarning + ice.travelTicks
export const iceArmed = (ice: IceChime, tick: number) => tick >= iceImpact(ice) + iceRest
export function icePosition(ice: IceChime, tick: number): Point {
  const fall = clamp(tick - ice.struck - iceWarning, 0, ice.travelTicks)
  return { x: ice.x, y: Math.min(ice.floor - 10, ice.y + fall * fall * .105) }
}
export const curtainPhase = (curtain: BeatCurtain, tick: number) => (tick + curtain.offset) % 204
export const curtainClosed = (curtain: BeatCurtain, tick: number) => curtainPhase(curtain, tick) < 111
export const postRadius = 12

interface TravelingNote extends Point { radius: number; hostile: boolean; orbit?: unknown; posted?: boolean; charged?:boolean; lifted?:true }
export function deviceContact(device: HabitatDevice | undefined, note: TravelingNote, to: Point, tick: number):{at:number;exit?:Point}|undefined {
  if (!device || device.kind === 'reed') return
  if(isRoadStop(device))return roadContact(device,note,to,tick)
  if (device.kind === 'curtain') {
    if (note.hostile && curtainClosed(device, tick)) {
      const at = segmentRect(note, to, pad(device, note.radius))
      if (at < Infinity) return { at }
    }
    return
  }
  if (note.hostile || note.orbit) return
  if (device.kind === 'ice') {
    if (!iceArmed(device, tick)) return
    const at = segmentCircle(note, to, device, 9 + note.radius)
    if (at < Infinity) return { at }
    return
  }
  if (note.posted) return
  const a = segmentCircle(note, to, device.first, postRadius + note.radius)
  const b = segmentCircle(note, to, device.second, postRadius + note.radius)
  if (a < Infinity || b < Infinity) return { at: Math.min(a,b), exit: a <= b ? device.second : device.first }
}
