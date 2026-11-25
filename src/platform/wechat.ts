import { Game } from '../game.ts'
import { parseRunSeed } from '../math.ts'
import { Renderer } from '../render.ts'
import { SaveJournal } from '../save.ts'
import { musicFor, musicPath, scoreFor,soundPath, type Music, type Sound } from './audio.ts'
import { drawCadence } from './draw-cadence.ts'
import { EffectVoices } from './effect-voices.ts'
import {MusicMix} from './music-mix.ts'
import { audioLevels } from '../audio-levels.ts'
import { nativeMotifs } from '../sound-cues.ts'
import { isSealCue } from '../flight-song.ts'
import { isRecording, recordingPack,type RecordingId } from '../music-library.ts'
import {PocketMusic,pocketKey} from '../pocket-music.ts'
import {chosenMusic, type MusicChoices} from '../music-program.ts'
declare const __PIGEON_SCORE_PROGRAM__: MusicChoices | null
declare const __PIGEON_PACKED_TRACKS__: readonly RecordingId[] | null

interface WxTouch { identifier: number; clientX: number; clientY: number }
interface TouchEvent { changedTouches: WxTouch[] }
interface WindowInfo {
  windowWidth: number
  windowHeight: number
  pixelRatio: number
  safeArea?: { left: number; top: number; right: number; bottom: number }
}
interface WxAudio {
  src: string; volume: number; loop: boolean; readonly paused?: boolean
  play(): void; pause(): void; stop(): void; destroy(): void; onError(callback: () => void): void
  onPlay?(callback: () => void): void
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
const songs = new Map<Music, WxAudio>()
const musicMix=new MusicMix<WxAudio>()
const loadedPacks = new Set<string>()
const loadingPacks = new Map<string, Promise<void>>()
const query = wx.getLaunchOptionsSync?.()?.query
const seed = parseRunSeed(query?.seed)
let afterShow = true
let currentMusic: Music | undefined
let musicRequest = 0
let musicRetryAt: number | undefined
let musicRetried = false
const shouldDraw = drawCadence()
const game = new Game(new SaveJournal({
  get: key => {
    const data = wx.getStorageSync(key)
    return typeof data === 'string' && data ? data : undefined
  },
  set: (key, value) => wx.setStorageSync(key, value),
}), playSound, seed === undefined ? undefined : () => seed, query?.debug === '1')
if(__PIGEON_PACKED_TRACKS__)game.pocket=new PocketMusic(__PIGEON_PACKED_TRACKS__)
game.pocket.attach({read:()=>{const value=wx.getStorageSync(pocketKey);return typeof value==='string'?value:undefined},
  write:value=>wx.setStorageSync(pocketKey,value)})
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

let heardFlightBar=false
function playSound(id: Sound) {
  if(afterShow){
    const seal=isSealCue(id),profile=game.journal.data.profile
    if(seal)heardFlightBar=true
    effects.play(id,audioLevels[seal?profile.musicLevel:profile.effectsLevel].gain)
  }
}

function musicFailed(cue: Music, song?: WxAudio) {
  if (song) {
    if (songs.get(cue) !== song) return
    musicMix.discard(song,Date.now())
    songs.delete(cue)
    try { song.destroy() } catch { /* The platform may have released the failed context. */ }
  }
  if (cue === currentMusic && !musicRetried) musicRetryAt = Date.now() + 650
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

function syncMusic() {
  if(heardFlightBar && !game.flightBook?.playing){effects.stop(isSealCue);heardFlightBar=false}
  const original = afterShow ? musicFor(game) : undefined
  const next = __PIGEON_SCORE_PROGRAM__ && game.scene!=='pocketMusic' ? chosenMusic(original,__PIGEON_SCORE_PROGRAM__) : original
  if(afterShow && game.inBattle)game.pocket.last=next ?? (__PIGEON_SCORE_PROGRAM__?chosenMusic(scoreFor(game),__PIGEON_SCORE_PROGRAM__):scoreFor(game))
  musicMix.setGain(audioLevels[game.journal.data.profile.musicLevel].gain)
  musicMix.step(Date.now())
  if(songs.size>3){
    for(const [id,song] of songs){
      if(id===next || id===currentMusic || musicMix.has(song))continue
      songs.delete(id)
      try{song.destroy()}catch{ /* The platform can release an idle context first. */ }
      if(songs.size<=3)break
    }
  }
  if (next === currentMusic) {
    if (musicRetryAt === undefined || Date.now() < musicRetryAt) return
    musicRetryAt = undefined
    musicRetried = true
  } else {
    const previous = currentMusic
    currentMusic = next
    musicRetryAt = undefined
    musicRetried = false
    if (previous && !musicMix.has(songs.get(previous))) pauseSong(previous)
  }
  const request = ++musicRequest
  if (!next) {
    musicMix.stop()
    return
  }
  if (musicMix.current && songs.get(next)===musicMix.current) return
  const pack = isRecording(next) ? 'score-' + recordingPack(next) : undefined
  if (pack && wx.loadSubpackage && !loadedPacks.has(pack)) {
    void loadPack(pack).then(() => {
      if (request === musicRequest) playMusic(next)
    }, () => {
      if (request === musicRequest) musicFailed(next)
    })
    return
  }
  playMusic(next)
}

function pauseSong(id: Music) {
  try { songs.get(id)?.pause() } catch { /* A released context may already be silent. */ }
}

function playMusic(next: Music) {
  let song = songs.get(next)
  const started = () => {
    if (songs.get(next) !== song) return
    if (currentMusic !== next) {
      if (!musicMix.has(song)) pauseSong(next)
      return
    }
    if(song)musicMix.join(song,Date.now())
  }
  try {
    if (!song) {
      const created = wx.createInnerAudioContext()
      song = created
      songs.set(next, created)
      created.onError(() => musicFailed(next, created))
      created.onPlay?.(started)
      created.loop = true
      created.src = musicPath(next,'mp3')
    }
    if (songs.get(next) === song) {
      musicMix.prepare(song)
      song.play()
      if (!song.onPlay) started()
    }
  } catch {
    musicFailed(next, song)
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
  effects.stop()
  syncMusic()
})
wx.onShow(() => { afterShow = true; resize() })
wx.onWindowResize(resize)
resize()

function frame() {
  if (afterShow) {
    const now = Date.now()
    game.frame(now)
    syncMusic()
    if (shouldDraw(now)) renderer.draw(game)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
