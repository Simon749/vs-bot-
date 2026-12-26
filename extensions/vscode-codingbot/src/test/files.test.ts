import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { listProjectFiles } from '../bridge/files';

function fixture() {
  const base = realpathSync.native(mkdtempSync(join(tmpdir(), 'hc-022-files-')));
  const root = join(base, 'project');
  mkdirSync(join(root, 'css'), { recursive: true });
  mkdirSync(join(root, 'js'));
  writeFileSync(join(root, 'index.html'), '<!doctype html>');
  writeFileSync(join(root, 'css', 'site.css'), 'body{}');
  writeFileSync(join(root, 'js', 'app.js'), '');
  const outside = join(base, 'outside');
  mkdirSync(outside);
  writeFileSync(join(outside, 'secret.txt'), 'x');
  return { base, root, outside, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

test('HC-022: listProjectFiles lists nested entries with forward-slash relative paths, sorted', async () => {
  const f = fixture();
  try {
    const result = await listProjectFiles(f.root, f.root);
    assert.equal(result.truncated, false);
    assert.deepEqual(result.entries, [
      { path: 'css', type: 'dir' },
      { path: 'css/site.css', type: 'file' },
      { path: 'index.html', type: 'file' },
      { path: 'js', type: 'dir' },
      { path: 'js/app.js', type: 'file' },
    ]);
  } finally {
    f.cleanup();
  }
});

test('HC-022: listProjectFiles lists a sub-folder with paths still relative to the project root', async () => {
  const f = fixture();
  try {
    const result = await listProjectFiles(f.root, join(f.root, 'css'));
    assert.deepEqual(result.entries, [{ path: 'css/site.css', type: 'file' }]);
  } finally {
    f.cleanup();
  }
});

test('HC-022: listProjectFiles reports a link to outside the root and never enters it', async () => {
  const f = fixture();
  try {
    symlinkSync(f.outside, join(f.root, 'escape'), process.platform === 'win32' ? 'junction' : 'dir');
    const result = await listProjectFiles(f.root, f.root);
    assert.ok(result.entries.some((e) => e.path === 'escape' && e.type === 'symlink'));
    assert.ok(!result.entries.some((e) => e.path.includes('secret.txt')));
  } finally {
    f.cleanup();
  }
});

test('HC-022: listProjectFiles stops at maxEntries and sets truncated', async () => {
  const f = fixture();
  try {
    const capped = await listProjectFiles(f.root, f.root, { maxEntries: 3 });
    assert.equal(capped.entries.length, 3);
    assert.equal(capped.truncated, true);

    const exact = await listProjectFiles(f.root, f.root, { maxEntries: 5 });
    assert.equal(exact.entries.length, 5);
    assert.equal(exact.truncated, false);
  } finally {
    f.cleanup();
  }
});

test('HC-022: listProjectFiles respects maxDepth', async () => {
  const f = fixture();
  try {
    mkdirSync(join(f.root, 'a', 'b'), { recursive: true });
    writeFileSync(join(f.root, 'a', 'b', 'deep.txt'), '');
    const shallow = await listProjectFiles(f.root, f.root, { maxDepth: 1 });
    assert.ok(shallow.entries.some((e) => e.path === 'a'));
    assert.ok(!shallow.entries.some((e) => e.path === 'a/b'));
  } finally {
    f.cleanup();
  }
});
