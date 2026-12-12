import { describe, expect, it } from 'vitest'
import { verifyWorkerSecret } from '../lib/workerAuth'

describe('verifyWorkerSecret', () => {
  it('accepts an exact match', () => {
    expect(verifyWorkerSecret('s3cr3t-value', 's3cr3t-value')).toBe(true)
  })

  it('rejects a mismatch', () => {
    expect(verifyWorkerSecret('s3cr3t-value', 's3cr3t-valuE')).toBe(false)
  })

  it('rejects values of different length', () => {
    expect(verifyWorkerSecret('short', 'a-much-longer-secret')).toBe(false)
    expect(verifyWorkerSecret('a-much-longer-secret', 'short')).toBe(false)
  })

  it('fails closed when no expected secret is configured', () => {
    expect(verifyWorkerSecret('anything', '')).toBe(false)
    expect(verifyWorkerSecret('anything', undefined)).toBe(false)
    expect(verifyWorkerSecret('anything', null)).toBe(false)
  })

  it('rejects a missing presented secret', () => {
    expect(verifyWorkerSecret(undefined, 'expected')).toBe(false)
    expect(verifyWorkerSecret(null, 'expected')).toBe(false)
  })
})