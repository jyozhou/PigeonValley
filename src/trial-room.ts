import { training, type Room } from './content.ts'
import { seededRoom } from './room-world.ts'

export const trialRoom: Room = {
  ...seededRoom(training, 0, 0),
  id: 'trial-bells',
  name: '试奏风铃台',
  kind: 'combat',
  spawns: [
    { enemy: 'practice', x: 259, y: 504 },
    { enemy: 'practice', x: 348, y: 410 },
    { enemy: 'sentry', x: 434, y: 450 },
  ],
}
