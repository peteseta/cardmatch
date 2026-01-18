/**
 * @fileoverview Rewards calculation engine for credit cards.
 * 
 * This module calculates the dollar value of rewards earned on a credit card
 * based on spending patterns. It applies category-specific multipliers and
 * point values to determine monthly, annual, and net (after fee) rewards.
 * 
 * @module lib/rewards-calculator
 * 
 * @example
 * ```typescript
 * import { calculateRewards, calculateSpendingByCategory } from '@/lib/rewards-calculator'
 * 
 * const spending = { groceries: 500, dining: 200, gas: 150, ... }
 * const result = calculateRewards(card, spending)
 * console.log(`Annual rewards: $${result.annualRewards}`)
 * console.log(`Net value (after fee): $${result.netValue}`)
 * ```
 */

import { CATEGORIES } from './types'
import type { CreditCard, SpendingByCategory, Category } from './types'

/**
 * Result of a rewards calculation for a single credit card.
 */
interface RewardsResult {
  /** Total monthly rewards in CAD */
  monthlyRewards: number
  /** Total annual rewards in CAD (monthlyRewards * 12) */
  annualRewards: number
  /** Net annual value in CAD (annualRewards - annualFee) */
  netValue: number
  /** Breakdown of rewards earned per category in CAD */
  categoryBreakdown: Record<Category, number>
}

/**
 * Calculates the rewards value for a credit card based on monthly spending.
 * 
 * @description
 * The calculation applies each category's multiplier to the spending amount,
 * then multiplies by the card's point value to get the dollar value.
 * 
 * Formula per category: `spending * multiplier * pointValue`
 * 
 * @param card - The credit card to calculate rewards for
 * @param monthlySpending - Monthly spending amounts by category
 * @returns Detailed rewards breakdown including monthly, annual, and net values
 * 
 * @example
 * ```typescript
 * const card = { multipliers: { groceries: 4, dining: 2, ... }, pointValue: 0.01, annualFee: 120 }
 * const spending = { groceries: 500, dining: 200, ... }
 * const result = calculateRewards(card, spending)
 * // result.categoryBreakdown.groceries = 500 * 4 * 0.01 = $20
 * // result.monthlyRewards = sum of all categories
 * // result.annualRewards = monthlyRewards * 12
 * // result.netValue = annualRewards - 120
 * ```
 */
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

/**
 * Aggregates transaction amounts into spending totals by category.
 * 
 * @description
 * Takes a map of categorized transactions and sums the amounts for each category.
 * Used after transaction categorization to prepare data for rewards calculation.
 * 
 * @param categorized - Map of category to array of transactions in that category
 * @returns Spending totals by category, with 0 for categories with no transactions
 * 
 * @example
 * ```typescript
 * const categorized = new Map([
 *   ['groceries', [{ amount: 50 }, { amount: 75 }]],
 *   ['dining', [{ amount: 30 }]]
 * ])
 * const spending = calculateSpendingByCategory(categorized)
 * // spending.groceries = 125
 * // spending.dining = 30
 * // spending.gas = 0 (no transactions)
 * ```
 */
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
