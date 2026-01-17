import { describe, it, expect } from 'vitest'
import { categorizeMerchant, categorizeTransactions } from './categorizer'
import type { Transaction } from './types'

describe('categorizeMerchant', () => {
  it('categorizes known merchants by exact match', () => {
    expect(categorizeMerchant('LOBLAWS')).toBe('groceries')
    expect(categorizeMerchant('TIM HORTONS')).toBe('dining')
    expect(categorizeMerchant('SHELL')).toBe('gas')
  })

  it('categorizes merchants by substring match', () => {
    expect(categorizeMerchant('LOBLAWS #1234 TORONTO ON')).toBe('groceries')
    expect(categorizeMerchant('UBER* TRIP HELP.UBER.COM')).toBe('transit')
    expect(categorizeMerchant('NETFLIX.COM')).toBe('streaming')
  })

  it('normalizes merchant names (case insensitive)', () => {
    expect(categorizeMerchant('loblaws')).toBe('groceries')
    expect(categorizeMerchant('Tim Hortons')).toBe('dining')
  })

  it('returns null for unknown merchants', () => {
    expect(categorizeMerchant('RANDOM STORE XYZ')).toBeNull()
  })

  it('handles short merchant keys with word boundaries', () => {
    // IGA should match standalone or with location suffix
    expect(categorizeMerchant('IGA EXTRA MONTREAL')).toBe('groceries')
    expect(categorizeMerchant('IGA')).toBe('groceries')
    // IGA should NOT match when it's part of another word
    expect(categorizeMerchant('RIGA BAKERY')).toBeNull()
    expect(categorizeMerchant('SANTIAGO CAFE')).toBeNull()
  })
})

describe('categorizeTransactions', () => {
  it('categorizes all transactions and separates unknowns', () => {
    const transactions: Transaction[] = [
      { date: '2024-01-15', merchant: 'LOBLAWS #1234', amount: 87.43 },
      { date: '2024-01-16', merchant: 'UBER TRIP', amount: 23.5 },
      { date: '2024-01-17', merchant: 'RANDOM STORE', amount: 50.0 },
    ]

    const result = categorizeTransactions(transactions)

    expect(result.categorized.get('groceries')).toContainEqual(
      expect.objectContaining({ merchant: 'LOBLAWS #1234', amount: 87.43 })
    )
    expect(result.categorized.get('transit')).toContainEqual(
      expect.objectContaining({ merchant: 'UBER TRIP', amount: 23.5 })
    )
    expect(result.unknowns).toContainEqual(
      expect.objectContaining({ merchant: 'RANDOM STORE' })
    )
  })
})
