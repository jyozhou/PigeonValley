import {FIELD} from './config.ts'
import {inside,pad} from './math.ts'
import type {Room} from './content.ts'
import type {RoomCard,RoomForm} from './room-cards.ts'
import type {RecordingId} from './music-library.ts'
import type {RoadInstrument} from './road-instruments.ts'
import {antiphonSites} from './antiphon-sites.ts'

type Deck=readonly [left:number,top:number,right:number,bottom:number]
export interface Crossing {
  id:string
  name:string
  region:NonNullable<Room['region']>
  form:RoomForm
  hint:string
  memory:string
  song:RecordingId
  device?:RoadInstrument
  cast:readonly string[]
  seats?:readonly (readonly [number,number])[]
  answer?:Room['secondFlock']
  card:Pick<RoomCard,'kind'|'title'|'foes'|'energyRate'|'coinRate'|'chestCoins'|'chestEnergy'|'shop'|'extraGear'|'healing'|'chestHeal'>
  chest?:Room['chestGear']
  fixed:readonly Deck[]
  forks:readonly [readonly Deck[],readonly Deck[]]
}
export const crossings:readonly Crossing[]=[
  {id:'scorelines',name:'晒谱长廊',region:'wind',form:'flat',song:'awning-musette',device:'vane',
    hint:'从横贯谷口的两排晒谱架之间穿过去，下排的长檐可以挡住斜音。',
    memory:'每张湿谱只夹一个角。风掀起一排纸，人站在廊下就能把整首曲子读完。',
    cast:['sentry','spool-shrike','skimmer'],card:{title:'风翻一页',kind:'recovery',foes:[3,4],healing:1,shop:true},
    fixed:[[0,.65,.22,.70],[.77,.48,1,.54],[.39,.43,.58,.47]],
    forks:[[[.23,.56,.37,.60],[.54,.68,.73,.72]],[[.26,.35,.37,.39],[.45,.63,.66,.67]]]},
  {id:'lark-well',name:'云雀绞盘井',region:'wind',form:'shaft',song:'yard-sparrows',
    hint:'中央绞盘分开两条上行道。踏一级壁台换到另一侧，或从井底一口气攀高。',
    memory:'绞盘的旧把手还在。磨平的地方，恰好是一只小手的宽度。',
    cast:['wind-knot','skimmer','sentry'],card:{title:'提一桶云',kind:'regular',foes:[3,4],energyRate:2},
    fixed:[[0,.70,.26,.75],[.73,.53,1,.59],[.42,.32,.52,.49],[0,.28,.23,.32]],
    forks:[[[.56,.66,.74,.70],[.24,.49,.39,.53]],[[.32,.57,.48,.61],[.63,.31,.82,.36]]]},
  {id:'wing-mill',name:'断翼磨坊',region:'wind',form:'wide',song:'kite-letter',device:'vane',
    hint:'旧磨轴留下一个能绕行的中心岛。从断叶上方掠过，或在轴下引追兵回头。',
    memory:'磨主不再卖面。远道归来的鸟还有一份，他把谷子留在坏掉的翼片里。',
    cast:['sail-ray','spool-shrike','wind-knot'],card:{title:'千翼碾金',kind:'risk',foes:[5,6],coinRate:3},
    fixed:[[.44,.39,.55,.66],[0,.59,.20,.65],[.79,.57,1,.62]],
    forks:[[[.29,.41,.44,.46],[.55,.60,.73,.65],[.23,.74,.35,.78]],
      [[.26,.61,.44,.66],[.55,.39,.71,.44],[.67,.76,.81,.80]]]},
  {id:'lamp-wicket',name:'熄灯检修口',region:'hollow',form:'compact',song:'last-tea',
    hint:'检修口的高低两面挡板都能遮弹。两块挡板中间只够错身，等末枚针音过去再穿。',
    memory:'检修灯熄灭才准入内。灯罩上有三个敲痕，是老师傅报平安的暗号。',
    cast:['needle','ember-redstart','lantern'],card:{title:'给晚班留灯',kind:'recovery',foes:[3,3],chestHeal:2,chestEnergy:12},
    fixed:[[0,.44,.27,.52],[.73,.58,1,.64],[.39,.28,.47,.45]],
    forks:[[[.54,.55,.63,.73],[.25,.67,.42,.71]],[[.56,.50,.70,.55],[.59,.55,.66,.68],[.23,.72,.36,.76]]]},
  {id:'water-trough',name:'退火水槽',region:'hollow',form:'flat',song:'ember-vigil',device:'bellows',
    hint:'淬火槽的矮隔墙挡住贴地音。低飞要依次翻墙，拉高就能从槽口直达另一端。',
    memory:'青黑的水槽里漂着一根羽毛。第一张还能演奏的铁琴片，就是从这槽水里捞上来的。',
    cast:['drummer','ember-redstart','needle'],card:{title:'铁上生花',kind:'regular',foes:[3,4],chestEnergy:26},
    fixed:[[0,.61,.22,.67],[.28,.61,.33,.79],[.62,.63,.67,.80],[.84,.56,1,.62]],
    forks:[[[.40,.51,.55,.55],[.70,.35,.81,.39]],[[.45,.70,.57,.74],[.30,.32,.48,.36]]]},
  {id:'lostwax-pit',name:'失蜡钟坑',region:'hollow',form:'wide',song:'kiln-boots',device:'bellows',
    hint:'钟模底部和两肩都可落脚，中央铸口上方有交叉火线。贴着钟肩从外侧抄过去。',
    memory:'一口钟敲碎泥模后只能铸一次。工匠把模子烧裂时的细响也记进了谱里。',
    cast:['weaver','needle','ember-redstart'],card:{title:'蜡尽金鸣',kind:'risk',foes:[5,7],extraGear:true},
    chest:{slot:'tap',id:'mortar-gong',affixes:['keen']},
    fixed:[[.36,.63,.65,.68],[.21,.46,.36,.52],[.65,.45,.80,.51],[.03,.71,.16,.75]],
    forks:[[[.32,.51,.38,.62],[.62,.51,.68,.62],[.46,.27,.55,.31]],
      [[.23,.50,.30,.61],[.73,.50,.79,.61],[.45,.38,.57,.42]]]},
  {id:'salt-stairs',name:'盐壳音阶',region:'tidal',form:'compact',song:'porcelain-rain',device:'basin',
    hint:'盐田的小池由低向高排成音阶。踩过几级后折回，镜壳的曲音就会撞在池壁上。',
    memory:'收盐的人按池水深浅排了四只陶盏。潮退之后，只有飞过的鸟还听得见第四声。',
    cast:['china-sandpiper','tide-mirror','porcelain-ray'],card:{title:'潮退拾珠',kind:'risk',foes:[4,5],chestCoins:7},
    fixed:[[0,.70,.23,.76],[.26,.59,.43,.64],[.49,.48,.65,.53],[.73,.36,1,.41]],
    forks:[[[.20,.32,.36,.36],[.69,.70,.85,.74]],[[.09,.46,.22,.49],[.52,.72,.67,.76]]]},
  {id:'tidal-semaphore',name:'落潮旗塔',region:'tidal',form:'shaft',song:'tide-postcard',device:'basin',
    hint:'旗塔的信号臂错开伸向两侧。沿中间水道上升，到塔肩再横穿悬铃的射线。',
    memory:'靠岸举白旗，离岸举蓝旗。最后一班船没有回来，那面旗就一直朝海伸着。',
    cast:['porcelain-ray','china-sandpiper','tide-mirror'],card:{title:'两汛之间',kind:'regular',foes:[3,4],energyRate:2},
    fixed:[[0,.69,.31,.74],[.69,.53,1,.58],[0,.31,.26,.36],[.48,.24,.54,.39]],
    forks:[[[.32,.47,.45,.51],[.56,.65,.71,.69],[.70,.30,.85,.34]],[[.27,.55,.40,.60],[.58,.39,.75,.43],[.49,.73,.64,.77]]]},
]
const allSites=[...crossings,...antiphonSites]
export const crossingById:ReadonlyMap<string,Crossing>=new Map(allSites.map(site=>[site.id,site]))
const colors={wind:'#bad5a3',hollow:'#e7ae83',tidal:'#a6dcdb',canopy:'#bfdc9e',rime:'#a9dce9',belfry:'#edc38d',aurora:'#b7e6d5'}
export function crossingCard(site:Crossing):RoomCard{
  return {...site.card,id:`song-${site.form}`,form:site.form,color:colors[site.region]}
}
export function crossingPlan(site:Crossing,alternate:boolean){return [...site.fixed,...site.forks[Number(alternate)]]}
export const crossingRooms:Room[]=allSites.map(site=>{
  const platforms=crossingPlan(site,false).map(([x,y,right,bottom])=>({
    x:FIELD.x+x*FIELD.w,y:FIELD.y+y*FIELD.h,w:(right-x)*FIELD.w,h:(bottom-y)*FIELD.h,
  }))
  const positions=site.seats??[[.75,.58],[.46,.31],[.29,.52],[.65,.70],[.80,.31],[.22,.18],[.53,.14],[.81,.16]]
  const seats=positions.map(([u,v])=>({x:FIELD.x+u*FIELD.w,y:FIELD.y+v*FIELD.h}))
    .filter(p=>platforms.every(w=>!inside(p,pad(w,18))))
  if(seats.length<site.cast.length)throw new Error('Missing starting perch in '+site.id)
  const spawns=site.cast.map((enemy,i)=>({...seats[i],enemy}))
  return {id:site.id,name:site.name,kind:'combat',region:site.region,form:site.form,hint:site.hint,
    start:{x:138,y:643},platforms,spawns,rewardIds:site.region==='wind'?['plucked','reed']:['reed','horn'],chestGear:site.chest,
    ...(site.answer?{secondFlock:site.answer}:{})}
})
