import { Bookmark, Calendar, Compass, User } from './Icons'

export type TabKey = 'explore' | 'list' | 'saved' | 'me'

export function TabBar({ active, onChange }: { active: TabKey; onChange: (t: TabKey) => void }) {
  const items: { key: TabKey; label: string; icon: JSX.Element }[] = [
    { key: 'explore', label: '探索', icon: <Compass size={21} /> },
    { key: 'list', label: '行程', icon: <Calendar size={21} /> },
    { key: 'saved', label: '收藏', icon: <Bookmark size={21} /> },
    { key: 'me', label: '我的', icon: <User size={21} /> },
  ]
  return (
    <nav className="tabbar">
      {items.map((it) => (
        <button
          key={it.key}
          className={`tab${active === it.key ? ' on' : ''}`}
          onClick={() => onChange(it.key)}
        >
          {it.icon}
          <span>{it.label}</span>
        </button>
      ))}
    </nav>
  )
}
