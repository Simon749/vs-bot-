import { describe, expect, it } from 'vitest'
import { Logger } from '@main/logging/logger'

function capture(min: 'debug' | 'info' | 'warn' | 'error' = 'info') {
  const lines: string[] = []
  const logger = new Logger({ write: (l) => lines.push(l) }, min, () => new Date('2026-01-01T00:00:00.000Z'))
  return { lines, logger }
}

describe('Logger', () => {
  it('writes one JSON object per line with timestamp, level and event', () => {
    const { lines, logger } = capture()
    logger.info('project.registered', { projectId: 'abc', files: 3 })
    expect(lines).toHaveLength(1)
    expect(JSON.parse(lines[0])).toEqual({
      ts: '2026-01-01T00:00:00.000Z',
      level: 'info',
      event: 'project.registered',
      projectId: 'abc',
      files: 3
    })
  })

  it('filters entries below the minimum level', () => {
    const { lines, logger } = capture('warn')
    logger.debug('noise')
    logger.info('also.noise')
    logger.warn('kept')
    expect(lines).toHaveLength(1)
  })
})
