import type { EncounterMotion } from './migration-chapters.ts'

export const shotVoices = ['zither', 'reed', 'chime', 'drum'] as const
export const shotVariants = [0, 1, 2, 3, 'reply'] as const
export const tapReplyTicks=30
export const chargeSteps = ['charge-step-1', 'charge-step-2', 'charge-step-3'] as const
export const maneuverWarnings = {
  chord:'warn-sweep', forge:'warn-forge', tide:'warn-tide',
} as const satisfies Record<EncounterMotion,string>
export const landscapeCues=['vane-song','bellows-draw','bellows-fire','basin-song','post-answer'] as const
export type LandscapeCue=typeof landscapeCues[number]
export const flockCues=['flock-whistle','flock-shift'] as const
export type FlockCue=typeof flockCues[number]
export const effectCues = [...chargeSteps, 'charge-ready', 'guard', 'stomp', 'boss-phase',
  'hit', 'hurt', 'clear', 'dry', 'warning', ...Object.values(maneuverWarnings), 'warn-reply','cadence',
  'confirm', 'pickup', 'portal', 'tide-echo', 'chick-sparrow','nest-home',
  ...landscapeCues,...flockCues] as const
export const nativeMotifs = new Set<string>(['tide-echo','nest-home','clear',...flockCues,
  'warn-tide','warn-forge','warn-sweep','basin-song','boss-phase','portal',
  'bellows-fire','cadence','post-answer','vane-song',
  'pickup','charge-ready','bellows-draw','warn-reply',
  ...shotVoices.flatMap(voice=>[2,3].map(level=>`shot-${voice}-${level}`))])

export type ShotVoice = typeof shotVoices[number]
export type EffectSound = typeof effectCues[number] | `shot-${ShotVoice}-${typeof shotVariants[number]}`

export function shotCue(voice: ShotVoice, level: number, reply = false): EffectSound {
  const strength = level >= 3 ? 3 : level === 2 ? 2 : level === 1 ? 1 : 0
  return `shot-${voice}-${strength === 0 && reply ? 'reply' : strength}`
}

export function chargeCue(level: number, max: number): EffectSound | undefined {
  if (level === max) return 'charge-ready'
  return chargeSteps[level - 1]
}
