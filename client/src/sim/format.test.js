import { expect, it } from 'vitest'
import { fixed, fmt } from './format.js'

it('nilai yang membulat ke nol tidak diberi tanda minus', () => {
  expect(fixed(-5.55e-17)).toBe('0,00')
  expect(fixed(-0.004)).toBe('0,00')
  expect(fixed(-0.006)).toBe('-0,01')
  expect(fmt(-5.55e-17, 1)).toBe('0')
})
