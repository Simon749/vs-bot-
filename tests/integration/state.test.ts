import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, mkdirSync, rmSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { JsonStore } from '@main/services/store'
import { StateService, defaultState, type AppState, MAX_PROJECTS } from '@main/services/state'

let dir: string
let file: string

function makeService(): StateService {
  return new StateService(new JsonStore<AppState>(file, defaultState))
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'hc-state-'))
  file = join(dir, 'state.json')
})

afterEach(() => {
  rmSync(dir, { recursive: true, force: true })
})

describe('StateService persistence', () => {
  it('returns defaults when no state file exists', async () => {
    const svc = makeService()
    expect(await svc.listProjects()).toEqual([])
    expect((await svc.getSettings()).charactersPerMinute).toBe(180)
  })

  it('persists a registered project and settings across a restart', async () => {
    const project = join(dir, 'my-site')
    mkdirSync(project)

    const first = makeService()
    const record = await first.registerProject(project)
    await first.updateSettings({ charactersPerMinute: 240, typingProfile: 'teaching' })

    const second = makeService() // simulates an app restart
    const projects = await second.listProjects()
    expect(projects).toHaveLength(1)
    expect(projects[0].id).toBe(record.id)
    expect((await second.getSettings()).charactersPerMinute).toBe(240)
    expect((await second.getSettings()).typingProfile).toBe('teaching')
  })

  it('does not register the same folder twice', async () => {
    const project = join(dir, 'site')
    mkdirSync(project)
    const svc = makeService()
    const a = await svc.registerProject(project)
    const b = await svc.registerProject(project)
    expect(b.id).toBe(a.id)
    expect(await svc.listProjects()).toHaveLength(1)
  })

  it('rejects an invalid settings patch and keeps the stored value', async () => {
    const svc = makeService()
    await svc.updateSettings({ charactersPerMinute: 200 })
    await expect(svc.updateSettings({ charactersPerMinute: 9999 })).rejects.toThrow(/between 30 and 400/)
    expect((await svc.getSettings()).charactersPerMinute).toBe(200)
    expect(JSON.parse(readFileSync(file, 'utf8')).settings.charactersPerMinute).toBe(200)
  })

  it('rejects a non-object settings update', async () => {
    const svc = makeService()
    await expect(svc.updateSettings(['x'])).rejects.toThrow(/must be an object/)
    await expect(svc.updateSettings(null)).rejects.toThrow(/must be an object/)
  })

  it('removes a project by id and ignores unknown ids', async () => {
    const project = join(dir, 'site')
    mkdirSync(project)
    const svc = makeService()
    const record = await svc.registerProject(project)
    await svc.removeProject('does-not-exist')
    expect(await svc.listProjects()).toHaveLength(1)
    await svc.removeProject(record.id)
    expect(await svc.listProjects()).toHaveLength(0)
  })

  it('rejects malformed project ids', async () => {
    const svc = makeService()
    await expect(svc.removeProject('')).rejects.toThrow(/Invalid project id/)
    await expect(svc.removeProject('x'.repeat(65))).rejects.toThrow(/Invalid project id/)
    await expect(svc.removeProject(42)).rejects.toThrow(/Invalid project id/)
  })

  it('refuses to register a drive root or missing folder', async () => {
    const svc = makeService()
    await expect(svc.registerProject(join(dir, 'missing'))).rejects.toThrow(/does not exist/)
    await expect(svc.registerProject('relative')).rejects.toThrow(/absolute/)
  })

  it('enforces the project limit', async () => {
    const svc = makeService()
    for (let i = 0; i < MAX_PROJECTS; i++) {
      const p = join(dir, `site-${i}`)
      mkdirSync(p)
      await svc.registerProject(p)
    }
    const extra = join(dir, 'one-more')
    mkdirSync(extra)
    await expect(svc.registerProject(extra)).rejects.toThrow(/limited to 50/)
  })

  it('moves a corrupt state file aside instead of overwriting it', async () => {
    writeFileSync(file, '{ this is not json')
    const svc = makeService()
    expect(await svc.listProjects()).toEqual([])
    const leftovers = readdirSync(dir).filter((f) => f.startsWith('state.json.corrupt-'))
    expect(leftovers).toHaveLength(1)
    expect(readFileSync(join(dir, leftovers[0]), 'utf8')).toBe('{ this is not json')
  })

  it('writes atomically: no temporary file remains after a save', async () => {
    const svc = makeService()
    await svc.updateSettings({ linePauseMs: 800 })
    expect(readdirSync(dir).some((f) => f.endsWith('.tmp'))).toBe(false)
  })
})
