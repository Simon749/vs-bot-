import { promises as fs } from 'node:fs'
import { dirname } from 'node:path'

/**
 * Small JSON document store with atomic writes.
 * Phase 1 uses JSON; SQLite is the planned Phase 4 store (see docs/DECISIONS.md, ADR-002).
 */
export class JsonStore<T> {
  constructor(
    private readonly filePath: string,
    private readonly fallback: () => T
  ) {}

  async read(): Promise<T> {
    let raw: string
    try {
      raw = await fs.readFile(this.filePath, 'utf8')
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return this.fallback()
      throw err
    }
    try {
      return JSON.parse(raw) as T
    } catch {
      // Keep the corrupt file for inspection instead of silently overwriting it.
      await fs.rename(this.filePath, `${this.filePath}.corrupt-${Date.now()}`).catch(() => undefined)
      return this.fallback()
    }
  }

  async write(value: T): Promise<void> {
    await fs.mkdir(dirname(this.filePath), { recursive: true })
    const tmp = `${this.filePath}.tmp`
    await fs.writeFile(tmp, JSON.stringify(value, null, 2), 'utf8')
    await fs.rename(tmp, this.filePath)
  }
}
