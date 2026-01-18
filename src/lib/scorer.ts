import { calculateRewards } from './rewards-calculator'
import type {
  CreditCard,
  SpendingByCategory,
  QuestionnaireAnswers,
  CardScoreBreakdown,
} from './types'

// Weights for the final match score (must sum to 100)
const SCORE_WEIGHTS = {
  rewards: 50,     // How good are the rewards
  preferences: 30, // How well perks/loyalty match
  goal: 20,        // How well card fits stated goal
}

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
