import { roomById } from '../content.ts'
import type { Game } from '../game.ts'
import type { EffectSound, MusicCue } from '../sound-cues.ts'

export type Sound = EffectSound
export type Music = MusicCue

const suffix = typeof __PIGEON_AUDIO_REVISION__ === 'string' ? '.wav?v=' + __PIGEON_AUDIO_REVISION__ : '.wav'
export const soundPath = (id: Sound) => 'sound/' + id + suffix
export const musicPath = (id: Music) => 'sound/music-' + id + suffix

export function musicFor(game: Game): Music | undefined {
  if (!game.settings.music || game.battlePaused) return
  if (game.scene === 'ending') return 'title'
  const room = game.battle?.room ??
    ((game.scene === 'route' || game.scene === 'reward') && game.run ? roomById(game.run.room) : undefined)
  return room?.region === 'tidal' || room?.region === 'hollow' ? room.region : room ? 'valley' : 'title'
}
