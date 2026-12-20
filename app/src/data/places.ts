import type { Place } from '../core/types'
import data from './places.json'

// 演示目录：坐标、价格、评分和营业时间均为模拟值。
export const CITY = {
  name: '成都', en: 'CHENGDU',
  lead: '从老城的院落走到玉林的街角。以下为路线演示，地点、评分、时间与价格不能作为实际出行依据。',
}
export const PLACES = data as Place[]
export const DISTRICTS = [...new Set(PLACES.map(p => p.district))]
export const INTEREST_TAGS = [...new Set(PLACES.flatMap(p => p.tags))]
