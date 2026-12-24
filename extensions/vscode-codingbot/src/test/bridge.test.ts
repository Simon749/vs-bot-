import { test } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { startBridgeServer } from '../bridge/server';
import { generateSessionToken } from '../bridge/auth';

function connect(port: number): WebSocket {
  return new WebSocket(`ws://127.0.0.1:${port}`);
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

test('HC-021: server binds to loopback and assigns a port', async () => {
  const server = await startBridgeServer();
  try {
    assert.equal(typeof server.port, 'number');
    assert.ok(server.port > 0);
    assert.equal(typeof server.token, 'string');
    assert.equal(server.token.length, 64); // 32 bytes hex
  } finally {
    await server.close();
  }
});

test('HC-021: valid token is accepted with auth-ok', async () => {
  const server = await startBridgeServer();
  try {
    const client = connect(server.port);
    const reply = recv(client);
    client.send(JSON.stringify({ type: 'auth', token: server.token }));
    const msg = (await reply) as { type: string; version?: string };
    assert.equal(msg.type, 'auth-ok');
    assert.equal(msg.version, '0.1.0');
    client.close();
  } finally {
    await server.close();
  }
});

test('HC-021: wrong token is rejected and connection closed', async () => {
  const server = await startBridgeServer();
  try {
    const client = connect(server.port);
    const reply = recv(client);
    client.send(JSON.stringify({ type: 'auth', token: 'deadbeef'.repeat(8) }));
    const msg = (await reply) as { type: string; reason?: string };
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
    const client = connect(server.port);
    const reply = recv(client);
    client.send(JSON.stringify({ type: 'auth' }));
    const msg = (await reply) as { type: string };
    assert.equal(msg.type, 'auth-fail');
    client.close();
  } finally {
    await server.close();
  }
});

test('HC-021: invalid JSON is rejected', async () => {
  const server = await startBridgeServer();
  try {
    const client = connect(server.port);
    const reply = recv(client);
    client.send('not-json{{{');
    const msg = (await reply) as { type: string; reason?: string };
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