import { app, dialog, ipcMain, type BrowserWindow, type OpenDialogOptions } from 'electron'
import { IPC_CHANNELS, type AppInfo, type IpcResult } from '@shared/ipc'
import type { StateService } from '../services/state'
import type { Logger } from '../logging/logger'

/** Turns any thrown error into a safe, user-facing message. Stack traces stay in the log. */
async function wrap<T>(logger: Logger, channel: string, fn: () => Promise<T>): Promise<IpcResult<T>> {
  try {
    return { ok: true, value: await fn() }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'An unexpected error occurred.'
    logger.warn('ipc.error', { channel, message })
    return { ok: false, error: message }
  }
}

export function registerIpcHandlers(deps: {
  state: StateService
  logger: Logger
  getWindow: () => BrowserWindow | null
}): void {
  const { state, logger, getWindow } = deps

  ipcMain.handle(IPC_CHANNELS.appInfo, () =>
    wrap<AppInfo>(logger, IPC_CHANNELS.appInfo, async () => ({
      version: app.getVersion(),
      platform: process.platform,
      isPackaged: app.isPackaged
    }))
  )

  ipcMain.handle(IPC_CHANNELS.projectsList, () =>
    wrap(logger, IPC_CHANNELS.projectsList, () => state.listProjects())
  )

  ipcMain.handle(IPC_CHANNELS.projectsSelectFolder, () =>
    wrap(logger, IPC_CHANNELS.projectsSelectFolder, async () => {
      const win = getWindow()
      const options: OpenDialogOptions = { properties: ['openDirectory'], title: 'Select a project folder' }
      const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
      if (result.canceled || result.filePaths.length === 0) return null
      return result.filePaths[0]
    })
  )

  ipcMain.handle(IPC_CHANNELS.projectsRegister, (_event, path: unknown) =>
    wrap(logger, IPC_CHANNELS.projectsRegister, async () => {
      const record = await state.registerProject(path)
      logger.info('project.registered', { projectId: record.id })
      return record
    })
  )

  ipcMain.handle(IPC_CHANNELS.projectsRemove, (_event, id: unknown) =>
    wrap(logger, IPC_CHANNELS.projectsRemove, async () => {
      await state.removeProject(id)
      logger.info('project.removed')
    })
  )

  ipcMain.handle(IPC_CHANNELS.settingsGet, () =>
    wrap(logger, IPC_CHANNELS.settingsGet, () => state.getSettings())
  )

  ipcMain.handle(IPC_CHANNELS.settingsUpdate, (_event, patch: unknown) =>
    wrap(logger, IPC_CHANNELS.settingsUpdate, async () => {
      const settings = await state.updateSettings(patch)
      logger.info('settings.updated')
      return settings
    })
  )
}
