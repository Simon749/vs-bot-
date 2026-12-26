import { promises as fs } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, parse, relative, resolve, sep } from 'node:path';
import type { ErrorCode } from './protocol';

/**
 * Path confinement for the bridge (SR-04). This is a separate copy of the rules in
 * src/main/security/paths.ts, because ADR-003 keeps the extension as its own package.
 * Keep the two in step when either changes.
 */

export type PathResult = { ok: true; path: string } | { ok: false; error: ErrorCode };

const MAX_PATH_LENGTH = 4096;

/** Case-insensitive on Windows, case-sensitive elsewhere. Compares resolved paths. */
export function samePath(a: string, b: string): boolean {
  const ra = resolve(a);
  const rb = resolve(b);
  return process.platform === 'win32' ? ra.toLowerCase() === rb.toLowerCase() : ra === rb;
}

/**
 * True when `candidate` is `root` or lies inside it. Judged lexically: call this on
 * resolved paths, and also check the real path after symlink resolution.
 * A name such as `..notes` is inside the root; only a `..` path segment escapes it.
 */
export function isInsideRoot(root: string, candidate: string): boolean {
  const rel = relative(resolve(root), resolve(candidate));
  if (rel === '') return true;
  if (isAbsolute(rel)) return false;
  return !rel.split(sep).includes('..');
}

/**
 * Validates the project folder the desktop app sends in `open_project`.
 * Same rules as SR-02: absolute, existing directory, resolved through symlinks,
 * not a drive root, not the user's home folder.
 */
export async function validateProjectRoot(input: unknown): Promise<PathResult> {
  if (typeof input !== 'string' || input.trim().length === 0 || input.length > MAX_PATH_LENGTH) {
    return { ok: false, error: 'invalid-root' };
  }
  if (input.includes('\0') || !isAbsolute(input)) {
    return { ok: false, error: 'invalid-root' };
  }

  let real: string;
  try {
    real = await fs.realpath(resolve(input));
  } catch {
    return { ok: false, error: 'invalid-root' };
  }

  let isDir = false;
  try {
    isDir = (await fs.stat(real)).isDirectory();
  } catch {
    return { ok: false, error: 'invalid-root' };
  }
  if (!isDir) return { ok: false, error: 'not-a-directory' };

  if (real === parse(real).root) return { ok: false, error: 'invalid-root' };
  if (samePath(real, homedir())) return { ok: false, error: 'invalid-root' };

  return { ok: true, path: real };
}

/**
 * Resolves a relative path requested by the desktop app against the project root.
 * `root` must already be a real path (from validateProjectRoot). An empty value means the root.
 * Absolute paths and `..` segments are refused before the filesystem is touched, and the
 * real path (after following symlinks) is checked again, so a link cannot leave the root.
 */
export async function resolveInside(root: string, rel: unknown): Promise<PathResult> {
  if (rel === undefined || rel === null || rel === '') return { ok: true, path: root };
  if (typeof rel !== 'string' || rel.length > MAX_PATH_LENGTH || rel.includes('\0')) {
    return { ok: false, error: 'invalid-params' };
  }
  if (isAbsolute(rel)) return { ok: false, error: 'outside-project-root' };

  const lexical = resolve(root, rel);
  if (!isInsideRoot(root, lexical)) return { ok: false, error: 'outside-project-root' };

  let real: string;
  try {
    real = await fs.realpath(lexical);
  } catch {
    return { ok: false, error: 'not-found' };
  }
  if (!isInsideRoot(root, real)) return { ok: false, error: 'outside-project-root' };

  return { ok: true, path: real };
}
