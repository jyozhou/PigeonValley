import type {Accessory,ChargeAttack,TapAttack} from './content.ts'
import {charm,instrument,note} from './gear-definitions.ts'

export const ensembleTaps:readonly TapAttack[]=[
  {...instrument('lintel-bell','门楣悬铎','chime','#e6c27c','轻敲时把铜铃挂在准线前端。被敌弹碰响，它会朝布铃时的方向吐一束穿透长音。每次重挂都会收回旧铃。'),
    shot:note(472,2,51),bell:{voice:'beam',reach:91,duration:182,power:1.6},cooldown:22,ammoCost:1},
  {...instrument('bottle-reed','瓶邮短笛','reed','#9bdbcd','吹出窄音，在远处留下玻璃瓶铃。瓶铃拦到敌弹，就向你当时的位置回信。飞到另一侧，让回信穿过敌群。'),
    shot:note(520,2,50),bell:{voice:'crossing',reach:138,duration:220,power:1.5},cooldown:24,ammoCost:1},
  {...instrument('mortar-gong','炭钵小锣','drum','#eaa27d','沿弧线抛出铜珠，锣旁二十八步处悬起小火钵。拦到来弹会在近处炸开六声，贴近敌群效果最好。'),
    shot:note(347,3,57,{gravity:275}),bell:{voice:'peal',reach:28,duration:125,power:.83},cooldown:25,ammoCost:2},
  {...instrument('paper-glider','纸翼簧琴','zither','#d9c69e','纸翼慢慢滑翔很久，可以先把三片音翼分开放出去，再用指挥类蓄奏让它们一齐转弯。'),
    shot:note(240,2,145,{count:3,spread:33,pierce:1}),cooldown:29,ammoCost:2},
]
export const ensembleCharges:readonly ChargeAttack[]=[
  {...instrument('tilt-baton','斜风指挥笛','reed','#abc8e1','手动瞄准并蓄奏，附近最多五枚在飞点射音会一起转向准线。无须把自己挪到音弹原来的射线上。'),
    shot:note(490,3,55),conduct:{way:'forward',range:246,count:5},cooldown:27},
  {...instrument('home-viol','唤归提琴','harp','#e5abc3','手动松弦时，远处最多六枚点射音会同时朝你所在之处折回。把敌人留在琴声与你之间。'),
    shot:note(450,4,51,{pierce:1}),conduct:{way:'home',range:300,count:6},cooldown:32},
  {...instrument('outpost-chime','雪站驿镲','chime','#acdeeb','蓄奏敲出两道岔音，同时在远端垂下一只驿铃。驿铃拦下一枚敌弹，就沿布铃方向鸣出重音。'),
    shot:note(465,3,53,{count:2,spread:28}),bell:{voice:'beam',reach:178,duration:252,power:2},cooldown:32},
  {...instrument('cattail-shaker','蒲穗雨筒','drum','#bed38d','松手让种子沿弧线落下，近处悬挂的穗铃会在挡下一发敌弹时回奏六个方向。适合在敌群上方布置。'),
    shot:note(345,3,68,{gravity:405,phrase:{after:18,kind:'fork'}}),bell:{voice:'peal',reach:64,duration:204,power:1.05},cooldown:34},
]
export const ensembleCharms:readonly Accessory[]=[
  charm('last-arrow-clasp','末羽铃扣','#e5d591','一击用尽箭匣时，前方会留下一只替你挡一弹的瓶铃。站位会决定它的回声经过哪里。',{refrain:'empty-bell',ammo:-1,modifiers:{range:.08}}),
  charm('maestro-ribbon','领奏腕带','#e1b4bf','手动蓄射可让附近两枚点射音转向准线。天然能指挥音弹的乐器沿用自己的指法。',{refrain:'conduct-notes'}),
  charm('answer-counter','应答算珠','#a4d2c3','悬铃拦到敌弹立即补两弹，回吹乐器挡下一轮也补两弹。自然补弹稍快。',{refrain:'caught-ammo',reloadScale:.94}),
  charm('pilgrims-case','候旅琴盒','#c7b8dc','弹匣多两枚，点射附毒。改用蓄射击破仍带毒的目标，余音会波及邻敌。',{ammo:2,reloadScale:1.12,duet:{coat:'tap',element:'poison',response:'rupture'}}),
]
export const ensembleIds=new Set([...ensembleTaps,...ensembleCharges,...ensembleCharms].map(g=>g.id))
export const localEnsembles:Record<string,readonly string[]>={
  wind:['lintel-bell','paper-glider','last-arrow-clasp'],hollow:['mortar-gong','answer-counter'],tidal:['bottle-reed','home-viol'],
  canopy:['cattail-shaker','pilgrims-case'],rime:['outpost-chime','bottle-reed','last-arrow-clasp'],
  belfry:['tilt-baton','maestro-ribbon','answer-counter'],aurora:['home-viol','paper-glider','pilgrims-case'],
}
