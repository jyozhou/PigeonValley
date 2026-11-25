import { roomById } from './content.ts'
import { bossChapters, habitats } from './migration-chapters.ts'
import { CARD_LAYOUT, roomCard } from './room-cards.ts'
import type { FlightRecord, RunBase } from './save.ts'
import { TIDE_COURT_ID } from './tide-court.ts'

export function homecoming(record:Pick<FlightRecord,'campaign'|'trail'>,heardTide:boolean) {
  const tide=heardTide && record.trail.includes(TIDE_COURT_ID)
  if(record.trail.includes('return-beacon')){
    const hour=record.trail.includes('black-hour')
    const [line,song]=tide && hour?['水声合上钟声。六地的风，终于有了回信。','the-valley-writes-back'] as const:
      hour?['钟城遗落的那一拍，随末班邮船回了家。','a-minute-for-home'] as const:
      tide?['北方的白灯亮起，潮镜的第二声仍跟着鸟群。','water-in-the-envelope'] as const:
      ['阿翎拨响码头的最后一根弦。鸟群起飞了。','roost-reprise'] as const
    return {title:'极昼来信',line,song,art:'north'} as const
  }
  if(record.campaign==='prototype')return {title:'风门之外',line:'通往谷底的风门敞开了。',song:'title',art:undefined} as const
  return {title:'归音',line:tide?'回声绕过水门，候鸟循第二声归巢。':'阿翎敲响风钟，候鸟循声翻过山脊。',song:'title',art:'dawn'} as const
}

export const chapterPlaces = {
  wind:{title:'风谷',color:'#b5dac3',line:'羽弦的第一声，从山风里传回来。'},
  hollow:{title:'星窑',color:'#eeb88f',line:'熄炉的余温还在，铜羽把火星送上夜空。'},
  canopy:{...habitats.canopy,line:'花房系在芦苇上，风一过，万盏小灯一起点头。'},
  rime:{...habitats.rime,line:'雪雁低下头，听见脚下的冰正唱着不同的音。'},
  belfry:{...habitats.belfry,line:'指针歇了很久，屋脊上的铜雀仍然记得报时。'},
  aurora:{...habitats.aurora,line:'在最北的一座白灯下，回信终于有了收件人。'},
} as const
type Place = keyof typeof chapterPlaces
export interface FlightEntry {
  depth: number
  name: string
  detail: string
  kind: 'room' | 'boss' | 'secret'
}
export interface FlightPage {
  place: Place
  title: string
  color: string
  line: string
  entries: FlightEntry[]
}
export function flightPages(position: Pick<RunBase,'seed'|'depth'|'layout'>, trail: readonly string[]): FlightPage[] {
  const pages: FlightPage[] = []
  for (let i = 0; i < trail.length; i++) {
    const room = roomById(trail[i])
    if (!room) continue
    const depth = position.depth - trail.length + 1 + i
    const place = room.region === 'tidal' ? 'hollow' : room.region ?? 'wind'
    let page = pages[pages.length-1]
    if (page?.place !== place) {
      const {title,color,line} = chapterPlaces[place]
      page = { place,title,color,line,entries:[] }
      pages.push(page)
    }
    const hidden = bossChapters[room.id]?.hidden === true
    const card = (position.layout ?? 0) >= CARD_LAYOUT ? roomCard(room,position.seed,depth,position.layout) : undefined
    const detail = hidden ? '隐藏首领' : room.kind === 'boss' ? '章节首领' :
      room.region === 'tidal' ? '潮镜支路' : card?.title ?? '途经房间'
    page.entries.push({depth,name:room.name,detail,kind:hidden?'secret':room.kind==='boss'?'boss':'room'})
  }
  return pages
}
