import { solidTerrain, type Room } from './content.ts'
import { randomSource, type Rect } from './math.ts'
import type { MigrationRegion } from './migration-chapters.ts'
import { contourSilhouette, rims, shellArea } from './scene-boundary.ts'

export const habitatStone = {
  canopy: { deep:'#233935', body:'#415648', face:'#63805f', edge:'#d1c886', seam:'#33473c', light:'#96a475' },
  rime:   { deep:'#23364c', body:'#3d5874', face:'#6387a2', edge:'#d2edf4', seam:'#344b64', light:'#96c0d1' },
  belfry: { deep:'#302b38', body:'#51434b', face:'#80665d', edge:'#dcc096', seam:'#3e363f', light:'#bd9674' },
  aurora: { deep:'#282c48', body:'#424561', face:'#666883', edge:'#b8d7c9', seam:'#35364f', light:'#9c94ae' },
} as const

type Context = CanvasRenderingContext2D
function trace(ctx: Context, points: readonly number[], color: string, width: number, close = false) {
  ctx.beginPath()
  ctx.moveTo(points[0],points[1])
  for (let i=2;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1])
  if (close) { ctx.closePath(); ctx.fillStyle=color; ctx.fill() }
  else { ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke() }
}

export function paintHabitatShell(ctx: Context, room: Room, bounds: Rect, region: MigrationRegion) {
  const stone = habitatStone[region], area = shellArea(bounds)
  const solids = solidTerrain(room)
  const rand = randomSource(Math.imul(bounds.w,2671) ^ Math.imul(bounds.h,1471))
  ctx.save()
  contourSilhouette(ctx,bounds,solids,region==='belfry')
  ctx.clip()
  ctx.fillStyle=stone.body
  ctx.fillRect(area.x,area.y,area.w,area.h)
  // Texture is continuous across joins and clipped to the same union used by collision.
  for (let row=0,y=area.y-17; y<area.y+area.h; row++) {
    const height = region==='belfry' ? 23 : 28+rand()*26
    for (let x=area.x-60+(row%2)*21; x<area.x+area.w;) {
      const width=38+rand()*43
      if (region==='canopy') {
        ctx.strokeStyle=stone.seam;ctx.lineWidth=2.4
        ctx.beginPath();ctx.moveTo(x,y+height)
        ctx.bezierCurveTo(x+width*.78,y+height*.48,x+width*.19,y+height*.35,x+width,y);ctx.stroke()
        trace(ctx,[x+3,y+height,x+width*.51,y+height*.54,x+width*.81,y+height*.16],stone.light+'6e',1.3)
        trace(ctx,[x+width*.43,y+height*.54,x+width*.38,y+height*.14,x+width*.29,y+2],stone.face,1.4)
      } else if (region==='rime') {
        const split=width*(.2+rand()*.42)
        trace(ctx,[x,y+height,x+split,y+4,x+width,y,x+width*.63,y+height*.63],stone.face+'97',1,true)
        trace(ctx,[x+1,y+height,x+split,y+4,x+width-1,y+1],stone.light+'87',1.2)
        trace(ctx,[x+split,y+4,x+split+6,y+height*.52,x+width*.55,y+height-3],stone.seam,1)
      } else if (region==='belfry') {
        ctx.fillStyle=rand()<.27 ? stone.face : '#685455';ctx.fillRect(x+1,y+1,width-2,height-2)
        trace(ctx,[x+2,y+height-2,x+2,y+2,x+width-3,y+2],stone.light+'74',1)
        if ((row+Math.floor(x/57))%3===0) {
          ctx.fillStyle=stone.seam;ctx.fillRect(x+5,y+height*.55,4,4)
          ctx.fillStyle=stone.light;ctx.fillRect(x+5,y+height*.55,2.5,1.5)
        }
      } else {
        const dip=height*(.32+rand()*.35)
        trace(ctx,[x,y+7,x+width*.62,y,x+width,y+3,x+width*.68,y+dip,x+width*.20,y+height],stone.face+'8f',1,true)
        trace(ctx,[x+2,y+8,x+width*.62,y+1,x+width-1,y+4],stone.light+'77',1.3)
        if (rand()<.35) trace(ctx,[x+width*.18,y+height*.81,x+width*.4,y+dip,x+width*.64,y+dip-2],stone.edge+'65',1.2)
      }
      x+=width
    }
    y+=height
  }
  for (const face of rims(bounds,solids)) {
    const floor = face.axis==='y' && face.side<0
    const at = face.at-face.side*(floor?1.1:.6)
    const points = face.axis==='x' ? [at,face.low,at,face.high] : [face.low,at,face.high,at]
    trace(ctx,points,floor?stone.edge:stone.light+'b8',floor ? 2.2 : 1.2)
  }
  // The cached shell ends outside the playfield. Fade to the same pigment as the outer wall.
  for (const [start,end] of [[area.x,bounds.x-12],[area.x+area.w,bounds.x+bounds.w+12]]) {
    const g=ctx.createLinearGradient(start,0,end,0)
    g.addColorStop(0,stone.deep);g.addColorStop(1,stone.deep+'00')
    ctx.fillStyle=g;ctx.fillRect(Math.min(start,end),area.y,Math.abs(start-end),area.h)
  }
  for (const [start,end] of [[area.y+area.h,bounds.y+bounds.h+5],[area.y,bounds.y-4]]) {
    if (start===area.y && region!=='belfry') continue
    const g=ctx.createLinearGradient(0,start,0,end)
    g.addColorStop(0,stone.deep);g.addColorStop(1,stone.deep+'00')
    ctx.fillStyle=g;ctx.fillRect(area.x,Math.min(start,end),area.w,Math.abs(start-end))
  }
  ctx.restore()
}
