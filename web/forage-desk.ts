import { roomById, STARTER_LOADOUT, type GearSlot } from '../src/content.ts'
import { affixById } from '../src/gear-effects.ts'
import { echoStudies } from '../src/echo-score.ts'
import { nestFlights } from '../src/nest-flight.ts'
import { marketName } from '../src/merchant.ts'
import { findKey, findRoutes, type FieldFind } from './forage-routes.ts'

function taskFor(find:FieldFind) {
  const id=find.trail[find.trail.length-1]
  switch(find.method){
    case 'guardian': return '击败守关首领取得遗音'
    case 'study': return '完成回声谱《'+echoStudies[id]!.title+'》'
    case 'nest': return '把'+nestFlights[id]!.name+'带回风门'
    case 'shop': return '在'+marketName(roomById(id)!.region)+'购买'
    case 'fixedChest': case 'chest': return '打开本房宝箱'
    case 'enemy': return '击倒本房的第一名敌人'
  }
}

export function bindForaging(panel:HTMLDetailsElement,body:HTMLElement) {
  let table:ReturnType<typeof findRoutes>|undefined
  let selected:{slot:GearSlot;id:string}|undefined
  let generation=0
  async function show() {
    const stamp=++generation
    if(!panel.open || !selected)return
    const {slot,id}=selected
    if(STARTER_LOADOUT[slot]===id){body.textContent=slot==='accessory'?'阿翎出发时没有佩戴饰品。':'阿翎离开风门时就带着这件乐器。';return}
    if(!table){body.textContent='正在查找可走通的航线…';table=findRoutes()}
    const entries=(await table).get(findKey(slot,id))
    if(stamp!==generation)return
    body.replaceChildren()
    if(!entries?.length){body.textContent='尚未找到这件装备的采集路线。';return}
    const first=entries[0]
    const alternatives=entries.find(e=>e!==first && (first.method==='shop' || e.method==='shop' || first.method==='study' || first.method==='nest'))
    for(const find of alternatives?[first,alternatives]:[first]){
      const room=roomById(find.trail[find.trail.length-1])!
      const title=document.createElement('strong')
      title.textContent=room.name+' · '+taskFor(find)
      const terms=find.offer.affixes?.map(a=>affixById(a)!.label).join('、')
      const path=document.createElement('p');path.className='hunt-record'
      path.textContent='种子 '+find.seed+'　／　第 '+find.trail.length+' 房'+(terms?'　／　'+terms:'')
      const trail=document.createElement('details'),heading=document.createElement('summary')
      heading.textContent='从风门走到这里';trail.append(heading)
      const route=document.createElement('p');route.textContent=find.trail.map(id=>roomById(id)!.name).join(' → ');trail.append(route)
      const link=document.createElement('a');link.className='hunt-link';link.textContent='从本房入口寻物 →'
      const href=()=>{const params=new URLSearchParams(location.search);params.set('audition','1');params.set('find',[find.seed,...find.trail].join('.'));link.href='./index.html?'+params}
      href();link.onpointerdown=href;link.onfocus=href;link.onclick=href
      const row=document.createElement('section');row.append(title,path,trail,link);body.append(row)
    }
    const terms=document.createElement('p');terms.className='hunt-record';terms.textContent='寻物排演从本房开战，携带初始羽弦琴和 12 枚试用羽币。';body.append(terms)
  }
  panel.ontoggle=()=>{void show()}
  return (slot:GearSlot,id:string)=>{selected={slot,id};void show()}
}
