import { isFinal, roomBenefits, routeOptions, SHOWCASE_CAMPAIGN } from '../src/campaign.ts'
import { accessories, chargeAttacks, roomById, STARTER_LOADOUT, tapAttacks, type GearSlot } from '../src/content.ts'
import { MAX_HP } from '../src/config.ts'
import { buildOffers } from '../src/loot.ts'
import { merchantWares } from '../src/merchant.ts'
import { FieldActivity, ROOM_LAYOUT, seededRoom } from '../src/room-world.ts'
import type { Offer, Run } from '../src/save.ts'
import { TIDE_COURT_ID } from '../src/tide-court.ts'

export type FindMethod = 'guardian' | 'study' | 'nest' | 'fixedChest' | 'shop' | 'enemy' | 'chest'
export interface FieldFind { seed:number; trail:string[]; method:FindMethod; offer:Offer }

export function foragingRun(seed:number,trail:string[]):Run {
  return {campaign:SHOWCASE_CAMPAIGN,layout:ROOM_LAYOUT,seed,room:trail[trail.length-1],depth:trail.length-1,trail,
    loadout:{...STARTER_LOADOUT},hp:MAX_HP,maxHp:MAX_HP,phase:'battle',coins:12,expedition:{energy:100,sealed:false}}
}

/** Explore the actual two offers at each fork. Routes that converge share the same room roll. */
export function chartForage(seed:number,keep:(find:FieldFind)=>void) {
  let frontier = new Map([['gate',['gate']]])
  while (frontier.size) {
    const next = new Map<string,string[]>()
    for (const [id,trail] of frontier) {
      const run = foragingRun(seed,trail)
      if (isFinal(run)) continue
      const room = seededRoom(roomById(id)!,seed,run.depth,ROOM_LAYOUT)
      const offers = buildOffers(run,room,roomBenefits(run).bonusRewards)
      const world = new FieldActivity(room,seed,run.depth,false,offers)
      const found = (method:FindMethod,offer?:Offer) => { if (offer) keep({seed,trail,method,offer}) }
      found('guardian',room.guardianGift)
      found('study',world.score?.study.prize)
      found('nest',world.nest?.species.prize)
      found(room.chestGear ? 'fixedChest' : 'chest',world.state.chestLoot)
      found('enemy',id===TIDE_COURT_ID ? offers.find(o=>o.slot!=='charge') : offers[0])
      if (world.props.some(p=>p.kind==='shop')) {
        for (const ware of merchantWares(room,seed,run.depth,ROOM_LAYOUT)) found('shop',ware)
      }
      for (const exit of routeOptions(run)) if (!next.has(exit.id)) next.set(exit.id,[...trail,exit.id])
    }
    frontier = next
  }
}

export function findKey(slot:GearSlot|'pair',id:string) { return slot+'/'+id }

export function readForagingRun(code:string) {
  if (code.length>680) return
  const [number,...trail]=code.split('.')
  const seed=Number(number)
  if (!/^\d+$/.test(number) || !Number.isInteger(seed) || seed>0xffffffff || trail[0]!=='gate' || trail.length>24) return
  for(let i=1;i<trail.length;i++) {
    if (!routeOptions(foragingRun(seed,trail.slice(0,i))).some(room=>room.id===trail[i])) return
  }
  const run=foragingRun(seed,trail)
  return isFinal(run) ? undefined : run
}

const priority:Record<FindMethod,number> = {guardian:0,study:0,nest:0,fixedChest:1,enemy:2,chest:2,shop:3}
const keyCount=tapAttacks.length+chargeAttacks.length+accessories.length-3

/** Give the foreground back between seeds. Reuse this shelf for every subsequent selection. */
export async function findRoutes() {
  const found = new Map<string, FieldFind[]>()
  for(let seed=1;seed<=256;seed++) {
    await new Promise(resolve=>setTimeout(resolve,0))
    chartForage(seed,find=>{
      const {offer,method,trail}=find
      if(offer.slot==='pair' || offer.id===STARTER_LOADOUT[offer.slot])return
      const key=findKey(offer.slot,offer.id)
      const entries=found.get(key)??[]
      const old=entries.find(e=>e.method===method)
      if(!old)entries.push(find)
      else if(trail.length<old.trail.length)entries[entries.indexOf(old)]=find
      found.set(key,entries)
    })
    if(found.size===keyCount && seed>=32)break
  }
  for(const entries of found.values())entries.sort((a,b)=>priority[a.method]-priority[b.method] || a.trail.length-b.trail.length)
  return found
}
