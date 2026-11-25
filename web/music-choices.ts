import {isRecording} from '../src/music-library.ts'
import {musicScenes,type MusicChoices,type MusicScene} from '../src/music-program.ts'
export * from '../src/music-program.ts'
export const musicChoiceKey='pigeonvalley-room-music-v1'
export function readMusicChoices(): MusicChoices {
  const choices: MusicChoices = {}
  try {
    const items=JSON.parse(localStorage.getItem(musicChoiceKey) ?? '{}')
    for (const scene of Object.keys(musicScenes) as MusicScene[]) {
      const id=items?.[scene]
      if (typeof id==='string' && isRecording(id)) choices[scene]=id
    }
  } catch { /* The album remains usable with storage disabled. */ }
  return choices
}
