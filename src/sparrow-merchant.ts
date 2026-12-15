import type { Room } from './content.ts'

type Region = NonNullable<Room['region']>
type Stall = { cloth:string; stitch:string; greeting:readonly [string,string] }

export const stalls:Record<Region,Stall> = {
  wind: {cloth:'#748574',stitch:'#d5c88b',greeting:['你听，风在拨棚绳。','挑件乐器，和它合奏吧。']},
  hollow: {cloth:'#875745',stitch:'#efa56f',greeting:['慢点拿，还有些烫。','炉边的铜器最响。']},
  tidal: {cloth:'#537f83',stitch:'#c5d8bd',greeting:['刚退潮，擦干手。','贝壳里还藏着水声。']},
}

const palette:Record<string,string> = {
  h:'#513837', b:'#795650', a:'#986e62', l:'#bc9480', // 栗色侧分短发
  t:'#f2d9bd', v:'#8c6b59', r:'#684b44', R:'#423433', j:'#eac994', // 双羽、深棕缎带和金雀吊坠
  W:'#fff3ea', w:'#e7d5ca', s:'#bb9e92', D:'#5e4e4c', d:'#42383a',
  f:'#dfa991', p:'#f6d6ba',
}
const rows = [
  '.......swWWwws.......',
  '.....swWwwWwwwWws....',
  '....sWwhbbabbahsw..v.',
  '....swbbaaabbbabh.tv.',
  '...swbbalabbbabbhtv.v',
  '...shbaabbbabbbhbRtt.',
  '...hbbabbbafbbfbRRr..',
  '..hbbhbffaffbffbrj...',
  '..hbabpppppppppbRt...',
  '..habhppppppppphbh...',
  '..hbbhfpppppppfhbh...',
  '..hbbbhfpppppfhbbh...',
  '...hbh..ffpff..hbr...',
  '...sWwssdwwfwwdswWs..',
  '..wsWwDwrRrwDwWws....',
  '.dDswwDwrjrWDwwsDd...',
  '.dDdswWWrWrWwsdDd....',
  '..dDdsWWrWbWWsdDd....',
  '..dDdswwWWbWWsdDd....',
  '...dDswswwwwwswDd....',
  '...swwsWWWWWWWswws...',
  '...dfppwwWWWwwppfd...',
  '..dDsfppfWWWfppfsDd..',
  '..dDswffwWWWwffwsDd..',
  '.dDdswWwWWWWWwWwsdDd.',
]
const inks = rows.flatMap((row,y)=>{
  const runs:{x:number;y:number;width:number;color:string}[]=[]
  for(let x=0;x<row.length;){
    const symbol=row[x],start=x++
    while(row[x]===symbol)x++
    if(palette[symbol])runs.push({x:start,y,width:x-start,color:palette[symbol]})
  }
  return runs
})

export const sparrowWidth=rows[0].length, sparrowHeight=rows.length
export function sparrowPose(tick:number,gaze:number) {
  const phase=tick%300
  return phase>=263 && phase<270 ? 3 : 1+Math.sign(gaze)
}

export function paintSparrow(ctx:CanvasRenderingContext2D,x:number,y:number,pose:number,sheet?:CanvasImageSource) {
  if(sheet){
    ctx.drawImage(sheet,pose*sparrowWidth,0,sparrowWidth,sparrowHeight,x,y,sparrowWidth,sparrowHeight)
    return
  }
  for(const ink of inks){
    ctx.fillStyle=ink.color
    ctx.fillRect(x+ink.x,y+ink.y,ink.width,1)
  }
  for(const eye of [7,12]){
    ctx.fillStyle='#553e38'
    ctx.fillRect(x+eye,y+8,2,1)
    if(pose!==3){
      ctx.fillStyle='#916746'
      const iris=pose===2 || (pose===1 && eye===7) ? 1 : 0
      ctx.fillRect(x+eye+iris,y+9,1,1)
    }
  }
}
