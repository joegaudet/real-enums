import { afterEach, expect, test, vi } from 'vitest'

import { Enum, mapFields, realEnum, setOnUnknown, type OnUnknown } from '../src/index.js'

class OrderState extends Enum {
  static Pending = OrderState.of('pending')
  static Shipped = OrderState.of('shipped')
}

class Priority extends Enum {
  static i18n = 'priority'

  static High = Priority.of('high')
}

const validate = (value: unknown) => realEnum(OrderState)['~standard'].validate(value)

afterEach(() => setOnUnknown(undefined))

test('valueFor reports a value that is not a member, and still returns undefined', () => {
  const onUnknown = vi.fn<OnUnknown>()
  setOnUnknown(onUnknown)

  expect(OrderState.valueFor('refunded')).toBeUndefined()

  expect(onUnknown).toHaveBeenCalledExactlyOnceWith(
    { name: 'OrderState', key: undefined, operation: 'valueFor' },
    'refunded',
  )
})

test('the raw value is a separate argument, never part of the metadata', () => {
  const onUnknown = vi.fn<OnUnknown>()
  setOnUnknown(onUnknown)

  OrderState.valueFor('jane@example.com')

  expect(JSON.stringify(onUnknown.mock.calls[0]![0])).not.toContain('jane')
})

test('a known value, a member, null and undefined report nothing', () => {
  const onUnknown = vi.fn<OnUnknown>()
  setOnUnknown(onUnknown)
  const codec = OrderState.codec()

  expect(OrderState.valueFor('pending')).toBe(OrderState.Pending)
  expect(OrderState.valueFor(OrderState.Shipped)).toBe(OrderState.Shipped)
  expect(codec.parse('shipped')).toBe(OrderState.Shipped)
  expect(codec.parse(null)).toBeUndefined()
  expect(codec.parse(undefined)).toBeUndefined()
  expect(mapFields({ state: null, other: 1 }, { state: OrderState })).toEqual({
    state: null,
    other: 1,
  })
  expect(validate('pending')).toEqual({ value: OrderState.Pending })
  expect(validate(OrderState.Pending)).toEqual({ value: OrderState.Pending })

  expect(onUnknown).not.toHaveBeenCalled()
})

test('codec().parse reports with the operation "parse"', () => {
  const onUnknown = vi.fn<OnUnknown>()
  setOnUnknown(onUnknown)

  expect(OrderState.codec().parse('refunded')).toBeUndefined()

  expect(onUnknown).toHaveBeenCalledExactlyOnceWith(
    { name: 'OrderState', key: undefined, operation: 'parse' },
    'refunded',
  )
})

test('mapFields reports each unknown value with the operation "mapFields"', () => {
  const onUnknown = vi.fn<OnUnknown>()
  setOnUnknown(onUnknown)

  const mapped = mapFields(
    { orders: [{ state: 'pending' }, { state: 'refunded' }, { state: 'lost' }] },
    { 'orders.state': OrderState },
  )

  expect(mapped).toEqual({
    orders: [{ state: OrderState.Pending }, { state: undefined }, { state: undefined }],
  })
  expect(onUnknown.mock.calls).toEqual([
    [{ name: 'OrderState', key: undefined, operation: 'mapFields' }, 'refunded'],
    [{ name: 'OrderState', key: undefined, operation: 'mapFields' }, 'lost'],
  ])
})

test('realEnum reports with the operation "validate", and still returns the issue', () => {
  const onUnknown = vi.fn<OnUnknown>()
  setOnUnknown(onUnknown)

  expect(validate('refunded')).toEqual({
    issues: [{ message: 'Expected one of: pending, shipped' }],
  })
  expect(validate(42)).toEqual({ issues: [{ message: 'Expected one of: pending, shipped' }] })

  expect(onUnknown.mock.calls).toEqual([
    [{ name: 'OrderState', key: undefined, operation: 'validate' }, 'refunded'],
    [{ name: 'OrderState', key: undefined, operation: 'validate' }, 42],
  ])
})

test('the metadata carries the i18n key, which a minifier does not rename', () => {
  const onUnknown = vi.fn<OnUnknown>()
  setOnUnknown(onUnknown)

  Priority.valueFor('urgent')

  expect(onUnknown).toHaveBeenCalledExactlyOnceWith(
    { name: 'Priority', key: 'priority', operation: 'valueFor' },
    'urgent',
  )
})

test('the operation goes back to "valueFor" after a parse, even when a lookup throws', () => {
  class Strict extends Enum {
    static A = Strict.of('a')

    static override valueFor<T extends Enum>(this: unknown, raw: string | T): T | undefined {
      if (raw === 'boom') throw new Error('boom')
      return Enum.valueFor.call(Strict, raw) as T | undefined
    }
  }
  const onUnknown = vi.fn<OnUnknown>()
  setOnUnknown(onUnknown)

  expect(() => Strict.codec().parse('boom')).toThrow('boom')
  OrderState.valueFor('refunded')

  expect(onUnknown.mock.calls.map(([info]) => info.operation)).toEqual(['valueFor'])
})

test('a callback that throws does not change the result', () => {
  setOnUnknown(() => {
    throw new Error('telemetry is down')
  })

  expect(OrderState.valueFor('refunded')).toBeUndefined()
  expect(OrderState.codec().parse('refunded')).toBeUndefined()
  expect(mapFields({ state: 'refunded' }, { state: OrderState })).toEqual({ state: undefined })
  expect(validate('refunded')).toEqual({
    issues: [{ message: 'Expected one of: pending, shipped' }],
  })
})

test('setOnUnknown(undefined) removes the callback', () => {
  const onUnknown = vi.fn<OnUnknown>()
  setOnUnknown(onUnknown)
  setOnUnknown(undefined)

  expect(OrderState.valueFor('refunded')).toBeUndefined()
  expect(onUnknown).not.toHaveBeenCalled()
})

test('with no callback, an unknown value behaves as before', () => {
  expect(OrderState.valueFor('refunded')).toBeUndefined()
  expect(OrderState.codec().parse('refunded')).toBeUndefined()
  expect(mapFields({ state: 'refunded' }, { state: OrderState })).toEqual({ state: undefined })
  expect(validate('refunded')).toEqual({
    issues: [{ message: 'Expected one of: pending, shipped' }],
  })
})

test('with no callback, a lookup does no extra work: one read of values, as before', () => {
  let reads = 0
  class Counted extends Enum {
    static A = Counted.of('a')

    static override get values() {
      reads++
      return [Counted.A]
    }
  }

  Counted.valueFor('a')
  Counted.valueFor('nope')
  Counted.codec().parse('nope')
  mapFields({ state: 'nope' }, { state: Counted })

  expect(reads).toBe(4)
})
