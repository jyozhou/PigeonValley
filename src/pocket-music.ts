import {isRecording,recordingIds,recordingRegions,recordings,regionTitles,type RecordingId} from './music-library.ts'
import {coreMusicCues,type MusicCue} from './sound-cues.ts'

const core={
  title:{title:'风门序曲',style:'标题主题',pack:'wind'},
  valley:{title:'山谷初行',style:'风谷原野主题',pack:'wind'},
  hollow:{title:'星窑的余温',style:'星窑原野主题',pack:'kiln'},
  tidal:{title:'潮镜初声',style:'潮镜原野主题',pack:'tide'},
} as const
export const pocketKey='pigeonvalley-music-favorites-v1'
export const scoreInfo=(id:MusicCue)=>isRecording(id)?recordings[id]:core[id]
export const scoreRegion=(id:MusicCue)=>regionTitles[scoreInfo(id).pack]
export function readPicks(raw:string|undefined|null):Set<MusicCue>{
  try{
    const data=JSON.parse(raw??'[]')
    if(Array.isArray(data))return new Set(data.filter((id):id is MusicCue=>typeof id==='string' &&
      (isRecording(id)||Object.prototype.hasOwnProperty.call(core,id))))
  }catch{ /* A damaged pick list can be rebuilt from the room player. */ }
  return new Set()
}
type PickStorage={read:()=>string|undefined|null;write:(data:string)=>void}
export class PocketMusic{
  readonly tracks:MusicCue[]
  current:MusicCue
  last?:MusicCue
  playing=false
  picksOnly=false
  picks=new Set<MusicCue>()
  from:'paused'|'settings'='settings'
  message=''
  private storage?:PickStorage
  private sessionOnly=false
  constructor(available:readonly RecordingId[]=recordingIds){
    this.tracks=recordingRegions.flatMap<MusicCue>(region=>available.filter(id=>recordings[id].pack===region)).concat(coreMusicCues)
    this.current=this.tracks[0]
  }
  attach(storage:PickStorage){this.storage=storage}
  open(from:'paused'|'settings'){
    this.from=from;this.playing=false;this.picksOnly=false;this.message=''
    if(this.last && this.tracks.includes(this.last))this.current=this.last
    try{if(this.storage && !this.sessionOnly)this.picks=readPicks(this.storage.read())}catch{}
  }
  get list(){return this.picksOnly?this.tracks.filter(id=>this.picks.has(id)):this.tracks}
  step(by:number){
    const list=this.list
    this.current=list[(list.indexOf(this.current)+by+list.length)%list.length]??this.current
    this.message=''
  }
  filter(){
    if(!this.picksOnly && !this.tracks.some(id=>this.picks.has(id))){this.message='听见喜欢的曲子时，点「留选这首」。';return}
    this.picksOnly=!this.picksOnly
    const list=this.list
    if(!list.includes(this.current))this.current=list[0]
    this.message=''
  }
  mark(){
    try{if(this.storage && !this.sessionOnly)this.picks=readPicks(this.storage.read())}catch{}
    if(this.picks.has(this.current))this.picks.delete(this.current);else this.picks.add(this.current)
    this.message=''
    try{this.storage?.write(JSON.stringify([...this.picks]));this.sessionOnly=false}catch{this.sessionOnly=true;this.message='本次留选暂存在曲匣中。'}
    if(this.picksOnly && !this.picks.has(this.current)){
      if(this.list.length)this.current=this.list[0]
      else this.picksOnly=false
    }
  }
}
