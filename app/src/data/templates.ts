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
export const findTemplate = (id?: string | null) => TEMPLATES.find(t => t.id === id)
