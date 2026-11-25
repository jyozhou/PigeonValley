import {angleTo,distance,type Point} from './math.ts'

export type StaffSlot='tap'|'charge'
export type MarkVoice='lead'|'home'|'cross'|'flock'|'mirror'
export type MarkSpec={kind:'mark';voice:MarkVoice;duration:number;gain:number}
export type PoolSpec={kind:'pool';voice:'largo'|'presto'|'exchange';radius:number;duration:number}
export type Impression=MarkSpec|PoolSpec
export type InkedNote={slot:StaffSlot;spec:Impression;fromCharm:boolean;spent?:true}
export type SoundPool=Point&{slot:StaffSlot;spec:PoolSpec;color:string;expires:number;fromCharm:boolean}
export type PerchMark<T extends Point>={
  slot:StaffSlot;spec:MarkSpec;bird:T;heading:number;damage:number;color:string;expires:number;fromCharm:boolean
}
export const starterMark:MarkSpec={kind:'mark',voice:'lead',duration:165,gain:.85}
export const starterPool:PoolSpec={kind:'pool',voice:'largo',radius:42,duration:91}
export const markNames:Record<MarkVoice,string>={lead:'依准线',home:'归向阿翎',cross:'横穿两翼',flock:'传给邻鸟',mirror:'新旧两向'}
export const poolNames:Record<PoolSpec['voice'],string>={largo:'缓敌音',presto:'催友音',exchange:'缓敌催友'}

export function replyHeadings<T extends Point&{hp:number}>(mark:PerchMark<T>,player:Point,aim:number,flock:readonly T[],
    clear:(a:Point,b:Point)=>boolean){
  const home=distance(player,mark.bird)>1?angleTo(mark.bird,player):aim
  switch(mark.spec.voice){
    case 'lead':return [aim]
    case 'home':return [home]
    case 'cross':return [home-Math.PI/2,home+Math.PI/2]
    case 'mirror':return [aim,mark.heading+Math.PI]
    case 'flock':{
      const neighbors=flock.filter(t=>t!==mark.bird && t.hp>0 && distance(mark.bird,t)<=247 && clear(mark.bird,t))
        .sort((a,b)=>distance(mark.bird,a)-distance(mark.bird,b))
      return neighbors.length?neighbors.slice(0,2).map(t=>angleTo(mark.bird,t)):[aim]
    }
  }
}

export function poolPace(pool:SoundPool,point:Point,hostile:boolean){
  if(distance(pool,point)>pool.spec.radius)return 1
  if(hostile)return pool.spec.voice==='largo'?.40:pool.spec.voice==='exchange'?.64:1
  return pool.spec.voice==='presto'?1.72:pool.spec.voice==='exchange'?1.38:1
}
