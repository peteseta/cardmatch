import { CATEGORIES } from './types'
import type { CreditCard, SpendingByCategory, Category } from './types'

interface RewardsResult {
  monthlyRewards: number
  annualRewards: number
  netValue: number
  categoryBreakdown: Record<Category, number>
}

export function calculateRewards(
  card: CreditCard,
  monthlySpending: SpendingByCategory
): RewardsResult {
  const categoryBreakdown: Record<Category, number> = {} as Record<Category, number>
  let monthlyRewards = 0

  for (const category of CATEGORIES) {
    const spending = monthlySpending[category] || 0
    const multiplier = card.multipliers[category] || 1
    const rewards = spending * multiplier * card.pointValue

    categoryBreakdown[category] = rewards
    monthlyRewards += rewards
  }

  const annualRewards = monthlyRewards * 12
  const netValue = annualRewards - card.annualFee

  return {
    monthlyRewards,
    annualRewards,
    netValue,
    categoryBreakdown,
  }
}

export function calculateSpendingByCategory(
  categorized: Map<Category, Array<{ amount: number }>>
): SpendingByCategory {
  const spending: SpendingByCategory = {
    groceries: 0,
    dining: 0,
    gas: 0,
    travel: 0,
    transit: 0,
    streaming: 0,
    drugstore: 0,
    recurring: 0,
    other: 0,
  }

  for (const [category, transactions] of categorized) {
    spending[category] = transactions.reduce((sum, tx) => sum + tx.amount, 0)
  }

  return spending
}
