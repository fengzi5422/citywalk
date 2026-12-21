import type { BaseMapSetting } from '../core/mapConfig'
import { useState } from 'react'
import CityAtlas from '../components/CityAtlas'
import { destinations, type Destination } from '../data/cities'
import { placesFor } from '../data/places'
import type { Trip } from '../core/types'
import { Arrow, Chevron, Pin, Search } from '../components/Icons'
import { Skyline, Waves, gradOf } from '../components/Art'
import { routesFor } from '../data/templates'
import { short } from '../core/time'

type Props = {
  basemap:BaseMapSetting
  city:Destination
  chooseCity:(value:string)=>void
  trips: Trip[]
  onCity: () => void
  onPlace: (id: string) => void
  onCreate: (templateId?: string) => void
  onOpenTrip: (id: string) => void
}

export default function Explore({ basemap,city,chooseCity,trips, onCity, onPlace, onCreate, onOpenTrip }: Props) {
  const [map,setMap]=useState(false)
  const CITY=city
  const PLACES=placesFor(city.name)
  const DISTRICTS=[...new Set(PLACES.map(p=>p.district))]
  const TEMPLATES=routesFor(city)
  const active = trips.find((t) => t.status === 'active') ?? trips.find((t) => t.status === 'ready')
  const featured = [...PLACES].sort((a, b) => b.rating - a.rating).slice(0, 3)

  return (
    <div className="discover" style={{ paddingBottom: 18 }}>
      <div className="nav" style={{ height: 46 }}>
        <label className="loc"><Pin size={15}/><select aria-label="切换城市" value={city.name} onChange={e=>chooseCity(e.target.value)}>{destinations.map(c=><option key={c.code}>{c.name}</option>)}</select></label>
        <button className="atlas-toggle" aria-expanded={map} onClick={()=>setMap(!map)}>{map?'收起地图':'城市地图'}</button>
        <button className="ic plain" onClick={onCity} aria-label="搜索">
          <Search />
        </button>
      </div>

      <div className="pad">
        <h1 className="h-xl" style={{ marginTop: 4 }}>
          {CITY.name}，慢慢走
        </h1>
        <p className="sub" style={{ marginTop: 9 }}>
          {PLACES.length} 个地点 · {TEMPLATES.length} 条路线 · {DISTRICTS.length} 个片区
        </p>

        <div className="destinations">{destinations.map(c=><button key={c.code} onClick={()=>chooseCity(c.name)} aria-pressed={city.code===c.code}>{c.name}</button>)}</div>
        {map&&<CityAtlas basemap={basemap} key={CITY.code} places={PLACES} onPlace={onPlace}/>}
        <div className="hero">
          <div className="glow" />
          <Skyline opacity={0.24} />
          <div className="hero-in">
            <p className="hero-kicker">{CITY.en} · 2 DAYS</p>
            <p className="hero-title">{CITY.lead}</p>
            <div className="hero-tags">
              <span>历史人文</span>
              <span>美食</span>
              <span>夜游</span>
            </div>
            <button className="hero-btn" onClick={() => onCreate()}>
              为我安排两天 <Arrow />
            </button>
          </div>
        </div>
      </div>

      {active && (
        <div className="pad" style={{ marginTop: 14 }}>
          <button
            className="alert info"
            style={{ margin: 0, width: '100%', textAlign: 'left' }}
            onClick={() => onOpenTrip(active.id)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 11.5, lineHeight: 1.6, color: 'var(--green-deep)' }}>
                <b>{active.title}</b> · {active.plan.days.length} 天行程已排好
              </span>
              <Arrow size={13} />
            </span>
          </button>
        </div>
      )}

      <div className="pad">
        <div className="sec-row">
          <h2>主题路线</h2>
          <span>共 {TEMPLATES.length} 条</span>
        </div>
      </div>
      <div className="hscroll">
        {TEMPLATES.map((r) => (
          <button key={r.id} className="route" onClick={() => onCreate(r.id)}>
            <div className="thumb" style={{ background: r.grad }}>
              {r.id === 'tpl-food' ? <Waves /> : <Skyline opacity={0.2} />}
            </div>
            <b>{r.name}</b>
            <span>{r.summary}</span>
          </button>
        ))}
      </div>

      <div className="pad">
        <div className="sec-row">
          <h2>推荐地点</h2>
          <button className="plain" onClick={onCity}>更多地点</button>
        </div>
        {featured.map((p) => (
          <button key={p.id} className="place" onClick={() => onPlace(p.id)}>
            <div className="pt" style={{ background: gradOf(p.id) }} />
            <div className="txt">
              <b>{p.name}</b>
              <span>
                {p.tags[0]} · 建议 {short(p.duration)} · {p.district}
              </span>
            </div>
            <div className="meta">{p.duration} 分</div>
          </button>
        ))}
      </div>
    </div>
  )
}
