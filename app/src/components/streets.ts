import L from 'leaflet'
import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'

// 512 px tiles use one level below Leaflet's 256 px grid. Draw with Canvas
// so the map also works on phones and in browsers without WebGL.
async function source(signal:AbortSignal) {
  const response=await fetch('https://tiles.openfreemap.org/planet',{signal,credentials:'omit'})
  const template=(await response.json()).tiles?.[0]
  if(typeof template!=='string'||!template.startsWith('https://tiles.openfreemap.org/planet/'))throw Error('source')
  return template
}

function paint(canvas:HTMLCanvasElement,tile:VectorTile,zoom:number){
  const ctx=canvas.getContext('2d')!
  ctx.scale(2,2)
  ctx.fillStyle='#f1efe8'
  ctx.fillRect(0,0,512,512)
  ctx.lineJoin='round'
  ctx.lineCap='round'
  const labels:{x:number;y:number;text:string}[]=[]
  const major=['motorway','trunk','primary','secondary']
  let roads=0,water=0
  for(const key of ['landcover','landuse','park','water','waterway','transportation','transportation_name','place']){
    const layer=tile.layers[key]
    if(!layer)continue
    for(let i=0;i<layer.length;i++){
      const f=layer.feature(i)
      const scale=512/f.extent
      const kind=String(f.properties.class)
      const big=major.includes(kind)
      const street=key==='transportation'
      if(key==='landuse'&&!['grass','recreation_ground','cemetery','forest','village_green'].includes(kind))continue
      if(street&&(f.type!==2||['rail','aerialway','ferry'].includes(kind)))continue
      if(street&&zoom<13&&!big&&kind!=='tertiary')continue
      if(key==='transportation_name'||key==='place'){
        if(key==='transportation_name'&&!big&&zoom<14)continue
        const text=String(f.properties['name:zh']||f.properties.name||'')
        if(!text||text.length>10)continue
        const path=f.loadGeometry()[0]
        if(!path?.length)continue
        const pt=path[Math.floor(path.length/2)]
        const x=pt.x*scale,y=pt.y*scale
        if(x<text.length*6||512-x<text.length*6||y<12||y>500)continue
        if(labels.some(l=>l.text===text||(Math.abs(x-l.x)<95&&Math.abs(y-l.y)<50)))continue
        labels.push({x,y,text})
        continue
      }
      ctx.beginPath()
      for(const path of f.loadGeometry()){
        path.forEach((p,j)=>j===0?ctx.moveTo(p.x*scale,p.y*scale):ctx.lineTo(p.x*scale,p.y*scale))
      }
      if(f.type===3){
        ctx.fillStyle=key==='water'?'#a5d4e4':'#cce4c5'
        ctx.fill('evenodd')
        if(key==='water')water++
      }else if(f.type===2){
        ctx.lineWidth=street?(big?3:kind==='tertiary'?2:1.4):1.5
        ctx.strokeStyle=street?(big?'#f4cb91':'#fff'):'#a5d4e4'
        ctx.stroke()
        if(street)roads++
      }
    }
  }
  ctx.font="12px 'Noto Sans SC Variable', sans-serif"
  ctx.textAlign='center'
  ctx.lineWidth=3
  ctx.strokeStyle='#ffffffdd'
  ctx.fillStyle='#586c69'
  for(const {x,y,text} of labels){ctx.strokeText(text,x,y);ctx.fillText(text,x,y)}
  canvas.dataset.roads=String(roads)
  canvas.dataset.water=String(water)
}

export class Streets extends L.GridLayer{
  private controller=new AbortController()
  private url=source(this.controller.signal)
  constructor(){
    super({tileSize:512,keepBuffer:1,updateWhenIdle:true,maxNativeZoom:15})
    this.on('remove',()=>this.controller.abort())
  }
  protected createTile(coords:L.Coords,done:L.DoneCallback){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=1024
    const signal=this.controller.signal
    this.url.then(async template=>{
      const url=template.replace('{x}',String(coords.x)).replace('{y}',String(coords.y)).replace('{z}',String(coords.z-1))
      const res=await fetch(url,{signal,credentials:'omit'})
      if(!res.ok)throw Error('tile')
      const bytes=new Uint8Array(await res.arrayBuffer())
      if(signal.aborted)return
      paint(canvas,new VectorTile(new PbfReader(bytes)),coords.z)
      done(undefined,canvas)
    }).catch(err=>{if(!signal.aborted)done(err,canvas)})
    return canvas
  }
}
