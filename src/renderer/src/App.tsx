import { useState } from 'react'
import type { JSX } from 'react'
import { ProjectsView } from './components/ProjectsView'
import { SettingsView } from './components/SettingsView'
import { DashboardView } from './components/DashboardView'

type View = 'dashboard' | 'projects' | 'typing'

const NAV: { id: View; label: string; phase: string | null }[] = [
  { id: 'dashboard', label: 'Dashboard', phase: null },
  { id: 'projects', label: 'Projects', phase: null },
  { id: 'typing', label: 'Typing Studio', phase: 'Phase 3' }
]

export default function App(): JSX.Element {
  const [view, setView] = useState<View>('dashboard')

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand-mark">HC</div>
        <h1>HumanCode<br />Studio</h1>
        <p className="muted">Desktop coding workflow automation</p>
        <nav>
          {NAV.map((item) => (
            <button
              key={item.id}
              className={`nav-item${view === item.id ? ' active' : ''}`}
              onClick={() => setView(item.id)}
            >
              {item.label}
              {item.phase && <span className="tag">{item.phase}</span>}
            </button>
          ))}
        </nav>
      </aside>

      <section className="content">
        {view === 'dashboard' && <DashboardView />}
        {view === 'projects' && <ProjectsView />}
        {view === 'typing' && <SettingsView />}
      </section>
    </main>
  )
}
