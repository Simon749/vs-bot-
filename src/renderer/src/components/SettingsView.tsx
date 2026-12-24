import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import type { TypingSettings, TypingProfile, ExecutionMode } from '@shared/ipc'
import { SETTING_BOUNDS } from '@shared/settings-rules'

type NumericKey = 'charactersPerMinute' | 'linePauseMs' | 'filePauseMs' | 'thinkingPauseMs'

const NUMERIC_FIELDS: { key: NumericKey; label: string; unit: string }[] = [
  { key: 'charactersPerMinute', label: 'Characters per minute', unit: 'CPM' },
  { key: 'linePauseMs', label: 'Line pause', unit: 'ms' },
  { key: 'filePauseMs', label: 'File-switch pause', unit: 'ms' },
  { key: 'thinkingPauseMs', label: 'Thinking pause', unit: 'ms' }
]

export function SettingsView(): JSX.Element {
  const [settings, setSettings] = useState<TypingSettings | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    window.humanCode.getSettings().then(setSettings).catch((err: unknown) => setMessage(errorText(err)))
  }, [])

  async function save(patch: Partial<TypingSettings>): Promise<void> {
    setMessage(null)
    try {
      setSettings(await window.humanCode.updateSettings(patch))
    } catch (err) {
      setMessage(errorText(err))
    }
  }

  if (!settings) {
    return <p className="muted">{message ?? 'Loading settings…'}</p>
  }

  return (
    <>
      <header className="topbar">
        <div>
          <p className="eyebrow">TYPING STUDIO</p>
          <h2>Typing configuration</h2>
        </div>
      </header>

      <section className="card">
        <p className="muted small">
          These values are saved now and used by the typing engine in Phase 3. Changing them has no
          effect on this build's behaviour yet.
        </p>

        <label className="field">
          <span>Execution mode</span>
          <select value={settings.mode} onChange={(e) => save({ mode: e.target.value as ExecutionMode })}>
            <option value="development">Development — correct code only (no mistakes)</option>
            <option value="demonstration">Human-like — random mistakes, corrected, disclosed in report (default)</option>
          </select>
        </label>

        <label className="field">
          <span>Typing profile</span>
          <select value={settings.typingProfile} onChange={(e) => save({ typingProfile: e.target.value as TypingProfile })}>
            <option value="consistent">Consistent</option>
            <option value="variable">Variable</option>
            <option value="teaching">Teaching</option>
          </select>
        </label>

        {NUMERIC_FIELDS.map(({ key, label, unit }) => {
          const bounds = SETTING_BOUNDS[key]
          return (
            <label className="field" key={key}>
              <span>{label} <small className="muted">({bounds.min}–{bounds.max} {unit})</small></span>
              <input
                type="number"
                min={bounds.min}
                max={bounds.max}
                value={settings[key]}
                onChange={(e) => {
                  const value = Number(e.target.value)
                  setSettings({ ...settings, [key]: value })
                }}
                onBlur={(e) => save({ [key]: Number(e.target.value) })}
              />
            </label>
          )
        })}

        {message && <p className="error">{message}</p>}
      </section>
    </>
  )
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong.'
}
