import type { BattleSound } from '../battle.ts'
import { Game } from '../game.ts'
import { parseRunSeed } from '../math.ts'
import { Renderer } from '../render.ts'
import { SaveJournal } from '../save.ts'

interface WxTouch { identifier: number; clientX: number; clientY: number }
interface TouchEvent { changedTouches: WxTouch[] }
interface WindowInfo {
  windowWidth: number
  windowHeight: number
  pixelRatio: number
  safeArea?: { left: number; top: number; right: number; bottom: number }
}
interface WxAudio { src: string; play(): void; stop(): void; onError(callback: () => void): void }
declare const wx: {
  createCanvas(): { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D }
  getWindowInfo?(): WindowInfo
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
const renderer = new Renderer(canvas, canvas.getContext('2d'))
const audio = new Map<BattleSound, WxAudio>()
const seed = parseRunSeed(wx.getLaunchOptionsSync?.()?.query?.seed)
let afterShow = true
const game = new Game(new SaveJournal({
  get: key => {
    const data = wx.getStorageSync(key)
    return typeof data === 'string' && data ? data : undefined
  },
  set: (key, value) => wx.setStorageSync(key, value),
}), id => {
  try {
    let sound = audio.get(id)
    if (!sound) {
      sound = wx.createInnerAudioContext()
      sound.src = 'sound/' + id + '.wav'
      sound.onError(() => {})
      audio.set(id, sound)
    }
    sound.stop()
    sound.play()
  } catch {
    // Audio availability must not block simulation on the device.
  }
}, seed === undefined ? undefined : () => seed)

function resize() {
  const { windowWidth: width, windowHeight: height, pixelRatio: ratio, safeArea } =
    wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
  const safe = safeArea && {
    left: Math.max(0, safeArea.left), right: Math.min(width, safeArea.right),
    top: Math.max(0, safeArea.top), bottom: Math.min(height, safeArea.bottom),
  }
  renderer.resize({ width, height, ratio, safe })
}

for (const [name, kind] of [
  ['onTouchStart', 'down'], ['onTouchMove', 'move'], ['onTouchEnd', 'up'], ['onTouchCancel', 'cancel'],
] as const) {
  wx[name](event => {
    if (!afterShow) return
    const ms = Date.now()
    for (const touch of event.changedTouches) {
      game.contact({ kind, id: touch.identifier, point: renderer.point(touch.clientX, touch.clientY), ms })
    }
  })
}
wx.onHide(() => {
  afterShow = false
  game.hide()
  for (const sound of audio.values()) sound.stop()
})
wx.onShow(() => { afterShow = true; resize() })
wx.onWindowResize(resize)
resize()

function frame() {
  if (afterShow) {
    game.frame(Date.now())
    renderer.draw(game)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
