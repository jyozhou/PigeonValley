import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { nativeMotifs } from '../src/sound-cues.ts'
import { writeSounds } from './sounds.mjs'

// Offline mastering only. Normal builds use the checked-in, gapless native clips.
const waves='dist/sound-masters',out='art/music-core'
const prefix=process.argv.find(arg=>arg.startsWith('--prefix='))?.slice(9)
await mkdir(out,{recursive:true})
await writeSounds(waves,false)
for(const id of nativeMotifs){
  if(prefix && !id.startsWith(prefix))continue
  const file=join(out,id+'.mp3')
  if(existsSync(file) && !prefix && !process.argv.includes('--replace'))continue
  execFileSync(process.env.FFMPEG_PATH??'ffmpeg',['-hide_banner','-loglevel','error','-y','-i',join(waves,id+'.wav'),
    '-map_metadata','-1','-c:a','libmp3lame','-b:a','56k','-write_xing','1',file],{windowsHide:true})
}
