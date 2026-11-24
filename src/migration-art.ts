import type { Point, Rect } from './math.ts'
import { randomSource } from './math.ts'
import type { MigrationRegion } from './migration-chapters.ts'
import type { Room } from './content.ts'

type Ctx = CanvasRenderingContext2D
const inks = {
  canopy: ['#314d59','#577c69','#b8bc76','#678469','#334e4a','#d7cd8b'],
  rime: ['#293e62','#638ca7','#abbecd','#6689a3','#304a68','#d4e9e4'],
  belfry: ['#44384b','#70565c','#bd9978','#806963','#433d50','#e6c18d'],
  aurora: ['#252c50','#4c537b','#83739b','#5a708b','#373b65','#acdbcf'],
} as const
function polygon(ctx: Ctx, fill: string, points: number[]) {
  ctx.beginPath(); ctx.moveTo(points[0],points[1])
  for (let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1])
  ctx.closePath(); ctx.fillStyle=fill; ctx.fill()
}
function stroke(ctx: Ctx, fill: string, width: number, points: number[]) {
  ctx.beginPath(); ctx.moveTo(points[0],points[1])
  for (let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1])
  ctx.strokeStyle=fill; ctx.lineWidth=width; ctx.stroke()
}
function disc(ctx: Ctx, fill: string, p: Point, r: number) {
  ctx.beginPath(); ctx.arc(p.x,p.y,r,0,2*Math.PI); ctx.fillStyle=fill; ctx.fill()
}
function gear(ctx: Ctx, x: number, y: number, r: number, angle: number, color: string) {
  const points: number[] = []
  for (let i=0;i<48;i++) {
    const a=angle+i*Math.PI/24, rad=r*(i%4===0||i%4===3?.87:1)
    points.push(x+Math.cos(a)*rad,y+Math.sin(a)*rad)
  }
  polygon(ctx,color,points)
  ctx.beginPath();ctx.arc(x,y,r*.66,0,Math.PI*2);ctx.strokeStyle=inks.belfry[1];ctx.lineWidth=r*.14;ctx.stroke()
  for(let i=0;i<6;i++){
    const a=angle+i*Math.PI/3
    stroke(ctx,inks.belfry[1],Math.max(2,r*.065),[x+Math.cos(a)*r*.22,y+Math.sin(a)*r*.22,x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58])
  }
}

export function paintHabitat(ctx: Ctx, bounds: Rect, region: MigrationRegion, sky = false) {
  const {x,y,w,h}=bounds, palette=inks[region]
  const roll=randomSource(Math.round(w*311+h*67))
  if (sky) {
    const gradient=ctx.createLinearGradient(0,y,0,y+h)
    gradient.addColorStop(0,palette[0]);gradient.addColorStop(.54,palette[1]);gradient.addColorStop(1,palette[2])
    ctx.fillStyle=gradient;ctx.fillRect(x,y,w,h)
  }
  if(region==='canopy'){
    if (sky) disc(ctx,'#c6cb92',{x:x+w*.76,y:y+h*.25},w*.066)
    for(let i=0;i<28;i++){
      const bx=x+roll()*w, by=y+h*(.9+roll()*.25), ht=h*(.18+roll()*.50), lean=(roll()-.4)*w*.16
      const top=by-ht,tx=bx+lean
      stroke(ctx,i%2?palette[3]:'#77977a',2+roll()*4,[bx,by,bx+lean*.28,by-ht*.48,tx,top])
      polygon(ctx,'#729077',[tx,top+ht*.25,tx-ht*.16,top+ht*.12,tx-ht*.12,top+ht*.24,tx,top+ht*.29])
      polygon(ctx,'#87a283',[tx,top+ht*.16,tx+ht*.14,top+ht*.05,tx+ht*.09,top+ht*.16,tx,top+ht*.20])
      if(i%4===0){
        stroke(ctx,'#86916c',2,[tx,top+3,tx+11,top+17,tx+12,top+32])
        polygon(ctx,'#a7a37b',[tx+12,top+22,tx+25,top+37,tx+20,top+46,tx+7,top+43,tx+3,top+36])
      }
    }
  } else if(region==='rime'){
    for(let layer=0;layer<3;layer++){
      const points=[x-w*.2,y+h], n=9+layer*3
      for(let i=-1;i<=n+1;i++){
        const xx=x+i*w/n, yy=y+h*(.43+layer*.13-roll()*.20), dx=w/n
        points.push(xx,yy+dx*.35,xx+dx*.53,yy,xx+dx,yy+dx*.47)
      }
      points.push(x+w*1.2,y+h)
      polygon(ctx,['#8299b0','#708fa5','#55768f'][layer],points)
    }
    for(let i=0;i<18;i++){
      const xx=x+roll()*w,yy=y+h*(.69+roll()*.30),span=w*(.017+roll()*.055)
      stroke(ctx,'#98b1bd',1.8,[xx,yy,xx+span,yy-2,xx+span*1.41,yy+1])
    }
  } else if(region==='belfry'){
    for(let i=0;i<10;i++){
      const xx=x+(i+.1)*w/9,top=y+h*(.22+roll()*.28),width=28+roll()*48
      ctx.fillStyle=i%2?'#685761':'#75626a'; ctx.fillRect(xx,top,width,h)
      polygon(ctx,'#635260',[xx-5,top,xx+width*.5,top-width*.69,xx+width+5,top])
      for(let j=0;j<5;j++){ctx.fillStyle='#958070';ctx.fillRect(xx+width*.3,top+17+j*34,width*.18,10)}
    }
    for(let i=0;i<7;i++){
      const gx=x+(i+.4)*w/7,gy=y+h*(.46+.14*Math.sin(i*1.4)),r=w*(.034+.025*roll())
      stroke(ctx,'#665969',2,[gx,y,gx,gy]); gear(ctx,gx,gy,r,i*.31,'#8c7974')
    }
  } else {
    for(let i=0;i<92;i++){
      const sx=x+roll()*w,sy=y+roll()*h*.76, sz=i%13===0?3:1.2
      ctx.fillStyle=i%3?'#a5a3bc':'#ded5bd';ctx.fillRect(sx,sy,sz,sz)
    }
    for(let k=0;k<4;k++){
      const points:number[]=[]
      const edge=(i:number)=>y+h*(.24+k*.082+.09*Math.sin(i*.23+k*.7)+.045*Math.sin(i*.72))
      for(let i=0;i<=32;i++)points.push(x+w*i/32,edge(i))
      for(let i=32;i>=0;i--)points.push(x+w*i/32,edge(i)+h*(.045+.021*Math.sin(i*.27)))
      polygon(ctx,['#83adbf50','#a8cdc04d','#cc9ac04a','#a6a6df54'][k],points)
    }
    for(let i=0;i<8;i++){
      const xx=x+w*(i+.4)/8,yy=y+h*(.73+roll()*.12)
      polygon(ctx,'#535475',[xx-24,yy,xx+21,yy-4,xx+7,yy+22,xx-8,yy+12])
    }
  }
}

export function paintHabitatPlatforms(ctx: Ctx, room: Room, region: MigrationRegion) {
  const palette=inks[region]
  const decks=room.decks ?? room.platforms.map(bounds=>({bounds,pieces:[bounds]}))
  for(const [index,{bounds:p,pieces}] of decks.entries()){
    const {x,y,w,h}=p, end=x+w, bottom=y+h, mid=x+w*.5
    ctx.save();ctx.beginPath()
    for(const block of pieces)ctx.rect(block.x,block.y,block.w,block.h)
    ctx.clip()
    if (region==='canopy') {
      // Bent ribs hold up a split woven basket. Its upper reed is the walkable surface.
      polygon(ctx,'#73895d',[x,y,end,y,end-3,y+4,mid,y+8,x+3,y+4])
      ctx.strokeStyle='#a29267';ctx.lineWidth=1.7
      for(let xx=x-8;xx<end;xx+=12) {
        ctx.beginPath();ctx.moveTo(xx,y+3);ctx.quadraticCurveTo(xx+6,bottom-1,xx+14,bottom+2);ctx.stroke()
      }
      for(const f of [.37,.66,.87]) {
        ctx.beginPath();ctx.moveTo(x,y+h*f*.72);ctx.quadraticCurveTo(mid,y+h*f*1.22,end,y+h*f*.72)
        ctx.strokeStyle=f>.8?'#405344':'#b0a279';ctx.lineWidth=1.3;ctx.stroke()
      }
      for(const xx of [x+w*.17,x+w*.82]) stroke(ctx,'#dac78c',2,[xx,y,xx+2,y+6,xx+6,y+9])
    } else if (region==='rime') {
      const rand=randomSource(Math.round(w*123+y*47))
      const glass=ctx.createLinearGradient(0,y,0,bottom)
      glass.addColorStop(0,'#acc6d2');glass.addColorStop(.17,'#759aac');glass.addColorStop(.48,'#557d95')
      glass.addColorStop(1,'#3f627a');ctx.fillStyle=glass;ctx.fillRect(x,y,w,h)
      for(let k=0;k<3;k++){
        const top=y+h*(.16+k*.25),wave=2+rand()*2
        ctx.beginPath();ctx.moveTo(x,top);ctx.bezierCurveTo(x+w*.34,top+wave,mid,top-wave,end,top+1)
        ctx.strokeStyle=k===0?'#d9e7e574':'#9bbcca82';ctx.lineWidth=k===1?1.5:1;ctx.stroke()
      }
      for(let xx=x+4;xx<end-3;xx+=8+rand()*15){
        const deep=y+3+rand()*Math.max(1,h*.61)
        ctx.beginPath();ctx.ellipse(xx,deep,1.8+rand()*1.6,1,0,0,Math.PI*2)
        ctx.strokeStyle='#c8dde29f';ctx.lineWidth=.75;ctx.stroke()
      }
      const crack=x+w*(.32+rand()*.45)
      stroke(ctx,'#c8dddd',1.1,[crack-6,y,crack+1,y+h*.31,crack-2,y+h*.53,crack+5,bottom])
      stroke(ctx,'#7299ac',.8,[crack-2,y+h*.53,crack-9,y+h*.68,crack-13,bottom])
    } else if (region==='belfry') {
      ctx.fillStyle='#695761';ctx.fillRect(x,y+3,w,h-3)
      ctx.fillStyle='#9a7c6b';ctx.fillRect(x,y+2,w,2)
      const bays=Math.max(1,Math.round(w/28)),bay=w/bays
      for(let k=0;k<bays;k++) {
        const xx=x+bay*k,center=xx+bay*.5,shoulder=y+h*.56
        ctx.beginPath();ctx.moveTo(xx+3,shoulder+2)
        ctx.quadraticCurveTo(center,y,xx+bay-3,shoulder+2);ctx.lineTo(xx+bay-3,bottom);ctx.lineTo(xx+3,bottom)
        ctx.closePath();ctx.fillStyle='#443e4a';ctx.fill()
        ctx.beginPath();ctx.moveTo(xx+3,shoulder+2);ctx.quadraticCurveTo(center,y+1,xx+bay-3,shoulder+2)
        ctx.strokeStyle='#aa8a76';ctx.lineWidth=1.4;ctx.stroke()
        disc(ctx,'#cab08a',{x:center,y:y+3.1},1.1)
      }
      ctx.fillStyle='#826c62';ctx.fillRect(x,y+h*.60,w,2)
      if(w>42 && h>10){
        gear(ctx,mid,y+h*.66,Math.min(7,h*.28),index*.8,'#ba9b73')
        disc(ctx,'#4b4149',{x:mid,y:y+h*.66},1.65)
      }
    } else {
      // Overlapping sailcloth wraps a dark loading spar. Tapered hems mark the post dock.
      for(let xx=x-1;xx<end;xx+=31) {
        polygon(ctx,index%2?'#798196':'#758590',[xx,y+1,xx+30,y+1,xx+26,bottom-4,xx+13,bottom,xx+2,bottom-3])
        stroke(ctx,'#b5b4b2',1,[xx+2,y+4,xx+13,bottom-3,xx+24,bottom-6])
        stroke(ctx,'#454d69',1,[xx,y+1,xx+2,bottom-3])
      }
      for(const xx of [x+w*.2,x+w*.8]) {
        stroke(ctx,'#788f92',3,[xx,y,xx+3,bottom])
        stroke(ctx,'#ddc89f',1,[xx+1,y,xx+4,bottom])
        if(w>48 && h>9){
          disc(ctx,'#414b61',{x:xx+2,y:y+h*.59},3)
          disc(ctx,'#b8a890',{x:xx+2,y:y+h*.59},1.4)
        }
      }
    }
    ctx.fillStyle=palette[5];ctx.fillRect(x,y,w,1.8)
    ctx.restore()
  }
}

const creatureColors: Record<string, readonly [body:string, plumage:string, light:string]> = {
  'comb-queen':['#76513b','#efaf52','#fff2ac'], 'keel-crane':['#537695','#b4dbeb','#f5ffff'],
  'dial-heron':['#785949','#dfae75','#fff0a6'], 'eclipse-twin':['#584668','#a790ce','#f0d7ff'],
  'north-albatross':['#506880','#b5d9d1','#fff2d5'],
  'wax-bee':['#82633f','#ebba59','#fff4b6'], 'seed-wren':['#577851','#b9cd75','#f7e6a4'],
  'gall-moth':['#656746','#ccc087','#f9e6ac'], 'sleet-piper':['#597993','#a7cadd','#ecffff'],
  'ice-skate':['#587b93','#9ed6d1','#e0ffff'], 'shard-fly':['#647b9a','#c0bced','#e6f6fa'],
  escapement:['#75584b','#cf9772','#ffe6a6'], 'wheel-martin':['#68525a','#c8a781','#fff0be'],
  'reed-gauge':['#575a65','#ba9d8a','#f8d69b'], 'prism-pipit':['#66608d','#c9bef2','#ecf8ff'],
  'ribbon-kite':['#496d76','#98cdc1','#e6fff2'], 'dusk-ray':['#666180','#d0adc7','#fae2ec'],
}
interface CreaturePose { motion:number; warning:number; recovery:boolean; flash:boolean }
export function paintMigrationFoe(ctx: Ctx,id:string,{ motion,warning,recovery,flash }:CreaturePose) {
  const colors=creatureColors[id]
  if(!colors) return false
  const [shade,main,pale]=colors
  const body=flash?'#fff1d4':main
  const wing=motion*(warning ? .45 : 1)
  const eye=(x:number,y:number)=>{
    ctx.fillStyle='#26303b';ctx.fillRect(x-1,y-1,3,3)
    ctx.fillStyle='#fff6d8';ctx.fillRect(x,y-1,1,1)
  }
  const beak=(x:number,y:number,length:number)=>polygon(ctx,pale,[x,y-2,x+length,y,x,y+2])
  if(id==='comb-queen'){
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1)
      polygon(ctx,'#c4c49a',[-2,-4,-6,-13+wing,-19,-17+wing,-15,-5,-7,0])
      polygon(ctx,'#e9dab1',[-7,-6,-15,-12+wing,-13,-6,-7,-2])
      ctx.restore()
    }
    polygon(ctx,shade,[-11,-4,-4,-9,6,-6,10,1,3,9,-3,13,-10,5])
    polygon(ctx,body,[-9,-4,-3,-8,5,-5,7,-1,-7,2])
    polygon(ctx,body,[-8,4,6,1,4,5,-4,8])
    polygon(ctx,pale,[0,-8,-3,-15,2,-12,4,-17,7,-11,11,-13,8,-6])
    disc(ctx,body,{x:5,y:-5},5);eye(7,-6);beak(9,-5,6)
  } else if(id==='keel-crane'||id==='dial-heron'){
    const ice=id==='keel-crane',neck=warning?-3:0
    stroke(ctx,shade,2,[-3,5,-4,12,-9,15,-4,15])
    stroke(ctx,shade,2,[3,4,4,12+wing,9,14+wing])
    polygon(ctx,body,[-16,-4,-5,-5,2,-1,5,-6+neck,8,-13+neck,14,-12+neck,9,-7,7,2,2,7,-9,4])
    if(ice){
      polygon(ctx,pale,[-15,-4,-10,-13+wing,-7,-6,-2,-12+wing,1,-2,-5,3])
      polygon(ctx,'#84aec8',[-16,-3,-7,1,-10,5,-19,7])
    }else{
      gear(ctx,-4,0,7,wing*.1,shade)
      stroke(ctx,pale,1,[-4,0,-4,-5,-2,-6])
      stroke(ctx,pale,1,[-1,4,-2,12,-1,17]);disc(ctx,body,{x:-1,y:17},2)
    }
    eye(11,-11+neck);beak(13,-11+neck,ice?10:7)
  } else if(id==='eclipse-twin'){
    const spread=recovery?2:4+wing*.4
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);ctx.translate(spread,0)
      polygon(ctx,shade,[-4,9,-5,-3,-1,-10,5,-12,9,-8,5,0,9,7,-1,13])
      polygon(ctx,side===1?body:'#8b97c6',[-3,8,-2,-5,4,-12,7,-7,2,-1,4,6])
      polygon(ctx,pale,[1,-7,5,-9,4,-4]);eye(4,-7);beak(6,-5,4)
      ctx.restore()
    }
    disc(ctx,pale,{x:0,y:5},2)
  } else if(id==='north-albatross'){
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1)
      polygon(ctx,shade,[0,3,-7,-5,-18,-9+wing,-29,-8+wing,-21,-4,-25,-2,-12,0,-8,5])
      polygon(ctx,body,[-1,1,-8,-6,-18,-10+wing,-29,-9+wing,-18,-6,-8,-1])
      stroke(ctx,pale,1.6,[-6,-2,-13,-5,-21,-6+wing]);ctx.restore()
    }
    polygon(ctx,body,[-6,0,-2,-7,5,-7,8,-3,5,5,1,12,-3,7,-8,11])
    polygon(ctx,pale,[-2,2,4,0,4,6,0,10]);eye(5,-5);beak(7,-4,8)
  } else {
    const winged=['wax-bee','gall-moth','shard-fly','ribbon-kite','dusk-ray','wheel-martin'].includes(id)
    if(winged){
      const long=id==='ribbon-kite'||id==='dusk-ray'
      for(const side of [-1,1]){
        ctx.save();ctx.scale(side,1)
        polygon(ctx,body,[-1,3,-5,-4,-(long?21:14),-9+wing,-12,1,-5,5])
        stroke(ctx,pale,1,[-4,-2,-11,-5+wing]);ctx.restore()
      }
    } else {
      const tail=id==='ice-skate'?19:11
      polygon(ctx,shade,[-2,0,-tail,-5,-12,3,-tail+2,7,-3,6])
      stroke(ctx,pale,1.5,[-4,4,-5,10,-9,10]);stroke(ctx,pale,1.5,[1,4,2,10,5,10])
    }
    polygon(ctx,body,[-8,1,-4,-5,2,-6,5,-9,9,-8,11,-3,7,3,2,7,-6,6])
    polygon(ctx,shade,[-7,3,-4,-1,3,0,-1,4,-6,5]);eye(7,-6);beak(10,-5,id==='sleet-piper'?8:4)
    if(id==='prism-pipit'||id==='shard-fly')polygon(ctx,pale,[-2,-4,0,-12,3,-5])
    if(id==='escapement'||id==='wheel-martin')gear(ctx,-3,2,4,wing*.1,shade)
    if(id==='wax-bee'||id==='reed-gauge')stroke(ctx,pale,1.8,[-6,0,-4,4,-1,5])
    if(id==='seed-wren'||id==='gall-moth')polygon(ctx,pale,[-2,-4,-5,-12,0,-9,2,-5])
  }
  return true
}
