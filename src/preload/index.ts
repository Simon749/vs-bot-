import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, type AppInfo, type IpcResult, type ProjectRecord, type TypingSettings } from '@shared/ipc'
import type { HumanCodeApi } from '@shared/api'

/** Calls a main-process channel and converts the result envelope into a value or an Error. */
async function call<T>(channel: string, ...args: unknown[]): Promise<T> {
  const result = (await ipcRenderer.invoke(channel, ...args)) as IpcResult<T>
  if (!result.ok) throw new Error(result.error)
  return result.value
}

const api: HumanCodeApi = {
  getAppInfo: () => call<AppInfo>(IPC_CHANNELS.appInfo),
  listProjects: () => call<ProjectRecord[]>(IPC_CHANNELS.projectsList),
  selectProjectFolder: () => call<string | null>(IPC_CHANNELS.projectsSelectFolder),
  registerProject: (path) => call<ProjectRecord>(IPC_CHANNELS.projectsRegister, path),
  removeProject: (id) => call<void>(IPC_CHANNELS.projectsRemove, id),
  getSettings: () => call<TypingSettings>(IPC_CHANNELS.settingsGet),
  updateSettings: (patch) => call<TypingSettings>(IPC_CHANNELS.settingsUpdate, patch)
}

contextBridge.exposeInMainWorld('humanCode', api)
