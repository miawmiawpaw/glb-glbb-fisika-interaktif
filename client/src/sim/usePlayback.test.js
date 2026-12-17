import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import usePlayback, { speedupFor } from './usePlayback.js'

describe('usePlayback', () => {
  it('durasi 120 s -> speedup 24 (REQ-4.3.7)', () => {
    const { result } = renderHook(() => usePlayback(120))
    expect(result.current.speedup).toBe(24)
    expect(result.current.tSim).toBe(0)
    expect(result.current.playing).toBe(false)
  })
  it('durasi pendek tidak dipercepat', () => {
    expect(speedupFor(3)).toBe(1)
    expect(speedupFor(5)).toBe(1)
  })
})
