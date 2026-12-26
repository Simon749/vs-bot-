// Manual HC-022 check. Development use only; not shipped in the packaged extension.
//
// Usage (from the extension folder, with the bridge running in the Extension Development Host):
//   node tools/bridge-check.js <port> <token> <projectFolder>
//
// The token is printed by nothing. Paste it from the clipboard (CodingBot (dev): Copy Bridge Token).
// The script sends: workspace_info, open_project, list_files, then a ../ request that must be refused.
const WebSocket = require('ws');

const [port, token, root] = process.argv.slice(2);
const usage =
  'usage: node tools/bridge-check.js <port> <token> <projectFolder>\n' +
  '  <port>  the number in the "listening on 127.0.0.1:<port>" notification (for example 51234)\n' +
  '  <token> from "CodingBot (dev): Copy Bridge Token", pasted between quotes\n' +
  '  <projectFolder> the folder open in the Extension Development Host window';
if (!port || !/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
  console.error(`invalid port "${port ?? ''}". The port must be a number.\n` + usage);
  process.exit(2);
}
if (!token || token === 'TOKEN') {
  console.error('the token is missing. Paste it from the clipboard, not the placeholder.\n' + usage);
  process.exit(2);
}
if (!root || root === 'C:\\path\\to\\folder') {
  console.error('the project folder is missing.\n' + usage);
  process.exit(2);
}

const ws = new WebSocket(`ws://127.0.0.1:${port}`);
const pending = new Map();
let nextId = 0;
let authed;
const authReady = new Promise((resolve) => (authed = resolve));

function call(method, params) {
  return new Promise((resolve) => {
    const id = String(++nextId);
    pending.set(id, resolve);
    ws.send(JSON.stringify({ type: 'request', id, method, params }));
  });
}

ws.on('message', (raw) => {
  const msg = JSON.parse(raw.toString());
  if (msg.type === 'auth-ok') return authed();
  if (msg.type === 'auth-fail') {
    console.error(`auth failed: ${msg.reason}`);
    process.exit(1);
  }
  if (msg.type === 'response' && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});

ws.on('open', async () => {
  ws.send(JSON.stringify({ type: 'auth', token }));
  await authReady;

  console.log('workspace_info:', JSON.stringify(await call('workspace_info')));
  console.log('open_project:', JSON.stringify(await call('open_project', { root })));
  console.log('list_files:', JSON.stringify(await call('list_files')));
  console.log('list_files dir ".." (must be refused):', JSON.stringify(await call('list_files', { dir: '..' })));
  ws.close();
});

ws.on('error', (err) => {
  console.error(`connection failed: ${err.message}. Is the bridge running on port ${port}?`);
  process.exit(1);
});
