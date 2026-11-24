import { recordingIds, recordingRegions, recordingPath, recordings, regionTitles, type RecordingId } from '../src/music-library.ts'
import { musicChoiceKey,musicScenes,readMusicChoices,sceneForSong,type MusicScene } from './music-choices.ts'

const node = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const filters = node<HTMLElement>('#filters'), list = node<HTMLElement>('#tracks'), audio = node<HTMLAudioElement>('audio')
const status = node<HTMLElement>('#now'), key = 'pigeonvalley-music-favorites-v1'
let saved: Set<string>
try { const raw = JSON.parse(localStorage.getItem(key) ?? '[]'); saved = new Set(Array.isArray(raw) ? raw : []) } catch { saved = new Set() }
let filter = 'all', current: RecordingId | undefined
const choices = readMusicChoices()
const selection = node<HTMLSelectElement>('#scene')
const apply = node<HTMLButtonElement>('#apply'), reset = node<HTMLButtonElement>('#reset')
const scene = () => selection.value as MusicScene
for (const [id,label] of Object.entries(musicScenes)) selection.add(new Option(label,id))
function showChoice() {
  const id = choices[scene()]
  node<HTMLElement>('#assigned').textContent = id ? `此场景使用《${recordings[id].title}》` : '此场景使用原配曲目'
  apply.disabled = !current || id === current
  reset.disabled = !id
}
function storeChoice() {
  showChoice()
  try { localStorage.setItem(musicChoiceKey,JSON.stringify(choices)) }
  catch { node<HTMLElement>('#assigned').textContent='浏览器暂时无法保存选择' }
}
selection.onchange=showChoice
apply.onclick=()=>{ if(current){ choices[scene()]=current;storeChoice() } }
reset.onclick=()=>{ delete choices[scene()];storeChoice() }
const playingOrder = recordingRegions.flatMap(pack => recordingIds.filter(id => recordings[id].pack === pack))
const filtered = () => playingOrder.filter(id => filter === 'all' || (filter === 'saved' ? saved.has(id) : recordings[id].pack === filter))
function button(label: string, act: () => void) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = act; return b
}
function play(id: RecordingId) {
  if (current !== id) { current = id; audio.src = recordingPath(id) }
  selection.value=sceneForSong(id)!
  showChoice()
  status.textContent = recordings[id].title
  void audio.play().catch(()=>{ status.textContent='点播放器继续试听' })
  for (const row of list.querySelectorAll<HTMLButtonElement>('.play')) row.setAttribute('aria-current',String(row.dataset.cue===id))
}
function advance() {
  const ids=filtered()
  if(ids.length) play(ids[(ids.indexOf(current!)+1)%ids.length])
}
function render() {
  filters.replaceChildren(); list.replaceChildren()
  for(const [id,label] of [['all','全曲集'],...recordingRegions.map(p=>[p,regionTitles[p]]),['saved','我的留选']]) {
    const b=button(label,()=>{filter=id;render()})
    b.setAttribute('aria-pressed',String(filter===id)); filters.append(b)
  }
  const ids=filtered()
  node<HTMLElement>('#empty').hidden=!!ids.length
  for(const pack of recordingRegions) {
    const group=ids.filter(id=>recordings[id].pack===pack)
    if(!group.length)continue
    const h=document.createElement('h2');h.textContent=regionTitles[pack];list.append(h)
    for(const id of group){
      const track=recordings[id], row=document.createElement('div');row.className='track'
      const title=button('',()=>play(id));title.className='play';title.dataset.cue=id
      title.setAttribute('aria-current',String(current===id))
      for(const [cls,txt] of [['icon','♫'],['song',track.title],['style',track.style]]){
        const span=document.createElement('span');span.className=cls;span.textContent=txt;title.append(span)
      }
      const pick=button(saved.has(id)?'已留选':'留选',()=>{
        if(saved.has(id))saved.delete(id);else saved.add(id)
        try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{}
        if(filter==='saved')render()
        else {pick.textContent=saved.has(id)?'已留选':'留选';pick.setAttribute('aria-pressed',String(saved.has(id)))}
      })
      pick.className='pick';pick.setAttribute('aria-label',track.title+'，留选');pick.setAttribute('aria-pressed',String(saved.has(id)))
      row.append(title,pick);list.append(row)
    }
  }
}
audio.addEventListener('ended',advance)
audio.addEventListener('error',()=>{ status.textContent='这首录音暂时无法播放' })
node<HTMLButtonElement>('#next').onclick=advance
showChoice()
render()
