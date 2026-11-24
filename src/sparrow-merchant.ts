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
  h:'#654338',b:'#895c44',a:'#ad7950',l:'#d39968',
  f:'#efbb8c',p:'#ffd8a6',e:'#504339',w:'#f3e0bc',s:'#bdb898',
  n:'#52695a',g:'#89966d',u:'#a77442',y:'#cf9854',d:'#77523c',
}
const rows = [
  '...w....aa......',
  '..wws.abhba.....',
  '...wsahabbbba...',
  '...bbalabbabba..',
  '..hhbalabbbabha.',
  '..bhbahpfppbbbh.',
  '..hhbpppppppabh.',
  '...hbfpfpppfbh..',
  '...hbfffpppfhh..',
  '....hbfppffbh...',
  '...wsssfgngsww..',
  '..wswwggnggwsww.',
  '..wssyugnnguyws.',
  '.sswwyuygguuyws.',
  '.sswyuuyyyuuyws.',
  '.wwsyuyyyyyuyww.',
  '..ssuuyuyyyuyss.',
  '....uyuydduyu...',
  '....uyyyyyyud...',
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

/** Face, feather clip and sage scarf read even in the normal zoomed-out field view. */
export function paintSparrow(ctx:CanvasRenderingContext2D,x:number,y:number,tick:number,near:boolean) {
  const dot=(dx:number,dy:number,w:number,h:number,color:string)=>{
    ctx.fillStyle=color;ctx.fillRect(x+dx,y+dy,w,h)
  }
  for(const ink of inks)dot(ink.x,ink.y,ink.width,1,ink.color)
  const phase=tick%300
  const blink=phase>=263 && phase<270
  const glance=near?1:0
  dot(7+glance,6,1,blink?1:2,palette.e)
  dot(10+glance,6,1,blink?1:2,palette.e)
  if(near){
    dot(13,13,2,3,palette.s);dot(14,14,4,2,palette.p)
    dot(17,13,2,2,palette.f)
  }else{
    const counting=phase>112 && phase<189 ? 1:0
    dot(3+counting,15,4,2,palette.f);dot(6+counting,16,2,1,palette.p)
    dot(11,15,3,2,palette.p);dot(11,16,2,1,palette.y)
  }
}
