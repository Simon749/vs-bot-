import { promises as fs } from 'node:fs'
import { homedir } from 'node:os'
import { basename, isAbsolute, parse, relative, resolve, sep } from 'node:path'

export type PathCheck =
  | { ok: true; path: string; name: string }
  | { ok: false; error: string }

/**
 * Validates a folder chosen by the user before it is stored as a project.
 * Rules (docs/SAFETY.md, SR-02): absolute, existing directory, resolved through symlinks,
 * not a drive/filesystem root, and not the user's home directory itself.
 */
export async function validateProjectDirectory(input: unknown): Promise<PathCheck> {
  if (typeof input !== 'string' || input.trim().length === 0) {
    return { ok: false, error: 'A folder path is required.' }
  }
  if (input.length > 4096) {
    return { ok: false, error: 'The folder path is too long.' }
  }
  if (input.includes('\0')) {
    return { ok: false, error: 'The folder path contains invalid characters.' }
  }
  if (!isAbsolute(input)) {
    return { ok: false, error: 'The folder path must be absolute.' }
  }

  let real: string
  try {
    real = await fs.realpath(resolve(input))
  } catch {
    return { ok: false, error: 'The folder does not exist.' }
  }

  let isDir: boolean
  try {
    isDir = (await fs.stat(real)).isDirectory()
  } catch {
    return { ok: false, error: 'The folder cannot be read.' }
  }
  if (!isDir) {
    return { ok: false, error: 'The selected path is not a folder.' }
  }

  if (real === parse(real).root) {
    return { ok: false, error: 'A drive root cannot be used as a project. Choose a project folder.' }
  }
  if (samePath(real, homedir())) {
    return { ok: false, error: 'Your user profile folder cannot be used as a project. Choose a subfolder.' }
  }

  return { ok: true, path: real, name: basename(real) }
}

/** Case-insensitive on Windows, case-sensitive elsewhere. Operates on resolved paths. */
export function samePath(a: string, b: string): boolean {
  const ra = resolve(a)
  const rb = resolve(b)
  return process.platform === 'win32' ? ra.toLowerCase() === rb.toLowerCase() : ra === rb
}

export function isSameProjectPath(a: string, b: string): boolean {
  return samePath(a, b)
}

/** True when `candidate` is `root` itself or lies inside it. */
export function isInsideRoot(root: string, candidate: string): boolean {
  const rel = relative(resolve(root), resolve(candidate))
  if (rel === '') return true
  return !rel.startsWith('..') && !isAbsolute(rel) && !rel.split(sep).includes('..')
}
