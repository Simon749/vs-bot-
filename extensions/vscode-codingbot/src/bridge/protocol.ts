// Message protocol for the CodingBot Bridge WebSocket connection.
// All messages are JSON-encoded strings.

export const PROTOCOL_VERSION = '0.1.0';

export type ClientMessage =
  | { type: 'auth'; token: string }
  | { type: 'request'; id: string; method: string; params?: unknown };

export type ServerMessage =
  | { type: 'auth-ok'; version: string }
  | { type: 'auth-fail'; reason: string }
  | { type: 'response'; id: string; ok: true; value?: unknown }
  | { type: 'response'; id: string; ok: false; error: string };

export function isClientMessage(value: unknown): value is ClientMessage {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return obj.type === 'auth' || obj.type === 'request';
}