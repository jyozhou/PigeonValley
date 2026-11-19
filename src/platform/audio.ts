import { roomById } from '../content.ts'
import type { Game } from '../game.ts'
import type { EffectSound } from '../sound-cues.ts'

export type Sound = EffectSound
export type Music = 'title' | 'valley' | 'hollow' | 'tidal'

export const soundPath = (id: Sound) => 'sound/' + id + '.wav'
export const musicPath = (id: Music) => 'sound/music-' + id + '.wav'

export function musicFor(game: Game): Music | undefined {
  if (!game.settings.music || game.scene === 'paused') return
  if (game.scene === 'ending') return 'title'
  const room = game.battle?.room ??
    ((game.scene === 'route' || game.scene === 'reward') && game.run ? roomById(game.run.room) : undefined)
  return room?.region === 'tidal' || room?.region === 'hollow' ? room.region : room ? 'valley' : 'title'
}
