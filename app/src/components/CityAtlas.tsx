import {Streets} from './streets'
import {useEffect,useRef,useState} from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type {Place} from '../core/types'
import {tiandituTiles, AUDIT_NO, type BaseMapSetting} from '../core/mapConfig'

type Props={places:Place[];onPlace:(id:string)=>void;selected?:number;onSelect?:(n:number)=>void;basemap?:BaseMapSetting}

export default function CityAtlas({places,onPlace,selected,onSelect,basemap}:Props){
  const div=useRef<HTMLDivElement>(null)
  const map=useRef<L.Map>()
  const pins=useRef<L.Marker[]>([])
  const [choice,setChoice]=useState(0)
  const [offline,setOffline]=useState(basemap?.mode==='schematic'||!navigator.onLine)
  const [failed,setFailed]=useState(false)
  const [retry,setRetry]=useState(0)
  const index=selected??choice
  const route=!!onSelect
  const ids=places.map(p=>p.id).join(',')
  const token=basemap?.mode==='tianditu'?basemap.tk:''
  const focus=places[index]??places[0]
  const active=useRef(index)
  active.current=index
  const pick=useRef(onSelect)
  pick.current=onSelect
  function fit(){
    if(map.current&&places.length)map.current.fitBounds(places.map(p=>[p.lat,p.lng] as L.LatLngTuple),{padding:[36,40],maxZoom:15,animate:false})
  }
  useEffect(()=>{
    if(!div.current||!places.length)return
    const host=div.current
    const m=L.map(host,{scrollWheelZoom:false,zoomControl:true,attributionControl:false,minZoom:3,maxZoom:18,zoomAnimation:false})
    map.current=m
    fit()
    let timer:number|undefined
    if(!offline){
      let loaded=0
      const layer=token?L.tileLayer(tiandituTiles('vec',token),{maxZoom:18,keepBuffer:1,updateWhenIdle:true}):new Streets()
      const fail=()=>{if(!loaded&&map.current===m){setFailed(true);setOffline(true)}}
      layer.on('tileload',()=>{loaded++}).on('load',fail).addTo(m)
      if(token)L.tileLayer(tiandituTiles('cva',token)).addTo(m)
      timer=window.setTimeout(fail,12000)
    }
    if(route)L.polyline(places.map(p=>[p.lat,p.lng]),{weight:4,color:'#17564e',dashArray:'7 6',interactive:false}).addTo(m)
    const group=L.layerGroup().addTo(m)
    const draw=()=>{
      group.clearLayers()
      pins.current=[]
      const used=new Set<number>()
      places.forEach((p,i)=>{
        if(used.has(i))return
        const point=m.latLngToLayerPoint([p.lat,p.lng])
        const nearby=places.filter((q,j)=>{
          if(used.has(j)||j<i||route||m.getZoom()>=17)return false
          if(point.distanceTo(m.latLngToLayerPoint([q.lat,q.lng]))>35)return false
          used.add(j)
          return true
        })
        const cluster=nearby.length>1
        const title=cluster?nearby.length+' 个地点 · 放大查看':p.name
        const bounds=L.latLngBounds(nearby.map(q=>[q.lat,q.lng]))
        const marker=L.marker(cluster?bounds.getCenter():[p.lat,p.lng],{title,alt:title,
          icon:L.divIcon({className:cluster?'pin-index grouped':'pin-index',html:cluster?'×'+nearby.length:String(i+1),iconSize:[30,30]})}).addTo(group)
        const label=document.createElement('span')
        label.textContent=title
        marker.bindTooltip(label,{direction:'top',offset:[0,-16]})
        if(cluster){
          marker.on('click',()=>m.fitBounds(bounds,{padding:[48,48],maxZoom:17,animate:false}))
        }else{
          pins.current[i]=marker
          marker.on('click',()=>{setChoice(i);pick.current?.(i);marker.openTooltip()})
        }
      })
      pins.current[active.current]?.getElement()?.classList.add('selected')
    }
    draw()
    m.on('zoomend',draw)
    const observer=new ResizeObserver(()=>{m.invalidateSize({pan:false});fit()})
    observer.observe(host)
    return ()=>{observer.disconnect();window.clearTimeout(timer);map.current=undefined;m.off('zoomend',draw);m.remove()}
  },[ids,offline,retry,token,route])
  useEffect(()=>{
    pins.current.forEach((p,i)=>{
      p.getElement()?.classList.toggle('selected',i===index)
      p.setZIndexOffset(i===index?900:0)
    })
    const marker=pins.current[index]
    if(marker&&map.current){
      if(!map.current.getBounds().contains(marker.getLatLng()))map.current.panTo(marker.getLatLng())
      marker.openTooltip()
    }
  },[index,ids,offline,retry])
  if(!focus)return <p className="hint">这一天还没有地点，可从收藏中添加。</p>
  return <section className="atlas" aria-label={route?'当日路线地图':'城市地点地图'}>
    <div className="map-tools">
      <button onClick={fit}>显示全部</button>
      <button onClick={()=>{setFailed(false);setOffline(!offline);setRetry(x=>x+1)}}>{offline?'加载街道':'只看点位'}</button>
    </div>
    <div className="map-frame">
      <div ref={div} className="live-map"/>
      <div className="credit">{offline?'点位示意 · 无街道底图':token?'底图 © 天地图 '+AUDIT_NO:<><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></>}</div>
    </div>
    <p className="hint" role="status">{failed?'底图暂不可达，已保留可缩放点位。':''}{route?'虚线只表示顺序，非导航路线。':'点 × 数字放大片区，点编号查看地点。'}位置为片区参考。</p>
    {!route&&<select className="map-picker" aria-label="定位地点" value={index} onChange={e=>{
      const next=Number(e.target.value),p=places[next]
      setChoice(next)
      map.current?.setView([p.lat,p.lng],16,{animate:false})
      pins.current[next]?.openTooltip()
    }}>{places.map((p,i)=><option key={p.id} value={i}>{i+1}　{p.name} · {p.district}</option>)}</select>}
    {!route&&<button className="atlas-detail" onClick={()=>onPlace(focus.id)}>查看{focus.name}详情　›</button>}
  </section>
}
