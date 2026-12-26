import { Game } from '../game.ts'
import { parseRunSeed } from '../math.ts'
import { Renderer } from '../render.ts'
import { SaveJournal } from '../save.ts'
import { soundPath, type Sound } from './audio.ts'
import { drawCadence } from './draw-cadence.ts'
import { EffectVoices } from './effect-voices.ts'
import { audioLevels } from '../audio-levels.ts'
import { nativeMotifs } from '../sound-cues.ts'

interface WxTouch { identifier: number; clientX: number; clientY: number }
interface TouchEvent { changedTouches: WxTouch[] }
interface WindowInfo {
  windowWidth: number
  windowHeight: number
  pixelRatio: number
  safeArea?: { left: number; top: number; right: number; bottom: number }
}
interface WxAudio {
  src: string; volume: number; readonly paused?: boolean
  play(): void; stop(): void; onError(callback: () => void): void
}
interface WxImage { src: string; width: number; height: number; onload: () => void; onerror: () => void }
interface WxCanvas {
  width:number;height:number;getContext(type:'2d'):CanvasRenderingContext2D
  toTempFilePath?(options:{fileType:'png';success:(result:{tempFilePath:string})=>void;fail:()=>void}):void
}
declare const wx: {
  createCanvas(): WxCanvas
  saveImageToPhotosAlbum?(options:{filePath:string;success:()=>void;fail:()=>void}):void
  createImage?(): WxImage
  getWindowInfo?(): WindowInfo
  getMenuButtonBoundingClientRect?(): { top: number; bottom: number }
  getSystemInfoSync(): WindowInfo
  getLaunchOptionsSync?(): { query?: Record<string, string> }
  getStorageSync(key: string): unknown
  setStorageSync(key: string, value: string): void
  createInnerAudioContext(): WxAudio
  loadSubpackage?(options: { name: string; success: () => void; fail: () => void }): unknown
  onHide(callback: () => void): void
  onShow(callback: () => void): void
  onWindowResize(callback: () => void): void
  onTouchStart(callback: (event: TouchEvent) => void): void
  onTouchMove(callback: (event: TouchEvent) => void): void
  onTouchEnd(callback: (event: TouchEvent) => void): void
  onTouchCancel(callback: (event: TouchEvent) => void): void
}

const canvas = wx.createCanvas()
const renderer = new Renderer(canvas, canvas.getContext('2d'), () => wx.createCanvas(), (path, ready, failed) => {
  const open = () => {
    const image = wx.createImage?.()
    if (!image) return failed()
    image.onload = () => ready({ image: image as unknown as CanvasImageSource, width: image.width, height: image.height })
    image.onerror = failed
    image.src = path
  }
  if (path.startsWith('gallery/') && wx.loadSubpackage && !loadedPacks.has('gallery')) {
    void loadPack('gallery').then(open, failed)
  } else open()
})
const effects = new EffectVoices(() => {
  const sound = wx.createInnerAudioContext()
  sound.onError(() => {})
  return sound
}, sound => sound.stop(), Date.now,id=>soundPath(id,nativeMotifs.has(id)?'mp3':'wav'))
const loadedPacks = new Set<string>()
const loadingPacks = new Map<string, Promise<void>>()
const query = wx.getLaunchOptionsSync?.()?.query
const seed = parseRunSeed(query?.seed)
let afterShow = true
const shouldDraw = drawCadence()
const game = new Game(new SaveJournal({
  get: key => {
    const data = wx.getStorageSync(key)
    if (data === '' || data == null) return undefined
    if (typeof data !== 'string') throw new Error('Unexpected checkpoint format')
    return data
  },
  set: (key, value) => wx.setStorageSync(key, value),
}), playSound, seed === undefined ? undefined : () => seed, query?.debug === '1')
if(wx.saveImageToPhotosAlbum && canvas.toTempFilePath){
  game.savePostcard=async card=>{
    const sheet=wx.createCanvas()
    renderer.drawPostcard(sheet,card)
    const path=await new Promise<string>((resolve,reject)=>{
      if(!sheet.toTempFilePath)return reject()
      sheet.toTempFilePath({fileType:'png',fail:reject,success:result=>resolve(result.tempFilePath)})
    })
    await new Promise<void>((resolve,reject)=>wx.saveImageToPhotosAlbum!({filePath:path,success:resolve,fail:reject}))
    return '明信片已保存到相册'
  }
}

function playSound(id: Sound) {
  if (afterShow) effects.play(id, audioLevels[game.journal.data.profile.effectsLevel].gain)
}

function loadPack(pack: string) {
  let pending = loadingPacks.get(pack)
  if (!pending) {
    pending = new Promise<void>((resolve, reject) =>
      wx.loadSubpackage!({ name: pack, success: resolve, fail: reject }))
    loadingPacks.set(pack, pending)
    pending.then(() => {
      loadedPacks.add(pack)
      loadingPacks.delete(pack)
    }, () => loadingPacks.delete(pack))
  }
  return pending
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
  effects.stop()
})
wx.onShow(() => { afterShow = true; resize() })
wx.onWindowResize(resize)
resize()

function frame() {
  if (afterShow) {
    const now = Date.now()
    game.frame(now)
    if (shouldDraw(now, game)) renderer.draw(game)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
