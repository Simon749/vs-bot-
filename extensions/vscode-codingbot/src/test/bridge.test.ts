import { test } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { mkdtempSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startBridgeServer, BridgeServerHandle } from '../bridge/server';
import { generateSessionToken } from '../bridge/auth';

/** Resolves once the socket is open, so messages are never sent while CONNECTING. */
function connect(port: number): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(`ws://127.0.0.1:${port}`);
    socket.once('open', () => resolve(socket));
    socket.once('error', reject);
  });
}

function recv(socket: WebSocket): Promise<unknown> {
  return new Promise((resolve, reject) => {
    socket.once('message', (raw) => {
      try {
        resolve(JSON.parse(raw.toString()));
      } catch (err) {
        reject(err);
      }
    });
    socket.once('error', reject);
  });
}

interface Reply {
  type: string;
  id?: string;
  ok?: boolean;
  value?: Record<string, unknown>;
  error?: string;
  version?: string;
  reason?: string;
}

async function openAuthed(server: BridgeServerHandle): Promise<WebSocket> {
  const client = await connect(server.port);
  const reply = recv(client);
  client.send(JSON.stringify({ type: 'auth', token: server.token }));
  const msg = (await reply) as Reply;
  assert.equal(msg.type, 'auth-ok');
  return client;
}

async function call(client: WebSocket, id: string, method: string, params?: unknown): Promise<Reply> {
  const reply = recv(client);
  client.send(JSON.stringify({ type: 'request', id, method, params }));
  return (await reply) as Reply;
}

function project() {
  const base = realpathSync.native(mkdtempSync(join(tmpdir(), 'hc-022-bridge-')));
  const root = join(base, 'project');
  mkdirSync(join(root, 'css'), { recursive: true });
  writeFileSync(join(root, 'index.html'), '<!doctype html>');
  writeFileSync(join(root, 'css', 'site.css'), 'body{}');
  const other = join(base, 'other-folder');
  mkdirSync(other);
  return { base, root, other, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

test('HC-021: server binds to loopback and assigns a port', async () => {
  const server = await startBridgeServer();
  try {
    assert.equal(typeof server.port, 'number');
    assert.ok(server.port > 0);
    assert.equal(server.host, '127.0.0.1'); // SR-05: loopback only
    assert.equal(typeof server.token, 'string');
    assert.equal(server.token.length, 64); // 32 bytes hex
  } finally {
    await server.close();
  }
});

test('HC-021: valid token is accepted with auth-ok', async () => {
  const server = await startBridgeServer();
  try {
    const client = await connect(server.port);
    const reply = recv(client);
    client.send(JSON.stringify({ type: 'auth', token: server.token }));
    const msg = (await reply) as Reply;
    assert.equal(msg.type, 'auth-ok');
    assert.equal(msg.version, '0.2.0');
    client.close();
  } finally {
    await server.close();
  }
});

test('HC-021: wrong token is rejected and connection closed', async () => {
  const server = await startBridgeServer();
  try {
    const client = await connect(server.port);
    const reply = recv(client);
    client.send(JSON.stringify({ type: 'auth', token: 'deadbeef'.repeat(8) }));
    const msg = (await reply) as Reply;
    assert.equal(msg.type, 'auth-fail');
    assert.equal(msg.reason, 'bad-token');
    client.close();
  } finally {
    await server.close();
  }
});

test('HC-021: missing token field is rejected', async () => {
  const server = await startBridgeServer();
  try {
    const client = await connect(server.port);
    const reply = recv(client);
    client.send(JSON.stringify({ type: 'auth' }));
    const msg = (await reply) as Reply;
    assert.equal(msg.type, 'auth-fail');
    client.close();
  } finally {
    await server.close();
  }
});

test('HC-021: invalid JSON is rejected', async () => {
  const server = await startBridgeServer();
  try {
    const client = await connect(server.port);
    const reply = recv(client);
    client.send('not-json{{{');
    const msg = (await reply) as Reply;
    assert.equal(msg.type, 'auth-fail');
    assert.equal(msg.reason, 'invalid-json');
    client.close();
  } finally {
    await server.close();
  }
});

test('HC-021: token is regenerated on each start', async () => {
  const a = await startBridgeServer();
  await a.close();
  const b = await startBridgeServer();
  try {
    assert.notEqual(a.token, b.token);
  } finally {
    await b.close();
  }
});

test('HC-021: generateSessionToken returns 64-char hex', () => {
  const t = generateSessionToken();
  assert.equal(t.length, 64);
  assert.match(t, /^[0-9a-f]{64}$/);
});

test('HC-022: workspace_info reports VS Code folders and no project before open_project', async () => {
  const p = project();
  const server = await startBridgeServer({ getWorkspaceFolders: () => [p.root] });
  const client = await openAuthed(server);
  try {
    const r = await call(client, '1', 'workspace_info');
    assert.equal(r.ok, true);
    assert.deepEqual(r.value?.workspaceFolders, [p.root]);
    assert.equal(r.value?.projectRoot, null);
  } finally {
    client.close();
    await server.close();
    p.cleanup();
  }
});

test('HC-022: list_files before open_project is refused', async () => {
  const p = project();
  const server = await startBridgeServer({ getWorkspaceFolders: () => [p.root] });
  const client = await openAuthed(server);
  try {
    const r = await call(client, '2', 'list_files');
    assert.deepEqual([r.ok, r.error], [false, 'project-not-open']);
  } finally {
    client.close();
    await server.close();
    p.cleanup();
  }
});

test('HC-022: open_project refuses a folder that is not an open VS Code workspace folder', async () => {
  const p = project();
  const server = await startBridgeServer({ getWorkspaceFolders: () => [p.other] });
  const client = await openAuthed(server);
  try {
    const r = await call(client, '3', 'open_project', { root: p.root });
    assert.deepEqual([r.ok, r.error], [false, 'workspace-mismatch']);
  } finally {
    client.close();
    await server.close();
    p.cleanup();
  }
});

test('HC-022: open_project refuses a relative or missing root', async () => {
  const p = project();
  const server = await startBridgeServer({ getWorkspaceFolders: () => [p.root] });
  const client = await openAuthed(server);
  try {
    assert.equal((await call(client, '4', 'open_project', { root: 'relative/folder' })).error, 'invalid-root');
    assert.equal((await call(client, '5', 'open_project', { root: join(p.base, 'missing') })).error, 'invalid-root');
    assert.equal((await call(client, '6', 'open_project', {})).error, 'invalid-root');
  } finally {
    client.close();
    await server.close();
    p.cleanup();
  }
});

test('HC-022: after open_project, list_files lists the project and nothing outside it', async () => {
  const p = project();
  const server = await startBridgeServer({ getWorkspaceFolders: () => [p.root] });
  const client = await openAuthed(server);
  try {
    const opened = await call(client, '7', 'open_project', { root: p.root });
    assert.equal(opened.ok, true);

    const listed = await call(client, '8', 'list_files');
    assert.equal(listed.ok, true);
    const paths = (listed.value?.entries as { path: string }[]).map((e) => e.path);
    assert.deepEqual(paths, ['css', 'css/site.css', 'index.html']);
  } finally {
    client.close();
    await server.close();
    p.cleanup();
  }
});

test('HC-022: list_files refuses ../ and absolute paths, and lists a sub-folder inside the root', async () => {
  const p = project();
  const server = await startBridgeServer({ getWorkspaceFolders: () => [p.root] });
  const client = await openAuthed(server);
  try {
    await call(client, '9', 'open_project', { root: p.root });

    assert.equal((await call(client, '10', 'list_files', { dir: '../other-folder' })).error, 'outside-project-root');
    assert.equal((await call(client, '11', 'list_files', { dir: p.other })).error, 'outside-project-root');

    const sub = await call(client, '12', 'list_files', { dir: 'css' });
    assert.equal(sub.ok, true);
    assert.deepEqual((sub.value?.entries as { path: string }[]).map((e) => e.path), ['css/site.css']);
  } finally {
    client.close();
    await server.close();
    p.cleanup();
  }
});

test('HC-022: unknown methods are refused with a short code', async () => {
  const server = await startBridgeServer();
  const client = await openAuthed(server);
  try {
    const r = await call(client, '13', 'run_shell', { cmd: 'whoami' });
    assert.deepEqual([r.ok, r.error], [false, 'unknown-method']);
  } finally {
    client.close();
    await server.close();
  }
});
