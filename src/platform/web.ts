import { Game, gearEffectList, gearEffectRowHeight, type Scene } from '../game.ts'
import { parseRunSeed } from '../math.ts'
import { Renderer } from '../render.ts'
import { SaveJournal } from '../save.ts'
import { musicFor, musicPath, scoreFor, type Music, type Sound } from './audio.ts'
import { drawCadence } from './draw-cadence.ts'
import { EffectVoices } from './effect-voices.ts'
import {MusicMix} from './music-mix.ts'
import { audioLevels } from '../audio-levels.ts'
import {chapterTrips} from '../chapter-rehearsal.ts'
import { openAuditionJournal, openWebStorage } from './web-storage.ts'
import { canVisitMarket,rehearsalArena, rehearsalDepth, rehearsalSelection } from '../../web/rehearsal.ts'
import { echoStudies } from '../echo-score.ts'
import {nestFlights} from '../nest-flight.ts'
import { SHOWCASE_CAMPAIGN } from '../campaign.ts'
import { MAX_HP } from '../config.ts'
import { ROOM_LAYOUT } from '../room-world.ts'
import { chosenMusic, musicChoiceKey, readMusicChoices } from '../../web/music-choices.ts'
import { readForagingRun } from '../../web/forage-routes.ts'
import { isSealCue } from '../flight-song.ts'
import {downloadFile} from '../../web/pick-list.ts'
import {pocketKey} from '../pocket-music.ts'

declare const __PIGEON_LIVE_PREVIEW__: boolean | undefined

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const boot = document.querySelector<HTMLDivElement>('#boot')!
const bootStatus = document.querySelector<HTMLSpanElement>('#boot-status')!
const bootRetry = document.querySelector<HTMLButtonElement>('#boot-retry')!
const renderer = new Renderer(canvas, canvas.getContext('2d', { alpha: false })!, () => document.createElement('canvas'), (path, ready, failed) => {
  const image = new Image()
  image.onload = () => ready({ image, width: image.naturalWidth, height: image.naturalHeight })
  image.onerror = failed
  image.src = path
})
const effects = new EffectVoices(() => new Audio(), sound => {
  sound.pause()
  sound.currentTime = 0
}, () => performance.now())
const songs = new Map<Music, HTMLAudioElement>()
const musicMix=new MusicMix<HTMLAudioElement>()
const params = new URLSearchParams(location.search)
const audition = params.get('audition') === '1' ? rehearsalSelection(params) : undefined
const chapter=audition && chapterTrips.find(trip=>trip.region===params.get('chapter'))
const forage=audition && readForagingRun(params.get('find')??'')
const quietStudy = !!audition && params.get('study')==='1' && !!echoStudies[audition.room.id]
const nestVisit = !quietStudy && !!audition && params.get('nest')==='1' && !!nestFlights[audition.room.id]
const shopVisit = !quietStudy && !nestVisit && !!audition && params.get('market')==='1' && canVisitMarket(audition.room,audition.seed)
const extras = document.querySelector<HTMLElement>('#extras')
const seed = parseRunSeed(params.get('seed'))
let currentMusic: Music | undefined
let musicRequest = 0
let retryMusicAt: number | undefined
let musicRetried = false
let audioReady = false
let confirmationScene: Scene | undefined
const shouldDraw = drawCadence()
let game: Game | undefined
let mounting = false
let previewReloadPending = false
let heardFlightBar = false
let musicChoices = readMusicChoices()
window.addEventListener('storage', event => {
  if (event.key === musicChoiceKey || event.key === null) { musicChoices = readMusicChoices(); syncMusic() }
})

function playSound(id: Sound) {
  if (game && !document.hidden && navigator.userActivation?.hasBeenActive !== false){
    const seal=isSealCue(id),profile=game.journal.data.profile
    if(seal)heardFlightBar=true
    effects.play(id,audioLevels[seal?profile.musicLevel:profile.effectsLevel].gain)
  }
}

function syncMusic() {
  if(heardFlightBar && !game?.flightBook?.playing){effects.stop(isSealCue);heardFlightBar=false}
  const score=game && musicFor(game)
  const selection=game?.scene==='pocketMusic'?score:chosenMusic(score,musicChoices)
  if(game?.inBattle)game.pocket.last=selection??chosenMusic(scoreFor(game),musicChoices)
  const next = audioReady && !document.hidden ? selection : undefined
  if(game)musicMix.setGain(audioLevels[game.journal.data.profile.musicLevel].gain)
  musicMix.step(performance.now())
  if(songs.size>3){
    for(const [id,song] of songs){
      if(id===next || id===currentMusic || musicMix.has(song))continue
      songs.delete(id)
      song.removeAttribute('src')
      song.load()
      if(songs.size<=3)break
    }
  }
  if (next === currentMusic) {
    if (retryMusicAt === undefined || performance.now() < retryMusicAt) return
    retryMusicAt = undefined
    musicRetried = true
  } else {
    retryMusicAt = undefined
    musicRetried = false
  }
  if (currentMusic && !musicMix.has(songs.get(currentMusic))) songs.get(currentMusic)?.pause()
  currentMusic = next
  const request = ++musicRequest
  if (!next) {
    musicMix.stop()
    return
  }
  const song = songs.get(next) ?? new Audio(musicPath(next))
  if(song===musicMix.current)return
  songs.set(next, song)
  song.loop = true
  musicMix.prepare(song)
  void song.play().then(() => {
    if (request===musicRequest)musicMix.join(song,performance.now())
    else if(currentMusic!==next && !musicMix.has(song))song.pause()
  }).catch(() => {
    if (request !== musicRequest) return
    if (musicMix.current && !musicRetried) {
      retryMusicAt = performance.now() + 650
    } else if (!musicMix.current) {
      currentMusic = undefined
      audioReady = false
    }
  })
}

function resize() {
  if (!game) return
  const { width, height } = canvas.getBoundingClientRect()
  const style = getComputedStyle(canvas)
  const inset = (edge: string) => Math.max(0, Number.parseFloat(style.getPropertyValue(`--safe-${edge}`)) || 0)
  const safe = { left: inset('left'), top: inset('top'), right: width - inset('right'), bottom: height - inset('bottom') }
  game.resize(renderer.resize({ width, height, ratio: window.devicePixelRatio, safe }))
}

for (const [name, kind] of [
  ['pointerdown', 'down'], ['pointermove', 'move'], ['pointerup', 'up'],
  ['pointercancel', 'cancel'], ['lostpointercapture', 'cancel'],
] as const) {
  canvas.addEventListener(name, event => {
    if (!game) return
    if (kind === 'down') {
      if (event.button !== 0) return
      canvas.setPointerCapture(event.pointerId)
      audioReady = true
      syncMusic()
    }
    const rect = canvas.getBoundingClientRect()
    const previousScene = game.scene
    game.contact({ kind, id: event.pointerId, point: renderer.point(event.clientX - rect.left, event.clientY - rect.top), ms: performance.now() })
    if (kind === 'up') {
      // Mobile browsers can grant playback on finger lift, after rejecting pointerdown.
      audioReady = true
      if (game.saving) confirmationScene ??= previousScene
      else if (game.scene !== previousScene) {
        if (game.settings.effects) playSound('confirm')
      }
      syncMusic()
    }
  })
}
canvas.addEventListener('wheel', event => {
  if (!game || event.ctrlKey) return
  const rect = canvas.getBoundingClientRect()
  const point = renderer.point(event.clientX - rect.left, event.clientY - rect.top)
  const scale = event.deltaMode === 0 ? 1 : event.deltaMode === 1 ? gearEffectRowHeight : gearEffectList.h
  if (game.scrollEffects(event.deltaY * scale, point)) event.preventDefault()
}, { passive: false })
canvas.addEventListener('contextmenu', event => event.preventDefault())
window.addEventListener('resize', resize)
const hide = () => {
  game?.hide()
  effects.stop()
  musicMix.stop()
  for (const song of songs.values()) song.pause()
  musicRequest++
  retryMusicAt = undefined
  currentMusic = undefined
  confirmationScene = undefined
  audioReady = false
}
window.addEventListener('blur', hide)
document.addEventListener('visibilitychange', () => { if (document.hidden) hide() })

function frame(now: number) {
  if (!game) return
  game.frame(now)
  if (extras) extras.hidden = quietStudy || shopVisit || nestVisit || forage ? !['paused','title','ending'].includes(game.scene) : !!audition || game.scene !== 'title' || !!game.error
  if (previewReloadPending && !game.saving && !game.error) {
    previewReloadPending = false
    location.reload()
  }
  if (confirmationScene !== undefined && !game.saving) {
    if (!game.error && game.scene !== confirmationScene && game.settings.effects) playSound('confirm')
    confirmationScene = undefined
  }
  syncMusic()
  if (shouldDraw(now)) renderer.draw(game)
  requestAnimationFrame(frame)
}
async function mount() {
  if (mounting || game) return
  mounting = true
  bootRetry.hidden = true
  bootStatus.textContent = '正在读取本地进度'
  let journal: SaveJournal
  try {
    journal = audition ? await openAuditionJournal() : new SaveJournal(await openWebStorage())
  } catch {
    bootStatus.textContent = '暂时无法读取本地进度'
    bootRetry.hidden = false
    return
  } finally {
    mounting = false
  }
  game = new Game(journal, playSound, seed === undefined ? undefined : () => seed,
    params.get('debug') === '1', () => location.reload())
  game.pocket.attach({read:()=>localStorage.getItem(pocketKey),write:value=>localStorage.setItem(pocketKey,value)})
  game.savePostcard=async card=>{
    const sheet=document.createElement('canvas')
    renderer.drawPostcard(sheet,card)
    const file=await new Promise<Blob>((resolve,reject)=>sheet.toBlob(blob=>blob?resolve(blob):reject(Error('无法生成图片')),'image/png'))
    downloadFile('鸽谷航路-'+card.record.seed+'-'+(card.record.depth+1)+'.png',file)
    return '已生成 PNG 明信片'
  }
  if (audition) {
    const selection = new URLSearchParams(params)
    selection.delete('audition')
    selection.delete('study')
    selection.delete('market')
    selection.delete('nest')
    selection.delete('chapter')
    selection.delete('find')
    const back='./workshop.html?' + selection
    if(forage){
      game.journal.commit({profile:game.journal.data.profile,run:{...forage,trail:[forage.room]}})
      game.resume()
    } else if(chapter)game.rehearseChapter(chapter,audition.loadout,audition.seed,()=>location.replace(back))
    else if(quietStudy || shopVisit || nestVisit) {
      const {room,seed,loadout}=audition
      game.journal.commit({profile:game.journal.data.profile,run:{
        campaign:SHOWCASE_CAMPAIGN,layout:ROOM_LAYOUT,depth:rehearsalDepth(room,seed),room:room.id,seed,loadout,
        hp:shopVisit?MAX_HP-2:MAX_HP,maxHp:MAX_HP,coins:shopVisit?12:0,phase:'field',expedition:{energy:shopVisit?35:100,sealed:false},
        field:{chestOpen:true,purchases:0,drops:[]},
      }})
      game.resume()
      const target=shopVisit?'shop':'echo'
      const stop=nestVisit?game.world?.nest?.perch:game.world?.props.find(p=>p.kind===target)
      if(stop && game.battle){
        game.battle.player.x=stop.x
        game.battle.player.y=stop.y
        if(!nestVisit)game.buttons().find(b=>b.target===target)?.act()
      }
    } else game.audition(rehearsalArena(audition),audition.loadout,'返回试奏室',()=>location.replace(back),audition.seed,audition.openingVerse)
    if(forage || quietStudy || shopVisit || nestVisit){
      const link=document.createElement('a')
      link.href=back;link.textContent='返回试奏室'
      extras?.replaceChildren(link)
    }
  }
  if(!audition && params.get('watch')==='1')game.watchBirds()
  resize()
  frame(performance.now())
  boot.remove()
}

bootRetry.addEventListener('click', mount)
void mount()

if (typeof __PIGEON_LIVE_PREVIEW__ !== 'undefined' && __PIGEON_LIVE_PREVIEW__) {
  const changes = new EventSource('/esbuild')
  let connections = 0
  changes.addEventListener('open', () => { connections++ })
  changes.addEventListener('change', event => {
    // On the initial build every output is reported as added, including the files this page just loaded.
    if (connections === 1 && event instanceof MessageEvent && typeof event.data === 'string') {
      try {
        const { added, removed, updated } = JSON.parse(event.data) as { added: string[]; removed: string[]; updated: string[] }
        if (added.includes('/index.html') && added.includes('/game.js') && !removed.length && !updated.length) return
      } catch { /* An unrecognized event still requests a normal reload. */ }
    }
    if (game?.saving || game?.error) previewReloadPending = true
    else location.reload()
  })
}
