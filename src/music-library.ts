// The pack name is also the on-demand WeChat directory. Each recording can be auditioned independently.
export const recordings = {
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

export type RecordingId = keyof typeof recordings
export const recordingIds = Object.keys(recordings) as RecordingId[]
export const recordingPacks = [...new Set(recordingIds.map(id=>recordings[id].pack))]
export function isRecording(id: string): id is RecordingId { return Object.prototype.hasOwnProperty.call(recordings,id) }
export const recordingPath = (id: RecordingId) => `music/${recordings[id].pack}/${id}.mp3`
