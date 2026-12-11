import { gearById,roomById } from '../src/content.ts'
import { gearSlots } from '../src/save.ts'
import { recitalById,type Recital } from './recital-rooms.ts'
import {verseCount} from './rehearsal.ts'

const storageKey='pigeon-valley-ensembles-v1'

function readable(item:unknown):item is Recital {
  if(!item || typeof item!=='object')return false
  const r=item as Partial<Recital>
  if(typeof r.name!=='string' || !r.name.trim() || r.name.length>32 || typeof r.room!=='string' ||
    typeof r.seed!=='number' || !Number.isInteger(r.seed) || r.seed<0 || r.seed>0xffffffff || !r.loadout)return false
  const room=recitalById(r.room) ?? roomById(r.room)
  return !!room && room.kind!=='training' && (r.verse===undefined || Number.isInteger(r.verse) && r.verse>=1 && r.verse<=verseCount(room)) &&
    gearSlots.every(slot=>r.loadout![slot]==='' || !!gearById(slot,r.loadout![slot]))
}

export function bindEnsembles(current:()=>Omit<Recital,'name'>|undefined,apply:(entry:Recital)=>void){
  const list=document.querySelector<HTMLSelectElement>('#ensemble-list')!
  const name=document.querySelector<HTMLInputElement>('#ensemble-name')!
  const use=document.querySelector<HTMLButtonElement>('#ensemble-play')!
  const keep=document.querySelector<HTMLButtonElement>('#ensemble-save')!
  const remove=document.querySelector<HTMLButtonElement>('#ensemble-remove')!
  const status=document.querySelector<HTMLElement>('#ensemble-status')!
  let saved:Recital[]=[]
  try {
    const raw:unknown=JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if(Array.isArray(raw))saved=raw.filter(readable)
  } catch { /* Keep the current book in memory if storage is unavailable. */ }
  function entry(){
    return saved[list.selectedIndex]
  }
  function select() {
    const part=entry()
    use.disabled=!part
    remove.hidden=!part
    name.value=part?.name ?? ''
    status.textContent=''
  }
  function refresh(prefer?:string) {
    list.replaceChildren()
    saved.forEach((item,i)=>list.add(new Option(item.name,String(i),false,item.name===prefer)))
    select()
  }
  function persist(message:string){
    try { localStorage.setItem(storageKey,JSON.stringify(saved));status.textContent=message }
    catch {status.textContent=message+'（仅本次浏览有效）'}
  }
  list.onchange=select
  use.onclick=()=>{
    const part=entry()
    if(part){apply(part);status.textContent='已装上「'+part.name+'」'}
  }
  keep.onclick=()=>{
    const snapshot=current(),label=name.value.trim()
    if(!snapshot){status.textContent='请先填写有效的地图种子。';return}
    if(!label){name.focus();status.textContent='给这套配装取一个名字。';return}
    const part={...snapshot,name:label}
    const old=saved.findIndex(p=>p.name===label)
    if(old>=0)saved[old]=part
    else saved.push(part)
    refresh(label)
    persist('已保存装备、场地和种子。')
  }
  remove.onclick=()=>{
    const part=entry()
    if(!part)return
    saved=saved.filter(item=>item!==part)
    refresh()
    persist('已移除「'+part.name+'」。')
  }
  refresh()
}
