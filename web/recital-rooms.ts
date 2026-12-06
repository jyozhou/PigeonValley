import type { Loadout, Room } from '../src/content.ts'
import { trialRoom } from '../src/trial-room.ts'

const deck=(x:number,y:number,w:number,h:number)=>({x,y,w,h})
const at=(enemy:string,x:number,y:number)=>({enemy,x,y})

export const recitalRooms:readonly Room[]=[
  trialRoom,
  {id:'recital-bell',name:'回翎铃试奏台',kind:'combat',region:'wind',form:'flat',
    hint:'满蓄留下风眼，持续三秒。向反侧拖动，风眼亮金时松手，斩击擦到就能再斩一次。',
    bounds:deck(10,150,490,330),start:{x:172,y:400},
    platforms:[deck(46,310,83,12),deck(390,314,74,12)],
    spawns:[at('score-stand',258,394),at('score-stand',342,375)],rewardIds:[]},

  {id:'recital-eaves',name:'檐下敲回声',kind:'combat',region:'rime',form:'flat',
    hint:'低梁下方有两只谱架，可以从上方接近。',
    bounds:deck(12,160,555,385),start:{x:119,y:415},
    platforms:[deck(24,440,508,15),deck(93,301,226,14),deck(387,336,155,13)],
    spawns:[at('score-stand',204,404),at('score-stand',276,419),at('sentry',481,398)],rewardIds:[]},
  {
    id:'recital-quay',name:'两岸织弦渡',kind:'combat',region:'canopy',form:'wide',
    hint:'两岸苇桥一高一低，中间留有飞行通道。',
    bounds:deck(10,130,550,435),start:{x:98,y:400},
    platforms:[deck(10,424,145,16),deck(357,376,203,18),deck(213,268,85,14),deck(102,516,121,14)],
    spawns:[at('skimmer',272,423),at('wax-bee',427,328),at('skimmer',240,486)],rewardIds:[],
  },
  {
    id:'recital-bow',name:'窑背月窗',kind:'combat',region:'hollow',form:'compact',
    hint:'矮墙挡住第一只守卫，上层有一条绕行通道。',
    bounds:deck(10,150,495,420),start:{x:123,y:466},
    platforms:[deck(10,491,170,16),deck(212,444,27,126),deck(307,492,170,18),deck(248,329,80,14)],
    spawns:[at('sentry',289,464),at('practice',378,454),at('drummer',420,362)],rewardIds:[],
  },
  {
    id:'recital-lantern',name:'铜灯对吹台',kind:'combat',region:'belfry',form:'flat',
    hint:'两位守卫从正面接力吹奏，铜帘可以遮挡来弹。',
    bounds:deck(10,145,555,420),start:{x:121,y:405},
    platforms:[deck(35,430,144,16),deck(225,286,92,14),deck(380,431,148,16)],
    spawns:[at('needle',380,385),at('sentry',459,393)],rewardIds:[],
  },
  {
    id:'recital-return',name:'绕灯返航道',kind:'combat',region:'aurora',form:'wide',
    hint:'两座泊台夹着追兵，灯与灯之间留有空隙。',
    bounds:deck(10,127,570,452),start:{x:109,y:428},
    platforms:[deck(39,452,131,14),deck(393,371,130,16),deck(214,507,110,17),deck(262,249,71,12)],
    spawns:[at('skimmer',265,385),at('sail-ray',353,410),at('practice',457,326)],rewardIds:[],
  },
  {
    id:'recital-pickets',name:'对岸风铃埠',kind:'combat',region:'rime',form:'flat',
    hint:'左右两岸齐平，适合练习贴岸起飞和中途变向。',
    bounds:deck(15,168,585,400),start:{x:142,y:400},
    platforms:[deck(18,416,186,14),deck(393,416,188,14),deck(239,278,92,12),deck(250,494,90,14)],
    spawns:[at('needle',409,394),at('sentry',519,391)],rewardIds:[],
  },
  {
    id:'recital-rafters',name:'雁字排练厅',kind:'combat',region:'wind',form:'wide',
    hint:'两个风铃靶隔着空场，留意回落的路线。',
    bounds:deck(15,132,568,446),start:{x:266,y:393},
    platforms:[deck(52,454,114,13),deck(421,456,114,13),deck(220,507,98,12),deck(242,235,64,11)],
    spawns:[at('practice',92,298),at('practice',499,296),at('sentry',477,414)],rewardIds:[],
  },
  {
    id:'recital-script',name:'誊谱人的窗台',kind:'combat',region:'wind',form:'flat',
    hint:'近处是厚谱架，后方哨兵会向窗台射击。',
    bounds:deck(16,174,581,386),start:{x:127,y:414},
    platforms:[deck(27,431,164,13),deck(387,431,179,14),deck(221,322,74,12),deck(237,501,96,13)],
    spawns:[at('score-stand',286,395),at('sentry',390,392),at('score-stand',492,385)],rewardIds:[],
  },
  {
    id:'recital-sluice',name:'水钟的两道闸',kind:'combat',region:'rime',form:'flat',
    hint:'低闸能挡住迎面来的音弹，穿过闸口时注意水面上的空隙。',
    bounds:deck(18,159,564,404),start:{x:129,y:412},
    platforms:[deck(18,432,164,13),deck(229,433,21,91),deck(364,443,21,91),deck(421,429,146,14)],
    spawns:[at('needle',376,378),at('drummer',488,388),at('practice',482,279)],rewardIds:[],
  },
]
export const recitalById=(id:string)=>recitalRooms.find(r=>r.id===id)

export interface Recital { name:string;room:string;seed:number;loadout:Loadout;verse?:number }
export const writtenParts:readonly Recital[]= []
