import {roomById} from './content.ts'
import {chapterPlaces} from './flight-journal.ts'
import type {FlightRecord} from './save.ts'

export const postcardMarks={
  bell:['钟','回音钟守'],heart:['炉','星窑炉心'],'tide-court':['潮','听潮鸮'],
  'apiary-crown':['蜜','百房蜂后'],'glacier-keel':['冰','龙骨鹤'],'zero-bell':['时','报时鹭'],
  'black-hour':['影','黑刻双影'],'return-beacon':['信','信天翁'],
} as const

type Region=keyof typeof chapterPlaces
type Picture='north'|'valley'|'tidal'|Exclude<Region,'wind'>
const returningMail={
  plain:['白灯已亮','码头的白灯亮起，候鸟沿着弦音回家。'],
  tide:['潮镜的回信','海潮退去的时候，第二声还留在岸上。'],
  hour:['寄回那一分钟','钟城少掉的那一分钟，赶上了最后一班。'],
  both:['潮声与失落的一拍','水印还湿着，信封里传来第十三声钟。'],
} as const
export function flightPostcard(record:FlightRecord,chapter?:string){
  const last=roomById(record.trail[record.trail.length-1]),area=last?.region??'wind'
  const region=area==='tidal'?'潮镜庭':chapterPlaces[area].title
  const cleared = record.result === 'win' ? record.trail : record.trail.slice(0, -1)
  const seals = cleared.filter((id): id is keyof typeof postcardMarks => Object.prototype.hasOwnProperty.call(postcardMarks, id))
  const tide=seals.includes('tide-court'),hour=seals.includes('black-hour')
  const arrived=record.result==='win' && !chapter && seals.includes('return-beacon')
  const letter=returningMail[tide && hour?'both':tide?'tide':hour?'hour':'plain']
  const heading=arrived?letter[0]:chapter?chapter+'来信':'从'+region+'寄来'
  const message=arrived?letter[1]:record.result==='loss'?'把地图折好。下一次，从风门再出发。':
    chapter?'这一程的声音，已经收进信里。':'风门以外，又一盏灯亮了。'
  const picture:Picture=arrived?'north':area==='wind'?'valley':area
  return {record,heading,message,picture,region,seals,last:last?.name??region,chapter}
}
export type Postcard=ReturnType<typeof flightPostcard>
