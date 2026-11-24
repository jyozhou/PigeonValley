import type { ShotVoice } from './sound-cues.ts'

// Each cel has its own painted silhouette. Its registration point is shared by
// the character, the costume and the instrument. Boot contact is y = 8.
export const cels = {
  stand: 0, listen: 1, crouch: 2, spring: 3,
  turn: 4, soar: 5, descend: 6, dive: 7,
  pluck: 8, follow: 9, gather: 10, recoil: 11,
  pipe: 12, shield: 13, flinch: 14, sit: 15,
  // Cels 16 and 24 already contain a lyre; use empty-handed poses for swappable gear.
  airFollow: 17, airGather: 18, airRecoil: 20, airPipe: 21, pipeRecoil: 22, firstFoot: 23,
} as const
export type Cel = keyof typeof cels
const actions = {
  idle: ['stand'], hover: ['soar'], glide: ['soar'], fall: ['descend'], dive: ['dive'],
  lift: ['spring', 'spring', 'spring', 'soar'], bank: ['turn', 'turn', 'turn', 'soar'],
  land: ['firstFoot', 'crouch', 'crouch', 'stand'], rebound: ['crouch', 'spring', 'spring', 'soar'],
  charge: ['gather'], ready: ['gather'], shot: ['pluck', 'follow', 'follow', 'pluck'],
  release: ['recoil', 'recoil', 'follow', 'pluck'], guard: ['shield', 'shield', 'shield', 'stand'],
  hurt: ['flinch', 'flinch', 'flinch', 'shield'], weary: ['sit'],
} satisfies Record<string, Cel[]>

export interface BirdPose {
  pose: keyof typeof actions
  frame: number
  facing: number
  voice?: ShotVoice
  weaponId?: string
  grounded?: boolean
}

export function birdFrameAt(pose: BirdPose['pose'], elapsed: number, duration?: number) {
  if (duration) return Math.min(3, Math.floor(elapsed / duration * 4))
  return Math.floor(elapsed / (pose === 'idle' ? 115 : 80))
}

export function selectCel({pose, frame, grounded, voice}: BirdPose): Cel {
  if ((voice === 'reed' || voice === 'horn') && (pose === 'shot' || pose === 'charge' || pose === 'ready' || pose === 'release')) {
    if (grounded) return 'pipe'
    return pose === 'release' || pose === 'shot' && frame === 1 ? 'pipeRecoil' : 'airPipe'
  }
  if (pose === 'hover' && grounded) return 'stand'
  if (!grounded) {
    if (pose === 'charge' || pose === 'ready') return 'airGather'
    if (pose === 'release') return frame < 3 ? 'airRecoil' : 'airFollow'
    if (pose === 'shot') return frame === 0 ? 'airGather' : 'airFollow'
  }
  const sequence = actions[pose]
  return sequence[Math.min(frame, sequence.length - 1)]
}

export const combatSpriteScale = .87
// Heel to toe across the bottom three painted rows of the extended boot.
export const diveSole = { x: 6.5 * combatSpriteScale, y: 10 * combatSpriteScale, halfWidth: 4.5 * combatSpriteScale }
// Discs fitted to opaque body pixels in each 72 × 64 cel, relative to its boot anchor.
// Swappable instruments use their own art and are outside the hurt volume.
export const hurtDiscs: Record<Cel, readonly (readonly [x: number, y: number, radius: number])[]> = {
  stand: [[-5,-18,11], [-1,-28,10], [-2,-10,10], [-16,-14,6], [-5,3,3], [1,3,3], [-19,-9,3], [6,-5,4], [-5,-34,5], [2,5,3]],
  listen: [[2,-22,12], [-3,-16,12], [-1,2,6], [6,-7,5], [2,-27,10], [-13,-11,5], [-3,-35,4], [-12,-14,6]],
  crouch: [[-3,-11,12], [3,-21,10], [0,-5,11], [-16,-6,5], [-12,-12,7], [-1,-28,5]],
  spring: [[-2,-20,11], [2,-29,9], [2,-13,10], [-14,-15,7], [-3,0,3], [-7,-5,3], [-4,-36,4], [-5,4,3], [-16,-10,4]],
  turn: [[2,-13,11], [11,-19,10], [-11,-20,8], [0,-7,10], [-10,3,5], [-13,7,3], [8,-16,10], [15,-19,7], [8,-25,5]],
  soar: [[0,-21,11], [-14,-23,9], [3,-11,10], [3,-27,10], [-4,3,5], [11,-16,4], [-1,-35,4], [-19,-26,5], [-17,-15,3], [0,-2,4]],
  descend: [[-3,-19,12], [-1,-12,12], [1,-26,10], [-13,-23,7], [3,1,4], [6,7,3], [-14,-8,3], [-2,-33,5], [11,-16,3]],
  dive: [[-4,-14,12], [7,-20,9], [2,2,5], [-10,-19,8], [6,6,4], [-4,-13,12]],
  pluck: [[-2,-18,11], [0,-28,9], [-1,-11,10], [-14,-16,6], [6,3,4], [-8,1,3], [9,-5,3], [-5,-37,3], [-11,-20,6], [-9,6,3]],
  follow: [[-5,-16,11], [1,-28,10], [2,-8,7], [10,-19,4], [-9,-17,9], [-9,1,3], [4,2,3], [-6,-6,5], [16,-22,3], [-4,-36,4]],
  gather: [[-3,-15,12], [1,-27,10], [-2,3,5], [0,-8,9], [-7,-15,10], [0,-33,6], [7,-5,4]],
  recoil: [[-4,-20,11], [-17,-16,8], [-1,-10,9], [-4,-27,10], [8,-19,5], [8,-1,4], [11,5,4], [-10,-2,3], [-14,2,3], [10,-7,3]],
  pipe: [[-3,-22,12], [-1,-9,9], [-3,-30,10], [-14,-17,7], [-2,4,5], [5,-23,7], [-17,-10,4], [9,-8,3], [-7,-38,4]],
  shield: [[-1,-20,13], [-2,-11,10], [-1,-31,8], [-10,-16,8], [6,-5,5], [7,4,4], [-10,1,4], [-4,-37,4], [-12,5,3], [3,-29,7]],
  flinch: [[-5,-19,11], [0,-29,10], [-3,-12,10], [-1,2,4], [-12,-17,6], [-5,-37,4], [4,-10,5], [1,5,3]],
  sit: [[-10,-5,11], [-5,-19,10], [1,0,8], [-18,1,6], [9,5,4], [-8,-26,5]],
  airFollow: [[1,-18,10], [1,-7,8], [-13,-17,7], [4,-24,8], [-6,2,5], [9,-13,4], [0,-30,4], [14,-15,3]],
  airGather: [[-4,-13,12], [2,-22,9], [0,-7,9], [-6,-12,11], [-1,2,3], [0,-29,4]],
  airRecoil: [[-9,-16,11], [1,-4,7], [-11,-20,10], [6,-15,5], [-18,-11,6], [8,3,4], [-18,-24,5], [-2,-6,7], [11,5,3], [-7,-19,9]],
  airPipe: [[-4,-15,11], [-18,-18,7], [-3,-6,8], [-2,-20,9], [6,3,3], [-7,-29,3], [7,-13,4], [3,-3,4], [-7,-7,6], [-16,-15,5]],
  pipeRecoil: [[-5,-15,11], [-18,-10,7], [-1,-7,9], [-6,-25,6], [-16,-14,7], [3,4,3], [9,0,3], [5,7,3], [5,-15,3]],
  firstFoot: [[-2,-19,10], [-13,-23,9], [0,-8,9], [1,-23,9], [-7,-6,5], [-1,-30,5], [-1,4,3], [-16,-26,7], [-14,-21,8], [5,-23,6]]
}
