import type {Accessory,ChargeAttack,GearSlot,TapAttack} from './content.ts'
import {charm,instrument,note} from './gear-definitions.ts'
import type {Point} from './math.ts'

export function wallReplyAngles(voice:'rim'|'icicle',normal:Point){
  if(voice==='icicle')return normal.y>0?[Math.PI/2-.36,Math.PI/2,Math.PI/2+.36]:[]
  const axis=Math.atan2(normal.y,normal.x)
  return [axis-1.50,axis+1.50]
}

export const relicCharges:readonly ChargeAttack[]=[
  {...instrument('cliff-gong','背山铜磬','chime','#edc278','把磬音送进石面，两股余响便沿石面两侧分开。试着敲敌人脚边的平台。'),
    chestOnly:true,shot:note(493,4,71,{wallAnswer:'rim'}),cooldown:32},
  {...instrument('eave-pipes','冰檐排箫','reed','#aad9e8','吹中梁底或拱顶，会落下三束冰音。侧壁与地面只收走原音。正面吹中敌人也会结霜。'),
    chestOnly:true,infusion:'ice',shot:note(520,4,71,{wallAnswer:'icicle'}),cooldown:33},
]
export const relicTaps:readonly TapAttack[]=[
  {...instrument('escapement-organ','擒纵口琴','reed','#dfa976','先等长拍，再接短拍。合拍的第三声会在近邻间转递两次，绕着一群鸟吹奏最合适。'),
    chestOnly:true,shot:note(461,2,60),cooldown:14,ammoCost:1,
    rhythm:{gaps:[43,22],leeway:7,reply:{passes:2,speed:583,life:81},gain:1.65}},
]
export const relicCharms:readonly Accessory[]=[
  charm('bellows-cuff','余火袖扣','#eba57d','蓄奏后的一秒半内，第一次实际发出的点射免耗音弹。即使箭匣已空也可以出手。',
    {chestOnly:true,refrain:'ember-breath'}),
  charm('wax-spurs','蜜蜡翅扣','#e5c471','从上方踩中敌人，两片蜡翅音会从落脚处分别向两侧飞出，各可多穿过一只敌人。',
    {chestOnly:true,refrain:'wax-step'}),
]
const gifts={bell:{slot:'charge',id:'cliff-gong'},heart:{slot:'accessory',id:'bellows-cuff'},
  'apiary-crown':{slot:'accessory',id:'wax-spurs'},'glacier-keel':{slot:'charge',id:'eave-pipes'},
  'zero-bell':{slot:'tap',id:'escapement-organ'}} as const satisfies Record<string,{slot:GearSlot;id:string}>
export const guardianGifts:Readonly<Partial<Record<string,{slot:GearSlot;id:string}>>> = gifts
export const relicSource=new Map(Object.entries(gifts).map(([room,gift])=>[gift.id as string,room]))
