import { accessories, chargeAttacks, gearById, rooms, tapAttacks, type GearSlot, type Room } from '../src/content.ts'
import { drawGearGlyph } from '../src/gear-art.ts'
import { guardianPortrait, guardianPortraits } from '../src/guardian-portraits.ts'
import { deviceHints } from '../src/habitat-devices.ts'
import {roadHints,roadInstrumentFor} from '../src/road-instruments.ts'
import { fieldSpecies, flywayFlocks } from '../src/field-calls.ts'
import { equipmentCard, slotLabels } from '../src/loot.ts'
import { parseRunSeed } from '../src/math.ts'
import { bossChapters, habitats, migrationRegion } from '../src/migration-chapters.ts'
import { gearSlots } from '../src/save.ts'
import { trialRoom } from '../src/trial-room.ts'
import { canVisitMarket,rehearsalSelection } from './rehearsal.ts'
import { echoStudies } from '../src/echo-score.ts'
import {nestFlights,callNest} from '../src/nest-flight.ts'
import {recitalById,recitalRooms} from './recital-rooms.ts'
import {bindEnsembles} from './ensemble-book.ts'
import {bindBeatPreview} from './beat-preview.ts'

const catalog = { tap: tapAttacks, charge: chargeAttacks, accessory: accessories }
const selection = rehearsalSelection(new URLSearchParams(location.search))
let slot = selection.slot
const { loadout } = selection
const favoriteKey = 'pigeon-valley-workshop-picks-v1'
const picks = new Set<string>()
try {
  const stored: unknown = JSON.parse(localStorage.getItem(favoriteKey) ?? '[]')
  if (Array.isArray(stored)) for (const id of stored) if (typeof id === 'string') picks.add(id)
} catch { /* The shelf also works with session-only picks. */ }

const node = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const beatPreview=bindBeatPreview(node<HTMLButtonElement>('hear-beat'),node('beat-lights'))
const arena = node<HTMLSelectElement>('arena')
const seed = node<HTMLInputElement>('seed')
const search = node<HTMLInputElement>('search')
const onlyFavorites = node<HTMLInputElement>('only-favorites')
const favorite = node<HTMLButtonElement>('favorite')
const launch = node<HTMLAnchorElement>('launch')
const shelf = node('library')
const gearKey = (type: GearSlot, id: string) => type + '/' + id

function icon(canvas: HTMLCanvasElement, type: GearSlot, id: string, size: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  canvas.width = canvas.height = size
  drawGearGlyph(ctx, size / 2, size / 2, type, id, gearById(type, id)!.color, Math.floor(size * .74))
}

function button() {
  const element = document.createElement('button')
  element.type = 'button'
  return element
}
function paintSlots() {
  const tabs = node('slots')
  tabs.replaceChildren()
  for (const type of gearSlots) {
    const tab = button()
    const name = document.createElement('strong')
    const label = document.createElement('small')
    label.textContent = slotLabels[type]
    name.textContent = gearById(type, loadout[type])!.name
    tab.className = 'tab'
    tab.setAttribute('aria-pressed', String(type === slot))
    tab.append(label, name)
    tab.onclick = () => {
      slot = type
      search.value = ''
      shelf.scrollTop = 0
      refresh()
      node('slots').querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true })
    }
    tabs.append(tab)
  }
}

function paintShelf() {
  const term = search.value.trim().toLowerCase()
  const ownedFocus = shelf.contains(document.activeElement)
  const scroll = shelf.scrollTop
  shelf.replaceChildren()
  for (const gear of catalog[slot]) {
    const kept = picks.has(gearKey(slot, gear.id))
    if (onlyFavorites.checked && !kept || !(gear.name + gear.family + gear.notes).toLowerCase().includes(term)) continue
    const entry = button()
    const canvas = document.createElement('canvas')
    const name = document.createElement('span')
    icon(canvas, slot, gear.id, 48)
    name.textContent = gear.name + (kept ? ' ★' : '')
    entry.className = 'entry'
    entry.setAttribute('aria-pressed', String(loadout[slot] === gear.id))
    entry.append(canvas, name)
    entry.onclick = () => { loadout[slot] = gear.id; refresh() }
    shelf.append(entry)
  }
  shelf.scrollTop = scroll
  if (ownedFocus) shelf.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true })
  node('empty').hidden = !!shelf.childElementCount
}

function paintDetail() {
  const card = equipmentCard(loadout, slot)
  icon(node('portrait'), slot, card.id, 120)
  node('family').textContent = slotLabels[slot] + (card.family === '饰品' ? '' : ' · ' + card.family)
  node('gear-name').textContent = card.name
  node('description').textContent = card.detail
  beatPreview(slot,loadout)
  const attributes = node('attributes')
  attributes.replaceChildren()
  for (const line of card.attributes) {
    const span = document.createElement('span')
    span.textContent = line
    attributes.append(span)
  }
  const kept = picks.has(gearKey(slot, loadout[slot]))
  favorite.setAttribute('aria-pressed', String(kept))
  favorite.textContent = kept ? '★ 已留选' : '☆ 留选'
  favorite.setAttribute('aria-label', card.name + '，留选')
}

function stageOptions() {
  const practice=document.createElement('optgroup')
  practice.label='乐器试奏场'
  recitalRooms.forEach(room=>practice.append(new Option(room.name,room.id)))
  arena.append(practice)
  const groups = new Map<string, HTMLOptGroupElement>()
  for (const room of rooms) {
    if (room.kind === 'training') continue
    const local = migrationRegion(room.region)
    const region = local ? habitats[local].title : room.region === 'tidal' ? '潮镜支路' : room.region === 'hollow' ? '星窑' : '风谷'
    const groupName = room.kind === 'boss' ? '首领房' : region
    let group = groups.get(groupName)
    if (!group) {
      group = document.createElement('optgroup')
      group.label = groupName
      groups.set(groupName, group)
    }
    const prefix = room.kind === 'boss' ? region + ' · ' : ''
    group.append(new Option(prefix + room.name + (bossChapters[room.id]?.hidden ? '（隐藏）' : ''), room.id))
  }
  const bosses = groups.get('首领房')
  if (bosses) arena.append(bosses)
  for (const group of groups.values()) if (group !== bosses) arena.append(group)
}

let previousMarket:{room:Room;seed:number;available:boolean}|undefined
function updateLink() {
  const room: Room = recitalById(arena.value) ?? rooms.find(room => room.id === arena.value) ?? trialRoom
  const validSeed = parseRunSeed(seed.value)
  const hint = node('hint')
  const face = node<HTMLImageElement>('foe-portrait')
  const quiet = node<HTMLAnchorElement>('quiet-study')
  const market = node<HTMLAnchorElement>('market-visit')
  const nest = node<HTMLAnchorElement>('nest-visit')
  quiet.hidden=true
  market.hidden=true
  nest.hidden=true
  const portrait = guardianPortrait(room.id)
  face.hidden = !portrait
  if (portrait && face.getAttribute('src') !== guardianPortraits[portrait]) face.src = guardianPortraits[portrait]
  if (validSeed === undefined) {
    seed.setAttribute('aria-invalid', 'true')
    hint.textContent = '地图种子可以填 0 到 4294967295 的整数。'
    launch.removeAttribute('href')
    launch.setAttribute('aria-disabled', 'true')
    return
  }
  seed.removeAttribute('aria-invalid')
  launch.removeAttribute('aria-disabled')
  const region = migrationRegion(room.region)
  const visitor = flywayFlocks[room.id]
  const road=roadInstrumentFor(room.id)
  hint.textContent = room.id === trialRoom.id ? '两座风铃靶和一名哨兵，适合比较弹道。' :
    recitalById(room.id) ? room.hint : [room.hint, visitor ? fieldSpecies[visitor].hint : road ? roadHints[road] : region && deviceHints[region]].filter(Boolean).join(' ')
  const params = new URLSearchParams({ tap: loadout.tap, charge: loadout.charge, accessory: loadout.accessory,
    room: room.id, seed: String(validSeed), slot })
  try { history.replaceState(null, '', './workshop.html?' + params) } catch { /* Local file preview. */ }
  params.set('audition', '1')
  launch.href = './index.html?' + params
  if(nestFlights[room.id]){
    nest.href=launch.href+'&nest=1'
    nest.hidden=false
    hint.textContent+=' '+callNest
  }
  if(previousMarket?.room!==room || previousMarket.seed!==validSeed)
    previousMarket={room,seed:validSeed,available:canVisitMarket(room,validSeed)}
  if(previousMarket.available){
    market.href=launch.href+'&market=1'
    market.hidden=false
  }
  if(echoStudies[room.id]){
    params.set('study','1')
    quiet.href='./index.html?'+params
    quiet.hidden=false
  }
}
function refresh() {
  paintSlots()
  paintShelf()
  paintDetail()
  updateLink()
}
favorite.onclick = () => {
  const key = gearKey(slot, loadout[slot])
  if (picks.has(key)) picks.delete(key)
  else picks.add(key)
  try { localStorage.setItem(favoriteKey, JSON.stringify([...picks])) } catch { /* Keep session picks. */ }
  paintDetail()
  paintShelf()
}
stageOptions()
arena.value = selection.room.id
seed.value = String(selection.seed)
search.oninput = paintShelf
onlyFavorites.onchange = paintShelf
arena.onchange = updateLink
seed.oninput = updateLink
bindEnsembles(()=>{
  const validSeed=parseRunSeed(seed.value)
  if(validSeed!==undefined)return {room:arena.value,seed:validSeed,loadout:{...loadout}}
},entry=>{
  for(const type of gearSlots)loadout[type]=entry.loadout[type]
  arena.value=entry.room
  seed.value=String(entry.seed)
  search.value=''
  onlyFavorites.checked=false
  shelf.scrollTop=0
  refresh()
})
refresh()
