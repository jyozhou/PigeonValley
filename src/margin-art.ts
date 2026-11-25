import type {PerchMark,SoundPool} from './score-margins.ts'
import type {Point} from './math.ts'

export function paintSoundPool(ctx:CanvasRenderingContext2D,p:SoundPool,tick:number,reduced:boolean){
  const {radius,voice}=p.spec
  const phase=reduced?0:tick*.014
  const fade=Math.min(1,(p.expires-tick)/18)
  ctx.save()
  ctx.translate(p.x,p.y)
  ctx.strokeStyle=p.color
  ctx.fillStyle=p.color
  ctx.lineWidth=1.5
  ctx.globalAlpha=fade*.075
  ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill()
  ctx.globalAlpha=fade*.55
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    ctx.beginPath();ctx.arc(0,0,radius,a+.08,a+.69);ctx.stroke()
    const x=Math.cos(a+phase)*radius*.77,y=Math.sin(a+phase)*radius*.77
    ctx.beginPath()
    if(voice==='largo' || voice==='exchange' && i%2===0){
      ctx.moveTo(x-2,y-1);ctx.lineTo(x+2,y-1)
      ctx.moveTo(x-2,y+1);ctx.lineTo(x+2,y+1)
    }else{
      ctx.moveTo(x-2,y-3);ctx.lineTo(x+1,y);ctx.lineTo(x-2,y+3)
    }
    ctx.stroke()
  }
  ctx.globalAlpha=fade*.88
  ctx.fillRect(-3,-1,5,3);ctx.fillRect(1,-6,1,7)
  if(voice!=='largo'){ctx.fillRect(2,-6,3,1);ctx.fillRect(4,-5,1,2)}
  ctx.restore()
}

export function paintScoreSign(ctx:CanvasRenderingContext2D,m:PerchMark<Point&{hp:number;data:{radius:number}}>,tick:number,reduced:boolean){
  const bird=m.bird
  const x=Math.round(bird.x+bird.data.radius*.70),y=Math.round(bird.y-(bird.hp?bird.data.radius+7:0)+(reduced?0:Math.sin(tick/12)))
  const isTap=m.slot==='tap'
  ctx.save()
  ctx.translate(x,y)
  ctx.globalAlpha=Math.min(1,(m.expires-tick)/22)
  ctx.fillStyle='#584344';ctx.fillRect(-3,-5,7,10)
  ctx.fillStyle=m.color;ctx.fillRect(-4,-5,7,8);ctx.fillRect(-4,3,2,2);ctx.fillRect(1,3,2,2)
  ctx.fillStyle='#fff2d7';ctx.fillRect(-3,-5,5,1)
  ctx.fillStyle='#5f4755'
  ctx.fillRect(-2,0,3,1);ctx.fillRect(0,-3,1,3)
  if(!isTap)ctx.fillRect(-2,-3,2,1)
  ctx.restore()
}
