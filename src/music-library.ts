const firstVolume = {
  'rookery-dawn': { title:'风沿上的第一班船', pack:'wind', style:'六八拍 · 木笛与尼龙弦' },
  'kite-letter': { title:'纸鸢寄来的三步舞', pack:'wind', style:'圆舞曲 · 曼陀铃与手风琴' },
  'bronze-wing': { title:'钟口飞出一群鸟', pack:'wind', style:'五拍追逐 · 铜锣与低弦' },
  'copper-shift': { title:'换班的铜羽', pack:'kiln', style:'七拍炉歌 · 毡槌与拨弦贝斯' },
  'ember-vigil': { title:'灰里守着一盏灯', pack:'kiln', style:'三拍夜曲 · 风箱琴与柔音号' },
  'furnace-dance': { title:'炉心踏火', pack:'kiln', style:'错拍重舞 · 桶鼓与低音簧片' },
  'brackish-glass': { title:'咸水玻璃', pack:'tide', style:'缓慢船歌 · 玻璃琴与长笛' },
  'other-shore': { title:'对岸比我晚一声', pack:'tide', style:'潮汐卡农 · 水钟与双笛' },
  'honey-raft': { title:'一叶蜂蜜舟', pack:'canopy', style:'切分小品 · 尼龙吉他与木片' },
  'wren-jig': { title:'织巢鸟的六步结', pack:'canopy', style:'吉格舞 · 竖笛与指拨短琴' },
  'queen-in-gold': { title:'六角王冠', pack:'canopy', style:'蜂翼急舞 · 短弓与手鼓' },
  'blue-soundings': { title:'冰下测深', pack:'rime', style:'留白夜曲 · 毡音钢琴与玻璃泛音' },
  'floe-tango': { title:'两块浮冰的探戈', pack:'rime', style:'探戈 · 手风琴与拨奏弦' },
  'keel-fracture': { title:'白鹤叩裂的海', pack:'rime', style:'五拍冰震 · 低鼓与冰铃' },
  'brass-post': { title:'铜雀投递局', pack:'belfry', style:'摇摆步 · 单簧管与行走低音' },
  'escapement': { title:'擒纵轮小赋格', pack:'belfry', style:'钟表室内乐 · 羽管键琴与拨奏' },
  'clock-noon': { title:'没有指针的正午', pack:'belfry', style:'七拍追奏 · 铜管与钟摆' },
  'lost-hour': { title:'被漏掉的一刻', pack:'belfry', style:'影子华尔兹 · 八音盒与暗弦' },
  'white-harbor': { title:'白夜港的慢电波', pack:'aurora', style:'合成器慢行 · 暖音垫与电贝斯' },
  'polar-thread': { title:'把星缝在翼尖', pack:'aurora', style:'极光摇篮曲 · 竖琴与无词哼鸣' },
  'return-flock': { title:'万羽循光', pack:'aurora', style:'终章合奏 · 圆号、弓弦与定音鼓' },
  'roost-reprise': { title:'灯灭以前，鸟归以后', pack:'aurora', style:'归巢尾声 · 毡琴与远笛' },
} as const

const chamberVolume = {
  'yard-sparrows': { title:'墙头的三句问候', pack:'wind', style:'庭院小曲 · 陶笛与拇指琴对答' },
  'awning-musette': { title:'屋檐下收起纸伞', pack:'wind', style:'街角三步舞 · 手风琴与羽管短琴' },
  'kiln-boots': { title:'耐火砖上的鞋印', pack:'kiln', style:'十二八拍 · 弓弦、铜号与链击' },
  'last-tea': { title:'熄炉之前的茶', pack:'kiln', style:'炉边慢歌 · 弱音短号与颤音琴' },
  'tide-postcard': { title:'寄过潮线的明信片', pack:'tide', style:'长短句 · 弓擦玻璃与陶笛' },
  'porcelain-rain': { title:'碎瓷落雨', pack:'tide', style:'五拍与七拍 · 拇指琴交错冰铃' },
  'basket-market': { title:'挂篮早集开张了', pack:'canopy', style:'切分集市舞 · 拇指琴、口琴与手拍' },
  'reed-hammock': { title:'在苇叶里睡到午后', pack:'canopy', style:'九八拍摇篮曲 · 哼唱与竖琴' },
  'lamps-under-ice': { title:'渔火在冰下游', pack:'rime', style:'五拍慢板 · 弓擦玻璃与低音单簧管' },
  'sand-runs-up': { title:'沙漏向上游', pack:'rime', style:'七拍倒数 · 击弦短琴与拨奏' },
  'last-tuner': { title:'最后一位调钟师', pack:'belfry', style:'修表匠二重奏 · 羽管短琴与弱音号' },
  'mint-after-dark': { title:'铸币厅闭门以后的舞', pack:'belfry', style:'米隆加 · 手风琴、短号与鞋跟' },
  'letters-for-north': { title:'每封信都向北', pack:'aurora', style:'邮船慢歌 · 口琴与毡音钢琴' },
  'orbit-post': { title:'夜航上弦', pack:'aurora', style:'变拍电子乐 · 柳叶合成音与拇指琴' },
} as const

const secondMovements = {
  'bell-unmoored': { title:'钟摆脱开风绳', pack:'wind', style:'第二乐章 · 山谷铜号与越岭短笛' },
  'slag-sparks': { title:'铁钳咬住了火星', pack:'kiln', style:'第二乐章 · 错拍链击与低音簧管' },
  'undertow-answer': { title:'第二声藏在暗潮里', pack:'tide', style:'第二乐章 · 陶笛和弓擦玻璃轮答' },
  'wax-on-the-wing': { title:'蜡冠长出翅膀', pack:'canopy', style:'第二乐章 · 马林巴急板与颤翅短弓' },
  'glass-falling-in': { title:'整片海向冰下坠落', pack:'rime', style:'第二乐章 · 古提琴断句与冰凌泛音' },
  'thirteen-strikes': { title:'正午敲了十三下', pack:'belfry', style:'第二乐章 · 交错拍羽管键琴与哑号' },
  'yesterday-walks': { title:'昨天沿你的脚印走来', pack:'belfry', style:'第二乐章 · 影子八音盒与低音卡农' },
  'north-of-morning': { title:'天亮以北还有来信', pack:'aurora', style:'第二乐章 · 九八拍羽群号歌与长笛' },
} as const
const marketSongs = {
  'pocket-change':{title:'麻雀的零钱袋',pack:'wind',style:'山风小摊 · 班卓琴与短笛'},
  'coal-button':{title:'一枚煤灰纽扣',pack:'kiln',style:'炉边贸易所 · 滑棒吉他与蓝调口琴'},
  'salt-in-a-cup':{title:'搪瓷杯里半勺盐',pack:'tide',style:'退潮货亭 · 变拍玻璃琴与陶笛'},
  'three-seed-packets':{title:'三袋花种一枝歌',pack:'canopy',style:'苇巢花市 · 钢鼓、拇指琴与籽壳'},
  'mittens-for-two':{title:'渡口有双旧手套',pack:'rime',style:'冰上渡市 · 口琴与大提琴二重唱'},
  'a-brass-halfpenny':{title:'黄铜半便士',pack:'belfry',style:'报时柜台 · 羽管短琴拉格与弱音号'},
  'the-open-envelope':{title:'信封替我留着口',pack:'aurora',style:'末班邮亭 · 慢电波、哼鸣与竖琴'},
} as const
const shrineSongs = {
  'where-the-tit-calls':{title:'山雀等第二声',pack:'wind',style:'山间牧歌 · 短笛、吉他与疏落的竖琴'},
  'the-last-bellows':{title:'谁替晚班拉风箱',pack:'kiln',style:'炉膛挽歌 · 大提琴与远处的口琴'},
  'one-nest-then-two':{title:'大巢先唱，小巢又唱',pack:'canopy',style:'交替六八与九八拍 · 拇指琴和陶笛轮唱'},
  'two-stars-under-ice':{title:'冰下藏着两颗星',pack:'rime',style:'七拍静歌 · 弓擦玻璃与毡音钢琴'},
  'vespers-without-hands':{title:'替晚钟拨一根针',pack:'belfry',style:'五拍与七拍晚祷 · 羽管短琴与弱音号'},
  'postmark-in-daylight':{title:'白昼邮戳',pack:'aurora',style:'慢电台二重唱 · 哼鸣、暖合成器与竖琴'},
} as const
const nestSongs={
  'red-thread-skip':{title:'红线一跳两步半',pack:'wind',style:'雏雀小步舞 · 短笛、班卓与拨奏弦'},
  'the-ferry-waits':{title:'渡船为你慢一拍',pack:'rime',style:'五拍船歌 · 口琴与维奥尔琴'},
  'stamp-with-a-wing':{title:'邮戳上还有一道翼印',pack:'aurora',style:'长短信号 · 拇指琴、颤音琴与低频脉冲'},
} as const
const lastLetters={
  'carry-the-last-letter':{title:'请替我捎上最后一封',pack:'aurora',style:'邮燕终奏 · 木哨、中提琴与曼陀铃错步'},
  'all-the-pipes':{title:'打开所有的音管',pack:'kiln',style:'七拍急板 · 弱音铜号、拨弦键琴与炉链'},
  'fold-the-map':{title:'把地图折回口袋',pack:'wind',style:'五六拍交替 · 毡槌琴与轻口琴'},
  'water-in-the-envelope':{title:'信封里带来的潮水',pack:'tide',style:'六八拍船歌 · 陶笛、大提琴与竖琴'},
  'a-minute-for-home':{title:'留一分钟给归途',pack:'belfry',style:'切分小步 · 班多钮、曼陀铃与拨奏低音'},
  'the-valley-writes-back':{title:'山谷终于回了信',pack:'aurora',style:'双声卡农 · 长笛、古提琴与颤音琴'},
} as const
const flockSongs = {
  'a-whistle-across':{title:'哨声过了河',pack:'wind',style:'对岸接唱 · 双笛六八拍与曼陀铃'},
  'the-next-shift':{title:'把火交给下一班',pack:'kiln',style:'换班踏歌 · 弱音短号与低音单簧管'},
  'two-woven-voices':{title:'一枝摇醒两只巢',pack:'canopy',style:'三三二轮唱 · 马林巴与陶笛'},
  'two-ice-piers':{title:'对岸的冰比我先响',pack:'rime',style:'冰渡短歌 · 弓擦玻璃与大提琴'},
  'two-rows-of-reeds':{title:'两排簧管的对话',pack:'belfry',style:'交错拍双声部 · 羽管键琴与低音单簧管'},
  'the-lamps-answer':{title:'第二座白灯回话',pack:'aurora',style:'邮路双灯 · 合成器与口琴'},
} as const
export const recordings = { ...firstVolume,...chamberVolume,...secondMovements,...marketSongs,...shrineSongs,...nestSongs,...lastLetters,...flockSongs }
export type RecordingId = keyof typeof recordings
export const recordingIds = Object.keys(recordings) as RecordingId[]
export const recordingRegions = [...new Set(recordingIds.map(id=>recordings[id].pack))]
export const regionTitles = {wind:'风谷',kiln:'星窑',tide:'潮镜支路',canopy:'苇海悬圃',rime:'霜玻海峡',belfry:'无针钟城',aurora:'极昼迁台'}
const packs = new Map(recordingIds.map(id => {
  const region = recordings[id].pack
  const south=['wind','kiln','tide','canopy'].includes(region)
  const pack = id in flockSongs?'antiphons':id in lastLetters?'last-letters':id in nestSongs?'fledglings':id in shrineSongs ? (south?'shrines-south':'shrines-north') : id in marketSongs ? (south?'market-south':'market-north') :
    id in secondMovements ? (south ? 'night-south' : 'night-north')
    : region + (id in chamberVolume ? '-chamber' : '')
  return [id,pack]
}))
export const recordingPack = (id: RecordingId) => packs.get(id)!
export const recordingPacks = [...new Set(packs.values())]
export function isRecording(id: string): id is RecordingId { return Object.prototype.hasOwnProperty.call(recordings,id) }
export const recordingPath = (id: RecordingId) => `music/${recordingPack(id)}/${id}.mp3`
