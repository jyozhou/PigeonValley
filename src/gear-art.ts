import { heldInstrumentArt, paintInstrument } from './instrument-art.ts'
import type { Offer } from './save.ts'

export function drawGearGlyph(ctx:CanvasRenderingContext2D,x:number,y:number,slot:Offer['slot'],id:string,color:string,size:number) {
  if (!id) return
  const art=slot==='accessory' ? undefined : heldInstrumentArt(id)
  if(art){
    const scale=size/Math.max(art.width,art.height)
    paintInstrument(ctx,art,x-art.width*scale/2,y-art.height*scale/2,scale)
  } else {
    ctx.fillStyle=color
    ctx.fillRect(x-size/4,y-size/4,size/2,size/2)
  }
}
