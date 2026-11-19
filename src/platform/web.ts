import { Game, gearEffectList, gearEffectRowHeight } from '../game.ts'
import { parseRunSeed } from '../math.ts'
import { Renderer } from '../render.ts'
import { SaveJournal } from '../save.ts'
import { musicFor, musicPath, type Music, type Sound } from './audio.ts'
import { drawCadence } from './draw-cadence.ts'
import { EffectVoices } from './effect-voices.ts'

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const renderer = new Renderer(canvas, canvas.getContext('2d', { alpha: false })!, () => document.createElement('canvas'), (path, ready) => {
  const image = new Image()
  image.onload = () => ready({ image, width: image.naturalWidth, height: image.naturalHeight })
  image.src = path
})
const effects = new EffectVoices(() => new Audio(), sound => {
  sound.pause()
  sound.currentTime = 0
}, () => performance.now())
const songs = new Map<Music, HTMLAudioElement>()
const params = new URLSearchParams(location.search)
const seed = parseRunSeed(params.get('seed'))
let currentMusic: Music | undefined
let audioReady = false
const shouldDraw = drawCadence()
const game = new Game(new SaveJournal({
  get: key => localStorage.getItem(key) ?? undefined,
  set: (key, value) => localStorage.setItem(key, value),
}), playSound, seed === undefined ? undefined : () => seed, params.get('debug') === '1')

function playSound(id: Sound) {
  if (!document.hidden && navigator.userActivation?.hasBeenActive !== false) effects.play(id)
}

function syncMusic() {
  const next = audioReady && !document.hidden ? musicFor(game) : undefined
  if (next === currentMusic) return
  if (currentMusic) songs.get(currentMusic)?.pause()
  currentMusic = next
  if (!next) return
  const song = songs.get(next) ?? new Audio(musicPath(next))
  songs.set(next, song)
  song.loop = true
  song.volume = .55
  void song.play().catch(() => {
    if (currentMusic !== next) return
    currentMusic = undefined
    audioReady = false
  })
}

function resize() {
  const { width, height } = canvas.getBoundingClientRect()
  game.resize(renderer.resize({ width, height, ratio: window.devicePixelRatio }))
}

for (const [name, kind] of [
  ['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'],
  ['pointercancel', 'cancel'], ['lostpointercapture', 'cancel'],
] as const) {
  canvas.addEventListener(name, event => {
    if (kind === 'down') {
      if (event.button !== 0) return
      canvas.setPointerCapture(event.pointerId)
      audioReady = true
      syncMusic()
    }
    const rect = canvas.getBoundingClientRect()
    const previousScene = game.scene
    game.contact({ kind, id: event.pointerId, point: renderer.point(event.clientX - rect.left, event.clientY - rect.top), ms: performance.now() })
    if (kind === 'up' && game.scene !== previousScene) {
      if (game.settings.effects) playSound('confirm')
      syncMusic()
    }
  })
}
canvas.addEventListener('wheel', event => {
  if (event.ctrlKey) return
  const rect = canvas.getBoundingClientRect()
  const point = renderer.point(event.clientX - rect.left, event.clientY - rect.top)
  const scale = event.deltaMode === 0 ? 1 : event.deltaMode === 1 ? gearEffectRowHeight : gearEffectList.h
  if (game.scrollEffects(event.deltaY * scale, point)) event.preventDefault()
}, { passive: false })
canvas.addEventListener('contextmenu', event => event.preventDefault())
window.addEventListener('resize', resize)
const hide = () => {
  game.hide()
  effects.stop()
  for (const song of songs.values()) song.pause()
  currentMusic = undefined
  audioReady = false
}
window.addEventListener('blur', hide)
document.addEventListener('visibilitychange', () => { if (document.hidden) hide() })
resize()

function frame(now: number) {
  game.frame(now)
  syncMusic()
  if (shouldDraw(now)) renderer.draw(game)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
