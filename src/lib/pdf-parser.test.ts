import { describe, it, expect } from 'vitest'
import {
  parseRBCTransactions,
  extractStatementPeriod,
  getMonthlyMultiplier,
  getPdfWorkerDataUrl,
} from './pdf-parser'

describe('getPdfWorkerDataUrl', () => {
  it('returns a data url for the pdf worker', () => {
    const workerUrl = getPdfWorkerDataUrl()

    expect(workerUrl).toMatch(/^data:text\/javascript;base64,/)
  })
})

describe('parseTransactions', () => {
  it('parses RBC statement format transactions', () => {
    const text = `
      Statement Period: December 1, 2024 to December 31, 2024

      Dec 15  LOBLAWS #1234 TORONTO ON         $87.43
      Dec 16  UBER* TRIP HELP.UBER.COM         $23.50
      Dec 17  TIM HORTONS #5678                $5.75
    `

    const transactions = parseRBCTransactions(text)

    expect(transactions).toHaveLength(3)
    expect(transactions[0]).toEqual({
      date: 'Dec 15',
      merchant: 'LOBLAWS #1234 TORONTO ON',
      amount: 87.43,
    })
    expect(transactions[1]).toEqual({
      date: 'Dec 16',
      merchant: 'UBER* TRIP HELP.UBER.COM',
      amount: 23.5,
    })
  })

  it('ignores credit transactions (negative amounts)', () => {
    const text = `
      Dec 15  LOBLAWS #1234                    $87.43
      Dec 16  RETURN LOBLAWS                   -$50.00
      Dec 17  PAYMENT THANK YOU                -$500.00
    `

    const transactions = parseRBCTransactions(text)

    expect(transactions).toHaveLength(1)
    expect(transactions[0].amount).toBe(87.43)
  })

  it('handles various amount formats', () => {
    const text = `
      Dec 15  STORE A                          $1,234.56
      Dec 16  STORE B                          $0.99
      Dec 17  STORE C                          $100.00
    `

    const transactions = parseRBCTransactions(text)

    expect(transactions[0].amount).toBe(1234.56)
    expect(transactions[1].amount).toBe(0.99)
    expect(transactions[2].amount).toBe(100.0)
  })
})

describe('extractStatementPeriod', () => {
  it('extracts statement period from RBC format', () => {
    const text = 'Statement Period: December 1, 2024 to December 31, 2024'
    const period = extractStatementPeriod(text)

    expect(period).not.toBeNull()
    expect(period!.daysInPeriod).toBe(31)
  })

  it('returns null when no period found', () => {
    const text = 'Some random text without period'
    const period = extractStatementPeriod(text)

    expect(period).toBeNull()
  })
})

describe('getMonthlyMultiplier', () => {
  it('returns 1 when period is null', () => {
    expect(getMonthlyMultiplier(null)).toBe(1)
  })

  it('returns ~1 for 30-day period', () => {
    const period = { startDate: new Date(), endDate: new Date(), daysInPeriod: 30 }
    const multiplier = getMonthlyMultiplier(period)
    expect(multiplier).toBeCloseTo(1.01, 1)
  })

  it('returns <1 for 31-day period', () => {
    const period = { startDate: new Date(), endDate: new Date(), daysInPeriod: 31 }
    const multiplier = getMonthlyMultiplier(period)
    expect(multiplier).toBeLessThan(1)
  })
})
