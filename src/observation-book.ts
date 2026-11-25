import {enemyById,roomById} from './content.ts'
import {attackName,birdName} from './field-notes.ts'
import {habitats} from './migration-chapters.ts'
import {MARGIN_LAYOUT} from './room-cards.ts'
import {seededRoom} from './room-world.ts'

function sight(foe:string,room:string,seed:number,depth:number,appearance:string,tactic:string) {
  return {foe,room,seed,depth,appearance,tactic}
}
export type Sighting=ReturnType<typeof sight>
export type FieldPose=0|1|2
export const fieldPoses=['停栖','起势','出招'] as const
const wind=[
  sight('sentry','arch',28,1,'木哨嵌在圆肚上，嘴边张开三道扇线。','绕到哨兵侧面。稍稍拉远，三道音之间就容得下阿翎。'),
  sight('skimmer','scorelines',7,1,'它收起外翼，一路追着羽弦的主人。','在它锁定准线后侧跳。掠过肩头时，回身补一轮点射。'),
  sight('wind-knot','wing-curtain',263,1,'风绳打成的活结。绳头扬起，弧音便要拐弯。','先看清弧线往哪边弯。第二回是扇音，留一道侧飞的空隙。'),
  sight('sail-ray','perch',81,2,'背上立着一根小桅杆，翻帆时会换射法。','它会连着吹三声。留在掩体一侧，等尾音飞过再追它。'),
  sight('spool-shrike','wing-mill',41,2,'伯劳把纸鸢放出去，停在半空等收线。','趁纸鸢停住时打掉它。若铃坠开始回收，就横穿红线。'),
  sight('keeper','bell',31,3,'回音钟守张开铜羽，钟口的光绕成一圈。','双圈来时在掩体后蓄到一级。听见回音，等声浪退去，钟守会僵住片刻。'),
]
const kiln=[
  sight('drummer','lanterns',28,6,'鼓皮先亮，八点鼓音再从边缘滚出来。','在环外找相邻两声之间的缝，横飞穿过。'),
  sight('needle','water-trough',113,6,'针羽收紧时，三声快音排成很窄的一束。','针尖锁定后横移一小步，让三声都擦着同一侧过去。'),
  sight('lantern','lanterns',73,6,'巡灯沿旧吊架往返，灯罩张开才向外吹音。','先看它移动的来路，借平台避开正面，再追上去射。'),
  sight('weaver','loom',263,5,'翼尖牵着两段亮线，扇音过后换一圈环音。','等扇面散开再靠近。它收翼时留好退路，下一圈会从身边展开。'),
  sight('cinder-moth','ember-bridge',31,5,'炭翅蛾翅上有两枚余火，展翅时弧音向内卷。','弧音后会换斜十字。留意下一轮预警，给落点留出侧路。'),
  sight('ember-redstart','cool-flue',81,5,'红尾一晃，炉架上便多了一串热脚印。','跃过脚印。蓄射直接击中红尾鸲，台上的整串炭火都会熄灭。'),
  sight('chorus','heart',263,7,'炉身兼作管风琴。余火越旺，越多铜管打开。','终乐章两处炉轮发亮时，蓄射一只可给那层泄压。另一层照常喷火。'),
]
const tide=[
  sight('tide-mirror','salt-stairs',3,5,'镜面斜过来时，可以看见音线绕着桥脚弯。','从石跨另一侧靠近。镜面发亮时，短暂离开直线。'),
  sight('porcelain-ray','salt-stairs',19,5,'白瓷翼上藏着青花，翻身时像两把合上的扇。','环音散开后还有追射。穿过圆环时给自己留一次横移。'),
  sight('china-sandpiper','salt-stairs',3,5,'青花矶鹬已经换脚，水面上的旧影还在原地。','击碎水影，让真身露出破绽。也可在水影鸣响前离开。'),
  sight('tide-owl','tide-court',28,6,'听潮鸮记住脚下水印，第一声过去还会再响。','后半场把两印引开。青绿足迹亮起时飞回第一印，听潮鸮便会失拍。'),
]
const canopy=[
  sight('wax-bee','wasp-borough',41,9,'蜡翅蜂会把自己收成一支小箭，向花台俯冲。','引它朝花台俯冲，在直线锁定后侧飞，再追击收翼的空当。'),
  sight('seed-wren','wasp-borough',290,9,'种荚鹪鹩守着枝头。第一声撒种，第二声画弧。','顺着扇音外侧靠近。第二拨带弧度，先看预警再选落脚点。'),
  sight('gall-moth','wasp-borough',73,9,'它绕着叶影上下游，停一拍才放一圈花粉音。','拉开距离，等环上的缝张开。下一次变向从缝里穿过去。'),
  sight('basket-sower','wasp-borough',17,9,'篮里漏下金色花苞，在台上安静一会儿才开。','直接点破花苞。来不及就跃离那层台面，等花浪过去。'),
  sight('comb-queen','apiary-crown',28,11,'蜂后收拢金翅时，整座花房都像屏住了呼吸。','把她的俯冲引向花台，准线锁定后再闪开，趁收招还击。'),
]
const ice=[
  sight('sleet-piper','needle-well',3,13,'霰笛鸟埋在冰影里，第一音短，下一串更密。','等第一音射出后再换方向。下一串霰音还会沿窄角追来。'),
  sight('shard-fly','snowblind-niche',31,14,'薄冰蜉蝣沿冰棱上下飞，弧形翅脉忽明忽暗。','把弧音引向冰架，从另一侧露头。它接下来的一击是直线。'),
  sight('ice-skate','tallow-cove',19,14,'滑冰鳐掠过台面，尾端一拍就敲起冰震。','地面发亮便起跳，停在另一层。等震纹经过再落下。'),
  sight('shear-gull','whale-road',31,13,'剪冰鸥在高处放下一段悬冰，碎片会沿台滑。','趁悬冰还没落下射碎它。若它已砸在台上，就从上方越过。'),
  sight('keel-crane','glacier-keel',350,15,'鹤喙敲在冰脊上，裂声沿着连在一起的台面走。','跳离震纹，把鹤引到悬冰下面。冰砸中它会中断叩击。'),
]
const clocks=[
  sight('escapement','orphan-minute',41,17,'擒纵雀身上的齿轮每放一格，十字音便转一轮。','留在两条射线之间。下一次是瞄准音，等线定下再横移。'),
  sight('wheel-martin','minute-works',81,17,'轮轴燕一路拨响钟摆，摆弧会切过它的巡线路。','先飞出摆弧，留意随后连着来的三声。等末音过去再穿线。'),
  sight('reed-gauge','minute-works',41,17,'簧尺鸟在高低两处量音，尺上的四道刻痕同响。','从十字音的斜向接近。预警锁住时，比它早一步换层。'),
  sight('brass-luthier','brass-vespers',17,18,'铜雀合起胸前簧片，单发音会被它收进发条。','簧片合拢时改用蓄射。震开的发条还能打中附近的敌人。'),
  sight('dial-heron','zero-bell',17,19,'老鹭从拱顶放下悬摆，摆影和钟声一同折回。','飞离弧线，或用蓄射打中摆锤。钟城的梁顶决定悬点。'),
  sight('eclipse-twin','black-hour',3,18,'钟停之后，两道影子仍会回来走一遍旧路。','第二段的残影会踏着虚线飞来。从上方踩住发亮的头顶，真身会短暂停摆。'),
]
const polar=[
  sight('prism-pipit','white-orchard',43,21,'棱光鹨把阿翎的旧位置收进胸前的棱镜。','见到虚影便侧飞。再听它的弧音和十字音，别折回旧位置。'),
  sight('ribbon-kite','homing-berth',263,22,'彩带在身后铺成长尾，收翼时彩带就成了准线。','让俯冲掠过身旁，换到它的侧后方。它还会回身撒扇音。'),
  sight('dusk-ray','falling-calendar',290,21,'暮光鳐在长夜里慢慢翻身，翼缘亮起一圈音点。','穿过环音后再横移一次，避开紧跟的一枚瞄准音。'),
  sight('lantern-swift','pilgrim-pier',81,22,'衔灯雨燕把信投向邮路另一端，自己随信而行。','先飞出发亮的邮路。可利用羽邮灯转送音弹，截住它。'),
  sight('north-albatross','return-beacon',81,23,'信天翁舒开长翼，白灯下的风忽然有了方向。','借羽邮灯转送音弹。终奏时从椋鸟处接信，送到另一盏灯，可以平息侧风。'),
]
export const birdPages=[
  {region:'wind',title:'风谷',color:'#bbd9b1',birds:wind},
  {region:'hollow',title:'星窑',color:'#ebb891',birds:kiln},
  {region:'tidal',title:'潮镜支路',color:'#a1ddd6',birds:tide},
  {region:'canopy',...habitats.canopy,birds:canopy},
  {region:'rime',...habitats.rime,birds:ice},
  {region:'belfry',...habitats.belfry,birds:clocks},
  {region:'aurora',...habitats.aurora,birds:polar},
] as const

export function observationRoom(entry:Sighting){
  return seededRoom(roomById(entry.room)!,entry.seed,entry.depth,MARGIN_LAYOUT)
}
export class ObservationBook {
  area=0
  index=0
  pose:FieldPose=0
  readonly pages
  constructor(knownBossRooms:readonly string[]){
    this.pages=birdPages.map(p=>({...p,birds:p.birds.filter(b=>enemyById(b.foe)?.behavior!=='boss' || knownBossRooms.includes(b.room))}))
  }
  get page(){return this.pages[this.area]}
  get bird(){return this.page.birds[this.index]}
  tile(i:number){
    const count=this.page.birds.length,span=Math.min(52,302/count)
    return {x:(360-span*count)/2+i*span+1,y:110,w:span-2,h:46}
  }
  get name(){return birdName(this.bird.foe)}
  get caption(){
    const foe=enemyById(this.bird.foe)!
    const habits={turret:'定点',patrol:'巡飞',weave:'回旋',skimmer:'追飞',boss:'首领',dummy:'栖息'}
    return habits[foe.behavior]+' · 生命 '+foe.hp
  }
  get phrases(){
    const foe=enemyById(this.bird.foe)!
    const kinds=new Set(foe.phases.flatMap(p=>p.attacks.map(a=>attackName(a.kind))))
    return [...kinds].join('、')
  }
  turn(direction:number){
    this.area=(this.area+direction+this.pages.length)%this.pages.length
    this.select(0)
  }
  select(index:number){this.index=index;this.pose=0}
}
