import type { Trip } from './types'
import type { HistoryEvent } from './history'
import { appendHistory, TYPE_LABEL } from './history.ts'

/**
 * 本机数据备份：用户可随时把自己的数据带走，不依赖服务器是否在线。
 * 备份只包含本机内容，不含密码；天地图 key 也不写入备份（属于设备级配置）。
 */
export interface BackupFile {
  app: 'citywalk'
  version: 1
  exportedAt: number
  trips: Trip[]
  saved: string[]
  history: HistoryEvent[]
  stateAt: number
}

export interface BackupInput {
  trips: Trip[]
  saved: string[]
  history: HistoryEvent[]
  stateAt: number
}

export function buildBackup(input: BackupInput): BackupFile {
  return {
    app: 'citywalk',
    version: 1,
    exportedAt: Date.now(),
    trips: input.trips,
    saved: input.saved,
    history: input.history,
    stateAt: input.stateAt,
  }
}

export function downloadBackup(b: BackupFile) {
  const blob = new Blob([JSON.stringify(b, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const stamp = new Date(b.exportedAt)
  const pad = (n: number) => String(n).padStart(2, '0')
  const name = `citywalk-backup-${stamp.getFullYear()}${pad(stamp.getMonth() + 1)}${pad(stamp.getDate())}-${pad(stamp.getHours())}${pad(stamp.getMinutes())}.json`
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const strings = (xs: unknown): xs is string[] =>
  Array.isArray(xs) && xs.every(x => typeof x === 'string')
const id = (v: unknown) => typeof v === 'string' && !!v.trim()
const number = (v: number) => Number.isFinite(v) && v >= 0
const timestamp = (v: number) => Number.isSafeInteger(v) && number(v) && v <= 8640000000000000

function validateTrip(t: Trip, index: number) {
  const fail = (where: string): never => { throw new Error(`第 ${index + 1} 份行程的${where}损坏，未导入`) }
  if (!t || !id(t.id) || !id(t.title) || !id(t.city) || !timestamp(t.updatedAt) || !timestamp(t.createdAt)
    || !['draft', 'ready', 'active', 'done'].includes(t.status) || !strings(t.done) || !strings(t.skipped)) fail('基本信息')
  const p = t.prefs
  if (!p || !id(p.city) || !Number.isInteger(p.days) || p.days < 1 || p.days > 5
    || !['easy', 'normal', 'packed'].includes(p.pace) || !strings(p.mustGo) || !strings(p.interests)
    || !strings([p.arrivalPlace, p.departurePlace, p.lodging]) || typeof p.lodgingAssumed !== 'boolean'
    || !number(p.arrivalTime) || !number(p.departureTime)
    || !Array.isArray(p.budget) || p.budget.length !== 2 || !p.budget.every(number)
    || !Array.isArray(p.bookings) || !p.bookings.every(b => b && id(b.placeId)
      && Number.isInteger(b.dayIndex) && b.dayIndex >= 0 && number(b.time))) fail('偏好设置')
  const plan = t.plan
  if (!plan || !Array.isArray(plan.days) || plan.days.length !== p.days
    || !strings(plan.assumptions) || !strings(plan.warnings) || !Array.isArray(plan.unscheduled)
    || !plan.unscheduled.every(u => u && id(u.placeId) && id(u.name) &&
      ['time', 'closed', 'far', 'budget', 'pending'].includes(u.reason))) fail('行程计划')
  const seen = new Set<string>()
  plan.days.forEach((day, i) => {
    const where = `第 ${i + 1} 天`
    if (!day || day.index !== i || !id(day.date) || !id(day.district) || !day.summary
      || ![day.summary.activities, day.summary.cost, day.summary.transit, day.summary.walk].every(number)
      || !Array.isArray(day.items)) fail(where)
    day.items.forEach((item, j) => {
      const tr = item?.fromPrev
      if (!item || !id(item.id) || seen.has(item.id) || !id(item.name)
        || !['place', 'meal', 'arrival', 'departure', 'transit'].includes(item.kind)
        || !number(item.start) || !number(item.duration)
        || ![item.placeId, item.note, item.warning].every(x => x === undefined || typeof x === 'string')
        || (item.alternatives !== undefined && !strings(item.alternatives))
        || (tr !== undefined && (!tr || !['walk', 'bus', 'metro'].includes(tr.mode)
          || !number(tr.minutes) || !number(tr.distance) || typeof tr.estimated !== 'boolean'))) {
        fail(where + `第 ${j + 1} 项`)
      }
      seen.add(item.id)
    })
  })
}

/** 严格校验：宁可拒绝，也不要把本机数据覆盖成垃圾 */
export function parseBackup(text: string): BackupFile {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('不是合法的 JSON 文件')
  }
  if (!raw || typeof raw !== 'object') throw new Error('备份内容为空')
  const b = raw as Partial<BackupFile>
  if (b.app !== 'citywalk' || b.version !== 1) throw new Error('不是城市自由行的 v1 备份文件')
  if (!Array.isArray(b.trips) || !Array.isArray(b.saved) || !Array.isArray(b.history)) {
    throw new Error('备份缺少行程 / 收藏 / 历史数据')
  }
  b.trips.forEach(validateTrip)
  if (!b.saved.every(id)) throw new Error('备份中的收藏数据不合法')
  if (!b.history.every(h => h && id(h.id) && typeof h.title === 'string' && timestamp(h.createdAt)
    && typeof h.type === 'string' && Object.prototype.hasOwnProperty.call(TYPE_LABEL, h.type) && (h.detail === undefined || typeof h.detail === 'string')
    && (h.tripId === undefined || id(h.tripId)) && (h.synced === undefined || typeof h.synced === 'boolean'))) {
    throw new Error('备份中的历史记录不合法')
  }
  return {
    app: 'citywalk',
    version: 1,
    exportedAt: Number(b.exportedAt) || Date.now(),
    trips: b.trips,
    saved: b.saved,
    history: b.history,
    stateAt: Number(b.stateAt) || 0,
  }
}

export function readFileAsText(file: File): Promise<string> {
  if (file.size > 8 * 1024 ** 2) return Promise.reject(new Error('备份超过 8 MiB，无法直接导入'))
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('文件读取失败'))
    reader.readAsText(file, 'utf-8')
  })
}

/** 导入采用保守合并：同 id 行程取较新者，收藏与历史取并集 */
export function mergeBackupTrips(current: Trip[], incoming: Trip[]): Trip[] {
  const map = new Map<string, Trip>(current.map((t) => [t.id, t]))
  for (const t of incoming) {
    const mine = map.get(t.id)
    if (!mine || t.updatedAt > mine.updatedAt) map.set(t.id, t)
  }
  return [...map.values()].sort((a, b) => b.updatedAt - a.updatedAt)
}

type LocalData = Omit<BackupInput, 'stateAt'>

export function planImport(current: LocalData, incoming: BackupFile) {
  const original = new Map(current.trips.map(t => [t.id, t.updatedAt]))
  const unique = mergeBackupTrips([], incoming.trips)
  const trips = mergeBackupTrips(current.trips, unique)
  const saved = [...new Set([...current.saved, ...incoming.saved])]
  const history = appendHistory(current.history, incoming.history)
  const known = new Set(current.history.map(h => h.id))
  const added = unique.filter(t => !original.has(t.id)).length
  const updated = unique.filter(t => t.updatedAt > (original.get(t.id) ?? Infinity)).length
  const retained = unique.length - added - updated
  const favorites = saved.length - new Set(current.saved).size
  const events = history.filter(h => !known.has(h.id)).length
  const evicted = current.history.length + events - history.length
  const summary = `行程新增 ${added} 份、更新 ${updated} 份、保留本机版本 ${retained} 份。新增收藏 ${favorites} 个、历史 ${events} 条。`
    + (evicted > 0 ? `历史仅保留最近 200 条，将移除本机较早的 ${evicted} 条。` : '')
  return { trips, saved, history, summary, changed: added + updated + favorites + events > 0 }
}

export function persistImport(storage: Storage, entries: [string, string][]) {
  const previous = entries.map(([key]) => storage.getItem(key))
  let written = 0
  try {
    for (const [key, value] of entries) {
      storage.setItem(key, value)
      written++
    }
  } catch {
    while (written > 0) {
      const i = --written
      const key = entries[i][0]
      const value = previous[i]
      if (value === null) storage.removeItem(key)
      else storage.setItem(key, value)
    }
    throw new Error('无法保存备份，请检查浏览器存储空间或访问权限。')
  }
}
