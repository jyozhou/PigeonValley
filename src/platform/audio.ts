import { roomById, type Room } from '../content.ts'
import {crossingById} from '../coastal-crossings.ts'
import {homecoming} from '../flight-journal.ts'
import { isRecording, recordingPath, type RecordingId } from '../music-library.ts'
import { migrationRegion } from '../migration-chapters.ts'
import type { Game } from '../game.ts'
import type { EffectSound, MusicCue } from '../sound-cues.ts'

export type Sound = EffectSound
export type Music = MusicCue

const revision = typeof __PIGEON_AUDIO_REVISION__ === 'string' ? '?v=' + __PIGEON_AUDIO_REVISION__ : ''
export const soundPath = (id: Sound,extension='wav') => 'sound/' + id + '.'+extension + revision
export const musicPath = (id: Music, coreExtension: 'wav' | 'mp3' = 'wav') =>
  (isRecording(id) ? recordingPath(id) : 'sound/music-' + id + '.' + coreExtension) + revision

const guardianThemes: Record<string,RecordingId> = {
  bell:'bronze-wing',heart:'furnace-dance','tide-court':'other-shore','apiary-crown':'queen-in-gold',
  'glacier-keel':'keel-fracture','zero-bell':'clock-noon','black-hour':'lost-hour','return-beacon':'return-flock',
}
const secondThemes: Record<string,RecordingId> = {
  bell:'bell-unmoored',heart:'slag-sparks','tide-court':'undertow-answer','apiary-crown':'wax-on-the-wing',
  'glacier-keel':'glass-falling-in','zero-bell':'thirteen-strikes','black-hour':'yesterday-walks','return-beacon':'north-of-morning',
}
const fieldThemes = {
  canopy:['honey-raft','wren-jig'],rime:['blue-soundings','floe-tango'],
  belfry:['brass-post','escapement'],aurora:['white-harbor','polar-thread'],
} as const
const marketThemes = {
  wind:'pocket-change',hollow:'coal-button',tidal:'salt-in-a-cup',canopy:'three-seed-packets',
  rime:'mittens-for-two',belfry:'a-brass-halfpenny',aurora:'the-open-envelope',
} as const satisfies Record<NonNullable<Room['region']>,RecordingId>
const siteThemes: Readonly<Partial<Record<string,RecordingId>>> = {
  'side-bells':'yard-sparrows',arch:'awning-musette',furnace:'kiln-boots','cool-flue':'last-tea',
  'seed-market':'basket-market','wasp-borough':'basket-market','lullaby-swale':'reed-hammock','pollen-library':'reed-hammock',
  'whale-road':'lamps-under-ice','tallow-cove':'lamps-under-ice','needle-well':'sand-runs-up','seal-archive':'sand-runs-up',
  'spring-lane':'last-tuner','brass-vespers':'last-tuner','escrow-hall':'mint-after-dark','orphan-minute':'mint-after-dark',
  'letter-cloud':'letters-for-north','pilgrim-pier':'letters-for-north','falling-calendar':'orbit-post','polar-mail':'orbit-post',
}
const fledglingSongs={sparrow:'red-thread-skip',tern:'the-ferry-waits',starling:'stamp-with-a-wing'} as const
const flockThemes: Readonly<Partial<Record<string,RecordingId>>> = {
  'second-whistle':'a-whistle-across','shift-bell':'the-next-shift','braided-nests':'two-woven-voices',
  'floe-ferry':'two-ice-piers','organ-loft':'two-rows-of-reeds','twin-beacons':'the-lamps-answer',
}
export function musicForRoom(room: Room): Music {
  if (room.kind === 'boss' && guardianThemes[room.id]) return guardianThemes[room.id]
  const site = siteThemes[room.id] ?? crossingById.get(room.id)?.song
  if (site) return site
  const local = migrationRegion(room.region)
  if (local) return fieldThemes[local][room.form === 'shaft' || room.form === 'compact' ? 1 : 0]
  if (room.region === 'tidal') {
    const alternate = !!room.bounds && room.bounds.w % 2 === 1
    return room.id === 'moon-arcade' ? alternate ? 'tide-postcard' : 'brackish-glass' : alternate ? 'porcelain-rain' : 'tidal'
  }
  if (room.region === 'hollow') return room.id === 'kiln' ? 'hollow' :
    room.id === 'cool-flue' || room.id === 'glass' || room.id === 'lanterns' ? 'ember-vigil' : 'copper-shift'
  if (room.kind === 'training' || room.id === 'gate' || room.id === 'trial-bells') return 'valley'
  return room.id === 'slope' || room.id === 'reeds' || room.id === 'side-bells' ? 'rookery-dawn' : 'kite-letter'
}

export function musicFor(game: Game): Music | undefined {
  if (!game.settings.music || game.flightBook?.playing || game.battlePaused && game.scene!=='settings') return
  return scoreFor(game)
}
export function scoreFor(game:Game):Music|undefined {
  if(game.scene==='pocketMusic')return game.pocket.playing?game.pocket.current:undefined
  if(game.scene==='chapterBook')return musicForRoom(roomById(game.selectedChapter.entry)!)
  if (game.scene === 'ending' || game.scene === 'flightBook' && game.flightBook?.from === 'ending') {
    if(game.ending?.result==='loss')return 'fold-the-map'
    if(game.rehearsingChapter)return game.rehearsingChapter.boss==='return-beacon'?'carry-the-last-letter':
      game.rehearsingChapter.boss==='heart'?'all-the-pipes':secondThemes[game.rehearsingChapter.boss]
    return game.ending?.result==='win'?homecoming(game.ending,!!game.journal.data.profile.tideEcho).song:'title'
  }
  if (game.scene === 'flightBook' || game.scene === 'birdBook') return 'title'
  const room = game.battle?.room ??
    ((game.scene === 'route' || game.scene === 'reward') && game.run ? roomById(game.run.room) : undefined)
  if(room && (game.scene==='shop' || game.scene==='shopPreview'))return marketThemes[room.region??'wind']
  const score=game.world?.score
  const chick=game.world?.nest
  if(chick && game.world?.state.nest && game.battle?.result==='clear' &&
      ['field','story','equipment','reward'].includes(game.scene))return fledglingSongs[chick.species.bird]
  if(score && game.battle?.result==='clear' && ['field','story','equipment','reward','route'].includes(game.scene))return score.study.song
  if(room?.secondFlock && (game.battle?.incomingFlock || (game.battle?.targets.length ?? 0)>room.secondFlock.after ||
      game.battle?.result==='clear' || game.scene==='route')){
    const theme=flockThemes[room.id]
    if(theme)return theme
  }
  if(room?.id==='return-beacon' && game.battle?.targets.some(t=>t.data.id==='north-albatross' && t.phase>=3))
    return 'carry-the-last-letter'
  if(room?.id==='heart' && (game.battle?.result==='clear' || game.scene==='route' || game.scene==='reward' ||
      game.battle?.targets.some(t=>t.data.id==='chorus' && t.phase>=3)))return 'all-the-pipes'
  if (room?.kind === 'boss' && secondThemes[room.id] && (game.battle?.result === 'clear' ||
      game.scene === 'route' || game.scene === 'reward' || game.battle?.targets.some(t => t.phase > 1 && t.data.behavior === 'boss'))) {
    return secondThemes[room.id]
  }
  return room ? musicForRoom(room) : 'title'
}
