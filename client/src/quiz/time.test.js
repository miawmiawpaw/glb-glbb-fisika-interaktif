import { describe, expect, it } from 'vitest'
import { endAt, secondsLeft } from './time.js'

describe('timer', () => {
  const deadline = '2026-12-17T12:10:00.000Z'
  const server = '2026-12-17T12:00:00.000Z'
  it('sisa waktu = deadlineAt - serverNow, tidak bergantung jam klien', () => {
    for (const clientNow of [0, Date.parse(server) - 3600e3, Date.parse(server) + 3600e3]) {
      expect(secondsLeft(endAt(deadline, server, clientNow), clientNow)).toBe(600)
    }
  })
  it('berkurang mengikuti jam, termasuk setelah tab tidur', () => {
    const end = endAt(deadline, server, 1000)
    expect(secondsLeft(end, 1000 + 1500)).toBe(599)
    expect(secondsLeft(end, 1000 + 599e3)).toBe(1)
  })
  it('tidak pernah negatif', () => {
    expect(secondsLeft(endAt(deadline, server, 0), 999e3)).toBe(0)
    expect(secondsLeft(endAt(server, deadline, 0), 0)).toBe(0)
  })
})
