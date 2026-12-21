import type { Place,Category } from '../core/types'
import {destinations} from './cities.ts'
import data from './places.json' with {type:'json'}

const kinds:Record<string,[Category,number,string[],string]>={
  馆:['sight',100,['历史','室内'],'预留一段完整的室内参观时间，出发前核对预约和闭馆日。'],
  古:['sight',85,['历史','拍照'],'适合慢慢看建筑细节与沿途介绍，提前核实入场时间。'],
  街:['fun',60,['拍照','购物'],'步行串起沿街店铺和支巷，给临时停留留些余量。'],
  园:['rest',55,['自然','亲子'],'在两段参观之间安排一段舒缓的户外漫步。'],
  景:['sight',60,['拍照','历史'],'可作为片区散步的起点，现场确认适合拍照的位置。'],
  夜:['fun',55,['夜游','拍照'],'建议傍晚前后到达，提前确认返程交通。'],
  食:['food',60,['美食','购物'],'附近可安排用餐，预留等位时间，按实际营业情况选择。']
}
export const catalog:Place[]=destinations.flatMap(city=>city.clusters.flatMap(([district,...spots],d)=>
  spots.map(([name,lat,lng,key],i)=>{
    const [category,duration,tags,reason]=kinds[key]
    return {id:city.code+'-'+d+'-'+i,city:city.name,district,name,lat,lng,category,duration,tags,reason,
      indoor:key==='馆',rating:4,priceLevel:1 as const,ticket:0,
      open:{start:540,end:key==='馆'?1020:1260,state:'pending' as const,note:'出发前请另行核对。'}}
  })))
// 保留早期行程的地点 ID，旧目录不再参与新路线规划。
export const PLACES:Place[]=[...catalog,...(data as Place[]).map(p=>({...p,city:'成都'}))]
export const placesFor=(name:string)=>catalog.filter(p=>p.city===name)
export const cityOf=(id:string)=>PLACES.find(p=>p.id===id)?.city
export const INTEREST_TAGS=[...new Set(catalog.flatMap(p=>p.tags))]
