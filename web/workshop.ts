import { accessories, bellEdition, bellEditions, gearById, rooms, tapAttacks, type GearSlot, type Room } from '../src/content.ts'
import { drawGearGlyph } from '../src/gear-art.ts'
import { guardianPortrait, guardianPortraits } from '../src/guardian-portraits.ts'
import {relicSource} from '../src/guardian-relics.ts'
import {roadHints,roadInstrumentFor} from '../src/road-instruments.ts'
import { fieldSpeciesFor } from '../src/field-calls.ts'
import { earlyFlocks } from '../src/rookery-calls.ts'
import { equipmentCard, slotLabels } from '../src/loot.ts'
import { parseRunSeed } from '../src/math.ts'
import { bossChapters } from '../src/migration-chapters.ts'
import { gearSlots } from '../src/save.ts'
import { trialRoom } from '../src/trial-room.ts'
import { canVisitMarket,rehearsalSelection,verseCount } from './rehearsal.ts'
import { echoStudies } from '../src/echo-score.ts'
import {nestFlights,callNest} from '../src/nest-flight.ts'
import {recitalById,recitalRooms} from './recital-rooms.ts'
import {bindEnsembles} from './ensemble-book.ts'
import {bindBeatPreview} from './beat-preview.ts'
import {playingStyles,stylesOf,type PlayingStyle} from './playing-styles.ts'
import {savePickList} from './pick-list.ts'
import {chapterTrips} from '../src/chapter-rehearsal.ts'
import {bindForaging} from './forage-desk.ts'

const catalog = { weapon: tapAttacks, accessory: accessories }
const request=new URLSearchParams(location.search)
const selection = rehearsalSelection(request)
let slot = selection.slot
const { loadout } = selection
const favoriteKey = 'pigeon-valley-workshop-picks-v1'
const picks = new Set<string>()
try {
  const stored: unknown = JSON.parse(localStorage.getItem(favoriteKey) ?? '[]')
  if (Array.isArray(stored)) {
    const current=new Set(gearSlots.flatMap(slot=>catalog[slot].map(item=>slot+'/'+item.id)))
    for(const id of stored)if(current.has(id))picks.add(id)
  }
} catch { /* The shelf also works with session-only picks. */ }

const node = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const beatPreview=bindBeatPreview(node<HTMLButtonElement>('hear-beat'),node('beat-lights'))
const forage=bindForaging(node<HTMLDetailsElement>('forage'),node('forage-trails'))
const arena = node<HTMLSelectElement>('arena')
const verse=node<HTMLSelectElement>('verse')
const seed = node<HTMLInputElement>('seed')
const search = node<HTMLInputElement>('search')
const method=node<HTMLSelectElement>('method')
for(const [value,label] of Object.entries(playingStyles))method.add(new Option(label,value))
const indexed=new Map(Object.values(catalog).flat().map(item=>[item,stylesOf(item)]))
const onlyFavorites = node<HTMLInputElement>('only-favorites')
const favorite = node<HTMLButtonElement>('favorite')
const launch = node<HTMLAnchorElement>('launch')
const shelf = node('library')
const exportPicks=node<HTMLButtonElement>('export-picks')
const gearKey = (type: GearSlot, id: string) => type + '/' + id
exportPicks.onclick=()=>savePickList('鸽谷装备留选',gearSlots.map(slot=>({
  label:slotLabels[slot],entries:catalog[slot].filter(g=>picks.has(gearKey(slot,g.id))).map(g=>g.name+'  '+g.notes),
})))

function icon(canvas: HTMLCanvasElement, type: GearSlot, id: string, size: number) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  canvas.width = canvas.height = size
  if (!id) return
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
    name.textContent = gearById(type, loadout[type])?.name ?? '未装备'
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
  exportPicks.hidden=!picks.size
  const term = search.value.trim().toLowerCase()
  const ownedFocus = shelf.contains(document.activeElement)
  const scroll = shelf.scrollTop
  shelf.replaceChildren()
  for (const gear of catalog[slot]) {
    const kept = picks.has(gearKey(slot, gear.id))
    const styles=indexed.get(gear)!
    if (onlyFavorites.checked && !kept || method.value && !styles.includes(method.value as PlayingStyle) ||
        !(gear.name + gear.family + gear.notes + styles.map(s=>playingStyles[s]).join('')).toLowerCase().includes(term)) continue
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
  node('matches').textContent=`${shelf.childElementCount} / ${catalog[slot].length} 件`
}

function paintDetail() {
  const card = equipmentCard(loadout, slot)
  icon(node('portrait'), slot, card.id, 120)
  const keeper=rooms.find(room=>room.id===relicSource.get(card.id))
  node('family').textContent = [slotLabels[slot],card.family!=='饰品' && card.family,
    keeper && keeper.name+'的遗音'].filter(Boolean).join(' · ')
  node('gear-name').textContent = card.name
  node('description').textContent = card.detail
  node('forage').hidden=!card.id
  if(card.id)forage(slot,card.id)
  favorite.hidden=!card.id
  beatPreview(slot,loadout)
  const attacks = node('attacks')
  attacks.replaceChildren()
  for (const attack of card.attacks) {
    const row=document.createElement('div'), title=document.createElement('dt'), amount=document.createElement('span'), description=document.createElement('dd')
    amount.textContent=attack.damage+' 伤害'
    title.append(attack.label,amount)
    description.textContent=attack.description
    row.append(title,description)
    attacks.append(row)
  }
  node('attributes').replaceChildren(...card.attributes.map(({label,value})=>{
    const row=document.createElement('div'), term=document.createElement('dt'), data=document.createElement('dd')
    term.textContent=label
    data.textContent=value
    row.append(term,data)
    return row
  }))
  const inherited=node<HTMLDetailsElement>('grade-effects')
  const rank=bellEdition(card.id)?.rank ?? 0
  inherited.hidden=rank<2
  const effects = bellEditions.filter(edition=>edition.rank<rank).flatMap(edition=>[...edition.effects] as string[])
  inherited.querySelector('ul')!.replaceChildren(...effects.map(value=>{
    const item=document.createElement('li')
    item.textContent=value
    return item
  }))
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
    const region = room.region === 'tidal' ? '潮镜支路' : room.region === 'hollow' ? '星窑' : '风谷'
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
const chapterSelect=node<HTMLSelectElement>('chapter')
for(const chapter of chapterTrips)chapterSelect.add(new Option(chapter.title,chapter.region))
const requestedChapter=request.get('trip')
if(chapterTrips.some(c=>c.region===requestedChapter))chapterSelect.value=requestedChapter!
chapterSelect.onchange=()=>updateLink()
let verseRoom:Room|undefined
function updateLink() {
  const room: Room = recitalById(arena.value) ?? rooms.find(room => room.id === arena.value) ?? trialRoom
  if(verseRoom!==room){
    const count=verseCount(room)
    verse.replaceChildren()
    for(let i=1;i<=count;i++)verse.add(new Option(['初奏','变奏','终奏'][i-1]??('第 '+i+' 乐章'),String(i)))
    verse.value=String(!verseRoom && room===selection.room?selection.openingVerse:1)
    node('verse-label').hidden=count<=1
    verseRoom=room
  }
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
    node<HTMLAnchorElement>('chapter-play').removeAttribute('href')
    launch.setAttribute('aria-disabled', 'true')
    return
  }
  seed.removeAttribute('aria-invalid')
  launch.removeAttribute('aria-disabled')
  const visitor = fieldSpeciesFor(earlyFlocks[room.id] ?? '')
  const road=roadInstrumentFor(room.id)
  hint.textContent = room.id === trialRoom.id ? '两座风铃靶和一名哨兵，适合比较弹道。' :
    recitalById(room.id) ? room.hint : [room.hint, visitor ? visitor.hint : road ? roadHints[road] : undefined].filter(Boolean).join(' ')
  const params = new URLSearchParams({ weapon: loadout.weapon, accessory: loadout.accessory,
    room: room.id, seed: String(validSeed), slot })
  params.set('trip',chapterSelect.value)
  if(method.value)params.set('method',method.value)
  if(Number(verse.value)>1)params.set('verse',verse.value)
  if(search.value.trim())params.set('q',search.value.trim())
  if(onlyFavorites.checked)params.set('kept','1')
  try { history.replaceState(null, '', './workshop.html?' + params) } catch { /* Local file preview. */ }
  params.set('audition', '1')
  launch.href = './index.html?' + params
  node<HTMLAnchorElement>('chapter-play').href=launch.href+'&chapter='+chapterSelect.value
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
  if(!loadout[slot])return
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
const chosenMethod=request.get('method')??''
if(Object.prototype.hasOwnProperty.call(playingStyles,chosenMethod))method.value=chosenMethod
search.value=(request.get('q')??'').slice(0,60)
onlyFavorites.checked=request.get('kept')==='1'
const filterShelf=()=>{shelf.scrollTop=0;paintShelf();updateLink()}
search.oninput=filterShelf
onlyFavorites.onchange=method.onchange=filterShelf
arena.onchange = updateLink
verse.onchange=updateLink
seed.oninput = updateLink
bindEnsembles(()=>{
  const validSeed=parseRunSeed(seed.value)
  if(validSeed!==undefined)return {room:arena.value,seed:validSeed,loadout:{...loadout},...(Number(verse.value)>1?{verse:Number(verse.value)}:{})}
},entry=>{
  for(const type of gearSlots)loadout[type]=entry.loadout[type]
  arena.value=entry.room
  seed.value=String(entry.seed)
  search.value=''
  method.value=''
  onlyFavorites.checked=false
  shelf.scrollTop=0
  refresh()
  verse.value=String(entry.verse??1)
  updateLink()
})
refresh()
