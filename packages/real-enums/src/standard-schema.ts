import { isString } from '@sindresorhus/is'
import type { Enum, EnumClass } from './index.js'
import { lookup, reportUnknown } from './on-unknown.js'

/**
 * The Standard Schema v1 interface, copied rather than depended on, as the spec recommends.
 * https://standardschema.dev
 */
export interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: 1
    readonly vendor: string
    /** Checks one value: a known enum value or member succeeds, anything else is an issue. */
    readonly validate: (
      value: unknown,
    ) => StandardSchemaResult<Output> | Promise<StandardSchemaResult<Output>>
    readonly types?: { readonly input: Input; readonly output: Output } | undefined
  }
}

/** What `validate` returns: the parsed `value`, or the `issues` that stopped it. */
export type StandardSchemaResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<{ readonly message: string }> }

/**
 * A Standard Schema validator for an enum, for any library that accepts one (TanStack Form,
 * tRPC, react-hook-form's standard schema resolver, Hono, ...). Strict, unlike `codec()`:
 * anything that is not one of the enum's values is an issue.
 */
export function realEnum<T extends Enum>(cls: EnumClass<T>): StandardSchemaV1<string | T, T> {
  return {
    '~standard': {
      version: 1,
      vendor: 'real-enums',
      validate(value) {
        const found = isString(value)
          ? lookup(cls, value, 'validate')
          : cls.values.includes(value)
            ? (value as T)
            : undefined
        if (found) return { value: found }
        // A string that missed is already reported, by the lookup.
        if (!isString(value)) reportUnknown(cls, value, 'validate')
        return { issues: [{ message: `Expected one of: ${cls.values.join(', ')}` }] }
      },
    },
  }
}
