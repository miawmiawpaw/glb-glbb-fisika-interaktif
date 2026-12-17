import { expect, it } from 'vitest'
import { fixed, fmt } from './format.js'

it('nilai yang membulat ke nol tidak diberi tanda minus', () => {
  expect(fixed(-5.55e-17)).toBe('0,00')
  expect(fixed(-0.004)).toBe('0,00')
  expect(fixed(-0.006)).toBe('-0,01')
  expect(fmt(-5.55e-17, 1)).toBe('0')
})

it('tick dengan step < 0,01 tidak kembar', async () => {
  const { niceTicks, tick } = await import('./format.js')
  const labels = niceTicks(0, 0.012, 4).list.map(tick)
  expect(new Set(labels).size).toBe(labels.length)
  expect(labels).toContain('0,005')
})
