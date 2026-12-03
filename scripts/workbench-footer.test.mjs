// The shared Ember Workbench footer of docs/site is current: run with `pnpm test`.
// A failure names each file that is not current; fix it with `node scripts/workbench-footer/footer.mjs`.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

import { check } from './workbench-footer/footer.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))

test('the Workbench footer is current', () => {
  assert.deepEqual(check(root), [])
})
