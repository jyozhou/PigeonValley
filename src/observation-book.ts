import {enemyById,roomById} from './content.ts'
import {attackName,birdName} from './field-notes.ts'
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
export const birdPages=[
  {region:'wind',title:'风谷',color:'#bbd9b1',birds:wind},
  {region:'hollow',title:'星窑',color:'#ebb891',birds:kiln},
  {region:'tidal',title:'潮镜支路',color:'#a1ddd6',birds:tide},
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
