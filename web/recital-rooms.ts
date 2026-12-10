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

  {id:'recital-eaves',name:'檐下敲回声',kind:'combat',region:'wind',form:'flat',
    hint:'低梁下方有两只谱架，可以从上方接近。',
    bounds:deck(12,160,555,385),start:{x:119,y:415},
    platforms:[deck(24,440,508,15),deck(93,301,226,14),deck(387,336,155,13)],
    spawns:[at('score-stand',204,404),at('score-stand',276,419),at('sentry',481,398)],rewardIds:[]},
  {
    id:'recital-bow',name:'窑背月窗',kind:'combat',region:'hollow',form:'compact',
    hint:'矮墙挡住第一只守卫，上层有一条绕行通道。',
    bounds:deck(10,150,495,420),start:{x:123,y:466},
    platforms:[deck(10,491,170,16),deck(212,444,27,126),deck(307,492,170,18),deck(248,329,80,14)],
    spawns:[at('sentry',289,464),at('practice',378,454),at('drummer',420,362)],rewardIds:[],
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
]
export const recitalById=(id:string)=>recitalRooms.find(r=>r.id===id)

export interface Recital { name:string;room:string;seed:number;loadout:Loadout;verse?:number }
export const writtenParts:readonly Recital[]= []
