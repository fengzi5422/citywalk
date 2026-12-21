import { useState } from 'react'
import type { Destination } from '../data/cities'
import { placesFor } from '../data/places'
import { Back, Building, Bowl, Cup, Ticket } from '../components/Icons'
import { Skyline, gradOf } from '../components/Art'
import { routesFor } from '../data/templates'

type Props = {
  city:Destination
  onBack: () => void
  onPlace: (id: string) => void
  onCreate: (templateId?: string) => void
}

const CATS = [
  { key: 'sight', label: '景点', icon: <Building /> },
  { key: 'food', label: '美食', icon: <Bowl /> },
  { key: 'fun', label: '娱乐', icon: <Ticket /> },
  { key: 'rest', label: '休息', icon: <Cup /> },
]

export default function CityScreen({ city,onBack, onPlace, onCreate }: Props) {
  const CITY=city
  const PLACES=placesFor(city.name)
  const DISTRICTS=[...new Set(PLACES.map(p=>p.district))]
  const TEMPLATES=routesFor(city)
  const [district, setDistrict] = useState('')
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')
  const visible = PLACES.filter(p =>
    (!district || p.district === district) && (!category || p.category === category) &&
    [p.name, p.district, ...p.tags].some(value => value.includes(query.trim()))
  ).sort((a, b) => b.rating - a.rating)
  const reset = () => { setQuery(''); setDistrict(''); setCategory('') }
  return (
    <div style={{ paddingBottom: 20 }}>
      <div className="citycover">
        <Skyline opacity={0.2} />
        <div className="nav" style={{ position: 'relative', zIndex: 3 }}>
          <button className="ic" onClick={onBack} aria-label="返回">
            <Back />
          </button>
          <span />
        </div>
        <div className="txt">
          <p className="k">{CITY.en}</p>
          <p className="n">{CITY.name}</p>
        </div>
      </div>

      <div className="pad">
        <p className="bodytext" style={{ margin: '14px 0 0' }}>{CITY.lead}</p>
        <div className="stats">
          <div><b>{PLACES.length}</b><span>地点</span></div>
          <div><b>{TEMPLATES.length}</b><span>路线</span></div>
          <div><b>{DISTRICTS.length}</b><span>片区</span></div>
          <div><b>2–3</b><span>建议天数</span></div>
        </div>
      </div>

      <div className="pad" style={{ marginTop: 4 }}>
        <input className="place-search" type="search" aria-label="搜索地点、片区或兴趣"
          placeholder="搜索地点、片区或兴趣" value={query} onChange={e => setQuery(e.target.value)} />
        <div className="chips">
          {['', ...DISTRICTS].map(d => (
            <button key={d} aria-pressed={d === district} className={d === district ? 'chip on' : 'chip'}
              onClick={() => setDistrict(d)}>{d || '全部片区'}</button>
          ))}
        </div>
      </div>

      <div className="pad" style={{ marginTop: 18 }}>
        <div className="block-title" style={{ marginTop: 0 }}>按类型找</div>
        <div className="catgrid">
          {CATS.map((c) => (
            <button key={c.key} className="cat" aria-pressed={c.key === category}
              onClick={() => setCategory(category === c.key ? '' : c.key)}>
              {c.icon}
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="pad" style={{ marginTop: 20 }}>
        <div className="sec-row" style={{ margin: '0 0 6px' }}>
          <h2 aria-live="polite">找到 {visible.length} 个地点</h2>
          <button className="plain" onClick={reset}>清空筛选</button>
        </div>
        {visible.length === 0 && <p className="hint">没有匹配的地点。试试其他关键词或清空筛选。</p>}
        {visible.map((p) => (
          <button key={p.id} className="place" onClick={() => onPlace(p.id)}>
            <div className="pt" style={{ background: gradOf(p.id), width: 44, height: 44 }} />
            <div className="txt">
              <b>{p.name}</b>
              <span>{p.district} · {p.tags.join(' / ')}</span>
            </div>
            <div className="meta">{p.duration} 分</div>
          </button>
        ))}
      </div>
      <div className="pad" style={{ marginTop: 18 }}>
        <div className="sec-row" style={{ margin: '0 0 10px' }}>
          <h2>路线模板</h2>
          <span>全部</span>
        </div>
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            className="route"
            style={{ width: '100%', marginBottom: 8 }}
            onClick={() => onCreate(t.id)}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <b style={{ margin: 0 }}>{t.name}</b>
              <span style={{ fontSize: 11, color: 'var(--green)' }}>套用</span>
            </div>
            <span style={{ marginTop: 4, display: 'block' }}>{t.summary}</span>
          </button>
        ))}
      </div>

    </div>
  )
}
