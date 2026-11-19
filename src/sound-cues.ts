export type ShotVoice = 'harp' | 'zither' | 'reed' | 'horn' | 'chime' | 'drum'
type ShotStrength = 0 | 1 | 2 | 3

export type EffectSound = `shot-${ShotVoice}-${ShotStrength}` | `charge-step-${1 | 2 | 3}` |
  'charge-ready' | 'guard' | 'stomp' | 'boss-phase' | 'hit' | 'hurt' | 'clear' | 'dry' | 'warning' |
  'confirm' | 'pickup' | 'portal' | 'tide-echo' | 'homecoming'

export function shotCue(voice: ShotVoice, level: number): EffectSound {
  const strength = level >= 3 ? 3 : level === 2 ? 2 : level === 1 ? 1 : 0
  return `shot-${voice}-${strength}`
}

export function chargeCue(level: number, max: number): EffectSound | undefined {
  if (level === max) return 'charge-ready'
  if (level === 1 || level === 2 || level === 3) return `charge-step-${level}`
}
