import type { BattleSound } from '../battle.ts'
import { roomById } from '../content.ts'
import type { Game } from '../game.ts'

export type Sound = BattleSound | 'confirm'
export type Music = 'title' | 'valley' | 'hollow'

export const soundPath = (id: Sound) => 'sound/' + id + '.wav'
export const musicPath = (id: Music) => 'sound/music-' + id + '.wav'

export function musicFor(game: Game): Music | undefined {
  if (!game.settings.music || game.scene === 'paused') return
  const room = game.battle?.room ??
    ((game.scene === 'route' || game.scene === 'reward') && game.run ? roomById(game.run.room) : undefined)
  return room?.region === 'hollow' ? 'hollow' : room ? 'valley' : 'title'
}
