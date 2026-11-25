import { recordingIds, type RecordingId } from './music-library.ts'
import type { EncounterMotion } from './migration-chapters.ts'

export const shotVoices = ['harp', 'zither', 'reed', 'horn', 'chime', 'drum'] as const
export const shotVariants = [0, 1, 2, 3, 'reply'] as const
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
  'confirm', 'pickup', 'portal', 'tide-echo', 'homecoming','chick-sparrow','chick-tern','chick-starling','nest-home',
  'ink-dry','ink-answer',...landscapeCues,...flockCues] as const
export const coreMusicCues = ['title', 'valley', 'hollow', 'tidal'] as const
export const nativeMotifs = new Set<string>(['homecoming','tide-echo','nest-home','clear',...flockCues])
export const nativeAudioFiles = [...coreMusicCues.map(cue=>'music-'+cue),...nativeMotifs]
export const musicCues = [...coreMusicCues,...recordingIds]

export type ShotVoice = typeof shotVoices[number]
export type EffectSound = typeof effectCues[number] | `shot-${ShotVoice}-${typeof shotVariants[number]}`
export type MusicCue = typeof coreMusicCues[number] | RecordingId

export function shotCue(voice: ShotVoice, level: number, reply = false): EffectSound {
  const strength = level >= 3 ? 3 : level === 2 ? 2 : level === 1 ? 1 : 0
  return `shot-${voice}-${strength === 0 && reply ? 'reply' : strength}`
}

export function chargeCue(level: number, max: number): EffectSound | undefined {
  if (level === max) return 'charge-ready'
  return chargeSteps[level - 1]
}
