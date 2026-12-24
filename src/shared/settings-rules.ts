import type { TypingSettings } from './ipc'

/** Product-level bounds from docs/ARCHITECTURE.md (Typing Studio). Not hardware limits. */
export const SETTING_BOUNDS = {
  charactersPerMinute: { min: 30, max: 400 },
  linePauseMs: { min: 0, max: 5_000 },
  filePauseMs: { min: 0, max: 15_000 },
  thinkingPauseMs: { min: 0, max: 30_000 }
} as const

export const DEFAULT_SETTINGS: TypingSettings = {
  // ADR-007: 'demonstration' enables human-like mistakes and corrections by default.
  mode: 'demonstration',
  typingProfile: 'variable',
  charactersPerMinute: 180,
  linePauseMs: 500,
  filePauseMs: 2_500,
  thinkingPauseMs: 3_000
}

const PROFILES = ['consistent', 'variable', 'teaching'] as const
const MODES = ['development', 'demonstration'] as const

function clampInt(value: unknown, min: number, max: number, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${field} must be a finite number`)
  }
  const rounded = Math.round(value)
  if (rounded < min || rounded > max) {
    throw new Error(`${field} must be between ${min} and ${max}`)
  }
  return rounded
}

/**
 * Validates an untrusted settings patch (from the renderer) and merges it over `current`.
 * Throws on any invalid field so nothing invalid is ever persisted.
 */
export function applySettingsPatch(
  current: TypingSettings,
  patch: Partial<Record<keyof TypingSettings, unknown>>
): TypingSettings {
  const next: TypingSettings = { ...current }

  if (patch.mode !== undefined) {
    if (!MODES.includes(patch.mode as (typeof MODES)[number])) throw new Error('mode is not recognised')
    next.mode = patch.mode as TypingSettings['mode']
  }
  if (patch.typingProfile !== undefined) {
    if (!PROFILES.includes(patch.typingProfile as (typeof PROFILES)[number])) {
      throw new Error('typingProfile is not recognised')
    }
    next.typingProfile = patch.typingProfile as TypingSettings['typingProfile']
  }

  const b = SETTING_BOUNDS
  if (patch.charactersPerMinute !== undefined)
    next.charactersPerMinute = clampInt(patch.charactersPerMinute, b.charactersPerMinute.min, b.charactersPerMinute.max, 'charactersPerMinute')
  if (patch.linePauseMs !== undefined)
    next.linePauseMs = clampInt(patch.linePauseMs, b.linePauseMs.min, b.linePauseMs.max, 'linePauseMs')
  if (patch.filePauseMs !== undefined)
    next.filePauseMs = clampInt(patch.filePauseMs, b.filePauseMs.min, b.filePauseMs.max, 'filePauseMs')
  if (patch.thinkingPauseMs !== undefined)
    next.thinkingPauseMs = clampInt(patch.thinkingPauseMs, b.thinkingPauseMs.min, b.thinkingPauseMs.max, 'thinkingPauseMs')

  return next
}
