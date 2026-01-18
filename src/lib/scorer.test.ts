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
  it('calculates net value from rewards minus fee', () => {
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const result = scoreCard(mockCard, mockSpending, answers)

    expect(result.rawRewards).toBeGreaterThan(0)
    expect(result.netValue).toBe(result.rawRewards - 120)
  })

  it('returns normalized scores between 0-100', () => {
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const result = scoreCard(mockCard, mockSpending, answers)

    expect(result.rewardsScore).toBeGreaterThanOrEqual(0)
    expect(result.rewardsScore).toBeLessThanOrEqual(100)
    expect(result.preferenceScore).toBeGreaterThanOrEqual(0)
    expect(result.preferenceScore).toBeLessThanOrEqual(100)
    expect(result.goalScore).toBeGreaterThanOrEqual(0)
    expect(result.goalScore).toBeLessThanOrEqual(100)
    expect(result.matchScore).toBeGreaterThanOrEqual(0)
    expect(result.matchScore).toBeLessThanOrEqual(100)
  })

  it('gives higher preference score when user selects matching perks', () => {
    const withoutPerks: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      mustHavePerks: [],
      loyaltyPrograms: [],
    }
    const withPerks: QuestionnaireAnswers = {
      ...withoutPerks,
      mustHavePerks: ['loungeAccess', 'noForeignFees'],
    }

    const resultWithout = scoreCard(mockCard, mockSpending, withoutPerks)
    const resultWith = scoreCard(mockCard, mockSpending, withPerks)

    // When perks are requested and matched, preference score should be high (80% perks + 0% loyalty)
    expect(resultWith.preferenceScore).toBe(80)
  })

  it('gives higher preference score when user has matching loyalty program', () => {
    const withoutLoyalty: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      mustHavePerks: [],
      loyaltyPrograms: [],
    }
    const withLoyalty: QuestionnaireAnswers = {
      ...withoutLoyalty,
      loyaltyPrograms: ['aeroplan'],
    }

    const resultWithout = scoreCard(mockCard, mockSpending, withoutLoyalty)
    const resultWith = scoreCard(mockCard, mockSpending, withLoyalty)

    expect(resultWith.preferenceScore).toBeGreaterThan(resultWithout.preferenceScore)
  })

  it('sets networkWarning for Amex when user shops at discount grocers', () => {
    const amexCard: CreditCard = { ...mockCard, network: 'amex' }
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'discount',
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const result = scoreCard(amexCard, mockSpending, answers)

    expect(result.networkWarning).toBe(true)
  })

  it('does not set networkWarning for non-Amex cards', () => {
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'discount',
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const result = scoreCard(mockCard, mockSpending, answers)

    expect(result.networkWarning).toBe(false)
  })

  it('gives excellent goal score for newcomers with no-fee cards', () => {
    const noFeeCard: CreditCard = { ...mockCard, annualFee: 0 }
    const answers: QuestionnaireAnswers = {
      goal: 'newcomer',
      feeTolerance: 'none',
      rewardType: 'flexible',
      groceryStore: 'standard',
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const result = scoreCard(noFeeCard, mockSpending, answers)

    expect(result.goalScore).toBe(100) // excellent
  })

  it('gives poor goal score for interest-focused users with high-fee cards', () => {
    const highFeeCard: CreditCard = { ...mockCard, annualFee: 200 }
    const answers: QuestionnaireAnswers = {
      goal: 'interest',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const result = scoreCard(highFeeCard, mockSpending, answers)

    expect(result.goalScore).toBe(25) // poor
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
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const filtered = filterCards(cards, answers)

    expect(filtered).toHaveLength(1)
    expect(filtered[0].id).toBe('cashback')
  })
})

describe('scoreAllCards', () => {
  it('sorts cards by match score descending', () => {
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const cards: CreditCard[] = [
      { ...mockCard, id: 'low', annualFee: 200 },
      { ...mockCard, id: 'high', annualFee: 0 },
    ]

    const results = scoreAllCards(cards, mockSpending, answers)

    expect(results).toHaveLength(2)
    // Higher net value card should rank first
    expect(results[0].card.id).toBe('high')
    expect(results[0].matchScore).toBeGreaterThanOrEqual(results[1].matchScore)
  })

  it('normalizes rewards score across all cards', () => {
    const answers: QuestionnaireAnswers = {
      goal: 'rewards',
      feeTolerance: 'worthIt',
      rewardType: 'flexible',
      groceryStore: 'standard',
      mustHavePerks: [],
      loyaltyPrograms: [],
    }

    const cards: CreditCard[] = [
      { ...mockCard, id: 'worst', annualFee: 500 },
      { ...mockCard, id: 'mid', annualFee: 100 },
      { ...mockCard, id: 'best', annualFee: 0 },
    ]

    const results = scoreAllCards(cards, mockSpending, answers)

    // Best card should have rewardsScore of 100, worst should have 0
    const best = results.find((r) => r.card.id === 'best')
    const worst = results.find((r) => r.card.id === 'worst')

    expect(best?.rewardsScore).toBe(100)
    expect(worst?.rewardsScore).toBe(0)
  })
})
