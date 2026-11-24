import { angleTo, clamp, distance, segmentCircle, segmentRect, type Point } from './math.ts'

export interface StringNeedle {
  after: number
  span: number
  duration: number
}
export interface PinnedString {
  end: Point
  start?: Point
  expires: number
  damage: number
  touched: Set<number>
  rewarded?: true
}

/** Collision against a string, including foes that cross it in a single step. */
export function touchesString(a: Point, b: Point, from: Point, to: Point, radius: number) {
  if (segmentCircle(from,to,a,radius) !== Infinity || segmentCircle(from,to,b,radius) !== Infinity) return true
  const length = distance(a,b)
  if (length < 1) return false
  const dx = (b.x-a.x)/length, dy = (b.y-a.y)/length
  const local = (p: Point) => ({x:(p.x-a.x)*dx + (p.y-a.y)*dy,y:(p.y-a.y)*dx - (p.x-a.x)*dy})
  return segmentRect(local(from),local(to),{x:0,y:-radius,w:length,h:radius*2}) !== Infinity
}

export interface FlightTrace { points: Point[]; index: number; speed: number }
export function rememberFlight(path: Point[], point: Point) {
  const last = path[path.length-1]
  if (last && distance(last,point) < 9) return
  path.push({ x:point.x, y:point.y })
  if (path.length > 32) path.shift()
}
export function retraceStep(trace: FlightTrace, here: Point, dt: number): Point | undefined {
  while (trace.index < trace.points.length && distance(here,trace.points[trace.index]) < .07) trace.index++
  if (trace.index === trace.points.length) return
  const target = trace.points[trace.index], gap = distance(here,target)
  const k = clamp(trace.speed*dt/gap,0,1)
  return {x:here.x+(target.x-here.x)*k,y:here.y+(target.y-here.y)*k}
}
export const traceHeading = (points: readonly Point[], from: Point, fallback: number) => {
  const target = points.find(p => distance(p,from)>1)
  return target ? angleTo(from,target) : fallback
}
