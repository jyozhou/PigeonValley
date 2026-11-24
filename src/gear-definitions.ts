import type { Accessory, Shot } from './content.ts'
import type { ShotVoice } from './sound-cues.ts'

const families: Record<ShotVoice, string> = {
  harp: '弦乐', zither: '弦乐', reed: '管乐', horn: '管乐', drum: '击乐', chime: '击乐',
}
export function instrument(id: string, name: string, voice: ShotVoice, color: string, notes: string) {
  return { id, name, voice, family: families[voice], color, notes }
}
export function note(speed: number, damage: number, life: number, details: Partial<Shot> = {}): Shot {
  return { count: 1, spread: 0, gap: 0, pierce: 0, speed, damage, life, ...details }
}
export const charm = (id: string, name: string, color: string, notes: string, values: Partial<Accessory>): Accessory =>
  ({ id, name, family: '饰品', color, notes, ammo: 0, reloadScale: 1, flightScale: 1, protectionScale: 1, ...values })
