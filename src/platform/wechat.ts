import { Game } from '../game.ts'
import { parseRunSeed } from '../math.ts'
import { Renderer } from '../render.ts'
import { SaveJournal } from '../save.ts'
import { musicFor, musicPath, soundPath, type Music, type Sound } from './audio.ts'

interface WxTouch { identifier: number; clientX: number; clientY: number }
interface TouchEvent { changedTouches: WxTouch[] }
interface WindowInfo {
  windowWidth: number
  windowHeight: number
  pixelRatio: number
  safeArea?: { left: number; top: number; right: number; bottom: number }
}
interface WxAudio { src: string; volume: number; loop: boolean; play(): void; pause(): void; stop(): void; onError(callback: () => void): void }
interface WxImage { src: string; width: number; height: number; onload: () => void }
declare const wx: {
  createCanvas(): { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D }
  createImage?(): WxImage
  getWindowInfo?(): WindowInfo
  getMenuButtonBoundingClientRect?(): { top: number; bottom: number }
  getSystemInfoSync(): WindowInfo
  getLaunchOptionsSync?(): { query?: Record<string, string> }
  getStorageSync(key: string): unknown
  setStorageSync(key: string, value: string): void
  createInnerAudioContext(): WxAudio
  onHide(callback: () => void): void
  onShow(callback: () => void): void
  onWindowResize(callback: () => void): void
  onTouchStart(callback: (event: TouchEvent) => void): void
  onTouchMove(callback: (event: TouchEvent) => void): void
  onTouchEnd(callback: (event: TouchEvent) => void): void
  onTouchCancel(callback: (event: TouchEvent) => void): void
}

const canvas = wx.createCanvas()
const renderer = new Renderer(canvas, canvas.getContext('2d'), () => wx.createCanvas(), (path, ready) => {
  const image = wx.createImage?.()
  if (!image) return
  image.onload = () => ready({ image: image as unknown as CanvasImageSource, width: image.width, height: image.height })
  image.src = path
})
const audio = new Map<Sound, WxAudio>()
const songs = new Map<Music, WxAudio>()
const seed = parseRunSeed(wx.getLaunchOptionsSync?.()?.query?.seed)
let afterShow = true
let currentMusic: Music | undefined
const game = new Game(new SaveJournal({
  get: key => {
    const data = wx.getStorageSync(key)
    return typeof data === 'string' && data ? data : undefined
  },
  set: (key, value) => wx.setStorageSync(key, value),
}), playSound, seed === undefined ? undefined : () => seed)

function playSound(id: Sound) {
  try {
    let sound = audio.get(id)
    if (!sound) {
      sound = wx.createInnerAudioContext()
      sound.src = soundPath(id)
      sound.volume = id === 'warning' ? .44 : .72
      sound.onError(() => {})
      audio.set(id, sound)
    }
    sound.stop()
    sound.play()
  } catch {
    // Audio failures should leave state and controls responsive.
  }
}

function syncMusic() {
  const next = afterShow ? musicFor(game) : undefined
  if (next === currentMusic) return
  try {
    if (currentMusic) songs.get(currentMusic)?.pause()
    currentMusic = next
    if (!next) return
    let song = songs.get(next)
    if (!song) {
      song = wx.createInnerAudioContext()
      song.src = musicPath(next)
      song.volume = .55
      song.loop = true
      song.onError(() => {})
      songs.set(next, song)
    }
    song.play()
  } catch {
    // Continue in silence when platform audio is unavailable.
  }
}

function resize() {
  const { windowWidth: width, windowHeight: height, pixelRatio: ratio, safeArea } =
    wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
  const safe = safeArea && {
    left: Math.max(0, safeArea.left), right: Math.min(width, safeArea.right),
    top: Math.max(0, safeArea.top), bottom: Math.min(height, safeArea.bottom),
  }
  const menu = wx.getMenuButtonBoundingClientRect?.()
  const hudTop = menu && menu.bottom > menu.top && menu.bottom < height ? menu.bottom : undefined
  game.resize(renderer.resize({ width, height, ratio, safe, hudTop }))
}

for (const [name, kind] of [
  ['onTouchStart', 'down'], ['onTouchMove', 'move'], ['onTouchEnd', 'up'], ['onTouchCancel', 'cancel'],
] as const) {
  wx[name](event => {
    if (!afterShow) return
    const ms = Date.now()
    const previousScene = game.scene
    for (const touch of event.changedTouches) {
      game.contact({ kind, id: touch.identifier, point: renderer.point(touch.clientX, touch.clientY), ms })
    }
    if (kind === 'up' && game.scene !== previousScene && game.settings.effects) playSound('confirm')
  })
}
wx.onHide(() => {
  afterShow = false
  game.hide()
  for (const sound of audio.values()) sound.stop()
  syncMusic()
})
wx.onShow(() => { afterShow = true; resize() })
wx.onWindowResize(resize)
resize()

function frame() {
  if (afterShow) {
    game.frame(Date.now())
    syncMusic()
    renderer.draw(game)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
