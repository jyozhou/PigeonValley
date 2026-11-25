import { isRecording,recordingIds, recordingRegions, recordings, regionTitles } from '../src/music-library.ts'
import {coreMusicCues,type MusicCue} from '../src/sound-cues.ts'
import {pocketKey,readPicks,scoreInfo} from '../src/pocket-music.ts'
import {musicPath} from '../src/platform/audio.ts'
import { musicChoiceKey,musicScenes,parseMusicProgram,readMusicChoices,sceneForSong,type MusicScene } from './music-choices.ts'
import {downloadFile,savePickList} from './pick-list.ts'

const node = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const filters = node<HTMLElement>('#filters'), list = node<HTMLElement>('#tracks'), audio = node<HTMLAudioElement>('audio')
const status = node<HTMLElement>('#now')
const excerpt=node<HTMLInputElement>('#excerpt'), keepCurrent=node<HTMLButtonElement>('#keep-current')
let stopAt:number|undefined
let saved=new Set<MusicCue>(),localPicks=true
try{saved=readPicks(localStorage.getItem(pocketKey))}catch{localPicks=false}
let filter = 'all', current: MusicCue | undefined
const allScores:MusicCue[]=[...recordingIds,...coreMusicCues]
const exportPicks=node<HTMLButtonElement>('#export-picks')
exportPicks.onclick=()=>savePickList('鸽谷曲目留选',recordingRegions.map(pack=>({
  label:regionTitles[pack],entries:allScores.filter(id=>saved.has(id)&&scoreInfo(id).pack===pack)
    .map(id=>scoreInfo(id).title+'  '+scoreInfo(id).style),
})))
let choices = readMusicChoices()
const selection = node<HTMLSelectElement>('#scene')
const apply = node<HTMLButtonElement>('#apply'), reset = node<HTMLButtonElement>('#reset')
const scene = () => (selection.value || (current && sceneForSong(current)) || 'wind') as MusicScene
selection.add(new Option('跟随试听曲的场景',''))
for (const [id,label] of Object.entries(musicScenes)) selection.add(new Option(label,id))
function showChoice() {
  const id = choices[scene()]
  node<HTMLElement>('#assigned').textContent = musicScenes[scene()] + (id ? `使用《${recordings[id].title}》` : '使用原配曲目')
  apply.disabled = !current || !isRecording(current) || id === current
  reset.disabled = !id
}
function storeChoice() {
  showChoice()
  try { localStorage.setItem(musicChoiceKey,JSON.stringify(choices)) }
  catch { node<HTMLElement>('#assigned').textContent='浏览器暂时无法保存选择' }
}
selection.onchange=showChoice
apply.onclick=()=>{ if(current && isRecording(current)){ choices[scene()]=current;storeChoice() } }
reset.onclick=()=>{ delete choices[scene()];storeChoice() }
const programFile=node<HTMLInputElement>('#program-file'), programStatus=node<HTMLElement>('#program-status')
node<HTMLButtonElement>('#export-program').onclick=()=>{
  const data=JSON.stringify({version:1,scenes:choices},null,2)+'\n'
  downloadFile('鸽谷配乐单.json',new Blob([data],{type:'application/json'}))
}
node<HTMLButtonElement>('#import-program').onclick=()=>programFile.click()
programFile.onchange=async()=>{
  const file=programFile.files?.[0]
  if(!file)return
  try{
    const imported=parseMusicProgram(JSON.parse(await file.text()))
    choices=imported
    storeChoice()
    programStatus.textContent=`已导入 ${Object.keys(imported).length} 处选曲`
  }catch(error){programStatus.textContent=error instanceof SyntaxError?'文件不是有效的配乐单':String(error instanceof Error?error.message:error)}
  finally{programFile.value=''}
}
const playingOrder = recordingRegions.flatMap(pack => recordingIds.filter(id => recordings[id].pack === pack))
const filtered = ():MusicCue[] => filter==='saved'?allScores.filter(id=>saved.has(id)):
  playingOrder.filter(id => filter === 'all' || recordings[id].pack === filter)
function button(label: string, act: () => void) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = act; return b
}
function seekExcerpt(){
  stopAt=undefined
  if(!excerpt.checked||!Number.isFinite(audio.duration))return
  const candidate=Math.min(Math.max(0,audio.duration-16),audio.duration*.38)
  const canSeek=Array.from({length:audio.seekable.length},(_,i)=>i).some(i=>audio.seekable.start(i)<=candidate&&candidate<=audio.seekable.end(i))
  const start=canSeek?candidate:audio.currentTime
  audio.currentTime=start
  stopAt=Math.min(audio.duration,start+15)
}
function markCurrent(){
  exportPicks.hidden=!saved.size
  keepCurrent.disabled=!current
  const marked=current!==undefined && saved.has(current)
  keepCurrent.setAttribute('aria-pressed',String(marked))
  keepCurrent.textContent=marked?'已留选当前曲':'留选当前曲'
}
function togglePick(id:MusicCue){
  if(localPicks)try{saved=readPicks(localStorage.getItem(pocketKey))}catch{localPicks=false}
  if(saved.has(id))saved.delete(id);else saved.add(id)
  try{localStorage.setItem(pocketKey,JSON.stringify([...saved]));localPicks=true}catch{localPicks=false}
  markCurrent()
}
function play(id: MusicCue,restart=false) {
  stopAt=undefined
  if (current !== id) { current = id; audio.src = musicPath(id) }
  else if(excerpt.checked)seekExcerpt()
  else if(restart)audio.currentTime=0
  showChoice()
  status.textContent = scoreInfo(id).title
  markCurrent()
  void audio.play().catch(()=>{ if(current===id)status.textContent='点播放器继续试听' })
  for (const row of list.querySelectorAll<HTMLButtonElement>('.play')) row.setAttribute('aria-current',String(row.dataset.cue===id))
}
function advance(direction=1) {
  const ids=filtered()
  const i=current===undefined?-1:ids.indexOf(current)
  if(ids.length) play(ids[i<0 ? (direction>0?0:ids.length-1) : (i+direction+ids.length)%ids.length],true)
  else{stopAt=undefined;audio.pause()}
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
    const group=ids.filter(id=>scoreInfo(id).pack===pack)
    if(!group.length)continue
    const h=document.createElement('h2');h.textContent=regionTitles[pack];list.append(h)
    for(const id of group){
      const track=scoreInfo(id), row=document.createElement('div');row.className='track'
      const title=button('',()=>play(id));title.className='play';title.dataset.cue=id
      title.setAttribute('aria-current',String(current===id))
      for(const [cls,txt] of [['icon','♫'],['song',track.title],['style',track.style]]){
        const span=document.createElement('span');span.className=cls;span.textContent=txt;title.append(span)
      }
      const pick=button(saved.has(id)?'已留选':'留选',()=>{
        togglePick(id)
        if(filter==='saved')render()
        else {pick.textContent=saved.has(id)?'已留选':'留选';pick.setAttribute('aria-pressed',String(saved.has(id)))}
      })
      pick.className='pick';pick.setAttribute('aria-label',track.title+'，留选');pick.setAttribute('aria-pressed',String(saved.has(id)))
      row.append(title,pick);list.append(row)
    }
  }
}
audio.addEventListener('ended',()=>advance())
audio.addEventListener('playing',()=>{if(current)status.textContent=scoreInfo(current).title})
window.addEventListener('storage',event=>{
  if(event.key!==null && event.key!==pocketKey)return
  saved=readPicks(event.newValue);localPicks=true;markCurrent();render()
})
audio.addEventListener('loadedmetadata',seekExcerpt)
audio.addEventListener('timeupdate',()=>{
  if(stopAt!==undefined && !audio.paused && audio.currentTime>=stopAt && !audio.ended){
    stopAt=undefined
    advance()
  }
})
excerpt.onchange=()=>{if(current)seekExcerpt()}
keepCurrent.onclick=()=>{if(current){togglePick(current);render()}}
audio.addEventListener('error',()=>{ status.textContent='这首录音暂时无法播放' })
node<HTMLButtonElement>('#next').onclick=()=>advance()
node<HTMLButtonElement>('#previous').onclick=()=>advance(-1)
showChoice()
markCurrent()
render()
