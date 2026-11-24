import keeper from '../art/boss-keeper.png'
import chorus from '../art/boss-chorus.png'
import owl from '../art/boss-owl.png'
import queen from '../art/gallery/comb-queen.png'
import crane from '../art/gallery/keel-crane.png'
import heron from '../art/gallery/dial-heron.png'
import twins from '../art/gallery/eclipse-twin.png'
import albatross from '../art/gallery/north-albatross.png'

export const guardianPortraits = {
  bell: keeper,
  heart: chorus,
  'tide-court': owl,
  'apiary-crown': queen,
  'glacier-keel': crane,
  'zero-bell': heron,
  'black-hour': twins,
  'return-beacon': albatross,
}

export function guardianPortrait(id: string) {
  return Object.prototype.hasOwnProperty.call(guardianPortraits, id) ? id as keyof typeof guardianPortraits : undefined
}
