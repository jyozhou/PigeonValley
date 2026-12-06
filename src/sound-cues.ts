import type { EncounterMotion } from './migration-chapters.ts'

export const shotVoices = ['harp', 'zither', 'reed', 'horn', 'chime', 'drum'] as const
const banks = ['bow','plectrum','tine','goblet','seeds','claves','bellows','syrinx','bronze','vessel','udu'] as const
export type InstrumentBank = typeof banks[number]
export const shotTimbres=[...shotVoices,...banks]
export type ShotTimbre=typeof shotTimbres[number]
export function instrumentTimbre(item:{voice:ShotVoice;timbre?:InstrumentBank}):ShotTimbre { return item.timbre??item.voice }
export const shotVariants = [0, 1, 2, 3, 'reply'] as const
export const tapReplyTicks=30
export const chargeSteps = ['charge-step-1', 'charge-step-2', 'charge-step-3', 'charge-step-4', 'charge-step-5',
  'charge-step-6', 'charge-step-7', 'charge-step-8', 'charge-step-9'] as const
export const maneuverWarnings = {
  chord:'warn-sweep', forge:'warn-forge', tide:'warn-tide', dive:'warn-hive', quake:'warn-glass',
  pendulum:'warn-clock', undertow:'warn-wind', shadow:'warn-twin',
} as const satisfies Record<EncounterMotion,string>
export const landscapeCues=['vane-song','bellows-draw','bellows-fire','basin-song','reed-lift','ice-hairline','ice-ground','brass-shutter','post-answer'] as const
export type LandscapeCue=typeof landscapeCues[number]
export const flockCues=['flock-whistle','flock-shift','flock-reed','flock-ferry','flock-hour','flock-beacon'] as const
export type FlockCue=typeof flockCues[number]
export const effectCues = [...chargeSteps, 'charge-ready', 'guard', 'stomp', 'boss-phase',
  'hit', 'hurt', 'ricochet', 'clear', 'dry', 'warning', ...Object.values(maneuverWarnings), 'warn-reply','cadence',
  'confirm', 'pickup', 'portal', 'tide-echo', 'chick-sparrow','chick-tern','chick-starling','nest-home',
  'ink-dry','ink-answer',...landscapeCues,...flockCues] as const
export const nativeMotifs = new Set<string>(['tide-echo','nest-home','clear',...flockCues,
  'warn-tide','warn-forge','warn-sweep','basin-song','boss-phase','chick-tern','portal',
  'chick-starling','ice-hairline','warn-clock','warn-wind','warn-twin','brass-shutter',
  'warn-hive','warn-glass','ice-ground','bellows-fire','cadence','reed-lift','post-answer','vane-song',
  'ink-answer','pickup','charge-ready','bellows-draw','warn-reply',
  ...shotVoices.flatMap(voice=>[2,3].map(level=>`shot-${voice}-${level}`)),
  ...banks.flatMap(bank=>shotVariants.map(variant=>`shot-${bank}-${variant}`))])

export type ShotVoice = typeof shotVoices[number]
export type EffectSound = typeof effectCues[number] | `shot-${ShotTimbre}-${typeof shotVariants[number]}`

export function shotCue(voice: ShotTimbre, level: number, reply = false): EffectSound {
  const strength = level >= 3 ? 3 : level === 2 ? 2 : level === 1 ? 1 : 0
  return `shot-${voice}-${strength === 0 && reply ? 'reply' : strength}`
}

export function chargeCue(level: number, max: number): EffectSound | undefined {
  if (level === max) return 'charge-ready'
  return chargeSteps[level - 1]
}
