import type { Loadout, Room } from '../src/content.ts'
import { trialRoom } from '../src/trial-room.ts'

const deck=(x:number,y:number,w:number,h:number)=>({x,y,w,h})
const at=(enemy:string,x:number,y:number)=>({enemy,x,y})

export const recitalRooms:readonly Room[]=[
  trialRoom,
  {id:'recital-eaves',name:'檐下敲回声',kind:'combat',region:'rime',form:'flat',
    hint:'朝头顶的低梁吹冰檐排箫，让三束冰音落到谱架上。换背山铜磬敲长台，用左右余响追打脚边。',
    bounds:deck(12,160,555,385),start:{x:119,y:415},
    platforms:[deck(24,440,508,15),deck(93,301,226,14),deck(387,336,155,13)],
    spawns:[at('score-stand',204,404),at('score-stand',276,419),at('sentry',481,398)],rewardIds:[]},
  {
    id:'recital-quay',name:'两岸织弦渡',kind:'combat',region:'canopy',form:'wide',
    hint:'两侧苇桥一高一低。把针钉在两岸，飞过中央引追兵碰弦。',
    bounds:deck(10,130,550,435),start:{x:98,y:400},
    platforms:[deck(10,424,145,16),deck(357,376,203,18),deck(213,268,85,14),deck(102,516,121,14)],
    spawns:[at('skimmer',272,423),at('wax-bee',427,328),at('skimmer',240,486)],rewardIds:[],
  },
  {
    id:'recital-bow',name:'窑背月窗',kind:'combat',region:'hollow',form:'compact',
    hint:'矮墙挡着第一只守卫。向上抛音越墙，或从窗底借壁反射；上层通道也能飞过去。',
    bounds:deck(10,150,495,420),start:{x:123,y:466},
    platforms:[deck(10,491,170,16),deck(212,444,27,126),deck(307,492,170,18),deck(248,329,80,14)],
    spawns:[at('sentry',289,464),at('practice',378,454),at('drummer',420,362)],rewardIds:[],
  },
  {
    id:'recital-lantern',name:'铜灯对吹台',kind:'combat',region:'belfry',form:'flat',
    hint:'两位守卫从正面接力吹奏。等亮音靠近再吹回，或穿过铜帘，从背后点射。',
    bounds:deck(10,145,555,420),start:{x:121,y:405},
    platforms:[deck(35,430,144,16),deck(225,286,92,14),deck(380,431,148,16)],
    spawns:[at('needle',380,385),at('sentry',459,393)],rewardIds:[],
  },
  {
    id:'recital-return',name:'绕灯返航道',kind:'combat',region:'aurora',form:'wide',
    hint:'两座泊台夹着追兵。先横穿灯间空隙，再让刚飞过的航迹倒奏。',
    bounds:deck(10,127,570,452),start:{x:109,y:428},
    platforms:[deck(39,452,131,14),deck(393,371,130,16),deck(214,507,110,17),deck(262,249,71,12)],
    spawns:[at('skimmer',265,385),at('sail-ray',353,410),at('practice',457,326)],rewardIds:[],
  },
  {
    id:'recital-pickets',name:'对岸风铃埠',kind:'combat',region:'rime',form:'flat',
    hint:'左右两岸齐平。迎着来音布铃，退到不同的位置，看看铃声会飞向哪里。',
    bounds:deck(15,168,585,400),start:{x:142,y:400},
    platforms:[deck(18,416,186,14),deck(393,416,188,14),deck(239,278,92,12),deck(250,494,90,14)],
    spawns:[at('needle',409,394),at('sentry',519,391)],rewardIds:[],
  },
  {
    id:'recital-rafters',name:'雁字排练厅',kind:'combat',region:'wind',form:'wide',
    hint:'两个风铃靶隔着一片空场。朝一侧送出纸翼，再从另一侧指挥它们折回。',
    bounds:deck(15,132,568,446),start:{x:266,y:393},
    platforms:[deck(52,454,114,13),deck(421,456,114,13),deck(220,507,98,12),deck(242,235,64,11)],
    spawns:[at('practice',92,298),at('practice',499,296),at('sentry',477,414)],rewardIds:[],
  },
  {
    id:'recital-script',name:'誊谱人的窗台',kind:'combat',region:'wind',form:'flat',
    hint:'先给近处的厚谱架写签，再换另一种奏法，让回应穿过后方的哨兵。谱架上垂着的纸张能挨好几击。',
    bounds:deck(16,174,581,386),start:{x:127,y:414},
    platforms:[deck(27,431,164,13),deck(387,431,179,14),deck(221,322,74,12),deck(237,501,96,13)],
    spawns:[at('score-stand',286,395),at('sentry',390,392),at('score-stand',492,385)],rewardIds:[],
  },
  {
    id:'recital-sluice',name:'水钟的两道闸',kind:'combat',region:'rime',form:'flat',
    hint:'低闸能挡住迎面来的音弹。把慢板送到闸边再穿出去，或在闸口铺急板，送自己的连音抢过水面。',
    bounds:deck(18,159,564,404),start:{x:129,y:412},
    platforms:[deck(18,432,164,13),deck(229,433,21,91),deck(364,443,21,91),deck(421,429,146,14)],
    spawns:[at('needle',376,378),at('drummer',488,388),at('practice',482,279)],rewardIds:[],
  },
]
export const recitalById=(id:string)=>recitalRooms.find(r=>r.id===id)

export interface Recital { name:string;room:string;seed:number;loadout:Loadout;verse?:number }
export const writtenParts:readonly Recital[]=[
  {name:'檐下听落冰',room:'recital-eaves',seed:36,loadout:{tap:'escapement-organ',charge:'eave-pipes',accessory:'bellows-cuff'}},
  {name:'往返两岸织弦',room:'recital-quay',seed:350,loadout:{tap:'tailor-spool',charge:'quill-loom',accessory:'needle-apron'}},
  {name:'隔墙落下伏音',room:'recital-bow',seed:350,loadout:{tap:'scree-ocarina',charge:'nest-harp',accessory:'loft-lens'}},
  {name:'迎面把来弹吹还',room:'recital-lantern',seed:350,loadout:{tap:'odd-fife',charge:'swallow-bellows',accessory:'swifts-whisker'}},
  {name:'沿自己的航迹倒奏',room:'recital-return',seed:350,loadout:{tap:'feather-rebec',charge:'yester-lyre',accessory:'molt-tassel'}},
  {name:'借墙把第二声送远',room:'recital-bow',seed:350,loadout:{tap:'mirror-crotharp',charge:'wake-chime',accessory:'silver-thimble'}},
  {name:'吹火再换弦收尾',room:'trial-bells',seed:350,loadout:{tap:'citrine-pipe',charge:'orange-fanfare',accessory:'ember-eye'}},
  {name:'让瓶铃回信穿过敌群',room:'recital-pickets',seed:350,loadout:{tap:'bottle-reed',charge:'outpost-chime',accessory:'answer-counter'}},
  {name:'让纸翼在空中转弯',room:'recital-rafters',seed:350,loadout:{tap:'paper-glider',charge:'tilt-baton',accessory:'pilgrims-case'}},
  {name:'短一步，长一步',room:'recital-return',seed:350,loadout:{tap:'heel-bells',charge:'falling-pears',accessory:'coda-pick'}},
  {name:'在另一只鸟身上续写',room:'recital-script',seed:350,loadout:{tap:'ink-pipa',charge:'feather-sampler',accessory:'paper-token'}},
  {name:'把两岸分成快板慢板',room:'recital-sluice',seed:350,loadout:{tap:'relay-fife',charge:'marsh-khene',accessory:'reed-slippers'}},
]
