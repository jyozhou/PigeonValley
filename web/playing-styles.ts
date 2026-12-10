import {chargeById,type Accessory,type ChargeAttack,type TapAttack} from '../src/content.ts'

export const playingStyles={
  volley:'多发与贯穿',terrain:'借墙与落点',set:'布置与召回',beat:'合拍与重音',
  score:'谱签与声场',element:'元素配合',defend:'拦弹与格挡',stock:'补弹与弹匣',movement:'换位与踩踏',travel:'收益与补给',
} as const
export type PlayingStyle=keyof typeof playingStyles
type Gear=TapAttack|ChargeAttack|Accessory
export function stylesOf(g:Gear):PlayingStyle[]{
  const styles=new Set<PlayingStyle>()
  if('shot' in g){
    const s=g.shot
    const chargedShape=chargeById(g.id)?.shot.shape
    if(s.shape?.kind==='beam' || s.shape?.kind==='homing')styles.add('volley')
    if(chargedShape?.kind==='blast' && chargedShape.terrain)styles.add('terrain')
    if(chargedShape?.kind==='vortex')styles.add('defend')
    if(s.count>1 || s.passes || s.pierce>0 || ['bloom','fork'].includes(s.phrase?.kind??''))styles.add('volley')
    if(s.ricochet || s.gravity || s.tie || s.wallAnswer)styles.add('terrain')
    if(g.bell || g.echoOrigin || g.retrace || s.tie || s.phrase?.kind==='nest' || s.phrase?.kind==='return' ||
        'conduct' in g && g.conduct || 'mode' in g && g.mode==='orbit')styles.add('set')
    if(g.rhythm || g.accent)styles.add('beat')
    if(g.impression){
      styles.add('score')
      if(g.impression.kind==='pool'){
        styles.add('terrain')
        if(g.impression.voice!=='presto')styles.add('defend')
      }else styles.add('set')
    }
    if(g.bell || 'hush' in g && g.hush || 'mode' in g && g.mode==='guard')styles.add('defend')
    if(g.retrace || g.echoOrigin)styles.add('movement')
  }else{
    const r=g.refrain??''
    if(r==='ember-breath')styles.add('stock')
    if(r==='wax-step'){styles.add('movement');styles.add('volley')}
    if(['ink-tap','pool-charge','sign-refill','pool-length','pool-reload','signed-field'].includes(r))styles.add('score')
    if(['sign-refill','pool-reload'].includes(r))styles.add('stock')
    if(r==='pool-charge')styles.add('defend')
    if(g.extraPierce || g.trait==='turn-chime' || r==='beat-pierce')styles.add('volley')
    if(['bank-note','high-note','line-reload'].includes(r))styles.add('terrain')
    if(['line-reload','empty-bell','conduct-notes','caught-ammo'].includes(r))styles.add('set')
    if(['beat-ammo','beat-pierce','long-rest','duet-ammo'].includes(r))styles.add('beat')
    if(g.duet || r==='frost-coat')styles.add('element')
    if(['caught-ammo','guard-ammo','guard-counter','brush-note','empty-bell'].includes(r) || g.protectionScale>1)styles.add('defend')
    if(r.endsWith('-ammo') || ['landing-reload','line-reload','empty-reply','empty-bell','brush-note'].includes(r) ||
        g.ammo>0 || g.reloadScale<1 || g.critical==='low-ammo' || g.critical==='full-ammo')styles.add('stock')
    if(g.trait || g.flightScale!==1 || g.critical==='jump' || g.critical==='stomp' ||
        ['landing-reload','stomp-heal','stomp-ammo','high-note','brush-note'].includes(r))styles.add('movement')
    if(r==='stomp-heal')styles.add('travel')
  }
  if(g.infusion)styles.add('element')
  const stats=g.modifiers
  if(stats?.shield || stats?.parry || (stats?.protection??0)>0)styles.add('defend')
  if(stats?.jumpShot || stats?.stompBurst)styles.add('movement')
  if(stats?.coins || stats?.bargain)styles.add('travel')
  if((stats?.reload??0)>0 || (stats?.ammo??0)>0)styles.add('stock')
  return [...styles]
}
