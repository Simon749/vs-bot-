import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import type { AppInfo } from '@shared/ipc'

export function DashboardView(): JSX.Element {
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    window.humanCode
      .getAppInfo()
      .then(setInfo)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Unavailable'))
  }, [])

  return (
    <>
      <header className="topbar">
        <div>
          <p className="eyebrow">PHASE 1 · FOUNDATION</p>
          <h2>Workspace overview</h2>
        </div>
        <span className="status"><i /> {error ? 'Error' : 'System ready'}</span>
      </header>

      <section className="card">
        <p className="eyebrow">APPLICATION</p>
        {error && <p className="error">{error}</p>}
        {info && (
          <dl className="facts">
            <dt>Version</dt><dd>{info.version}</dd>
            <dt>Platform</dt><dd>{info.platform}</dd>
            <dt>Packaged</dt><dd>{info.isPackaged ? 'yes' : 'no (development)'}</dd>
          </dl>
        )}
      </section>

      <section className="card">
        <p className="eyebrow">IMPLEMENTATION STATUS</p>
        <p className="muted small">
          Foundation only. No VS Code, typing, browser or Python automation runs in this build.
          See docs/PROGRESS_TRACKER.md for the exact status of each task.
        </p>
      </section>
    </>
  )
}
