import { roomById, type Room } from '../content.ts'
import { isRecording, recordingPath, type RecordingId } from '../music-library.ts'
import { migrationRegion } from '../migration-chapters.ts'
import type { Game } from '../game.ts'
import type { EffectSound, MusicCue } from '../sound-cues.ts'

export type Sound = EffectSound
export type Music = MusicCue

const revision = typeof __PIGEON_AUDIO_REVISION__ === 'string' ? '?v=' + __PIGEON_AUDIO_REVISION__ : ''
export const soundPath = (id: Sound) => 'sound/' + id + '.wav' + revision
export const musicPath = (id: Music) => (isRecording(id) ? recordingPath(id) : 'sound/music-' + id + '.wav') + revision

const guardianThemes: Record<string,RecordingId> = {
  bell:'bronze-wing',heart:'furnace-dance','tide-court':'other-shore','apiary-crown':'queen-in-gold',
  'glacier-keel':'keel-fracture','zero-bell':'clock-noon','black-hour':'lost-hour','return-beacon':'return-flock',
}
const fieldThemes = {
  canopy:['honey-raft','wren-jig'],rime:['blue-soundings','floe-tango'],
  belfry:['brass-post','escapement'],aurora:['white-harbor','polar-thread'],
} as const
export function musicForRoom(room: Room): Music {
  if (room.kind === 'boss' && guardianThemes[room.id]) return guardianThemes[room.id]
  const local = migrationRegion(room.region)
  if (local) return fieldThemes[local][room.form === 'shaft' || room.form === 'compact' ? 1 : 0]
  if (room.region === 'tidal') return room.id === 'moon-arcade' ? 'brackish-glass' : 'tidal'
  if (room.region === 'hollow') return room.id === 'kiln' ? 'hollow' :
    room.id === 'cool-flue' || room.id === 'glass' || room.id === 'lanterns' ? 'ember-vigil' : 'copper-shift'
  if (room.kind === 'training' || room.id === 'gate' || room.id === 'trial-bells') return 'valley'
  return room.id === 'slope' || room.id === 'reeds' || room.id === 'side-bells' ? 'rookery-dawn' : 'kite-letter'
}

export function musicFor(game: Game): Music | undefined {
  if (!game.settings.music || game.battlePaused) return
  if (game.scene === 'ending') return game.ending?.result === 'win' && game.ending.trail.includes('return-beacon') ? 'roost-reprise' : 'title'
  const room = game.battle?.room ??
    ((game.scene === 'route' || game.scene === 'reward') && game.run ? roomById(game.run.room) : undefined)
  return room ? musicForRoom(room) : 'title'
}
