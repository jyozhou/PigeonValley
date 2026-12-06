import type { EffectSound } from '../sound-cues.ts'

export type Sound = EffectSound

const revision = typeof __PIGEON_AUDIO_REVISION__ === 'string' ? '?v=' + __PIGEON_AUDIO_REVISION__ : ''
export const soundPath = (id: Sound,extension='wav') => 'sound/' + id + '.'+extension + revision
