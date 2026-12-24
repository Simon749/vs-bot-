import { randomUUID } from 'node:crypto'
import type { ProjectRecord, TypingSettings } from '@shared/ipc'
import { DEFAULT_SETTINGS, applySettingsPatch } from '@shared/settings-rules'
import { JsonStore } from './store'
import { isSameProjectPath, validateProjectDirectory } from '../security/paths'

export interface AppState {
  schemaVersion: 1
  projects: ProjectRecord[]
  settings: TypingSettings
}

export const MAX_PROJECTS = 50

export function defaultState(): AppState {
  return { schemaVersion: 1, projects: [], settings: { ...DEFAULT_SETTINGS } }
}

/** Owns persisted application state. All mutations go through this class and are validated. */
export class StateService {
  private state: AppState | null = null

  constructor(private readonly store: JsonStore<AppState>) {}

  private async load(): Promise<AppState> {
    if (!this.state) {
      const loaded = await this.store.read()
      this.state = {
        schemaVersion: 1,
        projects: Array.isArray(loaded?.projects) ? loaded.projects : [],
        settings: { ...DEFAULT_SETTINGS, ...(loaded?.settings ?? {}) }
      }
    }
    return this.state
  }

  async listProjects(): Promise<ProjectRecord[]> {
    return [...(await this.load()).projects]
  }

  async getSettings(): Promise<TypingSettings> {
    return { ...(await this.load()).settings }
  }

  async updateSettings(patch: unknown): Promise<TypingSettings> {
    if (typeof patch !== 'object' || patch === null || Array.isArray(patch)) {
      throw new Error('Settings update must be an object.')
    }
    const state = await this.load()
    state.settings = applySettingsPatch(state.settings, patch as Record<string, unknown>)
    await this.store.write(state)
    return { ...state.settings }
  }

  async registerProject(folderPath: unknown): Promise<ProjectRecord> {
    const state = await this.load()
    const check = await validateProjectDirectory(folderPath)
    if (!check.ok) throw new Error(check.error)

    const existing = state.projects.find((p) => isSameProjectPath(p.path, check.path))
    if (existing) return existing

    if (state.projects.length >= MAX_PROJECTS) {
      throw new Error(`The project list is limited to ${MAX_PROJECTS} entries. Remove one first.`)
    }

    const record: ProjectRecord = {
      id: randomUUID(),
      name: check.name,
      path: check.path,
      addedAt: new Date().toISOString()
    }
    state.projects.push(record)
    await this.store.write(state)
    return record
  }

  async removeProject(id: unknown): Promise<void> {
    if (typeof id !== 'string' || id.length === 0 || id.length > 64) {
      throw new Error('Invalid project id.')
    }
    const state = await this.load()
    const before = state.projects.length
    state.projects = state.projects.filter((p) => p.id !== id)
    if (state.projects.length !== before) await this.store.write(state)
  }
}
