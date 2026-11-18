import type { BattleSound } from '../battle.ts'
import { Game } from '../game.ts'
import { parseRunSeed } from '../math.ts'
import { Renderer } from '../render.ts'
import { SaveJournal } from '../save.ts'

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const renderer = new Renderer(canvas, canvas.getContext('2d', { alpha: false })!)
const audio = new Map<BattleSound, HTMLAudioElement>()
const seed = parseRunSeed(new URLSearchParams(location.search).get('seed'))
const game = new Game(new SaveJournal({
  get: key => localStorage.getItem(key) ?? undefined,
  set: (key, value) => localStorage.setItem(key, value),
}), id => {
  const sound = audio.get(id) ?? new Audio('sound/' + id + '.wav')
  audio.set(id, sound)
  sound.currentTime = 0
  void sound.play().catch(() => {})
}, seed === undefined ? undefined : () => seed)

function resize() {
  const { width, height } = canvas.getBoundingClientRect()
  renderer.resize({ width, height, ratio: window.devicePixelRatio })
}

for (const [name, kind] of [
  ['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'],
  ['pointercancel', 'cancel'], ['lostpointercapture', 'cancel'],
] as const) {
  canvas.addEventListener(name, event => {
    if (kind === 'down') {
      if (event.button !== 0) return
      canvas.setPointerCapture(event.pointerId)
    }
    const rect = canvas.getBoundingClientRect()
    game.contact({ kind, id: event.pointerId, point: renderer.point(event.clientX - rect.left, event.clientY - rect.top), ms: performance.now() })
  })
}
canvas.addEventListener('contextmenu', event => event.preventDefault())
window.addEventListener('resize', resize)
const hide = () => {
  game.hide()
  for (const sound of audio.values()) sound.pause()
}
window.addEventListener('blur', hide)
document.addEventListener('visibilitychange', () => { if (document.hidden) hide() })
resize()

function frame(now: number) {
  game.frame(now)
  renderer.draw(game)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
