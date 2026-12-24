import type { AppInfo, ProjectRecord, TypingSettings } from './ipc'

/** The complete surface the renderer may call. Implemented in the preload script. */
export interface HumanCodeApi {
  getAppInfo(): Promise<AppInfo>
  listProjects(): Promise<ProjectRecord[]>
  selectProjectFolder(): Promise<string | null>
  registerProject(path: string): Promise<ProjectRecord>
  removeProject(id: string): Promise<void>
  getSettings(): Promise<TypingSettings>
  updateSettings(patch: Partial<TypingSettings>): Promise<TypingSettings>
}
