import type {Crossing} from './coastal-crossings.ts'

// Perches are listed in musical order. The second group is audible before it can attack.
export const antiphonSites:readonly Crossing[]=[
  {id:'second-whistle',name:'对岸哨亭',region:'wind',form:'flat',device:'vane',
    hint:'先在近岸的遮雨檐下拆掉巡哨。第二声从对岸传来，穿过河心停靠的木排换位。',
    memory:'隔河的两位哨兵从不见面。收工前，总有一个人把第二声多吹得长一点。',
    cast:['sentry','skimmer','spool-shrike','wind-knot'],seats:[[.32,.34],[.43,.64],[.78,.30],[.82,.66]],
    answer:{after:2,cue:'flock-whistle'},card:{title:'隔岸相呼',kind:'risk',foes:[4,4],chestCoins:5},
    fixed:[[0,.52,.28,.58],[.74,.50,1,.56],[.43,.71,.56,.76]],
    forks:[[[.31,.39,.40,.44],[.62,.64,.70,.69]],[[.32,.64,.42,.69],[.58,.35,.70,.40]]]},
  {id:'shift-bell',name:'交班炉廊',region:'hollow',form:'wide',device:'bellows',
    hint:'低炉道先响交班鼓。上方撑架亮起两列羽影时，借隔热墙挡住第二班的追音。',
    memory:'夜班把毛巾挂在低处。晨班人来，先敲一下凉透的炉盖，表示自己到了。',
    cast:['drummer','lantern','needle','ember-redstart','drummer'],seats:[[.33,.62],[.64,.65],[.23,.23],[.53,.26],[.83,.28]],
    answer:{after:2,cue:'flock-shift'},card:{title:'灯火相递',kind:'risk',foes:[5,5],extraGear:true},
    fixed:[[.39,.53,.46,.72],[.52,.48,.76,.53],[0,.42,.22,.47],[.76,.73,1,.80]],
    forks:[[[.23,.75,.36,.80],[.60,.34,.74,.38]],[[.25,.45,.37,.50],[.50,.74,.64,.78]]]},
]
