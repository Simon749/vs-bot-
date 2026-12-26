import { promises as fs } from 'node:fs';
import { join, relative, sep } from 'node:path';

export interface FileEntry {
  /** Path relative to the project root, always with forward slashes. */
  path: string;
  type: 'file' | 'dir' | 'symlink' | 'other';
}

export interface ListResult {
  entries: FileEntry[];
  /** True when the listing stopped at maxEntries and more entries exist. */
  truncated: boolean;
}

export interface ListOptions {
  maxEntries?: number;
  /** Number of folder levels to enter, counting the start folder as level 1. */
  maxDepth?: number;
}

export const DEFAULT_MAX_ENTRIES = 2000;
export const DEFAULT_MAX_DEPTH = 10;

/**
 * Lists entries under `start`, which must already be a real path inside `root`
 * (see resolveInside). Symlinks and junctions are reported as 'symlink' and never followed,
 * so the listing cannot leave the project. Entries are sorted by name within each folder.
 */
export async function listProjectFiles(
  root: string,
  start: string,
  opts: ListOptions = {}
): Promise<ListResult> {
  const maxEntries = opts.maxEntries ?? DEFAULT_MAX_ENTRIES;
  const maxDepth = opts.maxDepth ?? DEFAULT_MAX_DEPTH;
  const entries: FileEntry[] = [];
  let truncated = false;

  async function walk(dir: string, level: number): Promise<void> {
    const dirents = await fs.readdir(dir, { withFileTypes: true });
    dirents.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const d of dirents) {
      if (truncated) return;
      if (entries.length >= maxEntries) {
        truncated = true;
        return;
      }
      const abs = join(dir, d.name);
      const rel = relative(root, abs).split(sep).join('/');
      if (d.isSymbolicLink()) {
        entries.push({ path: rel, type: 'symlink' });
      } else if (d.isDirectory()) {
        entries.push({ path: rel, type: 'dir' });
        if (level < maxDepth) await walk(abs, level + 1);
      } else if (d.isFile()) {
        entries.push({ path: rel, type: 'file' });
      } else {
        entries.push({ path: rel, type: 'other' });
      }
    }
  }

  await walk(start, 1);
  return { entries, truncated };
}
