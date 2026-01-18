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
    // RBC format: TRANS_DATE POSTING_DATE MERCHANT on one line, amount on subsequent line
    const text = `
DEC 15 DEC 16 LOBLAWS #1234 TORONTO ON
Reference: 12345678
$87.43
DEC 16 DEC 17 UBER* TRIP HELP.UBER.COM
Reference: 12345679
$23.50
DEC 17 DEC 18 TIM HORTONS #5678
Reference: 12345680
$5.75
    `

    const transactions = parseRBCTransactions(text)

    expect(transactions).toHaveLength(3)
    expect(transactions[0]).toEqual({
      date: 'DEC 15',
      merchant: 'LOBLAWS #1234 TORONTO ON',
      amount: 87.43,
    })
    expect(transactions[1]).toEqual({
      date: 'DEC 16',
      merchant: 'UBER* TRIP HELP.UBER.COM',
      amount: 23.5,
    })
  })

  it('ignores credit transactions (negative amounts)', () => {
    // Lines with -$ are skipped entirely
    const text = `
DEC 15 DEC 16 LOBLAWS #1234
$87.43
DEC 16 DEC 17 RETURN LOBLAWS
-$50.00
DEC 17 DEC 18 PAYMENT THANK YOU
-$500.00
    `

    const transactions = parseRBCTransactions(text)

    expect(transactions).toHaveLength(1)
    expect(transactions[0].amount).toBe(87.43)
  })

  it('handles various amount formats', () => {
    const text = `
DEC 15 DEC 16 STORE A
$1,234.56
DEC 16 DEC 17 STORE B
$0.99
DEC 17 DEC 18 STORE C
$100.00
    `

    const transactions = parseRBCTransactions(text)

    expect(transactions[0].amount).toBe(1234.56)
    expect(transactions[1].amount).toBe(0.99)
    expect(transactions[2].amount).toBe(100.0)
  })
})

describe('extractStatementPeriod', () => {
  it('extracts statement period from RBC format', () => {
    const text = 'STATEMENT FROM DEC 01, 2024 TO DEC 31, 2024'
    const period = extractStatementPeriod(text)

    expect(period).not.toBeNull()
    expect(period!.daysInPeriod).toBe(31)
  })

  it('extracts statement period spanning different years (primary format)', () => {
    // Primary format: explicit years on both dates
    const text = 'STATEMENT FROM DEC 05, 2024 TO JAN 04, 2025'
    const period = extractStatementPeriod(text)

    expect(period).not.toBeNull()
    expect(period!.startDate.getFullYear()).toBe(2024)
    expect(period!.endDate.getFullYear()).toBe(2025)
    expect(period!.daysInPeriod).toBe(31)
  })

  it('extracts statement period using fallback format (single year)', () => {
    // Fallback format: single year at end applies to both dates
    const text = 'STATEMENT FROM NOV 05 TO DEC 04, 2024'
    const period = extractStatementPeriod(text)

    expect(period).not.toBeNull()
    expect(period!.startDate.getFullYear()).toBe(2024)
    expect(period!.endDate.getFullYear()).toBe(2024)
    expect(period!.daysInPeriod).toBe(30)
  })

  it('handles fallback format spanning year boundary', () => {
    // Fallback format: "DEC 05 TO JAN 04, 2025" means Dec 2024 to Jan 2025
    const text = 'STATEMENT FROM DEC 05 TO JAN 04, 2025'
    const period = extractStatementPeriod(text)

    expect(period).not.toBeNull()
    expect(period!.startDate.getFullYear()).toBe(2024)
    expect(period!.endDate.getFullYear()).toBe(2025)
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
