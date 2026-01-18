/**
 * @fileoverview Core type definitions for the CardMatch application.
 * 
 * This module defines all shared types used across the application including
 * credit card data structures, spending categories, questionnaire types, and
 * scoring result interfaces.
 * 
 * @module lib/types
 */

/**
 * Spending categories used for transaction categorization and reward calculations.
 * 
 * @description
 * - `groceries` - Supermarkets and grocery stores (Loblaws, Sobeys, Metro)
 * - `dining` - Restaurants, cafes, food delivery (Tim Hortons, Uber Eats)
 * - `gas` - Gas stations and EV charging (Shell, Petro-Canada)
 * - `travel` - Airlines, hotels, booking sites (Air Canada, Expedia)
 * - `transit` - Rideshare, public transit, parking (Uber, Presto)
 * - `streaming` - Digital subscriptions (Netflix, Spotify)
 * - `drugstore` - Pharmacies (Shoppers Drug Mart, Rexall)
 * - `recurring` - Bills, subscriptions, utilities (Rogers, Hydro)
 * - `other` - Everything else
 */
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

/**
 * Array of all valid spending categories.
 * Useful for iteration and validation.
 */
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

/**
 * Credit card network types.
 * 
 * @description
 * - `visa` - Visa network
 * - `mastercard` - Mastercard network
 * - `amex` - American Express (note: not accepted at some discount retailers)
 */
export type Network = 'visa' | 'mastercard' | 'amex'

/**
 * How a credit card delivers rewards to the cardholder.
 * 
 * @description
 * - `cashback` - Direct cash rebate (e.g., 2% back)
 * - `points` - Points redeemable for travel, merchandise, or statement credits
 */
export type RewardType = 'cashback' | 'points'

/**
 * Available perks/benefits on credit cards.
 * Each property indicates whether the card offers that specific benefit.
 */
export interface CardPerks {
  /** Access to airport lounges (e.g., Priority Pass, Plaza Premium) */
  loungeAccess: boolean
  /** Travel medical and trip interruption insurance */
  travelInsurance: boolean
  /** Trip cancellation/interruption coverage */
  tripCancellation: boolean
  /** Protection against damage or theft of purchased items */
  purchaseProtection: boolean
  /** Extended manufacturer warranty on purchases */
  extendedWarranty: boolean
  /** Emergency roadside assistance */
  roadside: boolean
  /** No foreign transaction fees (typically 2.5% otherwise) */
  noForeignFees: boolean
  /** Price drop protection/refund */
  priceProtection: boolean
  /** Cell phone damage/theft insurance */
  mobileInsurance: boolean
}

/**
 * Signup bonus details for a credit card.
 * Displayed in UI but not included in MVP scoring calculations.
 */
export interface SignupBonus {
  /** Dollar value of the signup bonus */
  value: number
  /** Requirements to earn the bonus (e.g., "Spend $1,000 in 3 months") */
  requirement: string
}

/**
 * Complete credit card data structure.
 * Represents all information about a single credit card product.
 * 
 * @example
 * ```typescript
 * const card: CreditCard = {
 *   id: "rbc-avion-visa-infinite",
 *   name: "RBC Avion Visa Infinite",
 *   issuer: "RBC",
 *   network: "visa",
 *   annualFee: 120,
 *   rewardType: "points",
 *   pointValue: 0.01,
 *   multipliers: { groceries: 1, dining: 2, travel: 1.5, ... },
 *   perks: { loungeAccess: true, ... },
 *   signupBonus: { value: 250, requirement: "Spend $1,000 in 3 months" },
 *   notes: "Best for frequent travelers",
 *   applyUrl: "https://...",
 *   loyaltyProgram: "aeroplan"
 * }
 * ```
 */
export interface CreditCard {
  /** Unique identifier (kebab-case, e.g., "rbc-avion-visa-infinite") */
  id: string
  /** Display name of the card */
  name: string
  /** Issuing bank (e.g., "RBC", "TD", "CIBC") */
  issuer: string
  /** Card network */
  network: Network
  /** Annual fee in CAD (0 for no-fee cards) */
  annualFee: number
  /** How rewards are delivered */
  rewardType: RewardType
  /** Dollar value per point (e.g., 0.01 = 1 cent per point) */
  pointValue: number
  /** Reward multipliers by spending category (1 = base rate) */
  multipliers: Record<Category, number>
  /** Card benefits and perks */
  perks: CardPerks
  /** Signup bonus details */
  signupBonus: SignupBonus
  /** Additional notes about the card */
  notes: string
  /** URL to card application page */
  applyUrl: string
  /** Associated loyalty program, if any */
  loyaltyProgram?: 'aeroplan' | 'pcOptimum' | 'scenePlus' | 'airMiles'
}

/**
 * A single transaction parsed from a credit card statement.
 */
export interface Transaction {
  /** Transaction date (format: "NOV 05", "DEC 4", etc.) */
  date: string
  /** Merchant name as it appears on statement */
  merchant: string
  /** Transaction amount in CAD */
  amount: number
}

/**
 * Statement period metadata used for spending normalization.
 * Allows converting partial-month statements to monthly estimates.
 */
export interface StatementPeriod {
  /** First day of the statement period */
  startDate: Date
  /** Last day of the statement period */
  endDate: Date
  /** Number of days in the statement period */
  daysInPeriod: number
}

/**
 * Monthly spending totals by category.
 * All values are in CAD and represent a single month's spending.
 */
export type SpendingByCategory = Record<Category, number>

/**
 * User responses to the card recommendation questionnaire.
 * Used to filter and score cards based on user preferences.
 * 
 * @example
 * ```typescript
 * const answers: QuestionnaireAnswers = {
 *   goal: "rewards",
 *   feeTolerance: "worthIt",
 *   rewardType: "flexible",
 *   groceryStore: "mixed",
 *   mustHavePerks: ["noForeignFees", "loungeAccess"],
 *   loyaltyPrograms: ["aeroplan"]
 * }
 * ```
 */
export interface QuestionnaireAnswers {
  /** 
   * Primary goal for the credit card.
   * - `rewards` - Maximize rewards/cashback
   * - `interest` - Low interest rate (debt management)
   * - `build` - Build credit history
   * - `newcomer` - New to Canada, limited credit history
   */
  goal: 'rewards' | 'interest' | 'build' | 'newcomer' | 'NOSELECTION'
  /**
   * Tolerance for annual fees.
   * - `none` - Only no-fee cards
   * - `worthIt` - Will pay fee if value exceeds cost
   * - `premium` - Open to premium cards ($150+)
   */
  feeTolerance: 'none' | 'worthIt' | 'premium' | 'NOSELECTION'
  /**
   * Preferred reward type.
   * - `cashback` - Cash back only
   * - `travel` - Travel points only
   * - `flexible` - Either type
   */
  rewardType: 'cashback' | 'travel' | 'flexible' | 'NOSELECTION'
  /**
   * Primary grocery shopping location.
   * - `discount` - Costco, No Frills, etc. (Amex often not accepted)
   * - `standard` - Loblaws, Sobeys, Metro
   * - `mixed` - Both discount and standard stores
   */
  groceryStore: 'discount' | 'standard' | 'mixed' | 'NOSELECTION'
  /** Card perks that are must-haves for the user */
  mustHavePerks: Array<'loungeAccess' | 'noForeignFees' | 'mobileInsurance' | 'travelInsurance' | 'roadside'>
  /** Loyalty programs the user wants to earn points in */
  loyaltyPrograms: Array<'aeroplan' | 'pcOptimum' | 'scenePlus' | 'airMiles'>
}

/**
 * Detailed scoring breakdown for a single credit card.
 * Returned by the scorer and used to display recommendation results.
 * 
 * @description
 * The matchScore is calculated as a weighted combination:
 * - 50% rewardsScore (how good are the rewards)
 * - 30% preferenceScore (how well perks match)
 * - 20% goalScore (how well card fits stated goal)
 */
export interface CardScoreBreakdown {
  /** The credit card being scored */
  card: CreditCard
  /** Gross annual rewards in CAD (before fees) */
  rawRewards: number
  /** Net annual value in CAD (rewards minus annual fee) */
  netValue: number
  /** Rewards score (0-100) - relative position among all cards */
  rewardsScore: number
  /** Preference score (0-100) - perk and loyalty program match */
  preferenceScore: number
  /** Goal score (0-100) - how well card fits user's stated goal */
  goalScore: number
  /** Final match score (0-100) - weighted combination of all scores */
  matchScore: number
  /** True if card is Amex and user shops at discount grocers */
  networkWarning: boolean
}

/**
 * Complete application state passed between pages.
 * Used to maintain state across the multi-step flow.
 */
export interface AppState {
  /** Parsed transactions from uploaded statement(s) */
  transactions: Transaction[]
  /** Calculated monthly spending by category */
  spending: SpendingByCategory
  /** User's questionnaire responses */
  answers: QuestionnaireAnswers
  /** Scored and ranked card recommendations */
  results: CardScoreBreakdown[]
}
