import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, parse } from 'node:path';
import { isInsideRoot, resolveInside, samePath, validateProjectRoot } from '../bridge/confine';

function fixture() {
  const base = realpathSync.native(mkdtempSync(join(tmpdir(), 'hc-022-confine-')));
  const root = join(base, 'project');
  mkdirSync(join(root, 'css'), { recursive: true });
  writeFileSync(join(root, 'index.html'), '<!doctype html>');
  writeFileSync(join(root, 'css', 'site.css'), 'body{}');
  const outside = join(base, 'outside');
  mkdirSync(outside);
  writeFileSync(join(outside, 'secret.txt'), 'not for the bridge');
  return { base, root, outside, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

/** A link inside the root that points outside it. Junctions need no admin rights on Windows. */
function linkOutside(target: string, link: string): void {
  symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir');
}

test('HC-022: validateProjectRoot accepts a real project folder and returns its real path', async () => {
  const f = fixture();
  try {
    const r = await validateProjectRoot(f.root);
    assert.equal(r.ok, true);
    if (r.ok) assert.ok(samePath(r.path, f.root));
  } finally {
    f.cleanup();
  }
});

test('HC-022: validateProjectRoot rejects relative, null-byte, empty and missing paths', async () => {
  const f = fixture();
  try {
    assert.deepEqual(await validateProjectRoot('relative/folder'), { ok: false, error: 'invalid-root' });
    assert.deepEqual(await validateProjectRoot(join(f.base, 'x\0y')), { ok: false, error: 'invalid-root' });
    assert.deepEqual(await validateProjectRoot(''), { ok: false, error: 'invalid-root' });
    assert.deepEqual(await validateProjectRoot(42), { ok: false, error: 'invalid-root' });
    assert.deepEqual(await validateProjectRoot(join(f.base, 'missing')), { ok: false, error: 'invalid-root' });
  } finally {
    f.cleanup();
  }
});

test('HC-022: validateProjectRoot rejects a file and a drive root', async () => {
  const f = fixture();
  try {
    assert.deepEqual(await validateProjectRoot(join(f.root, 'index.html')), { ok: false, error: 'not-a-directory' });
    assert.deepEqual(await validateProjectRoot(parse(f.base).root), { ok: false, error: 'invalid-root' });
  } finally {
    f.cleanup();
  }
});

test('HC-022: resolveInside accepts the root, nested files and folders', async () => {
  const f = fixture();
  try {
    const rootR = await resolveInside(f.root, '');
    assert.ok(rootR.ok && samePath(rootR.path, f.root));
    const file = await resolveInside(f.root, 'css/site.css');
    assert.ok(file.ok && samePath(file.path, join(f.root, 'css', 'site.css')));
  } finally {
    f.cleanup();
  }
});

test('HC-022: resolveInside rejects ../ escapes, absolute paths and bad input', async () => {
  const f = fixture();
  try {
    assert.deepEqual(await resolveInside(f.root, '../outside'), { ok: false, error: 'outside-project-root' });
    assert.deepEqual(await resolveInside(f.root, 'css/../../outside'), { ok: false, error: 'outside-project-root' });
    assert.deepEqual(await resolveInside(f.root, f.outside), { ok: false, error: 'outside-project-root' });
    assert.deepEqual(await resolveInside(f.root, 'a\0b'), { ok: false, error: 'invalid-params' });
    assert.deepEqual(await resolveInside(f.root, 7), { ok: false, error: 'invalid-params' });
  } finally {
    f.cleanup();
  }
});

test('HC-022: resolveInside reports a missing path as not-found', async () => {
  const f = fixture();
  try {
    assert.deepEqual(await resolveInside(f.root, 'nope.html'), { ok: false, error: 'not-found' });
  } finally {
    f.cleanup();
  }
});

test('HC-022: a symlink inside the root cannot lead outside it (SR-04)', async () => {
  const f = fixture();
  try {
    linkOutside(f.outside, join(f.root, 'escape'));
    assert.deepEqual(await resolveInside(f.root, 'escape'), { ok: false, error: 'outside-project-root' });
    assert.deepEqual(await resolveInside(f.root, 'escape/secret.txt'), { ok: false, error: 'outside-project-root' });
  } finally {
    f.cleanup();
  }
});

test('HC-022: isInsideRoot treats a name starting with .. as inside, and only a .. segment as an escape', () => {
  assert.equal(isInsideRoot('/a/root', '/a/root/..notes'), true);
  assert.equal(isInsideRoot('/a/root', '/a/root/x/../../y'), false);
  assert.equal(isInsideRoot('/a/root', '/a/root'), true);
});
