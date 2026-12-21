import { useState } from 'react'
import { PLACES } from '../data/places'
import type { DayPlan } from '../core/types'
import { fmt, short } from '../core/time'
import { transportLabel } from '../core/scheduler'
import type { BaseMapSetting } from '../core/mapConfig'
import CityAtlas from './CityAtlas'

type Props = {
  day: DayPlan
  onPlace: (id: string) => void
  basemap: BaseMapSetting
  onBasemapChange?: (next: BaseMapSetting) => void
}

export default function DayMap({ day, onPlace, basemap, onBasemapChange }: Props) {
  const [selection, setSel] = useState(0)


  const pts = day.items
    .filter((i) => i.placeId)
    .map((i) => ({ item: i, place: PLACES.find((p) => p.id === i.placeId)! }))
    .filter((x) => x.place)

  const sel = pts[selection] ? selection : 0
  const current = pts[sel]

  return (
    <div>
      <div className="pad"><CityAtlas places={pts.map(p=>p.place)} onPlace={onPlace} onSelect={setSel} selected={sel} basemap={basemap}/></div>

      {current && (
        <div className="pad" style={{ marginTop: 10 }}>
          <button
            className="mapcard"
            onClick={() => onPlace(current.place.id)}
            style={{
              position: 'static', left: 'auto', right: 'auto', bottom: 'auto',
              width: '100%', boxShadow: 'none', border: '1px solid var(--line)', textAlign: 'left',
            }}
          >
            <span className="num" style={{ background: '#C7633B' }}>{sel + 1}</span>
            <span className="tx">
              <b>{current.place.name}</b>
              <span>{fmt(current.item.start)} 到达 · 建议 {short(current.item.duration)}</span>
            </span>
            <span className="go">详情</span>
          </button>
        </div>
      )}

      <div className="pad" style={{ marginTop: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="block-title" style={{ margin: 0 }}>当天顺序</span>
          <span style={{ fontSize: 11, color: 'var(--ink-3)' }}>可缩放拖拽 · 点编号切换</span>
        </div>
        {pts.map((p, i) => (
          <button
            key={p.item.id}
            className="place"
            style={{ padding: '10px 0' }}
            onClick={() => setSel(i)}
          >
            <div
              className="pt"
              style={{
                width: 34, height: 34, borderRadius: 9,
                background: i === sel ? '#C7633B' : 'var(--green-soft)',
                color: i === sel ? '#fff' : 'var(--green-deep)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 600,
              }}
            >
              {i + 1}
            </div>
            <div className="txt" style={{ marginLeft: 2 }}>
              <b style={{ fontSize: 13 }}>{p.place.name}</b>
              <span style={{ fontSize: 11 }}>{fmt(p.item.start)} · {short(p.item.duration)}</span>
            </div>
            <div className="meta">
              {p.item.fromPrev ? `${transportLabel[p.item.fromPrev.mode]} ${p.item.fromPrev.minutes}′` : '起点'}
            </div>
          </button>
        ))}
      </div>

    </div>
  )
}
