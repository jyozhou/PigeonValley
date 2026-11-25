import scorelines from '../art/gallery/crossing-scorelines.png'
import well from '../art/gallery/crossing-lark-well.png'
import mill from '../art/gallery/crossing-wing-mill.png'
import hatch from '../art/gallery/crossing-lamp-wicket.png'
import trough from '../art/gallery/crossing-water-trough.png'
import mold from '../art/gallery/crossing-lostwax-pit.png'
import pans from '../art/gallery/crossing-salt-stairs.png'
import mast from '../art/gallery/crossing-tidal-semaphore.png'
import whistles from '../art/gallery/crossing-second-whistle.png'
import shift from '../art/gallery/crossing-shift-bell.png'
import nests from '../art/gallery/crossing-braided-nests.png'
import ferry from '../art/gallery/crossing-floe-ferry.png'
import organ from '../art/gallery/crossing-organ-loft.png'
import north from '../art/gallery/crossing-twin-beacons.png'

export const crossingArt = {
  scorelines, 'lark-well':well, 'wing-mill':mill, 'lamp-wicket':hatch,
  'water-trough':trough, 'lostwax-pit':mold, 'salt-stairs':pans, 'tidal-semaphore':mast,
  'second-whistle':whistles,'shift-bell':shift,'braided-nests':nests,'floe-ferry':ferry,'organ-loft':organ,'twin-beacons':north,
}
export function hasLandmark(room:string):room is keyof typeof crossingArt {
  return Object.prototype.hasOwnProperty.call(crossingArt,room)
}
