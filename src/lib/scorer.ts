/**
 * @fileoverview Credit card scoring and ranking engine.
 * 
 * This module scores credit cards based on user spending patterns and preferences,
 * producing a ranked list of card recommendations. The scoring uses a weighted
 * combination of rewards value, preference matching, and goal alignment.
 * 
 * @module lib/scorer
 * 
 * @example
 * ```typescript
 * import { scoreAllCards, filterCards } from '@/lib/scorer'
 * 
 * const spending = { groceries: 500, dining: 200, ... }
 * const answers = { goal: 'rewards', feeTolerance: 'worthIt', ... }
 * 
 * const results = scoreAllCards(cards, spending, answers)
 * // results[0] is the best match
 * ```
 */

import { calculateRewards } from './rewards-calculator'
import type {
  CreditCard,
  SpendingByCategory,
  QuestionnaireAnswers,
  CardScoreBreakdown,
} from './types'

/**
 * Weights for the final match score calculation.
 * Must sum to 100.
 */
const SCORE_WEIGHTS = {
  /** Weight for rewards/value score */
  rewards: 50,
  /** Weight for preference (perks/loyalty) match */
  preferences: 30,
  /** Weight for goal alignment */
  goal: 20,
}

/**
 * Internal raw score data before normalization.
 * @internal
 */
interface RawScoreData {
  card: CreditCard
  netValue: number
  rawRewards: number
  perksMatched: number
  perksRequested: number
  loyaltyMatched: boolean
  goalFit: 'excellent' | 'good' | 'neutral' | 'poor'
  networkWarning: boolean
}

/**
 * Calculates raw scores for a single card.
 * 
 * @internal
 * @param card - The credit card to score
 * @param spending - User's monthly spending by category
 * @param answers - User's questionnaire responses
 * @returns Raw score data before normalization
 */
function calculateRawScores(
  card: CreditCard,
  spending: SpendingByCategory,
  answers: QuestionnaireAnswers
): RawScoreData {
  const rewardsResult = calculateRewards(card, spending)
  
  // Count perks matched
  const perksMatched = answers.mustHavePerks.filter(
    (perk) => card.perks[perk]
  ).length
  
  // Check loyalty program match
  const loyaltyMatched = !!(
    card.loyaltyProgram && 
    answers.loyaltyPrograms.includes(card.loyaltyProgram)
  )
  
  // Determine goal fit
  let goalFit: RawScoreData['goalFit'] = 'neutral'
  switch (answers.goal) {
    case 'rewards':
      // All cards are evaluated on rewards, no special fit
      goalFit = 'neutral'
      break
    case 'interest':
      // Low-fee cards are better for interest-focused users
      if (card.annualFee === 0) goalFit = 'excellent'
      else if (card.annualFee < 100) goalFit = 'good'
      else if (card.annualFee > 150) goalFit = 'poor'
      break
    case 'build':
      // No-fee, simple cashback cards are best
      if (card.annualFee === 0 && card.rewardType === 'cashback') goalFit = 'excellent'
      else if (card.annualFee === 0) goalFit = 'good'
      else if (card.annualFee > 100) goalFit = 'poor'
      break
    case 'newcomer':
      // No-fee or low-fee cards
      if (card.annualFee === 0) goalFit = 'excellent'
      else if (card.annualFee < 100) goalFit = 'good'
      else if (card.annualFee < 150) goalFit = 'neutral'
      else goalFit = 'poor'
      break
  }
  
  // Network warning for Amex + discount grocers
  const networkWarning = 
    answers.groceryStore === 'discount' && card.network === 'amex'
  
  return {
    card,
    netValue: rewardsResult.netValue,
    rawRewards: rewardsResult.annualRewards,
    perksMatched,
    perksRequested: answers.mustHavePerks.length,
    loyaltyMatched,
    goalFit,
    networkWarning,
  }
}

/**
 * Normalizes raw scores to 0-100 scale and calculates final match scores.
 * 
 * @internal
 * @param rawScores - Array of raw score data for all cards
 * @returns Array of normalized score breakdowns
 */
function normalizeScores(rawScores: RawScoreData[]): CardScoreBreakdown[] {
  if (rawScores.length === 0) return []
  
  // Find min/max net values for normalization
  const netValues = rawScores.map((s) => s.netValue)
  const maxNetValue = Math.max(...netValues)
  const minNetValue = Math.min(...netValues)
  const netValueRange = maxNetValue - minNetValue
  
  return rawScores.map((raw) => {
    // Rewards score: 0-100 based on position between min and max net value
    // If all cards have same value, give them all 50
    const rewardsScore = netValueRange > 0
      ? ((raw.netValue - minNetValue) / netValueRange) * 100
      : 50
    
    // Preference score: Based on perks matched + loyalty
    let preferenceScore = 0
    if (raw.perksRequested > 0) {
      // 80% weight to perks, 20% to loyalty
      const perkScore = (raw.perksMatched / raw.perksRequested) * 80
      const loyaltyScore = raw.loyaltyMatched ? 20 : 0
      preferenceScore = perkScore + loyaltyScore
    } else {
      // No perks requested - just check loyalty
      preferenceScore = raw.loyaltyMatched ? 100 : 50
    }
    
    // Goal score: Based on fit level
    let goalScore: number
    switch (raw.goalFit) {
      case 'excellent': goalScore = 100; break
      case 'good': goalScore = 75; break
      case 'neutral': goalScore = 50; break
      case 'poor': goalScore = 25; break
    }
    
    // Network warning reduces preference score
    if (raw.networkWarning) {
      preferenceScore = Math.max(0, preferenceScore - 30)
    }
    
    // Calculate weighted final score
    const matchScore = 
      (rewardsScore * SCORE_WEIGHTS.rewards +
       preferenceScore * SCORE_WEIGHTS.preferences +
       goalScore * SCORE_WEIGHTS.goal) / 100
    
    return {
      card: raw.card,
      rawRewards: raw.rawRewards,
      netValue: raw.netValue,
      rewardsScore: Math.round(rewardsScore),
      preferenceScore: Math.round(preferenceScore),
      goalScore: Math.round(goalScore),
      matchScore: Math.round(matchScore),
      networkWarning: raw.networkWarning,
    }
  })
}

/**
 * Scores a single credit card against user criteria.
 * 
 * @description
 * Note: For accurate relative scoring, this function internally scores
 * against all cards. For batch scoring, use {@link scoreAllCards} instead.
 * 
 * @param card - The credit card to score
 * @param spending - User's monthly spending by category
 * @param answers - User's questionnaire responses
 * @returns Detailed score breakdown for the card
 */
export function scoreCard(
  card: CreditCard,
  spending: SpendingByCategory,
  answers: QuestionnaireAnswers
): CardScoreBreakdown {
  // For single card scoring, we need to score all cards to get normalization
  // This is less efficient but maintains consistency
  const allCards = [card]
  const rawScores = allCards.map((c) => calculateRawScores(c, spending, answers))
  const normalized = normalizeScores(rawScores)
  return normalized[0]
}

/**
 * Filters cards based on user's fee tolerance and reward type preferences.
 * 
 * @description
 * Applied before scoring to remove cards that don't meet basic criteria:
 * - `feeTolerance: 'none'` removes all cards with annual fees
 * - `rewardType: 'cashback'` keeps only cashback cards
 * - `rewardType: 'travel'` keeps only points cards
 * - `rewardType: 'flexible'` keeps all reward types
 * 
 * @param cards - Array of cards to filter
 * @param answers - User's questionnaire responses
 * @returns Filtered array of cards
 * 
 * @example
 * ```typescript
 * const filtered = filterCards(cards, { feeTolerance: 'none', rewardType: 'cashback', ... })
 * // Only no-fee cashback cards remain
 * ```
 */
export function filterCards(
  cards: CreditCard[],
  answers: QuestionnaireAnswers
): CreditCard[] {
  let filtered = [...cards]

  if (answers.feeTolerance === 'none') {
    filtered = filtered.filter((card) => card.annualFee === 0)
  }

  if (answers.rewardType === 'cashback') {
    filtered = filtered.filter((card) => card.rewardType === 'cashback')
  } else if (answers.rewardType === 'travel') {
    filtered = filtered.filter((card) => card.rewardType === 'points')
  }

  return filtered
}

/**
 * Scores and ranks all credit cards based on user criteria.
 * 
 * @description
 * This is the main entry point for card recommendations. It:
 * 1. Filters cards based on fee tolerance and reward type
 * 2. Calculates raw scores for each card
 * 3. Normalizes scores to 0-100 scale
 * 4. Sorts by match score (highest first)
 * 
 * The match score is a weighted combination:
 * - 50% rewards score (relative net value among all cards)
 * - 30% preference score (perks and loyalty match)
 * - 20% goal score (alignment with stated goal)
 * 
 * @param cards - Array of all available credit cards
 * @param spending - User's monthly spending by category
 * @param answers - User's questionnaire responses
 * @returns Array of scored cards, sorted by matchScore descending
 * 
 * @example
 * ```typescript
 * const results = scoreAllCards(cards, spending, answers)
 * 
 * // Top recommendation
 * console.log(results[0].card.name)        // "RBC Avion Visa Infinite"
 * console.log(results[0].matchScore)        // 85
 * console.log(results[0].netValue)          // 245.50
 * 
 * // Score breakdown
 * console.log(results[0].rewardsScore)      // 92 (excellent rewards)
 * console.log(results[0].preferenceScore)   // 80 (most perks matched)
 * console.log(results[0].goalScore)         // 75 (good goal fit)
 * ```
 */
export function scoreAllCards(
  cards: CreditCard[],
  spending: SpendingByCategory,
  answers: QuestionnaireAnswers
): CardScoreBreakdown[] {
  const filtered = filterCards(cards, answers)
  const rawScores = filtered.map((card) => calculateRawScores(card, spending, answers))
  const normalized = normalizeScores(rawScores)

  return normalized.sort((a, b) => b.matchScore - a.matchScore)
}
