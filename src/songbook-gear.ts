import type {Accessory} from './content.ts'

export const refrainNames: Record<NonNullable<Accessory['refrain']>, string> = {
  'ember-breath':'蓄奏后首发免耗弹','wax-step':'踩踏向两侧射出蜡翅',
  'stomp-ammo': '踩踏补两弹', 'guard-ammo': '格挡补三弹', 'kill-ammo': '击败补弹',
  'full-charge-ammo': '满蓄补满弹药', 'first-hit': '满血目标增伤 2', finisher: '残敌增伤 50%', 'landing-reload': '落地补弹',
  'duet-ammo': '点蓄交替补弹', 'stomp-heal': '每房首次带伤踩踏回复生命', 'high-note': '居高命中增伤 2',
  'new-target': '换目标增伤 2', 'long-rest': '休止后整轮增伤 1', 'empty-reply': '空匣回弹后必暴击',
  'frost-coat': '受伤冻结近敌', 'guard-counter': '格挡三声反击', 'bank-note': '点射可反弹 · 反弹后增伤 2',
  'warning-note':'预警中命中增伤 2','long-carry':'越过 145 像素的音弹增伤 2',
  'brush-note':'擦过敌弹补一枚弹药','line-reload':'每根弦第一次绊敌补两弹',
  'beat-ammo':'点射合句回复两弹','beat-pierce':'点射合句使下次蓄射贯穿 +2',
  'empty-bell':'用尽箭匣时挂瓶铃','conduct-notes':'手动蓄射可以指挥两枚在途点射音','caught-ammo':'悬铃或回吹拦弹时补两弹',
  'ink-tap':'点射可写准线谱签','pool-charge':'蓄射可铺小慢板','sign-refill':'敲响谱签补两弹',
  'pool-length':'声场延长六成','pool-reload':'在声场内双倍补弹','signed-field':'声场内响签追加 3 点伤害',
}
