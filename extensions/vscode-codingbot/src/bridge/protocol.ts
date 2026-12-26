// Message protocol for the CodingBot Bridge WebSocket connection.
// All messages are JSON-encoded strings.
//
// 0.2.0 adds the project-scoped requests: workspace_info, open_project, list_files.
// Error values are short codes only. They never include file contents or source text.

export const PROTOCOL_VERSION = '0.2.0';

export type ClientMessage =
  | { type: 'auth'; token: string }
  | { type: 'request'; id: string; method: string; params?: unknown };

export type ErrorCode =
  | 'unknown-method'
  | 'invalid-params'
  | 'invalid-root'
  | 'not-a-directory'
  | 'workspace-mismatch'
  | 'project-not-open'
  | 'outside-project-root'
  | 'not-found'
  | 'internal-error';

export type ServerMessage =
  | { type: 'auth-ok'; version: string }
  | { type: 'auth-fail'; reason: string }
  | { type: 'response'; id: string; ok: true; value?: unknown }
  | { type: 'response'; id: string; ok: false; error: ErrorCode };

export function isClientMessage(value: unknown): value is ClientMessage {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return obj.type === 'auth' || obj.type === 'request';
}
