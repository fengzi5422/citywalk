import { useState } from 'react'
import {destinations,type Destination} from '../data/cities'
import { INTEREST_TAGS } from '../data/places'
import { findTemplate } from '../data/templates'
import type { Pace, Prefs } from '../core/types'
import { PACE_CONF, paceHint } from '../core/scheduler'
import { Back } from '../components/Icons'

type Props = {
  city:Destination
  chooseCity:(value:string)=>void
  templateId?: string | null
  onBack: () => void
  onDone: (prefs: Prefs, start: Date, templateId?: string | null) => void
}

function localDate(offset: number) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}

const PACES: Pace[] = ['easy', 'normal', 'packed']
const ARRIVALS = [9 * 60, 11 * 60, 14 * 60]
const DEPARTURES = [15 * 60, 17 * 60, 19 * 60]

export default function Create({ city,chooseCity,templateId, onBack, onDone }: Props) {
  const tpl = templateId?.startsWith(city.code+"-")?findTemplate(templateId):undefined
  const [step, setStep] = useState(0)
  const [departure, setDeparture] = useState(() => localDate(1))
  const [prefs, setPrefs] = useState<Prefs>({
    city: city.name,
    days: tpl?.days ?? 2,
    pace: tpl?.pace ?? 'easy',
    arrivalTime: 11 * 60,
    arrivalPlace: city.station,
    departureTime: 17 * 60,
    departurePlace: city.station,
    interests: tpl?.interests ?? ['历史', '美食'],
    budget: [300, 600],
    mustGo: [],
    bookings: [],
    lodging: city.lodging,
    lodgingAssumed: true,
  })

  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setPrefs((p) => ({ ...p, [k]: v }))

  const toggleInterest = (t: string) =>
    setPrefs((p) => {
      if (p.interests.includes(t)) return { ...p, interests: p.interests.filter((x) => x !== t) }
      if (p.interests.length >= 5) return p
      return { ...p, interests: [...p.interests, t] }
    })

  const invalidDate = !departure || departure < localDate(0)
  const shortWindow = prefs.days === 1 && prefs.departureTime - prefs.arrivalTime < 240

  return (
    <div className="page">
      <div className="nav" style={{ height: 48 }}>
        <button className="ic plain" aria-label="返回" onClick={() => (step === 0 ? onBack() : setStep(step - 1))}>
          <Back />
        </button>
        <div className="ttl">创建行程</div>
        <div className="step">{step + 1} / 3</div>
      </div>
      <div className="steps">
        <i className="on" />
        <i className={step >= 1 ? 'on' : ''} />
        <i className={step >= 2 ? 'on' : ''} />
      </div>

      <div className="page-body">
        <div className="form">
          {step === 0 && (
            <>
              <h1 className="h-l" style={{ marginTop: 20 }}>先说说这趟旅行</h1>
              <p className="sub" style={{ marginTop: 6 }}>
                {tpl ? `套用「${tpl.name}」，下面已按模板填好，可以改。` : '只填必填项也能出稿，其余可以之后补。'}
              </p>

              <div className="field">
                <p className="lb">目的地</p>
                <select className="inputrow" aria-label="目的地" value={city.name} onChange={e=>chooseCity(e.target.value)}>{destinations.map(c=><option key={c.code}>{c.name}</option>)}</select>
              </div>

              <div className="field">
                <label className="lb" htmlFor="start-date">到达日期</label>
                <input id="start-date" type="date" className="inputrow" min={localDate(0)}
                  value={departure} onChange={e => setDeparture(e.target.value)} />
                {invalidDate && <p role="alert">请选择今天或以后的日期。</p>}
                <label className="lb" htmlFor="day-count">停留天数</label>
                <select id="day-count" className="inputrow" value={prefs.days}
                  onChange={e => set('days', Number(e.target.value))}>
                  {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} 天</option>)}
                </select>
              </div>

              <div className="field">
                <p className="lb">旅行节奏</p>
                <div className="seg">
                  {PACES.map((p) => (
                    <button
                      key={p}
                      className={`s${prefs.pace === p ? ' on' : ''}`}
                      onClick={() => set('pace', p)}
                    >
                      <b>{PACE_CONF[p].label}</b>
                      <span>{PACE_CONF[p].maxActivities} 个主要活动</span>
                    </button>
                  ))}
                </div>
                <p className="hint">{paceHint[prefs.pace]}。</p>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h1 className="h-l" style={{ marginTop: 20 }}>什么时候到，什么时候走</h1>
              <p className="sub" style={{ marginTop: 6 }}>这两个时间决定了每天真正能用的小时数。</p>

              <div className="field">
                <p className="lb">到达</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  {ARRIVALS.map((t) => (
                    <button
                      key={t}
                      className={`inputrow${prefs.arrivalTime === t ? '' : ' dashed'}`}
                      style={{
                        flex: 1,
                        background: prefs.arrivalTime === t ? 'var(--green-soft)' : '#fff',
                        justifyContent: 'center',
                      }}
                      onClick={() => set('arrivalTime', t)}
                    >
                      <span>{String(Math.floor(t / 60)).padStart(2, '0')}:00</span>
                    </button>
                  ))}
                </div>
                <p className="hint">从{city.station}出发。出站与寄存按 50 分钟预留。</p>
              </div>

              <div className="field">
                <p className="lb">离开</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  {DEPARTURES.map((t) => (
                    <button
                      key={t}
                      className={`inputrow${prefs.departureTime === t ? '' : ' dashed'}`}
                      style={{
                        flex: 1,
                        background: prefs.departureTime === t ? 'var(--green-soft)' : '#fff',
                        justifyContent: 'center',
                      }}
                      onClick={() => set('departureTime', t)}
                    >
                      <span>{String(Math.floor(t / 60)).padStart(2, '0')}:00</span>
                    </button>
                  ))}
                </div>
                <p className="hint">最后一天会预留 60 分钟前往车站。</p>
              </div>

              <div className="field">
                <p className="lb">住宿</p>
                <button className="inputrow dashed" onClick={() => set('lodgingAssumed', !prefs.lodgingAssumed)}>
                  <span style={{ color: prefs.lodgingAssumed ? 'var(--ink-3)' : 'var(--ink)' }}>
                    {prefs.lodgingAssumed ? '还没定' : prefs.lodging}
                  </span>
                  <span className="r">{prefs.lodgingAssumed ? '按'+city.lodging+'估算' : '已确定'}</span>
                </button>
                <p className="hint">
                  {prefs.lodgingAssumed
                    ? '暂按'+city.lodging+'片区安排住宿。'
                    : '住宿区域为'+city.lodging+'。'}
                </p>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="h-l" style={{ marginTop: 20 }}>你想怎么玩</h1>
              <p className="sub" style={{ marginTop: 6 }}>多选，最多五个（已选 {prefs.interests.length}）。</p>

              <div className="field">
                <p className="lb">兴趣</p>
                <div className="tags">
                  {INTEREST_TAGS.map((t) => {
                    const on = prefs.interests.includes(t)
                    return (
                      <button key={t} className={`t2${on ? ' on' : ''}`} onClick={() => toggleInterest(t)}>
                        {t}
                        {on && (
                          <span className="d">
                            <i className="f" /><i className="f" /><i />
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="field">
                <p className="lb">人均预算（不含住宿与大交通）</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  {([[300, 600], [600, 1000], [1000, 2000]] as [number, number][]).map((b) => (
                    <button
                      key={b[0]}
                      className={`inputrow${prefs.budget[0] === b[0] ? '' : ' dashed'}`}
                      style={{
                        flex: 1,
                        justifyContent: 'center',
                        background: prefs.budget[0] === b[0] ? 'var(--green-soft)' : '#fff',
                        fontSize: 12.5,
                      }}
                      onClick={() => set('budget', b)}
                    >
                      <span>￥{b[0]}–{b[1]}</span>
                    </button>
                  ))}
                </div>
              </div>

            </>
          )}
        </div>
      </div>

      <div className="footbtn">
        {step < 2 ? (
          <button className="btn-primary" disabled={invalidDate || (step === 1 && shortWindow)}
            onClick={() => setStep(step + 1)}>
            {step === 1 && shortWindow ? '单日行程请至少预留 4 小时' : '下一步 · '} {step === 0 ? '填时间' : shortWindow ? '' : '选偏好'}
          </button>
        ) : (
          <>
            <button className="btn-primary" disabled={invalidDate || shortWindow} onClick={() => onDone(prefs, new Date(departure + 'T12:00:00'), tpl?.id ?? null)}>
              生成 {prefs.days} 天行程
            </button>
            <p className="note">本机生成 · 交通与停留时间为估算，票价和开放时间请另行核实</p>
          </>
        )}
      </div>
    </div>
  )
}
