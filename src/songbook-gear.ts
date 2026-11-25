import type { Accessory, ChargeAttack, TapAttack } from './content.ts'
import { charm, instrument, note } from './gear-definitions.ts'

export const songbookTaps: readonly TapAttack[] = [
  { ...instrument('bud-castanet', '花苞响板', 'drum', '#f0afa7', '一颗花苞飞过短距离后绽成六瓣。把花心送到敌群中心。'),
    shot: note(340, 2, 55, { phrase: { after: 22, kind: 'bloom' } }), cooldown: 26, ammoCost: 2 },
  { ...instrument('scissor-reed', '剪尾双簧', 'reed', '#9aeace', '近处一束，到中程分作两支。朝两敌之间的空档吹奏。'),
    shot: note(490, 3, 55, { phrase: { after: 16, kind: 'fork' } }), cooldown: 16, ammoCost: 1 },
  { ...instrument('rain-beads', '檐雨串铃', 'chime', '#9bbfff', '两枚雨珠先平行飞出，再受重力下坠。从高台越过敌人头顶投音。'),
    shot: note(330, 3, 68, { count: 2, gap: 6, gravity: 410 }), cooldown: 19, ammoCost: 1 },
  { ...instrument('wax-finch', '蜡羽陶哨', 'horn', '#ffca83', '慢音先漂浮一瞬，再朝最近的可见敌人扑去。可以提前布在追兵路上。'),
    shot: note(112, 4, 81, { phrase: { after: 24, kind: 'seek' } }), cooldown: 20, ammoCost: 1 },
  { ...instrument('frost-quill', '白霜笔琴', 'zither', '#bde7ff', '细音穿过一名敌人，命中必定附冰，适合先慢住逼近的目标。'),
    shot: note(490, 1, 54, { pierce: 1 }), infusion: 'ice', cooldown: 18, ammoCost: 1 },
  { ...instrument('amber-pipe', '琥珀蜂笛', 'reed', '#d2df83', '紧密的两声蜂鸣给目标附毒。换目标能让多只敌人同时受毒。'),
    shot: note(380, 1, 39, { count: 2, gap: 7 }), infusion: 'poison', cooldown: 20, ammoCost: 1 },
  { ...instrument('bank-pick', '石涧拨子', 'harp', '#c8c1fa', '短弦在墙面反弹一次。贴着墙走也能向身后打出折角。'),
    shot: note(550, 3, 66, { ricochet: true }), cooldown: 16, ammoCost: 1 },
  { ...instrument('ember-gourd', '炭火葫芦', 'horn', '#ff997f', '三撮短促的火星能点燃近处的敌人。远处听得见，烧不到。'),
    shot: note(305, 1, 23, { count: 3, spread: 29 }), infusion: 'fire', cooldown: 21, ammoCost: 2 },
  { ...instrument('storm-fork', '雷枝音叉', 'chime', '#dfa7f6', '单枚慢音使目标带电；附近有另一个敌人时，电音会跳过去。'),
    shot: note(355, 2, 60), infusion: 'thunder', cooldown: 25, ammoCost: 2 },
  { ...instrument('night-tambour', '子夜手鼓', 'drum', '#a5b0de', '每击放出前后两枚重音。夹在追兵与哨兵之间也能还手。'),
    shot: note(435, 3, 40, { count: 2, spread: 360 }), cooldown: 18, ammoCost: 1 },
]

export const songbookCharges: readonly ChargeAttack[] = [
  { ...instrument('swallow-call', '归燕哨', 'reed', '#a6ecdf', '羽音飞出后，在折返点朝你当时的位置返回。侧飞可让回程扫过另一排敌人。'),
    shot: note(475, 3, 81, { pierce: 4, phrase: { after: 29, kind: 'return' } }), cooldown: 26 },
  { ...instrument('lantern-pod', '灯穗摇铃', 'chime', '#ffd586', '将灯种送到远处开花。高阶多送一颗灯种，分别在扇形两侧开花。'),
    shot: note(290, 2, 87, { spread: 42, phrase: { after: 39, kind: 'bloom' } }), notesPerTier: 1, cooldown: 37 },
  { ...instrument('kite-spool', '纸鸢弦轮', 'harp', '#f6c2dc', '两缕弯弦向左右兜回，随后各分成两股，适合封住宽厅的中路。'),
    shot: note(385, 3, 79, { count: 2, spread: 50, curve: 1.15, mirrorCurve: true, phrase: { after: 30, kind: 'fork' } }), cooldown: 31 },
  { ...instrument('well-drum', '井月鼓', 'drum', '#c5b8f4', '重音受重力牵引，首次命中会震击邻敌。站在高处或向上抛射。'),
    shot: note(410, 5, 102, { gravity: 560, splash: { radius: 80, scale: .65 } }), cooldown: 32 },
  { ...instrument('snow-pipes', '候雪排箫', 'reed', '#caeff4', '向扇面依次吹出五支冰音。可以横扫敌群，换取下一次蓄力的空隙。'),
    shot: note(355, 1, 70, { count: 5, spread: 73, gap: 4 }), infusion: 'ice', cooldown: 32 },
  { ...instrument('rook-censer', '夜栖埙', 'horn', '#bbc186', '一对缓慢的毒音会分别转向最近的可见目标。适合在撤离时留下。'),
    shot: note(98, 2, 98, { count: 2, spread: 104, phrase: { after: 38, kind: 'seek' } }), infusion: 'poison', cooldown: 32 },
  { ...instrument('kiln-plate', '流釉磬', 'drum', '#ffad83', '火音撞墙反射并能穿过一个敌人。沿炉壁寻找能两次封路的角度。'),
    shot: note(520, 3, 78, { ricochet: true, pierce: 1 }), infusion: 'fire', cooldown: 29 },
  { ...instrument('aurora-zither', '极光匣琴', 'zither', '#c2c3ff', '用手拨动盒上的短弦，连续六道电音横扫扇面，适合打散聚群。'),
    shot: note(470, 1, 65, { count: 6, gap: 3, spread: 62 }), infusion: 'thunder', cooldown: 33 },
  { ...instrument('lark-mirror', '云雀镜琴', 'harp', '#f5e5be', '环身短音随下一次蓄射推出；推出的镜音可从地形反射一次。'),
    mode: 'orbit', shot: note(455, 3, 69, { count: 2, spread: 360, ricochet: true }), notesPerTier: 1, cooldown: 25 },
  { ...instrument('low-tide-conch', '退潮小螺', 'horn', '#8abed8', '只吹一声很长的低音，贯穿四个目标。蓄力越深，重音越强。'),
    shot: note(645, 5, 86, { pierce: 4 }), modifiers: { chargeLevels: 3, haste: -.12 }, cooldown: 36 },
]

export const songbookCharms: readonly Accessory[] = [
  charm('hollow-heel', '空心踵铃', '#eac493', '踩中敌人立即补两枚音弹，弹量上限减一。', { refrain: 'stomp-ammo', ammo: -1 }),
  charm('shell-purse', '贝壳弹匣', '#a1ddd6', '自带一层蓄力护盾，格挡成功时补满三枚音弹。', { refrain: 'guard-ammo', modifiers: { shield: 1 } }),
  charm('gleaner-pin', '拾穗别针', '#e6cc88', '击败敌人补一枚音弹，平常补弹略慢。', { refrain: 'kill-ammo', reloadScale: 1.22 }),
  charm('long-breath', '长息绶', '#d1b4ec', '放出满蓄时补满点射弹药，点射弹量上限减一。', { refrain: 'full-charge-ammo', ammo: -1 }),
  charm('wax-seal', '封蜡花印', '#f2ae8b', '音弹命中满血目标时额外造成两点伤害，补弹略慢。', { refrain: 'first-hit', reloadScale: 1.17 }),
  charm('coda-pin', '休止符坠', '#efaabc', '音弹对生命不超过三成的敌人增伤一半。', { refrain: 'finisher' }),
  charm('perch-satchel', '栖枝弹袋', '#b4dc87', '从空中落地补一枚音弹，容量加一，自然补弹变慢。', { refrain: 'landing-reload', ammo: 1, reloadScale: 1.32 }),
  charm('glass-anklet', '琉璃踝环', '#91dbeb', '踩踏震波增强；受击后的保护缩短，落点尤其重要。', { protectionScale: .72, modifiers: { stompBurst: 4 } }),
  charm('thistle-coat', '刺蓟胸针', '#d4acd3', '受伤时向近处还以强烈反响，反向弹跳略慢。', { flightScale: .94, modifiers: { revenge: 5, protection: .15 } }),
  charm('warbler-jet', '莺梭羽', '#b6dfa7', '地面跃起时发出强追音，弹药容量减少一格。', { ammo: -1, modifiers: { jumpShot: 4 } }),
  charm('hush-ribbon', '闭息缎带', '#c3b3f2', '蓄射松手后的短窗能挡一次攻击；蓄力加快，补弹变慢。', { reloadScale: 1.25, modifiers: { parry: 1, haste: .20 } }),
  charm('lead-lining', '铅羽内衬', '#baa997', '蓄到一级获得三层可用护盾，每房恢复；蓄力稍慢。', { modifiers: { shield: 3, haste: -.17 } }),
  charm('amber-tithe', '琥珀税章', '#ffbc89', '获取更多羽币，弹药上限减一。', { ammo: -1, modifiers: { coins: .8 } }),
  charm('needle-case', '针羽筒', '#e3e9ab', '音弹多穿过两个敌人，补弹时间延长约四成。', { extraPierce: 2, reloadScale: 1.40 }),
]

export const songbookGearIds = new Set([...songbookTaps, ...songbookCharges, ...songbookCharms].map(gear => gear.id))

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
