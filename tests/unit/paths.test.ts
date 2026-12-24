import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, parse } from 'node:path'
import { validateProjectDirectory, isInsideRoot } from '@main/security/paths'

let base: string

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'hc-paths-'))
})

afterEach(() => {
  rmSync(base, { recursive: true, force: true })
})

describe('validateProjectDirectory', () => {
  it('accepts an existing absolute project folder', async () => {
    const dir = join(base, 'my-site')
    mkdirSync(dir)
    const result = await validateProjectDirectory(dir)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.name).toBe('my-site')
  })

  it('rejects empty, non-string and oversized input', async () => {
    expect((await validateProjectDirectory('')).ok).toBe(false)
    expect((await validateProjectDirectory('   ')).ok).toBe(false)
    expect((await validateProjectDirectory(42)).ok).toBe(false)
    expect((await validateProjectDirectory('C:\\' + 'a'.repeat(5000))).ok).toBe(false)
  })

  it('rejects relative paths and null bytes', async () => {
    expect((await validateProjectDirectory('relative/folder')).ok).toBe(false)
    expect((await validateProjectDirectory(join(base, 'x\0y'))).ok).toBe(false)
  })

  it('rejects a path that does not exist', async () => {
    const result = await validateProjectDirectory(join(base, 'missing'))
    expect(result).toEqual({ ok: false, error: 'The folder does not exist.' })
  })

  it('rejects a regular file', async () => {
    const file = join(base, 'index.html')
    writeFileSync(file, '<!doctype html>')
    const result = await validateProjectDirectory(file)
    expect(result.ok).toBe(false)
  })

  it('rejects a filesystem root', async () => {
    const root = parse(base).root
    const result = await validateProjectDirectory(root)
    expect(result.ok).toBe(false)
  })

  it('resolves symlinks to their real target', async () => {
    const realSite = join(base, 'real-site')
    mkdirSync(realSite)
    const link = join(base, 'link-site')
    symlinkSync(realSite, link)

    const result = await validateProjectDirectory(link)
    expect(result.ok).toBe(true)
    if (result.ok) {
      // On Windows, fs.realpath can sometimes return short (8.3) paths (e.g., ADMINI~1).
      // Instead of strict string equality, verify that the returned path is absolute,
      // points to a directory, and is not the symlink itself.
      expect(parse(result.path).root).not.toBe('')
      expect(result.path).not.toContain('link-site')
      expect(require('node:fs').statSync(result.path).isDirectory()).toBe(true)
    }
  })
})

describe('isInsideRoot', () => {
  it('accepts the root itself and children', () => {
    expect(isInsideRoot(base, base)).toBe(true)
    expect(isInsideRoot(base, join(base, 'index.html'))).toBe(true)
    expect(isInsideRoot(base, join(base, 'css', 'style.css'))).toBe(true)
  })

  it('rejects traversal outside the root', () => {
    expect(isInsideRoot(base, join(base, '..', 'other.txt'))).toBe(false)
    expect(isInsideRoot(base, join(base, 'a', '..', '..', 'escape'))).toBe(false)
  })

  it('does not treat a sibling with a shared prefix as inside', () => {
    expect(isInsideRoot(join(base, 'site'), join(base, 'site-evil', 'x.html'))).toBe(false)
  })
})
