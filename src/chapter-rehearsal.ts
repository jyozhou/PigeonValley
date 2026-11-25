import { SHOWCASE_CAMPAIGN } from './campaign.ts'
import { MAX_HP } from './config.ts'
import type { Loadout } from './content.ts'
import { chapterPlaces } from './flight-journal.ts'
import { bossChapters, chapters } from './migration-chapters.ts'
import { ROOM_LAYOUT, travel } from './room-world.ts'
import { SaveJournal, type Profile, type Run } from './save.ts'

const stages = [
  { region: 'wind', entry: 'gate', boss: 'bell' },
  { region: 'hollow', entry: 'kiln', boss: 'heart' },
  ...chapters.map(({region,sites}) => ({region,entry:sites[0].id,boss:sites[5].id})),
] as const

export const chapterTrips = stages.map(stage => ({
  ...stage, ...chapterPlaces[stage.region], depth:bossChapters[stage.boss].depth-3,
}))
export type ChapterTrip = typeof chapterTrips[number]

export function openChapterJournal(chapter:ChapterTrip,seed:number,loadout:Loadout,profile:Profile) {
  const slots = new Map<string,string>()
  const journal = new SaveJournal({get:key=>slots.get(key),set:(key,value)=>{slots.set(key,value)}})
  const hp = MAX_HP + profile.lifeBonus
  const run:Run = {campaign:SHOWCASE_CAMPAIGN,layout:ROOM_LAYOUT,room:chapter.entry,depth:chapter.depth,
    seed:seed>>>0,hp,maxHp:hp,loadout,coins:0,phase:'battle',trail:[chapter.entry],
    expedition:{energy:travel.maxEnergy,sealed:false}}
  journal.commit({profile,run})
  return journal
}
