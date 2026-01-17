import { describe, it, expect } from 'vitest'
import { calculateRewards, calculateSpendingByCategory } from './rewards-calculator'
import type { CreditCard, SpendingByCategory, Category } from './types'

const mockCard: CreditCard = {
  id: 'test-card',
  name: 'Test Card',
  issuer: 'Test Bank',
  network: 'visa',
  annualFee: 120,
  rewardType: 'cashback',
  pointValue: 0.01,
  multipliers: {
    groceries: 4,
    dining: 2,
    gas: 3,
    travel: 1,
    transit: 2,
    streaming: 1,
    drugstore: 1,
    recurring: 2,
    other: 1,
  },
  perks: {
    loungeAccess: false,
    travelInsurance: true,
    tripCancellation: false,
    purchaseProtection: true,
    extendedWarranty: true,
    roadside: false,
    noForeignFees: false,
    priceProtection: false,
    mobileInsurance: false,
  },
  signupBonus: { value: 200, requirement: 'Test' },
  notes: 'Test card',
  applyUrl: 'https://example.com',
}

describe('calculateRewards', () => {
  it('calculates raw rewards based on spending and multipliers', () => {
    const spending: SpendingByCategory = {
      groceries: 500,
      dining: 200,
      gas: 150,
      travel: 0,
      transit: 100,
      streaming: 30,
      drugstore: 50,
      recurring: 200,
      other: 100,
    }

    const result = calculateRewards(mockCard, spending)

    expect(result.annualRewards).toBeCloseTo(435.6, 1)
    expect(result.netValue).toBeCloseTo(435.6 - 120, 1)
  })
})

describe('calculateSpendingByCategory', () => {
  it('sums spending by category from categorized transactions', () => {
    const categorized = new Map<Category, Array<{ amount: number }>>([
      ['groceries', [{ amount: 100 }, { amount: 200 }]],
      ['dining', [{ amount: 50 }]],
    ])

    const result = calculateSpendingByCategory(categorized)

    expect(result.groceries).toBe(300)
    expect(result.dining).toBe(50)
    expect(result.gas).toBe(0)
  })
})
