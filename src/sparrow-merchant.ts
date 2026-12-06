import type { Room } from './content.ts'

type Region = NonNullable<Room['region']>
type Stall = { cloth:string; stitch:string; greeting:readonly [string,string] }

export const stalls:Record<Region,Stall> = {
  wind: {cloth:'#748574',stitch:'#d5c88b',greeting:['你听，风在拨棚绳。','来，试试这根弦。']},
  hollow: {cloth:'#875745',stitch:'#efa56f',greeting:['慢点拿，还有些烫。','炉边的铜器最响。']},
  tidal: {cloth:'#537f83',stitch:'#c5d8bd',greeting:['刚退潮，擦干手。','贝壳里还藏着水声。']},
  canopy: {cloth:'#627b50',stitch:'#c3c581',greeting:['花粉沾上袖子啦。','苇篮底还有一件。']},
  rime: {cloth:'#647d9a',stitch:'#c8e7eb',greeting:['先过来暖暖手。','琴弦冻脆了，要轻拨。']},
  belfry: {cloth:'#74627e',stitch:'#dab997',greeting:['嘘，等钟响过去。','现在能听清音色了。']},
  aurora: {cloth:'#426a73',stitch:'#c2d69d',greeting:['末班邮船还没开。','有空再吹一支曲子。']},
}

const palette:Record<string,string> = {
  h:'#583e37', b:'#915f49', a:'#aa765a', l:'#c99470', // 栗色齐颊短发
  t:'#f4d39d', v:'#87563e', g:'#93a882', G:'#536a54', // 斑羽、发夹与领结
  W:'#fff2df', w:'#e6d7c3', s:'#b4a49a', D:'#51464a', d:'#39333b',
  f:'#dfa991', p:'#f6d6ba',
}
const rows = [
  '.......swWWwws.......',
  '.....swWwwWwwwWws....',
  '....sWwhbbabbahsw....',
  '....swbbaaabbbabh..tt',
  '...swbbaallabbbbh.tvv',
  '...shbbabbbabbbhbttt.',
  '...hbbabbabbbbfbvtv..',
  '..hbbhbffbffbffbvg...',
  '..hbabpppppppppgGb...',
  '..habhppppppppphbh...',
  '..hbbhfpppppppfhbh...',
  '..hbbbhfpppppfhbbh...',
  '...hbh..ffpff..hh....',
  '...sWwssdwwfwwdswWs..',
  '..wsWwDwwGwwDwWws....',
  '.dDswwDwgGgwDwwsDd...',
  '.dDdswWWggWWwsdDd....',
  '..dDdsWWgWgWWsdDd....',
  '..dDdswwWWWWWsdDd....',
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
