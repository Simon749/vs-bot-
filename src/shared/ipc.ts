// Single source of truth for IPC channel names and payload types.
// Both the main process and the preload bridge import from here.

export const IPC_CHANNELS = {
  appInfo: 'app:info',
  projectsList: 'projects:list',
  projectsSelectFolder: 'projects:select-folder',
  projectsRegister: 'projects:register',
  projectsRemove: 'projects:remove',
  settingsGet: 'settings:get',
  settingsUpdate: 'settings:update'
} as const

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS]

export type ExecutionMode = 'development' | 'demonstration'
export type TypingProfile = 'consistent' | 'variable' | 'teaching'

export interface AppInfo {
  version: string
  platform: string
  isPackaged: boolean
}

export interface ProjectRecord {
  id: string
  name: string
  path: string
  addedAt: string
}

export interface TypingSettings {
  mode: ExecutionMode
  typingProfile: TypingProfile
  charactersPerMinute: number
  linePauseMs: number
  filePauseMs: number
  thinkingPauseMs: number
}

/** Result envelope: IPC handlers never throw across the bridge. */
export type IpcResult<T> = { ok: true; value: T } | { ok: false; error: string }
