import { describe, it, expect } from 'vitest'
import { scoreCard, scoreAllCards, filterCards } from './scorer'
import type { CreditCard, SpendingByCategory, QuestionnaireAnswers } from './types'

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
    loungeAccess: true,
    travelInsurance: true,
    tripCancellation: false,
    purchaseProtection: true,
    extendedWarranty: true,
    roadside: false,
    noForeignFees: true,
    priceProtection: false,
    mobileInsurance: true,
  },
  signupBonus: { value: 200, requirement: 'Test' },
  notes: 'Test card',
  applyUrl: 'https://example.com',
  loyaltyProgram: 'aeroplan',
}

const mockSpending: SpendingByCategory = {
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

describe('scoreCard', () => {
  it('calculates base score from rewards minus fee', () => {
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      monthlySpend: 1500,
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const result = scoreCard(mockCard, mockSpending, answers)

    expect(result.rawRewards).toBeGreaterThan(0)
    expect(result.netValue).toBe(result.rawRewards - 120)
  })

  it('adds perk bonus when user selects must-have perks', () => {
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      monthlySpend: 1500,
      mustHavePerks: ['loungeAccess', 'noForeignFees'],
      loyaltyPrograms: [],
    }

    const result = scoreCard(mockCard, mockSpending, answers)

    expect(result.preferenceBonus).toBe(250)
  })

  it('adds loyalty bonus when user collects matching program', () => {
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      monthlySpend: 1500,
      mustHavePerks: [],
      loyaltyPrograms: ['aeroplan'],
    }

    const result = scoreCard(mockCard, mockSpending, answers)

    expect(result.loyaltyBonus).toBe(50)
  })

  it('applies network penalty for Amex when user shops at discount grocers', () => {
    const amexCard: CreditCard = { ...mockCard, network: 'amex' }
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'discount',
      monthlySpend: 1500,
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const result = scoreCard(amexCard, mockSpending, answers)

    expect(result.networkPenalty).toBe(-200)
  })

  it('applies goal bonus for newcomers preferring no-fee cards', () => {
    const noFeeCard: CreditCard = { ...mockCard, annualFee: 0 }
    const answers: QuestionnaireAnswers = {
      goal: 'newcomer',
      feeTolerance: 'none',
      rewardType: 'flexible',
      groceryStore: 'standard',
      monthlySpend: 1500,
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const result = scoreCard(noFeeCard, mockSpending, answers)

    expect(result.goalBonus).toBe(75)
  })

  it('applies goal penalty for interest-focused users with high-fee cards', () => {
    const highFeeCard: CreditCard = { ...mockCard, annualFee: 150 }
    const answers: QuestionnaireAnswers = {
      goal: 'interest',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      monthlySpend: 1500,
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const result = scoreCard(highFeeCard, mockSpending, answers)

    expect(result.goalBonus).toBe(-100)
  })
})

describe('filterCards', () => {
  it('filters to no-fee cards when feeTolerance is none', () => {
    const cards: CreditCard[] = [
      { ...mockCard, id: 'free', annualFee: 0 },
      { ...mockCard, id: 'paid', annualFee: 120 },
    ]
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'none',
      rewardType: 'flexible',
      groceryStore: 'standard',
      monthlySpend: 1500,
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const filtered = filterCards(cards, answers)

    expect(filtered).toHaveLength(1)
    expect(filtered[0].id).toBe('free')
  })

  it('filters by reward type when not flexible', () => {
    const cards: CreditCard[] = [
      { ...mockCard, id: 'cashback', rewardType: 'cashback' },
      { ...mockCard, id: 'points', rewardType: 'points' },
    ]
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'cashback',
      groceryStore: 'standard',
      monthlySpend: 1500,
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const filtered = filterCards(cards, answers)

    expect(filtered).toHaveLength(1)
    expect(filtered[0].id).toBe('cashback')
  })
})

describe('scoreAllCards', () => {
  it('sorts cards by final score descending', () => {
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      monthlySpend: 1500,
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const cards: CreditCard[] = [
      { ...mockCard, id: 'low', annualFee: 200 },
      { ...mockCard, id: 'high', annualFee: 0 },
    ]

    const results = scoreAllCards(cards, mockSpending, answers)

    expect(results).toHaveLength(2)
    expect(results[0].card.id).toBe('high')
  })
})
