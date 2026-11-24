import type { RoomCard, RoomForm } from './room-cards.ts'
import type { MigrationRegion } from './migration-chapters.ts'

type Deck = readonly [left: number, top: number, width: number, height: number]
export const flywayLandmarks = {
  'reed-baskets': [[.05,.70,.19,.055],[.29,.53,.18,.045],[.60,.37,.15,.047],[.77,.60,.19,.043],[.12,.34,.15,.036]],
  'nest-mouth': [[.03,.43,.30,.044],[.20,.47,.065,.16],[.46,.65,.13,.044],[.69,.43,.27,.044],[.76,.68,.18,.036]],
  'reed-spindle': [[.05,.67,.24,.038],[.48,.48,.12,.045],[.70,.30,.22,.035],[.30,.33,.12,.043],[.62,.74,.13,.04]],
  'ice-basin': [[.03,.41,.19,.07],[.20,.59,.16,.056],[.58,.63,.18,.05],[.79,.46,.18,.062],[.44,.34,.12,.038]],
  'ice-needles': [[.12,.43,.18,.047],[.26,.48,.055,.17],[.51,.33,.17,.045],[.63,.38,.043,.17],[.70,.70,.23,.058]],
  'whale-ribs': [[.02,.58,.21,.053],[.23,.43,.15,.052],[.47,.32,.14,.047],[.68,.48,.15,.054],[.82,.66,.15,.057]],
  'counterweights': [[.04,.70,.24,.055],[.40,.55,.20,.047],[.62,.30,.24,.05],[.68,.35,.045,.145],[.12,.38,.15,.04]],
  'clock-forks': [[.04,.45,.20,.045],[.19,.49,.05,.15],[.45,.64,.18,.048],[.71,.45,.23,.047],[.71,.50,.052,.15]],
  'wheel-cloister': [[.03,.66,.26,.05],[.27,.34,.16,.05],[.54,.48,.16,.064],[.74,.62,.21,.047]],
  'paper-wings': [[.04,.55,.19,.036],[.25,.39,.17,.036],[.44,.54,.14,.032],[.64,.39,.15,.035],[.79,.66,.18,.036]],
  'lamp-docks': [[.06,.69,.19,.046],[.34,.55,.23,.04],[.66,.42,.25,.04],[.37,.29,.11,.036]],
  'comet-steps': [[.02,.58,.20,.037],[.32,.70,.15,.041],[.54,.51,.17,.04],[.73,.35,.23,.038],[.14,.32,.13,.035]],
} as const satisfies Record<string, readonly Deck[]>

export interface FlywaySite {
  id: string
  name: string
  form: RoomForm
  landmark: keyof typeof flywayLandmarks
  alternate: keyof typeof flywayLandmarks
  hint: string
  cast: readonly [string, string, string]
  card: Pick<RoomCard,'title'|'kind'|'foes'|'coinRate'|'energyRate'|'extraGear'|'shop'|'chestCoins'|'chestEnergy'|'chestHeal'|'healing'>
}

// Each chapter has two ways through its middle and two destinations before its guardian.
// Benefits belong to the site. Its two floor plans and mirror can change between visits.
export const flywaySites = {
  canopy: [
    { id:'seed-market',name:'挂篮早集',form:'flat',landmark:'reed-baskets',alternate:'reed-spindle',
      hint:'顺着吊篮的台沿掠过。收摊的货郎把药留在了最后一只篮里。',cast:['seed-wren','gall-moth','wax-bee'],
      card:{title:'日出开市',kind:'recovery',foes:[3,3],shop:true,chestHeal:2} },
    { id:'wasp-borough',name:'蜂巷十三户',form:'compact',landmark:'nest-mouth',alternate:'reed-baskets',
      hint:'清出一条能避开俯冲的斜线，蜂巷里的花钱按三份算。',cast:['wax-bee','wax-bee','gall-moth'],
      card:{title:'蜜蜡作金',kind:'risk',foes:[5,6],coinRate:3} },
    { id:'lullaby-swale',name:'摇篮背风坡',form:'wide',landmark:'reed-spindle',alternate:'nest-mouth',
      hint:'沿下层的背风道穿过悬巢，空中花粉把上层视线隔开。',cast:['seed-wren','gall-moth','seed-wren'],
      card:{title:'草籽安眠',kind:'recovery',foes:[3,4],healing:1,chestEnergy:15} },
    { id:'pollen-lift',name:'金穗升斗',form:'shaft',landmark:'reed-baskets',alternate:'nest-mouth',
      hint:'借苇叶起跳跨到对侧，巢箱里的备用乐器归最后离开的人。',cast:['wax-bee','seed-wren','gall-moth'],
      card:{title:'满载而归',kind:'risk',foes:[5,6],extraGear:true} },
  ],
  rime: [
    { id:'whale-road',name:'露鲸脊栈道',form:'flat',landmark:'whale-ribs',alternate:'ice-basin',
      hint:'从隆起的脊骨间抄近路，渡船的门能存放在冰箱里。',cast:['shard-fly','sleet-piper','ice-skate'],
      card:{title:'雪夜摆渡',kind:'regular',foes:[3,4],chestEnergy:27} },
    { id:'needle-well',name:'针晶井',form:'shaft',landmark:'ice-needles',alternate:'whale-ribs',
      hint:'隔着冰柱引开快音，留意能射落的悬冰。井底的碎晶富含门能。',cast:['sleet-piper','shard-fly','sleet-piper'],
      card:{title:'寒井生辉',kind:'risk',foes:[4,6],energyRate:2,chestCoins:6} },
    { id:'tallow-cove',name:'灯脂小湾',form:'compact',landmark:'ice-basin',alternate:'ice-needles',
      hint:'避风港把三盏灯留给旅人，暖汤和补给一起出售。',cast:['shard-fly','sleet-piper','ice-skate'],
      card:{title:'三灯暖湾',kind:'recovery',foes:[3,3],shop:true,healing:2} },
    { id:'seal-archive',name:'封潮藏室',form:'wide',landmark:'ice-needles',alternate:'ice-basin',
      hint:'穿过两重冰门，在远侧扇形火力到来前找好掩体。',cast:['ice-skate','sleet-piper','shard-fly'],
      card:{title:'深蓝遗契',kind:'risk',foes:[5,6],extraGear:true,chestCoins:5} },
  ],
  belfry: [
    { id:'spring-lane',name:'发条铺街',form:'flat',landmark:'wheel-cloister',alternate:'clock-forks',
      hint:'货架留下的低道能阻断十字火力。铺主每逢钟响便开门。',cast:['escapement','wheel-martin','reed-gauge'],
      card:{title:'黄昏赊账',kind:'regular',foes:[3,4],shop:true,chestCoins:8} },
    { id:'orphan-minute',name:'遗分天井',form:'shaft',landmark:'counterweights',alternate:'clock-forks',
      hint:'一组配重总比整点慢一拍。沿暗面上升，能从这里找到黑刻双影。',cast:['wheel-martin','reed-gauge','wheel-martin'],
      card:{title:'漏尽一刻',kind:'risk',foes:[4,5],energyRate:2} },
    { id:'brass-vespers',name:'晚祷侧廊',form:'compact',landmark:'clock-forks',alternate:'wheel-cloister',
      hint:'穿过合拢的铜帘，在钟摆两侧安排歇脚的时间。',cast:['reed-gauge','escapement','reed-gauge'],
      card:{title:'晚钟暂歇',kind:'recovery',foes:[3,3],chestHeal:3} },
    { id:'escrow-hall',name:'铸币总厅',form:'wide',landmark:'wheel-cloister',alternate:'counterweights',
      hint:'每个报时轮都装着铸好的钱，别被追进叉形齿轮的夹角。',cast:['escapement','wheel-martin','escapement'],
      card:{title:'金声满堂',kind:'risk',foes:[5,7],coinRate:3} },
  ],
  aurora: [
    { id:'letter-cloud',name:'云上平信',form:'flat',landmark:'lamp-docks',alternate:'paper-wings',
      hint:'从卸信台向羽邮灯点射，彼端的灯能把乐音递到高处。',cast:['prism-pipit','dusk-ray','ribbon-kite'],
      card:{title:'寄来平安',kind:'recovery',foes:[3,4],healing:2} },
    { id:'falling-calendar',name:'落星历',form:'shaft',landmark:'comet-steps',alternate:'lamp-docks',
      hint:'在错层的星阶之间变向，把一排扑来的翼鸢引入同一条航线。',cast:['ribbon-kite','ribbon-kite','prism-pipit'],
      card:{title:'长夜寄金',kind:'risk',foes:[5,6],coinRate:2,energyRate:2} },
    { id:'pilgrim-pier',name:'候鸟末班船',form:'compact',landmark:'lamp-docks',alternate:'comet-steps',
      hint:'进信标前还能停靠一次，船上有商店和一小罐门能。',cast:['dusk-ray','prism-pipit','dusk-ray'],
      card:{title:'最后一班',kind:'recovery',foes:[3,3],shop:true,chestEnergy:18} },
    { id:'polar-mail',name:'夜航分拣场',form:'wide',landmark:'paper-wings',alternate:'comet-steps',
      hint:'沿高低两道邮路放出音弹。赶上最后一轮的信袋会留下装备。',cast:['ribbon-kite','prism-pipit','dusk-ray'],
      card:{title:'星邮加急',kind:'risk',foes:[5,7],extraGear:true,chestHeal:2} },
  ],
} as const satisfies Record<MigrationRegion, readonly [FlywaySite, FlywaySite, FlywaySite, FlywaySite]>

export const flywayById: ReadonlyMap<string, FlywaySite> = new Map(Object.values(flywaySites).flat().map(site => [site.id,site]))

export const guardianArenas = {
  'apiary-crown': { w:[820,960],h:[510,589],plans:['nest-mouth','reed-spindle'] },
  'glacier-keel': { w:[745,880],h:[599,716],plans:['ice-basin','whale-ribs'] },
  'zero-bell': { w:[563,645],h:[842,982],plans:['counterweights','clock-forks'] },
  'black-hour': { w:[486,558],h:[506,584],plans:['clock-forks','wheel-cloister'] },
  'return-beacon': { w:[862,1006],h:[610,733],plans:['paper-wings','lamp-docks'] },
} as const satisfies Record<string, { w:readonly [number,number];h:readonly [number,number];plans:readonly (keyof typeof flywayLandmarks)[] }>
export const guardianArena = (id:string) => guardianArenas[id as keyof typeof guardianArenas]
