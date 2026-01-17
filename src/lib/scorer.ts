import { calculateRewards } from './rewards-calculator'
import { PERK_WEIGHTS } from './types'
import type {
  CreditCard,
  SpendingByCategory,
  QuestionnaireAnswers,
  CardScoreBreakdown,
} from './types'

export function scoreCard(
  card: CreditCard,
  spending: SpendingByCategory,
  answers: QuestionnaireAnswers
): CardScoreBreakdown {
  const rewardsResult = calculateRewards(card, spending)
  const rawRewards = rewardsResult.annualRewards
  const netValue = rewardsResult.netValue

  let preferenceBonus = 0
  for (const perk of answers.mustHavePerks) {
    if (card.perks[perk]) {
      preferenceBonus += PERK_WEIGHTS[perk] || 0
    }
  }

  const loyaltyBonus =
    card.loyaltyProgram && answers.loyaltyPrograms.includes(card.loyaltyProgram) ? 50 : 0

  const networkPenalty =
    answers.groceryStore === 'discount' && card.network === 'amex' ? -200 : 0

  let goalBonus = 0
  switch (answers.goal) {
    case 'rewards':
      break
    case 'interest':
      if (card.annualFee > 100) goalBonus = -100
      break
    case 'build':
      if (card.annualFee === 0) goalBonus = 50
      if (card.rewardType === 'cashback') goalBonus += 25
      break
    case 'newcomer':
      if (card.annualFee === 0) goalBonus = 75
      else if (card.annualFee < 100) goalBonus = 25
      break
  }

  const finalScore = netValue + preferenceBonus + loyaltyBonus + networkPenalty + goalBonus

  return {
    card,
    rawRewards,
    netValue,
    preferenceBonus,
    loyaltyBonus,
    networkPenalty,
    goalBonus,
    finalScore,
  }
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
  const scored = filtered.map((card) => scoreCard(card, spending, answers))

  return scored.sort((a, b) => b.finalScore - a.finalScore)
}
