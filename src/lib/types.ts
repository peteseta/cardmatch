// src/lib/types.ts

// Spending categories
export type Category =
  | 'groceries'
  | 'dining'
  | 'gas'
  | 'travel'
  | 'transit'
  | 'streaming'
  | 'drugstore'
  | 'recurring'
  | 'other'

export const CATEGORIES: Category[] = [
  'groceries',
  'dining',
  'gas',
  'travel',
  'transit',
  'streaming',
  'drugstore',
  'recurring',
  'other',
]

// Credit card network
export type Network = 'visa' | 'mastercard' | 'amex'

// Reward type
export type RewardType = 'cashback' | 'points'

// Perks available on cards
export interface CardPerks {
  loungeAccess: boolean
  travelInsurance: boolean
  tripCancellation: boolean
  purchaseProtection: boolean
  extendedWarranty: boolean
  roadside: boolean
  noForeignFees: boolean
  priceProtection: boolean
  mobileInsurance: boolean
}

// Signup bonus details (displayed in UI, not included in MVP scoring)
export interface SignupBonus {
  value: number
  requirement: string
}

// Credit card data structure
export interface CreditCard {
  id: string
  name: string
  issuer: string
  network: Network
  annualFee: number
  rewardType: RewardType
  pointValue: number
  multipliers: Record<Category, number>
  perks: CardPerks
  signupBonus: SignupBonus
  notes: string
  applyUrl: string
  loyaltyProgram?: 'aeroplan' | 'pcOptimum' | 'scenePlus' | 'airMiles'
}

// Parsed transaction from PDF
export interface Transaction {
  date: string
  merchant: string
  amount: number
}

// Statement metadata for normalization
export interface StatementPeriod {
  startDate: Date
  endDate: Date
  daysInPeriod: number
}

// Spending summary by category
export type SpendingByCategory = Record<Category, number>

// Questionnaire answers
export interface QuestionnaireAnswers {
  goal: 'rewards' | 'interest' | 'build' | 'newcomer'
  feeTolerance: 'none' | 'worthIt' | 'premium'
  rewardType: 'cashback' | 'travel' | 'flexible'
  groceryStore: 'discount' | 'standard' | 'mixed'
  mustHavePerks: Array<'loungeAccess' | 'noForeignFees' | 'mobileInsurance' | 'travelInsurance' | 'roadside'>
  loyaltyPrograms: Array<'aeroplan' | 'pcOptimum' | 'scenePlus' | 'airMiles'>
}

// Card score breakdown for display
export interface CardScoreBreakdown {
  card: CreditCard
  rawRewards: number
  netValue: number
  // Component scores (0-100 scale before weighting)
  rewardsScore: number      // How good are the rewards relative to other cards
  preferenceScore: number   // How well perks match user preferences
  goalScore: number         // How well card fits user goal
  // Final normalized score
  matchScore: number        // 0-100 overall match percentage
  // Penalties/flags
  networkWarning: boolean   // True if Amex + discount grocery store
}

// App state passed between pages
export interface AppState {
  transactions: Transaction[]
  spending: SpendingByCategory
  answers: QuestionnaireAnswers
  results: CardScoreBreakdown[]
}
