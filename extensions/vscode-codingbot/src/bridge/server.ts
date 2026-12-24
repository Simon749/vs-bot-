import { WebSocketServer, WebSocket } from 'ws';
import { generateSessionToken, validateToken } from './auth';
import {
  PROTOCOL_VERSION,
  ClientMessage,
  ServerMessage,
  isClientMessage,
} from './protocol';

export interface BridgeServerOptions {
  /** Port to listen on. Defaults to 0 (OS-assigned). */
  port?: number;
  /** Existing token to reuse. If omitted, a new token is generated. */
  token?: string;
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

/**
 * Start a loopback-only WebSocket server with per-session token auth.
 *
 * Security invariants (SR-05):
 *   - Binds to 127.0.0.1 only (never 0.0.0.0 or a hostname).
 *   - First message from every client MUST be { type: 'auth', token }.
 *   - Wrong or missing token → connection closed immediately.
 *   - Token is regenerated on every server start.
 */
export async function startBridgeServer(
  options: BridgeServerOptions = {}
): Promise<BridgeServerHandle> {
  const token = options.token ?? generateSessionToken();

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
    let authenticated = false;

    const authTimeout = setTimeout(() => {
      if (!authenticated) {
        send(socket, { type: 'auth-fail', reason: 'auth-timeout' });
        socket.close();
      }
    }, 5000);

    socket.on('message', (raw) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw.toString());
      } catch {
        send(socket, { type: 'auth-fail', reason: 'invalid-json' });
        socket.close();
        return;
      }

      if (!authenticated) {
        if (
          isClientMessage(parsed) &&
          parsed.type === 'auth' &&
          validateToken(parsed.token, token)
        ) {
          authenticated = true;
          clearTimeout(authTimeout);
          send(socket, { type: 'auth-ok', version: PROTOCOL_VERSION });
          return;
        }
        send(socket, { type: 'auth-fail', reason: 'bad-token' });
        socket.close();
        return;
      }

      // After auth, further request handling is added in HC-022+.
      if (isClientMessage(parsed) && parsed.type === 'request') {
        send(socket, {
          type: 'response',
          id: parsed.id,
          ok: false,
          error: 'not-implemented',
        });
      }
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

function send(socket: WebSocket, message: ServerMessage): void {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}