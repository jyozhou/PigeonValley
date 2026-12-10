import {roomById} from './content.ts'
import {chapterPlaces} from './flight-journal.ts'
import type {FlightRecord} from './save.ts'

export const postcardMarks={
  bell:['钟','回音钟守'],heart:['炉','星窑和鸣'],'tide-court':['潮','听潮鸮'],
} as const

type Region=keyof typeof chapterPlaces
type Picture='valley'|'tidal'|Exclude<Region,'wind'>
export function flightPostcard(record:FlightRecord,chapter?:string){
  const last=roomById(record.trail[record.trail.length-1]),area=last?.region??'wind'
  const region=area==='tidal'?'潮镜庭':chapterPlaces[area].title
  const cleared = record.result === 'win' ? record.trail : record.trail.slice(0, -1)
  const seals = cleared.filter((id): id is keyof typeof postcardMarks => Object.prototype.hasOwnProperty.call(postcardMarks, id))
  const heading=chapter?chapter+'来信':'从'+region+'寄来'
  const message=record.result==='loss'?'把地图折好。下一次，从风门再出发。':
    chapter?'这一程的声音，已经收进信里。':seals.includes('tide-court')?'潮镜的第二声越过炉墙，候鸟循声归巢。':'星窑的钟声重新响起，候鸟循声归巢。'
  const picture:Picture=area==='wind'?'valley':area
  return {record,heading,message,picture,region,seals,last:last?.name??region,chapter}
}
export type Postcard=ReturnType<typeof flightPostcard>
