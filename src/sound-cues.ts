export const shotVoices = ['harp', 'zither', 'reed', 'horn', 'chime', 'drum'] as const
export const shotVariants = [0, 1, 2, 3, 'reply'] as const
export const effectCues = ['charge-step-1', 'charge-step-2', 'charge-step-3', 'charge-ready', 'guard', 'stomp', 'boss-phase',
  'hit', 'hurt', 'ricochet', 'clear', 'dry', 'warning', 'warn-sweep', 'warn-forge', 'warn-tide', 'warn-reply',
  'confirm', 'pickup', 'portal', 'tide-echo', 'homecoming'] as const
export const musicCues = ['title', 'valley', 'hollow', 'tidal'] as const

export type ShotVoice = typeof shotVoices[number]
export type EffectSound = typeof effectCues[number] | `shot-${ShotVoice}-${typeof shotVariants[number]}`
export type MusicCue = typeof musicCues[number]

export function shotCue(voice: ShotVoice, level: number, reply = false): EffectSound {
  const strength = level >= 3 ? 3 : level === 2 ? 2 : level === 1 ? 1 : 0
  return `shot-${voice}-${strength === 0 && reply ? 'reply' : strength}`
}

export function chargeCue(level: number, max: number): EffectSound | undefined {
  if (level === max) return 'charge-ready'
  if (level === 1 || level === 2 || level === 3) return `charge-step-${level}`
}
