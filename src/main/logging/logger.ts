export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

const ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 }

export interface LogSink {
  write(line: string): void
}

/**
 * Structured JSON-lines logger. It never accepts source-code content: callers pass
 * identifiers and counts only (docs/SAFETY.md, SR-09).
 */
export class Logger {
  constructor(
    private readonly sink: LogSink,
    private readonly minLevel: LogLevel = 'info',
    private readonly now: () => Date = () => new Date()
  ) {}

  log(level: LogLevel, event: string, fields: Record<string, string | number | boolean | null> = {}): void {
    if (ORDER[level] < ORDER[this.minLevel]) return
    const entry = { ts: this.now().toISOString(), level, event, ...fields }
    this.sink.write(JSON.stringify(entry) + '\n')
  }

  debug(event: string, fields?: Record<string, string | number | boolean | null>): void {
    this.log('debug', event, fields)
  }
  info(event: string, fields?: Record<string, string | number | boolean | null>): void {
    this.log('info', event, fields)
  }
  warn(event: string, fields?: Record<string, string | number | boolean | null>): void {
    this.log('warn', event, fields)
  }
  error(event: string, fields?: Record<string, string | number | boolean | null>): void {
    this.log('error', event, fields)
  }
}
