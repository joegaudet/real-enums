import type { Enum, EnumClass } from './index.js'

/** The lookup that met the unknown value. */
export type UnknownOperation = 'valueFor' | 'parse' | 'mapFields' | 'validate'

/**
 * What an {@link OnUnknown} callback learns about a miss. Every field is low cardinality, so
 * each one is safe as a metric label or a telemetry attribute.
 */
export interface UnknownInfo {
  /** The enum's class name. Minifiers rename classes, so prefer `key` when it is set. */
  name: string
  /** The enum's `static i18n` key, when it has one. A minifier does not rename it. */
  key: string | undefined
  /** `'valueFor'`, `'parse'` (a codec, so every adapter), `'mapFields'` or `'validate'` (`realEnum`). */
  operation: UnknownOperation
}

/**
 * Called when a lookup meets a value that is not a member of the enum.
 *
 * `raw` is the value as it arrived. It can be user input or server data: personal, and
 * unbounded in number. Keep it out of span names, event names and metric labels; if you
 * record it at all, shorten it and record it as an attribute.
 */
export type OnUnknown = (info: UnknownInfo, raw: unknown) => void

let onUnknown: OnUnknown | undefined
let operation: UnknownOperation = 'valueFor'

/**
 * Sets the one callback that every enum calls for a value that is not a member; `undefined`
 * removes it. What the lookup returns does not change, and an error the callback throws is
 * dropped. `null` and `undefined` are missing values, not unknown ones: they report nothing.
 */
export function setOnUnknown(next: OnUnknown | undefined): void {
  onUnknown = next
}

/** Tells the callback, if there is one, that `raw` is not a member of `cls`. */
export function reportUnknown(cls: object, raw: unknown, as: UnknownOperation = operation): void {
  if (!onUnknown) return
  const { name = 'Enum', i18n: key } = cls as { name?: string; i18n?: string }
  try {
    onUnknown({ name, key, operation: as }, raw)
  } catch {
    // Reporting must not change what a lookup returns.
  }
}

/** `cls.valueFor(raw)`, with a miss reported under `as` rather than as `'valueFor'`. */
export function lookup<T extends Enum>(
  cls: EnumClass<T>,
  raw: string | T,
  as: UnknownOperation,
): T | undefined {
  if (!onUnknown) return cls.valueFor(raw)
  const outer = operation
  operation = as
  try {
    return cls.valueFor(raw)
  } finally {
    operation = outer
  }
}
