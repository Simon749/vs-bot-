import { promises as fs } from 'node:fs';
import { WebSocketServer, WebSocket } from 'ws';
import { generateSessionToken, validateToken } from './auth';
import {
  PROTOCOL_VERSION,
  ClientMessage,
  ErrorCode,
  ServerMessage,
  isClientMessage,
} from './protocol';
import { resolveInside, samePath, validateProjectRoot } from './confine';
import { listProjectFiles } from './files';

export interface BridgeServerOptions {
  /** Port to listen on. Defaults to 0 (OS-assigned). */
  port?: number;
  /** Existing token to reuse. If omitted, a new token is generated. */
  token?: string;
  /**
   * Returns the folders VS Code currently has open. Injected so this module does not import
   * 'vscode', which keeps it testable with plain Node. The extension passes the real list.
   */
  getWorkspaceFolders?: () => string[];
}

export interface BridgeServerHandle {
  /** The actual port the server bound to (useful when port=0). */
  readonly port: number;
  /** The address the server is bound to. Always '127.0.0.1' (SR-05). */
  readonly host: string;
  /** The per-session authentication token. */
  readonly token: string;
  /** Stop the server and close all connections. */
  close(): Promise<void>;
}

interface Session {
  authenticated: boolean;
  /** Real path of the project the desktop app opened on this connection, or null. */
  projectRoot: string | null;
}

type RequestMessage = Extract<ClientMessage, { type: 'request' }>;

/**
 * Start a loopback-only WebSocket server with per-session token auth.
 *
 * Security invariants (SR-05, SR-04):
 *   - Binds to 127.0.0.1 only (never 0.0.0.0 or a hostname).
 *   - First message from every client MUST be { type: 'auth', token }.
 *   - Wrong or missing token → connection closed immediately.
 *   - Token is regenerated on every server start.
 *   - File operations only run inside a project root that the desktop app opened, and only when
 *     a VS Code workspace folder matches that root.
 */
export async function startBridgeServer(
  options: BridgeServerOptions = {}
): Promise<BridgeServerHandle> {
  const token = options.token ?? generateSessionToken();
  const getWorkspaceFolders = options.getWorkspaceFolders ?? (() => []);

  const wss = new WebSocketServer({
    host: '127.0.0.1', // loopback only — SR-05
    port: options.port ?? 0,
  });

  const boundAddress = await new Promise<{ address: string; port: number }>((resolve, reject) => {
    wss.once('listening', () => resolve(wss.address() as { address: string; port: number }));
    wss.once('error', reject);
  });
  if (boundAddress.address !== '127.0.0.1') {
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    throw new Error(`SR-05 violation: bound to ${boundAddress.address}, expected 127.0.0.1`);
  }

  wss.on('connection', (socket: WebSocket) => {
    const session: Session = { authenticated: false, projectRoot: null };

    const authTimeout = setTimeout(() => {
      if (!session.authenticated) {
        send(socket, { type: 'auth-fail', reason: 'auth-timeout' });
        socket.close();
      }
    }, 5000);

    socket.on('message', (raw) => {
      void handleMessage(socket, session, raw.toString(), token, getWorkspaceFolders);
    });

    socket.on('close', () => clearTimeout(authTimeout));
  });

  return {
    port: boundAddress.port,
    host: boundAddress.address,
    token,
    async close() {
      await new Promise<void>((resolve) => {
        wss.close(() => resolve());
      });
    },
  };
}

async function handleMessage(
  socket: WebSocket,
  session: Session,
  text: string,
  token: string,
  getWorkspaceFolders: () => string[]
): Promise<void> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    send(socket, { type: 'auth-fail', reason: 'invalid-json' });
    socket.close();
    return;
  }

  if (!session.authenticated) {
    if (
      isClientMessage(parsed) &&
      parsed.type === 'auth' &&
      validateToken(parsed.token, token)
    ) {
      session.authenticated = true;
      send(socket, { type: 'auth-ok', version: PROTOCOL_VERSION });
      return;
    }
    send(socket, { type: 'auth-fail', reason: 'bad-token' });
    socket.close();
    return;
  }

  if (isClientMessage(parsed) && parsed.type === 'request') {
    const response = await dispatch(parsed, session, getWorkspaceFolders);
    send(socket, response);
  }
}

async function dispatch(
  req: RequestMessage,
  session: Session,
  getWorkspaceFolders: () => string[]
): Promise<ServerMessage> {
  const params = (req.params && typeof req.params === 'object' ? req.params : {}) as Record<
    string,
    unknown
  >;
  try {
    switch (req.method) {
      case 'workspace_info':
        return ok(req.id, {
          workspaceFolders: getWorkspaceFolders(),
          projectRoot: session.projectRoot,
        });

      case 'open_project': {
        const check = await validateProjectRoot(params.root);
        if (!check.ok) return fail(req.id, check.error);

        const folders = await realpathAll(getWorkspaceFolders());
        if (!folders.some((f) => samePath(f, check.path))) {
          return fail(req.id, 'workspace-mismatch');
        }

        session.projectRoot = check.path;
        return ok(req.id, { projectRoot: check.path });
      }

      case 'list_files': {
        if (!session.projectRoot) return fail(req.id, 'project-not-open');

        const start = await resolveInside(session.projectRoot, params.dir);
        if (!start.ok) return fail(req.id, start.error);

        const listing = await listProjectFiles(session.projectRoot, start.path);
        return ok(req.id, listing);
      }

      default:
        return fail(req.id, 'unknown-method');
    }
  } catch {
    // Generic on purpose: the error text must not carry paths or file contents.
    return fail(req.id, 'internal-error');
  }
}

/** Real paths of the given folders. A folder that no longer exists is skipped. */
async function realpathAll(paths: string[]): Promise<string[]> {
  const out: string[] = [];
  for (const p of paths) {
    try {
      out.push(await fs.realpath(p));
    } catch {
      // The folder was removed or cannot be read, so it cannot match.
    }
  }
  return out;
}

function ok(id: string, value?: unknown): ServerMessage {
  return { type: 'response', id, ok: true, value };
}

function fail(id: string, error: ErrorCode): ServerMessage {
  return { type: 'response', id, ok: false, error };
}

function send(socket: WebSocket, message: ServerMessage): void {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}
