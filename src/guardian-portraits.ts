import keeper from '../art/boss-keeper.png'
import chorus from '../art/boss-chorus.png'
import owl from '../art/boss-owl.png'

export const guardianPortraits = {
  bell: keeper,
  heart: chorus,
  'tide-court': owl,
}

export function guardianPortrait(id: string) {
  return Object.prototype.hasOwnProperty.call(guardianPortraits, id) ? id as keyof typeof guardianPortraits : undefined
}
