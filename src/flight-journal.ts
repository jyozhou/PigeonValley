import { roomById } from './content.ts'
import { bossChapters, habitats } from './migration-chapters.ts'
import { CARD_LAYOUT, roomCard } from './room-cards.ts'
import type { RunBase } from './save.ts'

const chapterPlaces = {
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
