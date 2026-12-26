import type { Battle, BattleVisual } from './battle.ts'
import { TICK_MS } from './config.ts'
import { birdFrameAt, type BirdPose } from './aling-pose.ts'

// Later entries win when several actions happen on the same simulation tick.
const cues: readonly BattleVisual['kind'][] = ['land', 'launch', 'fire', 'stomp', 'guard', 'hurt']

export class PlayerAnimation {
  private cue?: BattleVisual
  private pose?: BirdPose['pose']
  private since = 0

  observe(event: BattleVisual) {
    if (event.hostile) return
    const rank = cues.indexOf(event.kind)
    if (rank >= 0 && (this.cue?.tick !== event.tick || rank >= cues.indexOf(this.cue.kind))) this.cue = event
  }

  sample(battle: Battle): BirdPose {
    let face = battle.isAiming ? battle.aim + (battle.stats.bellRank ? Math.PI : 0) : battle.player.face
    const cue = this.cue
    const age = cue ? battle.tick - cue.tick : Infinity
    const { player, grounded } = battle
    let pose: BirdPose['pose']
    let duration = 0
    if (cue?.kind === 'hurt' && age < 12) { pose = 'hurt'; duration = 12 }
    else if (cue?.kind === 'guard' && age < 10) { pose = 'guard'; duration = 10 }
    else if (battle.isAiming) {
      pose = battle.chargeLevel === battle.maxCharge ? 'ready' : 'charge'
    } else if (cue?.kind === 'stomp' && age < 12) { pose = 'rebound'; duration = 12 }
    // Keep the playing stance between quick notes. Only the wrist accents each attack.
    else if (cue?.kind === 'fire' && age < (cue.charged ? 12 : battle.stats.tap.cooldown + 4)) {
      pose = cue.charged ? 'release' : 'shot'
      duration = cue.charged ? 12 : 6
      face = cue.direction ?? face
    } else if (battle.isBraced && !grounded) pose = 'hover'
    else if (cue?.kind === 'land' && grounded && age < 9) { pose = 'land'; duration = 9 }
    else if (grounded) pose = 'idle'
    else if (battle.isFallingSteeply) pose = 'dive'
    else if (cue?.kind === 'launch' && age < 12) {
      duration = 12
      const heading = cue.direction ?? Math.atan2(player.vy, player.vx)
      pose = Math.abs(Math.cos(heading)) > .7 ? 'bank' : 'lift'
    } else if (Math.abs(player.vx) > Math.max(90, Math.abs(player.vy))) {
      pose = 'glide'
    } else if (player.vy < -12) pose = 'lift'
    else if (player.vy > 12) pose = 'fall'
    else pose = 'glide'
    if (this.pose !== pose) {
      // The cap changes the reticle; the wind-up breath continues on the same beat.
      if (pose !== 'ready' || this.pose !== 'charge') this.since = battle.tick
      this.pose = pose
    }
    if (duration && cue) this.since = cue.tick
    const elapsed = (battle.tick - this.since) * TICK_MS
    const charged = battle.isAiming || pose === 'release' || pose === 'guard'
    const weapon = battle.stats[charged ? 'charge' : 'tap']
    return { pose, facing: face, grounded, weaponId: weapon.id, voice: weapon.voice,
      frame: birdFrameAt(pose, elapsed, (pose === 'lift' ? 12 : duration) * TICK_MS) }
  }
}
