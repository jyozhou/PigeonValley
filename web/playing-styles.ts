import { bellEdition, type Accessory, type Instrument } from '../src/content.ts'

export const playingStyles = {
  slash: '回旋与连斩', volley: '多发与贯穿', terrain: '借墙与落点', defend: '拦弹与格挡',
} as const
export type PlayingStyle = keyof typeof playingStyles

export function stylesOf(gear: Instrument | Accessory): PlayingStyle[] {
  if (!('tap' in gear)) return []
  if (bellEdition(gear.id)) return ['slash']
  const styles: PlayingStyle[] = []
  const charged = gear.charge.shape
  if (gear.tap.shape?.kind === 'beam' || gear.tap.shape?.kind === 'homing') styles.push('volley')
  if (charged?.kind === 'blast' && charged.terrain) styles.push('terrain')
  if (charged?.kind === 'vortex') styles.push('defend')
  return styles
}
