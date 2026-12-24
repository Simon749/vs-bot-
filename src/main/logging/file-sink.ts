import { createWriteStream, mkdirSync, type WriteStream } from 'node:fs'
import { join } from 'node:path'
import type { LogSink } from './logger'

/** Append-only log file sink. The directory is created on first use. */
export class FileLogSink implements LogSink {
  private readonly stream: WriteStream

  constructor(logDir: string) {
    mkdirSync(logDir, { recursive: true })
    this.stream = createWriteStream(join(logDir, 'app.log'), { flags: 'a', encoding: 'utf8' })
  }

  write(line: string): void {
    this.stream.write(line)
  }

  close(): Promise<void> {
    return new Promise((resolve) => this.stream.end(() => resolve()))
  }
}
