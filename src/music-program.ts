import { isRecording, recordings, type RecordingId } from './music-library.ts'
import type { Music } from './platform/audio.ts'

export const musicScenes = {
  wind:'风谷 · 探索', 'wind-boss':'风谷 · 回音钟守',kiln:'星窑 · 探索','kiln-boss':'星窑 · 炉心',
  tide:'潮镜 · 探索','tide-boss':'潮镜 · 听潮鸮',canopy:'苇海 · 探索','canopy-boss':'苇海 · 百房蜂后',
  rime:'霜玻 · 探索','rime-boss':'霜玻 · 龙骨鹤',belfry:'钟城 · 探索','belfry-boss':'钟城 · 报时鹭',
  'belfry-hidden':'钟城 · 黑刻双影',aurora:'极昼 · 探索','aurora-boss':'极昼 · 信天翁',ending:'归巢尾声',
  'wind-second':'回音钟守 · 第二乐章','kiln-second':'炉心 · 第二乐章','tide-second':'听潮鸮 · 第二乐章',
  'canopy-second':'百房蜂后 · 第二乐章','rime-second':'龙骨鹤 · 第二乐章','belfry-second':'报时鹭 · 第二乐章',
  'shadow-second':'黑刻双影 · 第二乐章','aurora-second':'信天翁 · 第二乐章',
  'aurora-last':'信天翁 · 邮燕终奏',
  'wind-market':'风谷 · 山风小摊','kiln-market':'星窑 · 炉边贸易所','tide-market':'潮镜 · 退潮货亭',
  'canopy-market':'苇海 · 苇巢花市','rime-market':'霜玻 · 冰上渡市',
  'belfry-market':'钟城 · 报时柜台','aurora-market':'极昼 · 末班邮亭',
  'wind-study':'风谷 · 山雀的第一声','kiln-study':'星窑 · 拉风箱的人','canopy-study':'苇海 · 摇篮轮唱',
  'rime-study':'霜玻 · 冰下双星','belfry-study':'钟城 · 失针的晚祷','aurora-study':'极昼 · 白昼签收',
  'wind-chick':'风谷 · 系红线的麻雀','rime-chick':'霜玻 · 错过船的燕鸥','aurora-chick':'极昼 · 送信的椋鸟',
  'kiln-last':'炉心 · 第三乐章',loss:'折返 · 战败', 'tide-ending':'归巢 · 潮声','hour-ending':'归巢 · 钟声','duet-ending':'归巢 · 双声',
  'wind-flock':'双哨亭 · 对岸来信','kiln-flock':'换班廊 · 第二班','canopy-flock':'双巢 · 接唱',
  'rime-flock':'双泊冰渡 · 对岸','belfry-flock':'簧管阁 · 应答','aurora-flock':'双灯 · 第二座白灯',
} as const
export type MusicScene = keyof typeof musicScenes
export type MusicChoices = Partial<Record<MusicScene,RecordingId>>
const exceptions: Partial<Record<Music,MusicScene>> = {
  'carry-the-last-letter':'aurora-last',
  valley:'wind',hollow:'kiln',tidal:'tide','bronze-wing':'wind-boss','furnace-dance':'kiln-boss',
  'other-shore':'tide-boss','queen-in-gold':'canopy-boss','keel-fracture':'rime-boss','clock-noon':'belfry-boss',
  'lost-hour':'belfry-hidden','return-flock':'aurora-boss','roost-reprise':'ending',
  'bell-unmoored':'wind-second','slag-sparks':'kiln-second','undertow-answer':'tide-second','wax-on-the-wing':'canopy-second',
  'glass-falling-in':'rime-second','thirteen-strikes':'belfry-second','yesterday-walks':'shadow-second','north-of-morning':'aurora-second',
  'pocket-change':'wind-market','coal-button':'kiln-market','salt-in-a-cup':'tide-market','three-seed-packets':'canopy-market',
  'mittens-for-two':'rime-market','a-brass-halfpenny':'belfry-market','the-open-envelope':'aurora-market',
  'where-the-tit-calls':'wind-study','the-last-bellows':'kiln-study','one-nest-then-two':'canopy-study',
  'two-stars-under-ice':'rime-study','vespers-without-hands':'belfry-study','postmark-in-daylight':'aurora-study',
  'red-thread-skip':'wind-chick','the-ferry-waits':'rime-chick','stamp-with-a-wing':'aurora-chick',
  'all-the-pipes':'kiln-last','fold-the-map':'loss','water-in-the-envelope':'tide-ending',
  'a-minute-for-home':'hour-ending','the-valley-writes-back':'duet-ending',
  'a-whistle-across':'wind-flock','the-next-shift':'kiln-flock','two-woven-voices':'canopy-flock',
  'two-ice-piers':'rime-flock','two-rows-of-reeds':'belfry-flock','the-lamps-answer':'aurora-flock',
}
export function sceneForSong(song: Music) {
  return exceptions[song] ?? (isRecording(song) ? recordings[song].pack : undefined)
}
export function chosenMusic(song: Music | undefined, choices: MusicChoices) {
  if (!song) return
  const scene=sceneForSong(song)
  return scene && choices[scene] || song
}
export function parseMusicProgram(value: unknown): MusicChoices {
  if (!value || typeof value !== 'object' || !('version' in value) || value.version !== 1 ||
      !('scenes' in value) || !value.scenes || typeof value.scenes !== 'object' || Array.isArray(value.scenes))
    throw new Error('请选择第一版鸽谷配乐单')
  const choices: MusicChoices = {}
  for (const [scene, id] of Object.entries(value.scenes)) {
    if (!Object.prototype.hasOwnProperty.call(musicScenes, scene)) throw new Error('无法识别游戏场景「' + scene + '」')
    if (typeof id !== 'string' || !isRecording(id)) throw new Error(musicScenes[scene as MusicScene] + '的曲目不存在')
    choices[scene as MusicScene] = id
  }
  return choices
}

