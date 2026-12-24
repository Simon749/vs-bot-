import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import type { ProjectRecord } from '@shared/ipc'

export function ProjectsView(): JSX.Element {
  const [projects, setProjects] = useState<ProjectRecord[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    window.humanCode.listProjects().then(setProjects).catch((err: unknown) => setMessage(errorText(err)))
  }, [])

  async function addProject(): Promise<void> {
    setBusy(true)
    setMessage(null)
    try {
      const picked = await window.humanCode.selectProjectFolder()
      if (!picked) return
      const record = await window.humanCode.registerProject(picked)
      setProjects((current) =>
        current.some((p) => p.id === record.id) ? current : [...current, record]
      )
    } catch (err) {
      setMessage(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function removeProject(id: string): Promise<void> {
    try {
      await window.humanCode.removeProject(id)
      setProjects((current) => current.filter((p) => p.id !== id))
    } catch (err) {
      setMessage(errorText(err))
    }
  }

  return (
    <>
      <header className="topbar">
        <div>
          <p className="eyebrow">PROJECTS</p>
          <h2>Project folders</h2>
        </div>
        <button className="primary" onClick={addProject} disabled={busy}>
          {busy ? 'Waiting…' : 'Add project folder'}
        </button>
      </header>

      {message && <p className="error">{message}</p>}

      {projects.length === 0 ? (
        <section className="card">
          <p className="muted">No projects yet. Add a folder containing your HTML, CSS and JavaScript files.</p>
        </section>
      ) : (
        <section className="list">
          {projects.map((project) => (
            <article className="card row" key={project.id}>
              <div>
                <h3>{project.name}</h3>
                <p className="muted path">{project.path}</p>
              </div>
              <button className="ghost" onClick={() => removeProject(project.id)}>Remove</button>
            </article>
          ))}
        </section>
      )}
    </>
  )
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.'
}
