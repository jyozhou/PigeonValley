import {chargeById, type Accessory, type TapAttack} from '../src/content.ts'

export const playingStyles = {
  volley: '多发与贯穿', terrain: '借墙与落点', defend: '拦弹与格挡',
} as const
export type PlayingStyle = keyof typeof playingStyles

export function stylesOf(gear: TapAttack | Accessory): PlayingStyle[] {
  if (!('shot' in gear)) return []
  const styles: PlayingStyle[] = []
  const charged = chargeById(gear.id)?.shot.shape
  if (gear.shot.shape?.kind === 'beam' || gear.shot.shape?.kind === 'homing') styles.push('volley')
  if (charged?.kind === 'blast' && charged.terrain) styles.push('terrain')
  if (charged?.kind === 'vortex') styles.push('defend')
  return styles
}
