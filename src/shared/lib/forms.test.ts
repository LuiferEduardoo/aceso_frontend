import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { optionalNumber, parseNumberInput, requiredNumber } from './forms'

describe('parseNumberInput', () => {
  it('accepts a decimal dot or a decimal comma', () => {
    expect(parseNumberInput('6.5')).toBe(6.5)
    expect(parseNumberInput('2,5')).toBe(2.5)
    expect(parseNumberInput(' 12,25 ')).toBe(12.25)
    expect(parseNumberInput(7)).toBe(7)
  })

  it('treats blank input as missing', () => {
    expect(parseNumberInput('')).toBeUndefined()
    expect(parseNumberInput('   ')).toBeUndefined()
    expect(parseNumberInput(null)).toBeUndefined()
  })

  it('returns NaN for non-numeric text', () => {
    expect(parseNumberInput('abc')).toBeNaN()
  })
})

describe('numeric form fields', () => {
  const weight = optionalNumber(z.number().min(0, 'No puede ser negativo'))

  it('parses decimal weights typed with a comma', () => {
    expect(weight.parse('2,5')).toBe(2.5)
    expect(weight.parse('6.5')).toBe(6.5)
    expect(weight.parse('')).toBeUndefined()
  })

  it('reports non-numeric text with a single Spanish message', () => {
    const result = weight.safeParse('abc')
    expect(result.success).toBe(false)
    expect(result.error?.issues.map((i) => i.message)).toEqual(['Introduce un número válido'])
  })

  it('keeps the field rules after parsing', () => {
    const result = weight.safeParse('-1,5')
    expect(result.error?.issues.map((i) => i.message)).toEqual(['No puede ser negativo'])
  })

  it('still requires a value in required fields', () => {
    expect(requiredNumber().safeParse('').success).toBe(false)
    expect(requiredNumber().parse('3,75')).toBe(3.75)
  })
})
