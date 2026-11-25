import type {Accessory,ChargeAttack,TapAttack} from './content.ts'
import {charm,instrument,note} from './gear-definitions.ts'
import type {MarkSpec,PoolSpec} from './score-margins.ts'

const mark=(voice:MarkSpec['voice'],duration:number,gain:number):MarkSpec=>({kind:'mark',voice,duration,gain})
const pool=(voice:PoolSpec['voice'],radius:number,duration:number):PoolSpec=>({kind:'pool',voice,radius,duration})

export const marginTaps:readonly TapAttack[]=[
  {...instrument('ink-pipa','墨尾琵琶','harp','#dfb5a5','墨点黏在第一只中音的鸟身上。下一次蓄奏会敲响谱签，从鸟的位置沿你的新准线射出一枚穿透音。'),
    shot:note(510,2,54),impression:mark('lead',205,1.45),cooldown:16,ammoCost:1},
  {...instrument('visitor-conch','访客螺号','horn','#ecbd93','吹一枚沉甸甸的螺音。它标记敌人，下次蓄奏时谱签向你回飞。把第二只鸟引到你和谱签之间。'),
    shot:note(342,3,69,{gravity:116}),impression:mark('home',246,1.55),cooldown:24,ammoCost:2},
  {...instrument('carbon-duo','复写双簧','reed','#a3d2dc','先后吹两声，首音写签。下一次蓄奏从签处向两侧各射一声，与你和谱签之间的连线垂直。'),
    shot:note(478,2,51,{count:2,gap:6}),impression:mark('cross',193,1.2),cooldown:24,ammoCost:2},
  {...instrument('snowglass-thumb','雪盏拇指琴','zither','#b7d9eb','第一粒玻璃音碰到实墙或敌人，便留下一片慢板。只在慢板里的敌弹会放慢，出圈恢复。可以先拨墙角，再躲入盏影。'),
    shot:note(540,2,48),impression:pool('largo',57,111),cooldown:20,ammoCost:1},
  {...instrument('relay-fife','接力苗笛','reed','#d6de92','头音撞上目标或墙面，留下一处急板。后两音和后来经过的己方直飞音弹在里面加速，能赶上移动的敌人。'),
    shot:note(318,2,70,{count:3,gap:10}),impression:pool('presto',73,166),cooldown:29,ammoCost:2},
  {...instrument('glaze-udu','陶釉水鼓','drum','#e2a483','水珠沿高弧下落，落点留一片小水声。经过的敌弹减速，友弹加速。投在台阶边，可以让上升和下落两条路都受益。'),
    shot:note(328,3,72,{gravity:475,splash:{radius:37,scale:.42}}),impression:pool('exchange',53,137),cooldown:27,ammoCost:2},
]
export const marginCharges:readonly ChargeAttack[]=[
  {...instrument('feather-sampler','采羽手碟','drum','#d8b98e','第一枚击中敌人的主音留下群鸟谱签。下次点射，谱签会再次敲响，并替你接传给附近最多两只看得见的鸟。'),
    shot:note(456,3,65),impression:mark('flock',230,1.25),cooldown:29},
  {...instrument('reverse-string','倒页月琴','harp','#edb4c3','蓄奏单音给敌人记下入射方向。换点射时从签处放出两声，一声沿新准线，另一声倒着沿旧路折返。'),
    shot:note(555,4,64,{pierce:1}),impression:mark('mirror',205,1.15),cooldown:31},
  {...instrument('bookend-cymbals','书脊对钹','chime','#dfcaa9','三枚扇音一齐出手，领头的左翼能写签。点射便从签处横向展开两声。飞到敌群上方或下方，再把这条横线拉过去。'),
    shot:note(440,3,53,{count:3,spread:25}),impression:mark('cross',255,1.38),cooldown:33},
  {...instrument('marsh-khene','苇岸笙','reed','#a7d1a7','缓慢的低音会在撞击处撑开宽慢板。吹向脚边的墙，能争取从较密弹隙穿行的时间。'),
    shot:note(310,4,80,{pierce:1}),impression:pool('largo',93,174),cooldown:36},
  {...instrument('tunnel-pipe','风洞律哨','horn','#f0cb87','锐音可以反墙一次。第一次撞墙或中敌便留下长时间的加速区，反弹的锐音也会通过这条风道。'),
    shot:note(515,3,80,{ricochet:true}),impression:pool('presto',87,227),cooldown:31},
  {...instrument('moonwash-glass','月洗杯琴','chime','#c4b9e2','高低交错的三粒杯音依次落下。第一粒撞上东西后在落点留一片宽阔的双速区，敌声变慢，己声变快。'),
    shot:note(399,3,71,{count:3,spread:16,gap:8,gravity:202}),impression:pool('exchange',83,165),cooldown:35},
]
export const marginCharms:readonly Accessory[]=[
  charm('dotted-quill','带点的羽笔','#e5c89d','普通点射的领音命中后会写下谱签，等你蓄奏沿准线应答。已经会写签或展开声场的乐器使用自身效果。',{refrain:'ink-tap'}),
  charm('rest-stone','休止石','#c3d8d5','普通蓄射的领音撞上墙或敌人可留一小片慢板。已经会写签或展开声场的乐器使用自身效果。',{refrain:'pool-charge'}),
  charm('paper-token','夹页纸票','#f1cbae','每次用另一槽敲响谱签补两枚音弹。签着的鸟即使已经飞散，余声仍可领回。',{refrain:'sign-refill'}),
  charm('pocket-sandglass','口袋沙漏','#d9c294','你布下的声场多保留六成时间。普通箭匣也可多装一枚。',{refrain:'pool-length',ammo:1}),
  charm('reed-slippers','苇编软鞋','#c3dca7','站在自己布下的一处声场内，补箭进度每帧多走一步。实体墙会挡住乐声。',{refrain:'pool-reload'}),
  charm('gilded-dot','点金谱钉','#dfc689','在声场范围内敲响一枚谱签，签着的目标会额外受到三点伤害。适合点射、蓄射各持一件写签或布场乐器。',{refrain:'signed-field'}),
]
export const marginIds=new Set([...marginTaps,...marginCharges,...marginCharms].map(g=>g.id))
export const localMargins:Record<string,readonly string[]>={
  wind:['ink-pipa','relay-fife','dotted-quill'],hollow:['glaze-udu','bookend-cymbals','gilded-dot'],
  tidal:['visitor-conch','moonwash-glass','rest-stone'],canopy:['marsh-khene','feather-sampler','reed-slippers'],
  rime:['snowglass-thumb','visitor-conch','pocket-sandglass'],belfry:['carbon-duo','tunnel-pipe','paper-token'],
  aurora:['reverse-string','feather-sampler','gilded-dot'],
}
