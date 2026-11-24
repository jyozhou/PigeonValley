import type { Accessory, ChargeAttack, TapAttack } from './content.ts'
import { charm, instrument, note } from './gear-definitions.ts'

export const wayfarerTaps: readonly TapAttack[] = [
  { ...instrument('tailor-spool','雀裁线轴','zither','#c7da9e','针音碰壁、碰敌或飞完短程便落钉。移到另一侧再钉一次，近处两钉间的丝弦会伤到经过的敌人。'),
    shot:note(405,3,58,{tie:{after:22,span:205,duration:208}}),cooldown:21,ammoCost:1 },
  { ...instrument('awning-fife','伞骨竖笛','reed','#ddc28b','弯落的针音能越过矮障，在两段屋檐间拴起长弦。每根弦能拦住整队追兵。'),
    shot:note(355,4,84,{gravity:435,tie:{after:44,span:285,duration:245}}),cooldown:31,ammoCost:2 },
  { ...instrument('feather-rebec','袖中胡琴','harp','#e9b5ad','点拨会往前送一枚滑音，并让刚走过的一小段航路发出反向回声。先掠过敌人再回手。'),
    shot:note(435,2,47),retrace:{samples:13,scale:1.25},cooldown:20,ammoCost:1 },
  { ...instrument('dunlin-rattle','滨鹬足铃','chime','#8fd3d8','轻音在两敌间接传，脚下还会收回最近几步的微弱回声。贴着队伍的侧翼飞过。'),
    shot:note(395,2,59,{passes:1}),retrace:{samples:8,scale:.65},cooldown:24,ammoCost:2 },
  { ...instrument('lotus-frame','莲蓬手鼓','drum','#ecab92','抛出的莲子在半空裂成六枚继续下落的种子。把开花的位置留在一群敌人正上方。'),
    shot:note(328,2,79,{gravity:330,phrase:{kind:'bloom',after:21}}),cooldown:28,ammoCost:2 },
  { ...instrument('notch-cithern','缺刻小月琴','zither','#a5bbdc','前三拨各一声。第四拨沿同一条线依次飞出三枚穿透音，瞄着窄廊尽头时最容易合奏。'),
    shot:note(585,2,43,{gap:6,pierce:1}),accent:{every:4,count:3,spread:0,damageScale:1.35},cooldown:18,ammoCost:1 },
]

export const wayfarerCharges: readonly ChargeAttack[] = [
  { ...instrument('yester-lyre','失刻袖琴','harp','#dbc0f5','黑刻双影的琴。松弦时一声朝前，另一声以两倍力度倒奏最近一整段航路。先引敌追过拐角，再收回自己的影子。'),
    chestOnly:true,shot:note(465,4,60,{pierce:1}),retrace:{samples:32,scale:2},cooldown:26 },
  { ...instrument('swallow-bellows','回吹口风琴','reed','#b2e2ce','蓄奏推走正面的来弹，最多把三枚折作自己的回音，沿准心方向送还。要让来弹进入风口才有效。'),
    shot:note(420,3,45),hush:{radius:108,angle:102,count:3,reflect:true},cooldown:32 },
  { ...instrument('glass-murex','旋口骨螺','horn','#e9cbbf','窄音束可远取两枚贴着准线的敌弹，转为穿过风口的回声。适合在长廊迎着弹流吹奏。'),
    shot:note(620,4,48,{pierce:1}),hush:{radius:182,angle:38,count:2,reflect:true},cooldown:33 },
  { ...instrument('canopy-tambour','巢盖手鼓','drum','#efca82','敲出一圈弱鼓音，并将身边最多两枚敌弹沿准心弹回。鼓皮只够护住贴身一圈。'),
    shot:note(295,2,26,{count:6,spread:360}),hush:{radius:61,angle:360,count:2,reflect:true},cooldown:44 },
  { ...instrument('quill-loom','梭羽吹管','reed','#a5d5b0','高蓄力会沿同一条线隔拍送出更多梭针；吹奏后继续移动，针会从新的位置飞出，可在空中织弦。'),
    shot:note(470,4,57,{gap:12,tie:{after:26,span:246,duration:205}}),notesPerTier:1,cooldown:33 },
  { ...instrument('harbor-bow','船坞月弓','harp','#a2cce9','蓝音会穿敌折返，同时有一道弓影沿刚才的短航迹回行。绕到敌人另一侧，使两段回程交会。'),
    shot:note(350,3,80,{pierce:1,phrase:{kind:'return',after:25}}),retrace:{samples:18,scale:1.15},cooldown:34 },
  { ...instrument('copper-gondola','铜羽舷琴','zither','#e3a979','左右两束弯弦在飞行中向外展开，遇墙各折一次。站在两排炉架之间可以打到侧后方。'),
    shot:note(460,3,72,{count:2,spread:16,curve:.98,mirrorCurve:true,ricochet:true}),cooldown:30 },
]

export const wayfarerCharms: readonly Accessory[] = [
  charm('listening-loupe','听诊银镜','#bed3c9','在敌人蓄势预警时命中额外增伤 2。自然补弹慢一成，适合只抢出手前的空隙。',{refrain:'warning-note',reloadScale:1.1}),
  charm('mile-feather','里程尾羽','#e1c58f','离出音处至少 145 像素时，命中伤害增加 2。配上射程充足的细音可以守住长廊。',{refrain:'long-carry',modifiers:{range:.14}}),
  charm('swifts-whisker','雨燕触须','#b0cbe2','从敌弹边缘擦过时回一弹。每枚敌弹只算一次，两次回弹至少相隔约一秒。弹匣少一格。',{refrain:'brush-note',ammo:-1}),
  charm('needle-apron','织弦围裙','#d7c1a9','自然补弹略快。自己架好的每根丝弦第一次绊到敌人时，还会回两枚音弹。',{refrain:'line-reload',reloadScale:.92}),
  charm('hatchway-lock','舱门闩','#c4bbc7','弹量提高三格，满匣出手必定暴击，补弹则慢四分之一。留下最后一房的满匣准备开场。',{ammo:3,critical:'full-ammo',reloadScale:1.25}),
  charm('molt-tassel','换羽流苏','#eed2a4','落地跃起后下一次演奏必定暴击。蓄力加快一成，受击后的保护缩短。',{critical:'jump',protectionScale:.83,modifiers:{haste:.10}}),
  charm('estuary-pin','河口温度针','#97d5d8','蓄射必定附冰。点射击破仍带冰的敌人会震伤邻敌，适合先冻住前排再清掉它。',{duet:{coat:'charge',element:'ice',response:'rupture'}}),
  charm('smoke-paper','烟色复写纸','#c5adcd','点射必定附火，蓄射对燃烧目标额外增伤。先用轻音标出目标，再挑出要收掉的那一只。',{duet:{coat:'tap',element:'fire',response:'bonus'}}),
]
export const wayfarerIds = new Set([...wayfarerTaps,...wayfarerCharges,...wayfarerCharms].map(item=>item.id))
export const localWayfarerGear: Readonly<Record<string,readonly string[]>> = {
  wind:['feather-rebec','molt-tassel','swifts-whisker'],hollow:['copper-gondola','notch-cithern','smoke-paper'],
  tidal:['harbor-bow','glass-murex','estuary-pin'],canopy:['tailor-spool','quill-loom','canopy-tambour','needle-apron','lotus-frame'],
  rime:['awning-fife','dunlin-rattle','estuary-pin'],belfry:['notch-cithern','listening-loupe','hatchway-lock'],
  aurora:['swallow-bellows','mile-feather','hatchway-lock','swifts-whisker'],
}
