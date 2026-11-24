import type {Accessory,ChargeAttack,TapAttack} from './content.ts'
import {charm,instrument,note} from './gear-definitions.ts'

export const tempoTaps:readonly TapAttack[]=[
  {...instrument('rain-clappers','檐雨响板','drum','#e2b394','约半秒一敲，连续踩中两拍，第三下会在正前方敲出四记短促连音。'),
    shot:note(475,2,42),cooldown:15,ammoCost:1,
    rhythm:{gaps:[30,30],leeway:8,reply:{count:4,gap:3,pierce:1},gain:.9}},
  {...instrument('rest-ocarina','歇拍陶埙','horn','#cbc8a2','约八成秒再吹，第二口气化成能贯穿队列的长音。中途可以安心换位置。'),
    shot:note(380,3,47),cooldown:24,ammoCost:1,
    rhythm:{gaps:[48],leeway:10,reply:{pierce:4,life:87},gain:1.7}},
  {...instrument('heel-bells','双步脚铃','chime','#f0cb83','先短后长，约三分之一秒接一拍，再等三分之二秒。第三拍会让身边和身后的敌人一起听见。'),
    shot:note(465,2,48),cooldown:13,ammoCost:1,
    rhythm:{gaps:[21,40],leeway:7,reply:{count:8,spread:360,life:31},gain:1.05}},
  {...instrument('brass-offbeat','切分簧匣','reed','#cbb1dc','约半秒接吹一次，两股簧音便会弯向两侧再撞墙折返。借窄廊的墙追打躲开的敌人。'),
    shot:note(530,2,51),cooldown:17,ammoCost:1,
    rhythm:{gaps:[31],leeway:6,reply:{count:2,spread:19,curve:1.3,mirrorCurve:true,ricochet:true,life:71},gain:1.15}},
]
export const tempoCharges:readonly ChargeAttack[]=[
  {...instrument('conch-duple','叠潮双螺','horn','#93d4cb','松开蓄射后隔一秒半再吹。赶上潮拍时会射出三列交错音浪，可沿敌群并排的方向铺开。'),
    shot:note(465,4,55),cooldown:30,rhythm:{gaps:[90],leeway:15,reply:{count:3,spread:32,gap:5,pierce:2},gain:1}},
  {...instrument('falling-pears','落梨串铃','chime','#e8bb8b','蓄射抛出梨铃。约两秒后再松手，赶上落拍的梨铃会在空中裂开，碎音继续下落。'),
    shot:note(360,4,75,{gravity:305}),cooldown:28,
    rhythm:{gaps:[115],leeway:18,reply:{phrase:{after:19,kind:'bloom'}},gain:1.17}},
]
export const tempoCharms:readonly Accessory[]=[
  charm('nodding-finch','点头雀夹','#d1d89d','点射约半秒一次，连合两拍回两弹。带有独立节奏的点射乐器，按它本身的乐句回复。',{refrain:'beat-ammo',reloadScale:1.12}),
  charm('coda-pick','余拍拨片','#eab9bb','按点射节奏完成一句，下一次蓄射将多贯穿两名敌人。普通乐器约半秒一拍，连续两拍成句。',{refrain:'beat-pierce'}),
]
export const tempoIds=new Set([...tempoTaps,...tempoCharges,...tempoCharms].map(g=>g.id))
export const localTempoGear:Record<string,readonly string[]>={
  wind:['rain-clappers','nodding-finch'],hollow:['brass-offbeat','coda-pick'],tidal:['conch-duple','rest-ocarina'],
  canopy:['falling-pears','heel-bells','nodding-finch'],rime:['rest-ocarina','conch-duple'],belfry:['brass-offbeat','heel-bells'],
  aurora:['coda-pick','falling-pears','rain-clappers'],
}
