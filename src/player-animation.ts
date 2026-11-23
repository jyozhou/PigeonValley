import type { Battle, BattleVisual } from './battle.ts'
import { TICK_MS } from './config.ts'
import { birdFrameAt, type BirdPose } from './aling-art.ts'

// Later entries win when several actions happen on the same simulation tick.
const cues: readonly BattleVisual['kind'][] = ['land', 'launch', 'fire', 'stomp', 'guard', 'hurt']

export class PlayerAnimation {
  private room?: Battle
  private tick = -1
  private cue?: BattleVisual
  private pose?: BirdPose['pose']
  private since = 0

  sample(battle: Battle, face: number, reduced: boolean): BirdPose {
    if (this.room !== battle || battle.tick < this.tick) {
      this.room = battle
      this.tick = -1
      this.cue = undefined
      this.pose = undefined
    }
    if (battle.tick !== this.tick) {
      for (const event of battle.visuals) {
        if (event.hostile || event.tick <= this.tick) continue
        const rank = cues.indexOf(event.kind)
        if (rank >= 0 && (this.cue?.tick !== event.tick || rank >= cues.indexOf(this.cue.kind))) this.cue = event
      }
      this.tick = battle.tick
    }
    const cue = this.cue
    const age = cue ? battle.tick - cue.tick : Infinity
    const { player, grounded } = battle
    let pose: BirdPose['pose']
    let duration = 0
    if (cue?.kind === 'hurt' && age < 12) { pose = 'hurt'; duration = 12 }
    else if (cue?.kind === 'guard' && age < 10) { pose = 'guard'; duration = 10 }
    else if (battle.isAiming) {
      pose = !battle.chargeLevel ? 'hover' : battle.chargeLevel === battle.maxCharge ? 'ready' : 'charge'
    } else if (cue?.kind === 'stomp' && age < 12) { pose = 'rebound'; duration = 12 }
    else if (cue?.kind === 'fire' && age < (cue.charged ? 12 : 9)) {
      pose = cue.charged ? 'release' : 'shot'
      duration = cue.charged ? 12 : 9
      face = cue.direction ?? face
    } else if (battle.isBraced && !grounded) pose = 'hover'
    else if (cue?.kind === 'land' && grounded && age < 9) { pose = 'land'; duration = 9 }
    else if (grounded) pose = 'idle'
    else if (battle.isDiving && player.vy >= Math.abs(player.vx)) pose = 'dive'
    else if (cue?.kind === 'launch' && age < 12) {
      duration = 12
      const heading = cue.direction ?? Math.atan2(player.vy, player.vx)
      pose = Math.abs(Math.cos(heading)) > .7 ? 'bank' : 'lift'
      if (pose === 'bank') face = heading
    } else if (Math.abs(player.vx) > Math.max(90, Math.abs(player.vy))) {
      pose = 'glide'
      face = Math.atan2(player.vy, player.vx)
    } else if (player.vy < -12) pose = 'lift'
    else if (player.vy > 12) pose = 'fall'
    else pose = 'glide'
    if (this.pose !== pose) {
      this.pose = pose
      this.since = battle.tick
    }
    if (duration && cue) this.since = cue.tick
    const elapsed = (battle.tick - this.since) * TICK_MS
    const charged = pose === 'charge' || pose === 'ready' || pose === 'release' || pose === 'guard'
    return { pose, facing: face, grounded, diving: battle.isDiving, voice: battle.stats[charged ? 'charge' : 'tap'].voice,
      frame: reduced ? 0 : birdFrameAt(pose, elapsed, (pose === 'lift' ? 12 : duration) * TICK_MS) }
  }
}
