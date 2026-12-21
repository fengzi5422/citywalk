import type { Prefs } from '../core/types'

type RouteTemplate = Pick<Prefs, 'days' | 'pace' | 'interests'> & {
  id: string; name: string; summary: string; grad: string; placeIds: string[]
}

export const TEMPLATES: RouteTemplate[] = [
  {
    id: 'tpl-classic', name: '老城两日 · 经典', days: 2, pace: 'easy',
    summary: '老城与武侯 · 庭院、茶馆与锦里夜色',
    interests: ['历史', '茶馆', '夜游'],
    placeIds: ['p-museum', 'p-kuanzhai', 'p-tea', 'p-wuhou', 'p-jinli'],
    grad: 'linear-gradient(125deg,#37685d,#99b8a0)',
  },
  {
    id: 'tpl-food', name: '吃货半日 · 玉林', days: 1, pace: 'normal',
    summary: '从小面到甜水 · 在街角慢慢逛',
    interests: ['美食', '拍照'],
    placeIds: ['p-noodles', 'p-sweet', 'p-lane', 'p-cafe'],
    grad: 'linear-gradient(125deg,#934837,#e9ab70)',
  },
]
export const findTemplate = (id?: string | null) => TEMPLATES.find(t => t.id === id) ?? destinations.flatMap(routesFor).find(t=>t.id===id)

import { destinations, type Destination } from './cities.ts'
export function routesFor(city:Destination):RouteTemplate[]{
  return [0,2,4].map((n,i)=>{
    const cluster=city.clusters[n]
    const days=i===2?1:2
    return {id:city.code+'-route-'+n,name:cluster[0]+(days===1?' · 一日':' · 两日'),
      summary:cluster[1][0]+' → '+cluster[2][0]+(days===2?' → '+city.clusters[n+1][1][0]:''),
      days,pace:i===0?'easy':'normal',interests:i===0?['历史','拍照']:i===1?['美食','历史']:['自然','拍照'],
      placeIds:Array.from({length:days},(_,d)=>[0,1,2].map(j=>city.code+'-'+(n+d)+'-'+j)).flat(),
      grad:['linear-gradient(125deg,#23584e,#8eb4a1)','linear-gradient(125deg,#98452e,#edbb89)','linear-gradient(130deg,#385876,#a2bfd2)'][i]}
  })
}
