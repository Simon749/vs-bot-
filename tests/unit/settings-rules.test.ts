import { describe, expect, it } from 'vitest'
import { applySettingsPatch, DEFAULT_SETTINGS, SETTING_BOUNDS } from '@shared/settings-rules'

describe('applySettingsPatch', () => {
  it('merges a valid patch and leaves other fields untouched', () => {
    const next = applySettingsPatch(DEFAULT_SETTINGS, { charactersPerMinute: 240 })
    expect(next.charactersPerMinute).toBe(240)
    expect(next.linePauseMs).toBe(DEFAULT_SETTINGS.linePauseMs)
  })

  it('does not mutate the input settings', () => {
    const copy = { ...DEFAULT_SETTINGS }
    applySettingsPatch(DEFAULT_SETTINGS, { charactersPerMinute: 99 })
    expect(DEFAULT_SETTINGS).toEqual(copy)
  })

  it('accepts the bounds exactly', () => {
    const low = applySettingsPatch(DEFAULT_SETTINGS, { charactersPerMinute: SETTING_BOUNDS.charactersPerMinute.min })
    const high = applySettingsPatch(DEFAULT_SETTINGS, { charactersPerMinute: SETTING_BOUNDS.charactersPerMinute.max })
    expect(low.charactersPerMinute).toBe(30)
    expect(high.charactersPerMinute).toBe(400)
  })

  it('rejects out-of-range numbers', () => {
    expect(() => applySettingsPatch(DEFAULT_SETTINGS, { charactersPerMinute: 29 })).toThrow(/between 30 and 400/)
    expect(() => applySettingsPatch(DEFAULT_SETTINGS, { filePauseMs: 15_001 })).toThrow(/filePauseMs/)
  })

  it('rejects non-numeric and non-finite values', () => {
    expect(() => applySettingsPatch(DEFAULT_SETTINGS, { linePauseMs: 'fast' })).toThrow(/finite number/)
    expect(() => applySettingsPatch(DEFAULT_SETTINGS, { linePauseMs: Number.NaN })).toThrow(/finite number/)
  })

  it('rejects unknown profiles and modes', () => {
    expect(() => applySettingsPatch(DEFAULT_SETTINGS, { typingProfile: 'robot' })).toThrow(/not recognised/)
    expect(() => applySettingsPatch(DEFAULT_SETTINGS, { mode: 'stealth' })).toThrow(/not recognised/)
  })

  it('rounds fractional numbers to whole units', () => {
    expect(applySettingsPatch(DEFAULT_SETTINGS, { linePauseMs: 500.6 }).linePauseMs).toBe(501)
  })
})
