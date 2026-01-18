# CardMatch Canada Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a web app that analyzes credit card statements and recommends optimal Canadian credit cards based on actual spending patterns.

**Architecture:** Next.js 16 App Router with client-side state management. PDF parsing and LLM categorization via API routes. Static JSON data for cards/merchants. Real-time scoring calculations in the browser.

**Tech Stack:** Next.js 16 (per package.json), React 19, TypeScript, Tailwind CSS 4, pdf-parse, OpenRouter (via @openrouter/ai-sdk-provider), Zod

---

## Parallel Workstreams

| Phase | Pete (Backend) | Henry (Frontend) | Sync Point |
|-------|----------------|------------------|------------|
| 0 | Data files + Types | Test setup + Layout | Types ready |
| 1 | PDF parser + Categorizer | Upload page + Questionnaire UI | N/A |
| 2 | Rewards calculator + Scorer | Results page + Sliders | Calculator API |
| 3 | API routes integration | Comparison mode + How It Works | Full integration |
| 4 | Joint testing and polish | Joint testing and polish | Demo ready |

---

## Phase 0: Foundation (Parallel)

### Task 0.1: Create Type Definitions (Pete)

**Files:**
- Create: `src/lib/types.ts`

**Step 1: Create the types file**

```typescript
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
  monthlySpend: number
  mustHavePerks: Array<'loungeAccess' | 'noForeignFees' | 'mobileInsurance' | 'travelInsurance' | 'roadside'>
  loyaltyPrograms: Array<'aeroplan' | 'pcOptimum' | 'scenePlus' | 'airMiles'>
}

// Perk weights for scoring
export const PERK_WEIGHTS: Record<string, number> = {
  loungeAccess: 150,
  noForeignFees: 100,
  travelInsurance: 100,
  tripCancellation: 75,
  mobileInsurance: 60,
  roadside: 60,
  purchaseProtection: 30,
  extendedWarranty: 20,
}

// Card score breakdown for display
export interface CardScoreBreakdown {
  card: CreditCard
  rawRewards: number
  netValue: number
  preferenceBonus: number
  loyaltyBonus: number
  networkPenalty: number
  goalBonus: number
  finalScore: number
}

// App state passed between pages
export interface AppState {
  transactions: Transaction[]
  spending: SpendingByCategory
  answers: QuestionnaireAnswers
  results: CardScoreBreakdown[]
}
```

**Step 2: Commit**

```bash
git add src/lib/types.ts
git commit -m "feat: add TypeScript type definitions for CardMatch"
```

---

### Task 0.2: Create Card Data JSON (Pete)

**Files:**
- Create: `src/data/cards.json`

**Step 1: Create the cards data file**

Copy the complete JSON array from `docs/research/final/card-data.md` (lines 44-605) into `src/data/cards.json`. Add the `network` and `loyaltyProgram` fields to each card:

```json
[
  {
    "id": "amex-cobalt",
    "name": "American Express Cobalt Card",
    "issuer": "American Express",
    "network": "amex",
    "annualFee": 155.88,
    "rewardType": "points",
    "pointValue": 0.02,
    "multipliers": {
      "groceries": 5,
      "dining": 5,
      "gas": 2,
      "travel": 2,
      "transit": 2,
      "streaming": 3,
      "drugstore": 1,
      "recurring": 1,
      "other": 1
    },
    "perks": {
      "loungeAccess": false,
      "travelInsurance": true,
      "tripCancellation": false,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": false,
      "priceProtection": false,
      "mobileInsurance": false
    },
    "signupBonus": {
      "value": 300,
      "requirement": "Earn 1,250 pts/month when you spend $750/month (15,000 total)"
    },
    "notes": "5x capped at $2,500/month. Monthly fee $12.99. Not accepted at Loblaws/Costco.",
    "applyUrl": "https://www.americanexpress.com/ca/en/credit-cards/cobalt-card/"
  }
]
```

Include all 16 cards. Add `network` field based on issuer:
- American Express cards: `"network": "amex"`
- TD, CIBC, Scotiabank cards: `"network": "visa"`
- BMO, PC Financial, Rogers, Tangerine cards: `"network": "mastercard"`
- RBC Avion: `"network": "visa"`

Add `loyaltyProgram` field where applicable:
- TD Aeroplan: `"loyaltyProgram": "aeroplan"`
- PC Financial: `"loyaltyProgram": "pcOptimum"`
- Scotiabank cards: `"loyaltyProgram": "scenePlus"`

**Step 2: Commit**

```bash
git add src/data/cards.json
git commit -m "feat: add 16 Canadian credit cards data"
```

---

### Task 0.3: Create Merchants Data JSON (Pete)

**Files:**
- Create: `src/data/merchants.json`

**Step 1: Create the merchants mapping file**

```json
{
  "LOBLAWS": "groceries",
  "REAL CANADIAN SUPERSTORE": "groceries",
  "NO FRILLS": "groceries",
  "NOFRILLS": "groceries",
  "WALMART": "groceries",
  "COSTCO": "groceries",
  "COSTCO WHOLESALE": "groceries",
  "SOBEYS": "groceries",
  "METRO": "groceries",
  "FOOD BASICS": "groceries",
  "FRESHCO": "groceries",
  "SAFEWAY": "groceries",
  "SAVE ON FOODS": "groceries",
  "IGA": "groceries",
  "FARM BOY": "groceries",
  "WHOLE FOODS": "groceries",
  "T&T SUPERMARKET": "groceries",
  "LONGOS": "groceries",
  "FORTINOS": "groceries",
  "ZEHRS": "groceries",
  "VALUMART": "groceries",
  "YOUR INDEPENDENT": "groceries",
  "PROVIGO": "groceries",
  "MAXI": "groceries",
  "SUPERSTORE": "groceries",

  "TIM HORTONS": "dining",
  "TIMS": "dining",
  "STARBUCKS": "dining",
  "MCDONALDS": "dining",
  "MCDONALD'S": "dining",
  "UBER EATS": "dining",
  "UBEREATS": "dining",
  "DOORDASH": "dining",
  "SKIP THE DISHES": "dining",
  "SKIPTHEDISHES": "dining",
  "A&W": "dining",
  "WENDYS": "dining",
  "WENDY'S": "dining",
  "SUBWAY": "dining",
  "PIZZA PIZZA": "dining",
  "DOMINOS": "dining",
  "PIZZA HUT": "dining",
  "HARVEYS": "dining",
  "SWISS CHALET": "dining",
  "BOSTON PIZZA": "dining",
  "THE KEG": "dining",
  "MOXIES": "dining",
  "MONTANAS": "dining",
  "EARLS": "dining",
  "CACTUS CLUB": "dining",
  "JOEY": "dining",
  "MILESTONES": "dining",
  "SECOND CUP": "dining",
  "COUNTRY STYLE": "dining",
  "POPEYES": "dining",
  "MARY BROWNS": "dining",
  "KFC": "dining",
  "CHIPOTLE": "dining",
  "PANERA": "dining",
  "FRESHII": "dining",

  "SHELL": "gas",
  "PETRO CANADA": "gas",
  "PETRO-CANADA": "gas",
  "ESSO": "gas",
  "MOBIL": "gas",
  "CANADIAN TIRE GAS": "gas",
  "ULTRAMAR": "gas",
  "PIONEER": "gas",
  "HUSKY": "gas",
  "CHEVRON": "gas",
  "CO-OP GAS": "gas",
  "SUPERSTORE GAS": "gas",
  "COSTCO GAS": "gas",

  "NETFLIX": "streaming",
  "SPOTIFY": "streaming",
  "DISNEY+": "streaming",
  "DISNEY PLUS": "streaming",
  "APPLE MUSIC": "streaming",
  "APPLE TV": "streaming",
  "AMAZON PRIME": "streaming",
  "CRAVE": "streaming",
  "PARAMOUNT+": "streaming",
  "YOUTUBE PREMIUM": "streaming",
  "YOUTUBE MUSIC": "streaming",
  "AUDIBLE": "streaming",
  "HBO MAX": "streaming",
  "DAZN": "streaming",
  "TSN DIRECT": "streaming",
  "SPORTSNET": "streaming",

  "UBER TRIP": "transit",
  "UBER": "transit",
  "PRESTO": "transit",
  "LYFT": "transit",
  "TTC": "transit",
  "TRANSLINK": "transit",
  "OC TRANSPO": "transit",
  "STM": "transit",
  "CALGARY TRANSIT": "transit",
  "EDMONTON TRANSIT": "transit",
  "COMPASS": "transit",
  "IMPARK": "transit",
  "INDIGO PARK": "transit",
  "GREEN P": "transit",

  "AIR CANADA": "travel",
  "WESTJET": "travel",
  "EXPEDIA": "travel",
  "AIRBNB": "travel",
  "BOOKING.COM": "travel",
  "HOTELS.COM": "travel",
  "MARRIOTT": "travel",
  "HILTON": "travel",
  "IHG": "travel",
  "BEST WESTERN": "travel",
  "HOLIDAY INN": "travel",
  "DELTA HOTELS": "travel",
  "FAIRMONT": "travel",
  "FOUR SEASONS": "travel",
  "VIA RAIL": "travel",
  "PORTER": "travel",
  "FLAIR": "travel",
  "SWOOP": "travel",
  "KAYAK": "travel",
  "TRIPADVISOR": "travel",
  "VRBO": "travel",
  "HOPPER": "travel",
  "FLIGHTHUB": "travel",

  "SHOPPERS DRUG MART": "drugstore",
  "SHOPPERS": "drugstore",
  "REXALL": "drugstore",
  "PHARMASAVE": "drugstore",
  "LONDON DRUGS": "drugstore",
  "JEAN COUTU": "drugstore",
  "PHARMAPRIX": "drugstore",

  "ROGERS": "recurring",
  "BELL": "recurring",
  "TELUS": "recurring",
  "FIDO": "recurring",
  "KOODO": "recurring",
  "VIRGIN MOBILE": "recurring",
  "FREEDOM MOBILE": "recurring",
  "SHAW": "recurring",
  "VIDEOTRON": "recurring",
  "HYDRO": "recurring",
  "HYDRO ONE": "recurring",
  "TORONTO HYDRO": "recurring",
  "BC HYDRO": "recurring",
  "HYDRO QUEBEC": "recurring",
  "ENBRIDGE": "recurring",
  "FORTIS": "recurring",
  "EPCOR": "recurring",
  "ALECTRA": "recurring",
  "INSURANCE": "recurring",
  "GYM": "recurring",
  "GOODLIFE": "recurring",
  "PLANET FITNESS": "recurring",
  "YMCA": "recurring"
}
```

**Step 2: Commit**

```bash
git add src/data/merchants.json
git commit -m "feat: add merchant to category mapping data"
```

---

### Task 0.4: Update Layout and Metadata (Henry)

**Files:**
- Modify: `src/app/layout.tsx`

**Step 1: Update the layout with CardMatch branding**

```typescript
// src/app/layout.tsx
// whatever fonts/styling/layout 
```

**Step 2: Commit**

```bash
git add src/app/layout.tsx
git commit -m "feat: update layout with CardMatch branding"
```

---

### Task 0.5: Install Dependencies (Pete)

**Files:**
- Modify: `package.json`

**Step 1: Install required packages**

```bash
npm install pdf-parse ai @openrouter/ai-sdk-provider zod @tailwindcss/typography
npm install -D @types/pdf-parse vitest
```

**Note:** We use:
- `ai` - Vercel AI SDK for structured LLM responses
- `@openrouter/ai-sdk-provider` - OpenRouter provider for AI SDK
- `zod` - Schema validation for constrained generation
- `@tailwindcss/typography` - For prose classes on the How It Works page (enabled via CSS import in Tailwind v4)
- `vitest` - Test runner for backend logic tests (no frontend component testing)

**Step 2: Add test script to package.json**

Edit `package.json` to add the test script:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "test": "vitest",
    "test:run": "vitest run"
  }
}
```

**Step 3: Verify TypeScript path alias exists**

Next.js 16 projects created with `create-next-app` should already have the `@/*` path alias configured in `tsconfig.json`. Verify it exists:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

If missing, add the `baseUrl` and `paths` to the `compilerOptions` section.

**Step 4: Create vitest config**

Create `vitest.config.ts` with alias matching the TS config:

```typescript
import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
```

**Step 5: Commit**

```bash
git add package.json package-lock.json vitest.config.ts
git commit -m "chore: add pdf-parse, OpenRouter, and vitest test setup"
```

---

## Phase 1: Core Logic (Parallel)

### Task 1.1: Create Merchant Categorizer (Pete)

**Files:**
- Create: `src/lib/categorizer.ts`
- Create: `src/lib/categorizer.test.ts`

**Step 1: Write the failing test**

```typescript
// src/lib/categorizer.test.ts
import { describe, it, expect } from 'vitest'
import { categorizeMerchant, categorizeTransactions } from './categorizer'
import type { Transaction, Category } from './types'

describe('categorizeMerchant', () => {
  it('categorizes known merchants by exact match', () => {
    expect(categorizeMerchant('LOBLAWS')).toBe('groceries')
    expect(categorizeMerchant('TIM HORTONS')).toBe('dining')
    expect(categorizeMerchant('SHELL')).toBe('gas')
  })

  it('categorizes merchants by substring match', () => {
    expect(categorizeMerchant('LOBLAWS #1234 TORONTO ON')).toBe('groceries')
    expect(categorizeMerchant('UBER* TRIP HELP.UBER.COM')).toBe('transit')
    expect(categorizeMerchant('NETFLIX.COM')).toBe('streaming')
  })

  it('normalizes merchant names (case insensitive)', () => {
    expect(categorizeMerchant('loblaws')).toBe('groceries')
    expect(categorizeMerchant('Tim Hortons')).toBe('dining')
  })

  it('returns null for unknown merchants', () => {
    expect(categorizeMerchant('RANDOM STORE XYZ')).toBeNull()
  })

  it('handles short merchant keys with word boundaries', () => {
    // IGA should match standalone or with location suffix
    expect(categorizeMerchant('IGA EXTRA MONTREAL')).toBe('groceries')
    expect(categorizeMerchant('IGA')).toBe('groceries')
    // IGA should NOT match when it's part of another word
    expect(categorizeMerchant('RIGA BAKERY')).toBeNull()
    expect(categorizeMerchant('SANTIAGO CAFE')).toBeNull()
  })
})

describe('categorizeTransactions', () => {
  it('categorizes all transactions and separates unknowns', () => {
    const transactions: Transaction[] = [
      { date: '2024-01-15', merchant: 'LOBLAWS #1234', amount: 87.43 },
      { date: '2024-01-16', merchant: 'UBER TRIP', amount: 23.50 },
      { date: '2024-01-17', merchant: 'RANDOM STORE', amount: 50.00 },
    ]

    const result = categorizeTransactions(transactions)

    expect(result.categorized.get('groceries')).toContainEqual(
      expect.objectContaining({ merchant: 'LOBLAWS #1234', amount: 87.43 })
    )
    expect(result.categorized.get('transit')).toContainEqual(
      expect.objectContaining({ merchant: 'UBER TRIP', amount: 23.50 })
    )
    expect(result.unknowns).toContainEqual(
      expect.objectContaining({ merchant: 'RANDOM STORE' })
    )
  })
})
```

**Step 2: Run test to verify it fails**

```bash
npm run test:run -- src/lib/categorizer.test.ts
```

Expected: FAIL with "Cannot find module './categorizer'"

**Step 3: Write minimal implementation**

```typescript
// src/lib/categorizer.ts
import merchantsData from '@/data/merchants.json'
import type { Transaction, Category } from './types'

const merchants: Record<string, Category> = merchantsData as Record<string, Category>

// Sort merchant keys by length (longest first) for more accurate matching
// This ensures "PETRO-CANADA" matches before "PETRO" or "CANADA"
const sortedMerchantKeys = Object.keys(merchants).sort((a, b) => b.length - a.length)

// Minimum key length for simple substring matching
// Shorter keys require word boundary matching to avoid false positives
const MIN_SUBSTRING_LENGTH = 5

export function categorizeMerchant(merchantName: string): Category | null {
  const normalized = merchantName.toUpperCase().trim()

  // Try exact match first
  if (merchants[normalized]) {
    return merchants[normalized]
  }

  // Try substring match (longest keys first)
  for (const key of sortedMerchantKeys) {
    if (key.length >= MIN_SUBSTRING_LENGTH) {
      // Long keys: simple substring match is safe
      if (normalized.includes(key)) {
        return merchants[key]
      }
    } else {
      // Short keys (e.g., "IGA", "KFC"): require word boundary
      // Match at start, end, or surrounded by non-alphanumeric characters
      const pattern = new RegExp(`(^|[^A-Z0-9])${key}([^A-Z0-9]|$)`)
      if (pattern.test(normalized)) {
        return merchants[key]
      }
    }
  }

  return null
}

interface CategorizedTransaction extends Transaction {
  category: Category
}

interface CategorizeResult {
  categorized: Map<Category, CategorizedTransaction[]>
  unknowns: Transaction[]
}

export function categorizeTransactions(transactions: Transaction[]): CategorizeResult {
  const categorized = new Map<Category, CategorizedTransaction[]>()
  const unknowns: Transaction[] = []

  for (const tx of transactions) {
    const category = categorizeMerchant(tx.merchant)

    if (category) {
      const existing = categorized.get(category) || []
      existing.push({ ...tx, category })
      categorized.set(category, existing)
    } else {
      unknowns.push(tx)
    }
  }

  return { categorized, unknowns }
}
```

**Step 4: Run test to verify it passes**

```bash
npm run test:run -- src/lib/categorizer.test.ts
```

Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/categorizer.ts src/lib/categorizer.test.ts
git commit -m "feat: add merchant categorization logic with tests"
```

---

### Task 1.2: Create Rewards Calculator (Pete)

**Files:**
- Create: `src/lib/rewards-calculator.ts`
- Create: `src/lib/rewards-calculator.test.ts`

**Step 1: Write the failing test**

```typescript
// src/lib/rewards-calculator.test.ts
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

    // groceries: 500 * 4 * 0.01 = 20
    // dining: 200 * 2 * 0.01 = 4
    // gas: 150 * 3 * 0.01 = 4.5
    // transit: 100 * 2 * 0.01 = 2
    // streaming: 30 * 1 * 0.01 = 0.3
    // drugstore: 50 * 1 * 0.01 = 0.5
    // recurring: 200 * 2 * 0.01 = 4
    // other: 100 * 1 * 0.01 = 1
    // Total: 36.3 per month * 12 = 435.6

    expect(result.annualRewards).toBeCloseTo(435.6, 1)
    expect(result.netValue).toBeCloseTo(435.6 - 120, 1) // minus annual fee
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
```

**Step 2: Run test to verify it fails**

```bash
npm run test:run -- src/lib/rewards-calculator.test.ts
```

Expected: FAIL

**Step 3: Write minimal implementation**

```typescript
// src/lib/rewards-calculator.ts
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
```

**Step 4: Run test to verify it passes**

```bash
npm run test:run -- src/lib/rewards-calculator.test.ts
```

Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/rewards-calculator.ts src/lib/rewards-calculator.test.ts
git commit -m "feat: add rewards calculator with tests"
```

---

### Task 1.3: Create Scorer (Pete)

**Files:**
- Create: `src/lib/scorer.ts`
- Create: `src/lib/scorer.test.ts`

**Step 1: Write the failing test**

```typescript
// src/lib/scorer.test.ts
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
    groceries: 4, dining: 2, gas: 3, travel: 1, transit: 2,
    streaming: 1, drugstore: 1, recurring: 2, other: 1,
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
  groceries: 500, dining: 200, gas: 150, travel: 0, transit: 100,
  streaming: 30, drugstore: 50, recurring: 200, other: 100,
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

    // loungeAccess = 150, noForeignFees = 100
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
```

**Step 2: Run test to verify it fails**

```bash
npm run test:run -- src/lib/scorer.test.ts
```

Expected: FAIL

**Step 3: Write minimal implementation**

```typescript
// src/lib/scorer.ts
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
  // 1. Calculate raw rewards
  const rewardsResult = calculateRewards(card, spending)
  const rawRewards = rewardsResult.annualRewards
  const netValue = rewardsResult.netValue

  // 2. Calculate preference bonus from perks
  let preferenceBonus = 0
  for (const perk of answers.mustHavePerks) {
    const perkKey = perk === 'mobileInsurance' ? 'mobileInsurance' : perk
    if (card.perks[perkKey as keyof typeof card.perks]) {
      preferenceBonus += PERK_WEIGHTS[perk] || 0
    }
  }

  // 3. Loyalty program bonus
  const loyaltyBonus =
    card.loyaltyProgram && answers.loyaltyPrograms.includes(card.loyaltyProgram)
      ? 50
      : 0

  // 4. Network penalty (Costco/discount grocer check)
  const networkPenalty =
    answers.groceryStore === 'discount' && card.network === 'amex' ? -200 : 0

  // 5. Goal-based bonus/penalty
  let goalBonus = 0
  switch (answers.goal) {
    case 'rewards':
      // No adjustment - rewards are already the main focus
      break
    case 'interest':
      // User carries a balance - penalize high-fee cards since they should
      // focus on low-rate cards (which aren't in our rewards-focused dataset)
      // This serves as a warning that they may need a different card type
      if (card.annualFee > 100) goalBonus = -100
      break
    case 'build':
      // Building credit - prefer no-fee cards, simple cashback
      if (card.annualFee === 0) goalBonus = 50
      if (card.rewardType === 'cashback') goalBonus += 25
      break
    case 'newcomer':
      // New to Canada - prefer no-fee or low-fee cards to start
      // Note: In real implementation, we'd track which banks have newcomer programs
      if (card.annualFee === 0) goalBonus = 75
      else if (card.annualFee < 100) goalBonus = 25
      break
  }

  // 6. Calculate final score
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

  // Filter by annual fee
  if (answers.feeTolerance === 'none') {
    filtered = filtered.filter((card) => card.annualFee === 0)
  }

  // Filter by reward type
  if (answers.rewardType === 'cashback') {
    filtered = filtered.filter((card) => card.rewardType === 'cashback')
  } else if (answers.rewardType === 'travel') {
    filtered = filtered.filter((card) => card.rewardType === 'points')
  }
  // 'flexible' includes all

  return filtered
}

export function scoreAllCards(
  cards: CreditCard[],
  spending: SpendingByCategory,
  answers: QuestionnaireAnswers
): CardScoreBreakdown[] {
  const filtered = filterCards(cards, answers)

  const scored = filtered.map((card) => scoreCard(card, spending, answers))

  // Sort by final score descending
  return scored.sort((a, b) => b.finalScore - a.finalScore)
}
```

**Step 4: Run test to verify it passes**

```bash
npm run test:run -- src/lib/scorer.test.ts
```

Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/scorer.ts src/lib/scorer.test.ts
git commit -m "feat: add card scoring algorithm with tests"
```

---

### Task 1.4: Create PDF Parser (Pete)

**Files:**
- Create: `src/lib/pdf-parser.ts`
- Create: `src/lib/pdf-parser.test.ts`

**Step 1: Write the failing test**

```typescript
// src/lib/pdf-parser.test.ts
import { describe, it, expect } from 'vitest'
import { parseRBCTransactions, extractStatementPeriod, getMonthlyMultiplier } from './pdf-parser'

describe('parseRBCTransactions', () => {
  it('parses RBC statement format transactions', () => {
    const text = `
      Statement Period: December 1, 2024 to December 31, 2024

      Dec 15  LOBLAWS #1234 TORONTO ON         $87.43
      Dec 16  UBER* TRIP HELP.UBER.COM         $23.50
      Dec 17  TIM HORTONS #5678                $5.75
    `

    const transactions = parseRBCTransactions(text)

    expect(transactions).toHaveLength(3)
    expect(transactions[0]).toEqual({
      date: 'Dec 15',
      merchant: 'LOBLAWS #1234 TORONTO ON',
      amount: 87.43,
    })
    expect(transactions[1]).toEqual({
      date: 'Dec 16',
      merchant: 'UBER* TRIP HELP.UBER.COM',
      amount: 23.50,
    })
  })

  it('ignores credit transactions (negative amounts)', () => {
    const text = `
      Dec 15  LOBLAWS #1234                    $87.43
      Dec 16  RETURN LOBLAWS                   -$50.00
      Dec 17  PAYMENT THANK YOU                -$500.00
    `

    const transactions = parseRBCTransactions(text)

    expect(transactions).toHaveLength(1)
    expect(transactions[0].amount).toBe(87.43)
  })

  it('handles various amount formats', () => {
    const text = `
      Dec 15  STORE A                          $1,234.56
      Dec 16  STORE B                          $0.99
      Dec 17  STORE C                          $100.00
    `

    const transactions = parseRBCTransactions(text)

    expect(transactions[0].amount).toBe(1234.56)
    expect(transactions[1].amount).toBe(0.99)
    expect(transactions[2].amount).toBe(100.00)
  })
})

describe('extractStatementPeriod', () => {
  it('extracts statement period from RBC format', () => {
    const text = 'Statement Period: December 1, 2024 to December 31, 2024'
    const period = extractStatementPeriod(text)

    expect(period).not.toBeNull()
    expect(period!.daysInPeriod).toBe(31)
  })

  it('returns null when no period found', () => {
    const text = 'Some random text without period'
    const period = extractStatementPeriod(text)

    expect(period).toBeNull()
  })
})

describe('getMonthlyMultiplier', () => {
  it('returns 1 when period is null', () => {
    expect(getMonthlyMultiplier(null)).toBe(1)
  })

  it('returns ~1 for 30-day period', () => {
    const period = { startDate: new Date(), endDate: new Date(), daysInPeriod: 30 }
    const multiplier = getMonthlyMultiplier(period)
    expect(multiplier).toBeCloseTo(1.01, 1) // 30.44/30
  })

  it('returns <1 for 31-day period', () => {
    const period = { startDate: new Date(), endDate: new Date(), daysInPeriod: 31 }
    const multiplier = getMonthlyMultiplier(period)
    expect(multiplier).toBeLessThan(1)
  })
})
```

**Step 2: Run test to verify it fails**

```bash
npm run test:run -- src/lib/pdf-parser.test.ts
```

Expected: FAIL

**Step 3: Write minimal implementation**

```typescript
// src/lib/pdf-parser.ts
import type { Transaction, StatementPeriod } from './types'

// Pattern for statement period line (e.g., "Statement Period: December 1, 2024 to December 31, 2024")
const STATEMENT_PERIOD_PATTERN =
  /Statement\s+Period[:\s]+(\w+\s+\d{1,2},?\s+\d{4})\s+to\s+(\w+\s+\d{1,2},?\s+\d{4})/i

export interface ParseResult {
  transactions: Transaction[]
  period: StatementPeriod | null
  monthlyMultiplier: number // Factor to normalize to monthly (e.g., 30/31 for a 31-day period)
}

// Parse a date string like "December 1, 2024" or "December 1 2024"
function parseStatementDate(dateStr: string): Date | null {
  const cleaned = dateStr.replace(',', '')
  const parsed = new Date(cleaned)
  return isNaN(parsed.getTime()) ? null : parsed
}

// Extract statement period from PDF text
export function extractStatementPeriod(text: string): StatementPeriod | null {
  const match = text.match(STATEMENT_PERIOD_PATTERN)
  if (!match) return null

  const startDate = parseStatementDate(match[1])
  const endDate = parseStatementDate(match[2])

  if (!startDate || !endDate) return null

  const daysInPeriod = Math.round(
    (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
  ) + 1 // Include both start and end dates

  return { startDate, endDate, daysInPeriod }
}

// Calculate monthly multiplier based on statement period
export function getMonthlyMultiplier(period: StatementPeriod | null): number {
  if (!period) return 1 // Assume monthly if period unknown
  const DAYS_IN_MONTH = 30.44 // Average days per month
  return DAYS_IN_MONTH / period.daysInPeriod
}

export function parseRBCTransactions(text: string): Transaction[] {
  const transactions: Transaction[] = []
  const lines = text.split('\n')

  for (const line of lines) {
    const trimmed = line.trim()

    // Skip credit transactions (returns, payments)
    if (trimmed.includes('-$')) {
      continue
    }

    // Match debit transaction pattern
    const match = trimmed.match(
      /^([A-Z][a-z]{2}\s+\d{1,2})\s+(.+?)\s+\$?([\d,]+\.\d{2})$/
    )

    if (match) {
      const [, date, merchant, amountStr] = match
      const amount = parseFloat(amountStr.replace(',', ''))

      transactions.push({
        date: date.trim(),
        merchant: merchant.trim(),
        amount,
      })
    }
  }

  return transactions
}

export async function parseRBCStatement(pdfBuffer: Buffer): Promise<ParseResult> {
  // Dynamic import for pdf-parse to avoid SSR issues
  const pdfParse = (await import('pdf-parse')).default
  const data = await pdfParse(pdfBuffer)

  const transactions = parseRBCTransactions(data.text)
  const period = extractStatementPeriod(data.text)
  const monthlyMultiplier = getMonthlyMultiplier(period)

  return { transactions, period, monthlyMultiplier }
}
```

**Step 4: Run test to verify it passes**

```bash
npm run test:run -- src/lib/pdf-parser.test.ts
```

Expected: PASS

**Step 5: Commit**

```bash
git add src/lib/pdf-parser.ts src/lib/pdf-parser.test.ts
git commit -m "feat: add PDF parser with tests"
```

---

### Task 1.5: Create Upload Page UI (Henry)

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/app/globals.css` (update)

**Step 1: Update globals.css for custom styles**

```css
/* src/app/globals.css */
@import "tailwindcss";
@plugin "@tailwindcss/typography";

:root {
  --color-primary: #2563eb;
  --color-primary-dark: #1d4ed8;
}

.upload-zone {
  @apply border-2 border-dashed border-slate-300 rounded-xl p-12 text-center transition-colors;
}

.upload-zone:hover,
.upload-zone.drag-over {
  @apply border-blue-600 bg-blue-50;
}

.card-preview {
  @apply bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 text-white shadow-xl;
  aspect-ratio: 1.586;
}
```

**Step 2: Create the upload page**

```typescript
// src/app/page.tsx
'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'

export default function UploadPage() {
  const router = useRouter()
  const [isDragging, setIsDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile?.type === 'application/pdf') {
      setFile(droppedFile)
      setError(null)
    } else {
      setError('Please upload a PDF file')
    }
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      setError(null)
    }
  }, [])

  const handleSubmit = async () => {
    if (!file) return

    setIsProcessing(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/parse-pdf', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to parse PDF')
      }

      const parseResult = await response.json()

      // If there are unknown merchants, use LLM to categorize them
      if (parseResult.unknowns && parseResult.unknowns.length > 0) {
        const unknownMerchants = parseResult.unknowns.map((tx: { merchant: string }) => tx.merchant)
        const categorizeResponse = await fetch('/api/categorize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ merchants: unknownMerchants }),
        })

        if (categorizeResponse.ok) {
          const { categorizations } = await categorizeResponse.json()
          // Add LLM-categorized spending to the totals
          for (const tx of parseResult.unknowns) {
            const category = categorizations[tx.merchant] || 'other'
            parseResult.spending[category] = (parseResult.spending[category] || 0) + tx.amount
          }
        }
      }

      // Store both transactions and spending in sessionStorage
      sessionStorage.setItem('transactions', JSON.stringify(parseResult.transactions))
      sessionStorage.setItem('spending', JSON.stringify(parseResult.spending))
      router.push('/questionnaire')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleSkip = () => {
    sessionStorage.setItem('transactions', JSON.stringify([]))
    router.push('/questionnaire')
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <div className="max-w-4xl mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">
            CardMatch Canada
          </h1>
          <p className="text-xl text-slate-600 max-w-2xl mx-auto">
            Upload your credit card statements, discover your optimal card.
          </p>
        </div>

        {/* Card Preview Animation */}
        <div className="flex justify-center gap-4 mb-12">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="card-preview w-48 flex items-center justify-center"
              style={{
                transform: `rotate(${(i - 2) * 8}deg)`,
                opacity: i === 2 ? 1 : 0.7,
              }}
            >
              <span className="text-4xl">?</span>
            </div>
          ))}
        </div>

        {/* Upload Zone */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <h2 className="text-xl font-semibold text-slate-800 mb-6">
            Upload your RBC credit card statement
          </h2>

          <div
            className={`upload-zone cursor-pointer ${isDragging ? 'drag-over' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => document.getElementById('file-input')?.click()}
          >
            <input
              id="file-input"
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={handleFileSelect}
            />

            {file ? (
              <div className="text-green-600">
                <svg
                  className="w-12 h-12 mx-auto mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="font-medium">{file.name}</p>
                <p className="text-sm text-slate-500 mt-1">Click to change file</p>
              </div>
            ) : (
              <div className="text-slate-500">
                <svg
                  className="w-12 h-12 mx-auto mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                  />
                </svg>
                <p className="font-medium">Drop your PDF here or click to browse</p>
                <p className="text-sm mt-1">RBC credit card statements supported</p>
              </div>
            )}
          </div>

          {error && (
            <p className="text-red-500 text-sm mt-4">{error}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-center gap-4">
          <button
            onClick={handleSkip}
            className="px-6 py-3 text-slate-600 hover:text-slate-800 font-medium"
          >
            Skip for now
          </button>
          <button
            onClick={handleSubmit}
            disabled={!file || isProcessing}
            className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isProcessing ? 'Processing...' : 'Analyze My Spending'}
          </button>
        </div>

        {/* Privacy Note */}
        <p className="text-center text-sm text-slate-400 mt-8">
          Your statement data is processed locally and stored only in your browser's session.
          Data is cleared when you close this tab. We do not retain your financial information.
        </p>
      </div>
    </div>
  )
}
```

**Step 3: Commit**

```bash
git add src/app/page.tsx src/app/globals.css
git commit -m "feat: create upload page with drag-drop PDF upload"
```

---

### Task 1.6: Create Questionnaire Page UI (Henry)

**Files:**
- Create: `src/app/questionnaire/page.tsx`

**Step 1: Create the questionnaire page**

```typescript
// src/app/questionnaire/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { QuestionnaireAnswers } from '@/lib/types'

interface Question {
  id: keyof QuestionnaireAnswers | 'perks' | 'loyalty'
  title: string
  subtitle?: string
  type: 'single' | 'multi' | 'slider'
  options?: Array<{
    value: string
    label: string
    description?: string
  }>
  min?: number
  max?: number
  step?: number
}

const questions: Question[] = [
  {
    id: 'goal',
    title: "What's your main goal for a new card?",
    type: 'single',
    options: [
      { value: 'rewards', label: 'Earn Rewards', description: 'Get cash back or travel points' },
      { value: 'interest', label: 'Save on Interest', description: 'I carry a balance and want lower rates' },
      { value: 'build', label: 'Build Credit', description: 'I have little or no credit history' },
      { value: 'newcomer', label: 'New to Canada', description: 'I arrived within the last 5 years' },
    ],
  },
  {
    id: 'feeTolerance',
    title: 'How do you feel about annual fees?',
    type: 'single',
    options: [
      { value: 'none', label: 'No fee', description: 'I strictly want a free card' },
      { value: 'worthIt', label: 'Worth it if valuable', description: "I'll pay if rewards exceed the cost" },
      { value: 'premium', label: 'Premium perks', description: 'I want VIP lounges and travel benefits' },
    ],
  },
  {
    id: 'rewardType',
    title: 'How would you prefer to be rewarded?',
    type: 'single',
    options: [
      { value: 'cashback', label: 'Cash Back', description: 'Simple statement credits or deposits' },
      { value: 'travel', label: 'Travel Points', description: 'Flights, hotels, vacation packages' },
      { value: 'flexible', label: 'Flexible', description: 'Use for travel OR cash/merchandise' },
    ],
  },
  {
    id: 'groceryStore',
    title: 'Where do you do most of your grocery shopping?',
    subtitle: 'This affects which card networks will work best for you',
    type: 'single',
    options: [
      { value: 'discount', label: 'Discount/Warehouse', description: 'Costco, Walmart, No Frills' },
      { value: 'standard', label: 'Standard Grocers', description: 'Loblaws, Metro, Sobeys, Safeway' },
      { value: 'mixed', label: 'Mixed / Other', description: 'I shop at various stores' },
    ],
  },
  {
    id: 'monthlySpend',
    title: 'Roughly how much do you put on your card each month?',
    type: 'slider',
    min: 0,
    max: 5000,
    step: 100,
  },
  {
    id: 'perks',
    title: 'Besides rewards, which features are must-haves?',
    subtitle: 'Select all that apply',
    type: 'multi',
    options: [
      { value: 'loungeAccess', label: 'Airport Lounge Access', description: 'Complimentary lounge visits' },
      { value: 'noForeignFees', label: 'No Foreign Transaction Fees', description: 'Save 2.5% on purchases abroad' },
      { value: 'travelInsurance', label: 'Travel Medical Insurance', description: 'Coverage for trips' },
      { value: 'mobileInsurance', label: 'Mobile Device Insurance', description: 'Protection for your phone' },
      { value: 'roadside', label: 'Roadside Assistance', description: 'Help when you need it' },
    ],
  },
  {
    id: 'loyalty',
    title: 'Do you already collect any of these loyalty points?',
    subtitle: 'Select all that apply',
    type: 'multi',
    options: [
      { value: 'aeroplan', label: 'Aeroplan', description: 'Air Canada rewards' },
      { value: 'pcOptimum', label: 'PC Optimum', description: 'Loblaw grocery rewards' },
      { value: 'scenePlus', label: 'Scene+', description: 'Scotiabank / Sobeys rewards' },
      { value: 'airMiles', label: 'Air Miles', description: 'Coalition program' },
    ],
  },
]

// Default answers to ensure all fields are always defined
const DEFAULT_ANSWERS: QuestionnaireAnswers = {
  goal: 'rewards',
  feeTolerance: 'worthIt',
  rewardType: 'flexible',
  groceryStore: 'mixed',
  monthlySpend: 1500,
  mustHavePerks: [],
  loyaltyPrograms: [],
}

export default function QuestionnairePage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState<QuestionnaireAnswers>(DEFAULT_ANSWERS)

  const currentQuestion = questions[currentStep]
  const progress = ((currentStep + 1) / questions.length) * 100

  const handleSingleSelect = (value: string) => {
    const key = currentQuestion.id as keyof QuestionnaireAnswers
    setAnswers((prev) => ({ ...prev, [key]: value }))

    // Auto-advance after selection
    setTimeout(() => {
      if (currentStep < questions.length - 1) {
        setCurrentStep(currentStep + 1)
      }
    }, 300)
  }

  const handleMultiSelect = (value: string) => {
    const key = currentQuestion.id === 'perks' ? 'mustHavePerks' : 'loyaltyPrograms'
    setAnswers((prev) => {
      const current = (prev[key] as string[]) || []
      const updated = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value]
      return { ...prev, [key]: updated }
    })
  }

  const handleSliderChange = (value: number) => {
    setAnswers((prev) => ({ ...prev, monthlySpend: value }))
  }

  const handleNext = () => {
    if (currentStep < questions.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      handleSubmit()
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleSubmit = async () => {
    // Store answers
    sessionStorage.setItem('answers', JSON.stringify(answers))

    // Navigate to results
    router.push('/results')
  }

  const isCurrentAnswered = () => {
    const q = currentQuestion
    if (q.type === 'single') {
      return !!answers[q.id as keyof QuestionnaireAnswers]
    }
    if (q.type === 'multi') {
      return true // Multi-select can be empty
    }
    if (q.type === 'slider') {
      return true
    }
    return false
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <div className="max-w-2xl mx-auto px-4 py-12">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-slate-500 mb-2">
            <span>Question {currentStep + 1} of {questions.length}</span>
            <span>{Math.round(progress)}% complete</span>
          </div>
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            {currentQuestion.title}
          </h2>
          {currentQuestion.subtitle && (
            <p className="text-slate-500 mb-6">{currentQuestion.subtitle}</p>
          )}

          {/* Single Select Options */}
          {currentQuestion.type === 'single' && (
            <div className="space-y-3">
              {currentQuestion.options?.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleSingleSelect(option.value)}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                    answers[currentQuestion.id as keyof QuestionnaireAnswers] === option.value
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="font-medium text-slate-900">{option.label}</div>
                  {option.description && (
                    <div className="text-sm text-slate-500 mt-1">{option.description}</div>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Multi Select Options */}
          {currentQuestion.type === 'multi' && (
            <div className="space-y-3">
              {currentQuestion.options?.map((option) => {
                const key = currentQuestion.id === 'perks' ? 'mustHavePerks' : 'loyaltyPrograms'
                const selected = ((answers[key] as string[]) || []).includes(option.value)

                return (
                  <button
                    key={option.value}
                    onClick={() => handleMultiSelect(option.value)}
                    className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                      selected
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                          selected ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                        }`}
                      >
                        {selected && (
                          <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{option.label}</div>
                        {option.description && (
                          <div className="text-sm text-slate-500">{option.description}</div>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {/* Slider */}
          {currentQuestion.type === 'slider' && (
            <div className="py-8">
              <div className="text-center mb-8">
                <span className="text-5xl font-bold text-blue-600">
                  ${answers.monthlySpend?.toLocaleString()}
                </span>
                <span className="text-slate-500 text-lg ml-2">/ month</span>
              </div>
              <input
                type="range"
                min={currentQuestion.min}
                max={currentQuestion.max}
                step={currentQuestion.step}
                value={answers.monthlySpend || 1500}
                onChange={(e) => handleSliderChange(parseInt(e.target.value))}
                className="w-full h-3 rounded-full appearance-none cursor-pointer bg-slate-200"
                style={{
                  background: `linear-gradient(to right, #2563eb ${
                    ((answers.monthlySpend || 1500) / (currentQuestion.max || 5000)) * 100
                  }%, #e2e8f0 0%)`,
                }}
              />
              <div className="flex justify-between text-sm text-slate-500 mt-2">
                <span>$0</span>
                <span>$5,000+</span>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex justify-between">
          <button
            onClick={handleBack}
            disabled={currentStep === 0}
            className="px-6 py-3 text-slate-600 hover:text-slate-800 font-medium disabled:opacity-50"
          >
            Back
          </button>
          <button
            onClick={handleNext}
            disabled={!isCurrentAnswered()}
            className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-full hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {currentStep === questions.length - 1 ? 'See My Results' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add src/app/questionnaire/page.tsx
git commit -m "feat: create questionnaire page with 7-question flow"
```

---

## Phase 2: API Routes and Results (Parallel)

### Task 2.1: Create PDF Parse API Route (Pete)

**Files:**
- Create: `src/app/api/parse-pdf/route.ts`

**Step 1: Create the API route**

```typescript
// src/app/api/parse-pdf/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { parseRBCStatement } from '@/lib/pdf-parser'
import { categorizeTransactions } from '@/lib/categorizer'
import { calculateSpendingByCategory } from '@/lib/rewards-calculator'

// Ensure Node.js runtime for pdf-parse and Buffer
export const runtime = 'nodejs'

// Limits to prevent DoS
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5MB max

export async function POST(request: NextRequest) {
  try {
    // Check content-length header early for fast rejection
    const contentLength = request.headers.get('content-length')
    if (contentLength && parseInt(contentLength) > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 5MB.' },
        { status: 413 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 5MB.' },
        { status: 413 }
      )
    }

    // Validate file type
    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Invalid file type. Only PDF files are accepted.' },
        { status: 400 }
      )
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Parse transactions from PDF (now returns period info too)
    const { transactions, period, monthlyMultiplier } = await parseRBCStatement(buffer)

    // Categorize transactions
    const { categorized, unknowns } = categorizeTransactions(transactions)

    // Calculate spending by category (raw from statement)
    const rawSpending = calculateSpendingByCategory(categorized)

    // Normalize spending to monthly average
    // This ensures fair comparison regardless of statement period length
    const spending: Record<string, number> = {}
    for (const [category, amount] of Object.entries(rawSpending)) {
      spending[category] = Math.round(amount * monthlyMultiplier * 100) / 100
    }

    return NextResponse.json({
      transactions,
      categorized: Object.fromEntries(categorized),
      unknowns,
      spending,
      // Include period info for UI display
      statementPeriod: period ? {
        startDate: period.startDate.toISOString(),
        endDate: period.endDate.toISOString(),
        daysInPeriod: period.daysInPeriod,
      } : null,
      isNormalized: monthlyMultiplier !== 1,
    })
  } catch (error) {
    console.error('PDF parsing error:', error)
    return NextResponse.json(
      { error: 'Failed to parse PDF' },
      { status: 500 }
    )
  }
}
```

**Step 2: Commit**

```bash
git add src/app/api/parse-pdf/route.ts
git commit -m "feat: add PDF parsing API route"
```

---

### Task 2.2: Create Categorize API Route with LLM Fallback (Pete)

**Files:**
- Create: `src/lib/schemas.ts`
- Create: `src/app/api/categorize/route.ts`

**Step 1: Create the Zod schemas for constrained generation**

```typescript
// src/lib/schemas.ts
import { z } from 'zod'

// Category enum schema
export const CategorySchema = z.enum([
  'groceries',
  'dining',
  'gas',
  'travel',
  'transit',
  'streaming',
  'drugstore',
  'recurring',
  'other',
])

// Schema for merchant categorization response
// This enforces the LLM returns valid categories
export const MerchantCategorizationSchema = z.object({
  categorizations: z.array(
    z.object({
      merchant: z.string().describe('The original merchant name'),
      category: CategorySchema.describe('The spending category'),
    })
  ),
})

export type MerchantCategorization = z.infer<typeof MerchantCategorizationSchema>
```

**Step 2: Create the API route with OpenRouter and Zod**

```typescript
// src/app/api/categorize/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { generateObject } from 'ai'
import { createOpenRouter } from '@openrouter/ai-sdk-provider'
import { MerchantCategorizationSchema, CategorySchema } from '@/lib/schemas'
import type { Category } from '@/lib/types'

// Ensure Node.js runtime for OpenRouter provider
export const runtime = 'nodejs'

// Limits to prevent LLM cost/latency abuse
const MAX_MERCHANTS = 50
const MAX_MERCHANT_LENGTH = 100

export async function POST(request: NextRequest) {
  try {
    // Check for API key early
    const apiKey = process.env.OPENROUTER_API_KEY
    if (!apiKey) {
      console.error('OPENROUTER_API_KEY is not configured')
      return NextResponse.json(
        { error: 'Categorization service not configured' },
        { status: 503 }
      )
    }

    const openrouter = createOpenRouter({ apiKey })
    const body = await request.json()
    const { merchants } = body as { merchants: string[] }

    if (!merchants || !Array.isArray(merchants) || merchants.length === 0) {
      return NextResponse.json(
        { error: 'No merchants provided' },
        { status: 400 }
      )
    }

    // Deduplicate, trim, and limit merchant names
    const uniqueMerchants = [...new Set(
      merchants
        .filter((m): m is string => typeof m === 'string')
        .map((m) => m.trim().substring(0, MAX_MERCHANT_LENGTH))
        .filter((m) => m.length > 0)
    )].slice(0, MAX_MERCHANTS)

    if (uniqueMerchants.length === 0) {
      return NextResponse.json(
        { error: 'No valid merchants provided' },
        { status: 400 }
      )
    }

    // Single batched LLM call for all unknown merchants
    const { object } = await generateObject({
      model: openrouter('google/gemini-2.0-flash-001'),
      schema: MerchantCategorizationSchema,
      prompt: `Categorize these Canadian merchants into spending categories.

Categories available:
- groceries: Supermarkets, grocery stores (Loblaws, Sobeys, Metro)
- dining: Restaurants, cafes, food delivery (Tim Hortons, Uber Eats)
- gas: Gas stations, EV charging (Shell, Petro-Canada)
- travel: Airlines, hotels, booking sites (Air Canada, Expedia)
- transit: Rideshare, public transit, parking (Uber, Presto)
- streaming: Digital subscriptions (Netflix, Spotify)
- drugstore: Pharmacies (Shoppers Drug Mart, Rexall)
- recurring: Bills, subscriptions, utilities (Rogers, Hydro)
- other: Everything else

Merchants to categorize:
${uniqueMerchants.map((m, i) => `${i + 1}. ${m}`).join('\n')}

Return the category for each merchant. If unsure, use "other".`,
    })

    // Convert array to Record for easier lookup
    const categorizations: Record<string, Category> = {}
    for (const item of object.categorizations) {
      categorizations[item.merchant] = item.category
    }

    return NextResponse.json({ categorizations })
  } catch (error) {
    console.error('Categorization error:', error)
    return NextResponse.json(
      { error: 'Failed to categorize merchants' },
      { status: 500 }
    )
  }
}
```

**Note:** This uses Vercel AI SDK's `generateObject` with Zod schema for constrained generation. The LLM is forced to return valid categories only. One batched call handles all unknown merchants from a single upload.

**Step 3: Commit**

```bash
git add src/lib/schemas.ts src/app/api/categorize/route.ts
git commit -m "feat: add LLM categorization with OpenRouter and Zod constrained generation"
```

---

### Task 2.3: Create API Route Tests (Pete)

**Files:**
- Create: `src/app/api/parse-pdf/route.test.ts`
- Create: `src/app/api/categorize/route.test.ts`

**Step 1: Create parse-pdf API tests**

```typescript
// src/app/api/parse-pdf/route.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock pdf-parse before importing route
vi.mock('pdf-parse', () => ({
  default: vi.fn().mockResolvedValue({
    text: `
      Statement Period: December 1, 2024 to December 31, 2024
      Dec 15  LOBLAWS #1234 TORONTO ON         $87.43
      Dec 16  TIM HORTONS #5678                $5.75
    `
  })
}))

// Import after mocks are set up
import { POST } from './route'

describe('POST /api/parse-pdf', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('rejects non-PDF files', async () => {
    const formData = new FormData()
    const file = new File(['test'], 'test.txt', { type: 'text/plain' })
    formData.append('file', file)

    const request = new Request('http://localhost/api/parse-pdf', {
      method: 'POST',
      body: formData,
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toContain('Invalid file type')
  })

  it('rejects files over 5MB', async () => {
    const formData = new FormData()
    // Create a file larger than 5MB
    const largeContent = new Uint8Array(6 * 1024 * 1024)
    const file = new File([largeContent], 'large.pdf', { type: 'application/pdf' })
    formData.append('file', file)

    const request = new Request('http://localhost/api/parse-pdf', {
      method: 'POST',
      body: formData,
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(413)
    expect(data.error).toContain('File too large')
  })

  it('rejects requests without file', async () => {
    const formData = new FormData()

    const request = new Request('http://localhost/api/parse-pdf', {
      method: 'POST',
      body: formData,
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toContain('No file provided')
  })

  it('parses valid PDF and returns categorized spending', async () => {
    const formData = new FormData()
    const file = new File(['%PDF-1.4'], 'statement.pdf', { type: 'application/pdf' })
    formData.append('file', file)

    const request = new Request('http://localhost/api/parse-pdf', {
      method: 'POST',
      body: formData,
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.transactions).toBeDefined()
    expect(data.spending).toBeDefined()
    expect(data.spending.groceries).toBeGreaterThan(0)
    expect(data.spending.dining).toBeGreaterThan(0)
  })
})
```

**Step 2: Create categorize API tests**

```typescript
// src/app/api/categorize/route.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock the AI SDK
vi.mock('ai', () => ({
  generateObject: vi.fn().mockResolvedValue({
    object: {
      categorizations: [
        { merchant: 'RANDOM STORE A', category: 'other' },
        { merchant: 'RANDOM STORE B', category: 'dining' },
      ]
    }
  })
}))

vi.mock('@openrouter/ai-sdk-provider', () => ({
  createOpenRouter: vi.fn().mockReturnValue(() => ({}))
}))

describe('POST /api/categorize', () => {
  const originalEnv = process.env

  beforeEach(() => {
    vi.clearAllMocks()
    process.env = { ...originalEnv, OPENROUTER_API_KEY: 'test-key' }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('returns 503 when API key is missing', async () => {
    delete process.env.OPENROUTER_API_KEY

    // Need to re-import to pick up env change
    vi.resetModules()
    const { POST } = await import('./route')

    const request = new Request('http://localhost/api/categorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchants: ['TEST STORE'] }),
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(503)
    expect(data.error).toContain('not configured')
  })

  it('rejects empty merchants array', async () => {
    const { POST } = await import('./route')

    const request = new Request('http://localhost/api/categorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchants: [] }),
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toContain('No merchants provided')
  })

  it('limits merchants to MAX_MERCHANTS (50)', async () => {
    const { generateObject } = await import('ai')
    const { POST } = await import('./route')

    // Create 60 merchants
    const merchants = Array.from({ length: 60 }, (_, i) => `STORE ${i}`)

    const request = new Request('http://localhost/api/categorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchants }),
    })

    await POST(request as any)

    // Check that only 50 were sent to LLM
    expect(generateObject).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: expect.not.stringContaining('51.')
      })
    )
  })

  it('deduplicates merchants', async () => {
    const { generateObject } = await import('ai')
    const { POST } = await import('./route')

    const request = new Request('http://localhost/api/categorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchants: ['STORE A', 'STORE A', 'STORE B'] }),
    })

    await POST(request as any)

    // Should only have 2 unique merchants in prompt
    expect(generateObject).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: expect.stringContaining('1. STORE A')
      })
    )
    expect(generateObject).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: expect.stringContaining('2. STORE B')
      })
    )
  })
})
```

**Step 3: Commit**

```bash
git add src/app/api/parse-pdf/route.test.ts src/app/api/categorize/route.test.ts
git commit -m "test: add API route validation tests"
```

---

### Task 2.4: Create Results Page UI (Henry)

**Files:**
- Create: `src/app/results/page.tsx`

**Step 1: Create the results page**

```typescript
// src/app/results/page.tsx
'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import cardsData from '@/data/cards.json'
import { scoreAllCards } from '@/lib/scorer'
import type {
  CreditCard,
  QuestionnaireAnswers,
  SpendingByCategory,
  CardScoreBreakdown,
  Category,
} from '@/lib/types'

const cards = cardsData as CreditCard[]

const CATEGORY_LABELS: Record<Category, string> = {
  groceries: 'Groceries',
  dining: 'Dining',
  gas: 'Gas',
  travel: 'Travel',
  transit: 'Transit',
  streaming: 'Streaming',
  drugstore: 'Drugstore',
  recurring: 'Bills & Subscriptions',
  other: 'Other',
}

const DEFAULT_SPENDING: SpendingByCategory = {
  groceries: 400,
  dining: 150,
  gas: 100,
  travel: 50,
  transit: 75,
  streaming: 30,
  drugstore: 40,
  recurring: 150,
  other: 200,
}

export default function ResultsPage() {
  const router = useRouter()
  const [answers, setAnswers] = useState<QuestionnaireAnswers | null>(null)
  const [spending, setSpending] = useState<SpendingByCategory>(DEFAULT_SPENDING)
  const [compareIds, setCompareIds] = useState<Set<string>>(new Set())
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    // Load answers from sessionStorage
    const storedAnswers = sessionStorage.getItem('answers')
    if (!storedAnswers) {
      router.push('/questionnaire')
      return
    }

    const parsedAnswers = JSON.parse(storedAnswers) as QuestionnaireAnswers
    setAnswers(parsedAnswers)

    // Load spending from sessionStorage if available
    const storedSpending = sessionStorage.getItem('spending')
    if (storedSpending) {
      setSpending(JSON.parse(storedSpending))
    } else if (parsedAnswers.monthlySpend) {
      // Distribute monthly spend proportionally
      const total = Object.values(DEFAULT_SPENDING).reduce((a, b) => a + b, 0)
      const ratio = parsedAnswers.monthlySpend / total
      const scaled = Object.fromEntries(
        Object.entries(DEFAULT_SPENDING).map(([k, v]) => [k, Math.round(v * ratio)])
      ) as SpendingByCategory
      setSpending(scaled)
    }
  }, [router])

  const results = useMemo(() => {
    if (!answers) return []
    return scoreAllCards(cards, spending, answers)
  }, [answers, spending])

  const handleSliderChange = (category: Category, value: number) => {
    setSpending((prev) => ({ ...prev, [category]: value }))
  }

  const toggleCompare = (cardId: string) => {
    setCompareIds((prev) => {
      const next = new Set(prev)
      if (next.has(cardId)) {
        next.delete(cardId)
      } else if (next.size < 3) {
        next.add(cardId)
      }
      return next
    })
  }

  const compareCards = results.filter((r) => compareIds.has(r.card.id))

  if (!answers) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            Your Top Card Matches
          </h1>
          <p className="text-slate-600">
            Based on your spending patterns and preferences
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Results */}
          <div className="lg:col-span-2 space-y-4">
            {results.map((result, index) => (
              <div
                key={result.card.id}
                className="bg-white rounded-xl shadow-md overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      {/* Rank Badge */}
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                          index === 0
                            ? 'bg-yellow-100 text-yellow-700'
                            : index === 1
                            ? 'bg-slate-100 text-slate-600'
                            : index === 2
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-slate-50 text-slate-500'
                        }`}
                      >
                        #{index + 1}
                      </div>

                      <div>
                        <h3 className="text-lg font-semibold text-slate-900">
                          {result.card.name}
                        </h3>
                        <p className="text-sm text-slate-500">{result.card.issuer}</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-2xl font-bold text-green-600">
                        ${result.finalScore.toFixed(0)}
                      </div>
                      <div className="text-sm text-slate-500">net value/year</div>
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="flex flex-wrap gap-4 mt-4 text-sm">
                    <span className="px-3 py-1 bg-slate-100 rounded-full">
                      ${result.card.annualFee}/year fee
                    </span>
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full">
                      ${result.rawRewards.toFixed(0)} rewards
                    </span>
                    {result.preferenceBonus > 0 && (
                      <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full">
                        +${result.preferenceBonus} perks
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-4 mt-4 pt-4 border-t border-slate-100">
                    <button
                      onClick={() => toggleCompare(result.card.id)}
                      className={`text-sm font-medium ${
                        compareIds.has(result.card.id)
                          ? 'text-blue-600'
                          : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {compareIds.has(result.card.id) ? '✓ Comparing' : 'Compare'}
                    </button>
                    <button
                      onClick={() =>
                        setExpandedId(expandedId === result.card.id ? null : result.card.id)
                      }
                      className="text-sm font-medium text-slate-500 hover:text-slate-700"
                    >
                      {expandedId === result.card.id ? 'Less details' : 'More details'}
                    </button>
                    <a
                      href={result.card.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-full hover:bg-blue-700"
                    >
                      Apply Now
                    </a>
                  </div>

                  {/* Expanded Details */}
                  {expandedId === result.card.id && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <h4 className="font-medium text-slate-700 mb-2">Rewards Breakdown</h4>
                          <p>Raw Rewards: ${result.rawRewards.toFixed(2)}</p>
                          <p>Annual Fee: -${result.card.annualFee.toFixed(2)}</p>
                          <p>Net Value: ${result.netValue.toFixed(2)}</p>
                          {result.preferenceBonus > 0 && (
                            <p>Perk Bonus: +${result.preferenceBonus}</p>
                          )}
                          {result.loyaltyBonus > 0 && (
                            <p>Loyalty Bonus: +${result.loyaltyBonus}</p>
                          )}
                          {result.networkPenalty < 0 && (
                            <p className="text-red-600">
                              Network Penalty: {result.networkPenalty}
                            </p>
                          )}
                        </div>
                        <div>
                          <h4 className="font-medium text-slate-700 mb-2">Perks</h4>
                          <ul className="space-y-1">
                            {Object.entries(result.card.perks)
                              .filter(([, has]) => has)
                              .map(([perk]) => (
                                <li key={perk} className="text-green-600">
                                  ✓ {perk.replace(/([A-Z])/g, ' $1').trim()}
                                </li>
                              ))}
                          </ul>
                        </div>
                      </div>
                      {result.card.notes && (
                        <p className="mt-4 text-sm text-slate-500 italic">
                          {result.card.notes}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Sidebar: Spending Sliders */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="font-semibold text-slate-900 mb-4">
                Adjust Your Spending
              </h3>
              <p className="text-sm text-slate-500 mb-6">
                Drag sliders to see how different spending affects recommendations
              </p>

              {(Object.entries(spending) as [Category, number][]).map(
                ([category, amount]) => (
                  <div key={category} className="mb-4">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-slate-600">
                        {CATEGORY_LABELS[category]}
                      </span>
                      <span className="font-medium">${amount}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1000}
                      step={25}
                      value={amount}
                      onChange={(e) =>
                        handleSliderChange(category, parseInt(e.target.value))
                      }
                      className="w-full h-2 rounded-full appearance-none cursor-pointer bg-slate-200"
                    />
                  </div>
                )
              )}

              <button
                onClick={() => setSpending(DEFAULT_SPENDING)}
                className="w-full mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Reset to defaults
              </button>
            </div>

            {/* Comparison Panel */}
            {compareIds.size >= 2 && (
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="font-semibold text-slate-900 mb-4">
                  Comparison ({compareIds.size} cards)
                </h3>
                <div className="space-y-3">
                  {compareCards.map((result) => (
                    <div
                      key={result.card.id}
                      className="flex justify-between items-center text-sm"
                    >
                      <span className="truncate">{result.card.name}</span>
                      <span className="font-bold text-green-600">
                        ${result.finalScore.toFixed(0)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex flex-col gap-2">
              <a
                href="/how-it-works"
                className="text-center py-3 text-slate-600 hover:text-slate-800 font-medium"
              >
                How we calculate this →
              </a>
              <button
                onClick={() => router.push('/questionnaire')}
                className="text-center py-3 text-slate-500 hover:text-slate-700 text-sm"
              >
                Retake questionnaire
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add src/app/results/page.tsx
git commit -m "feat: create results page with rankings and spending sliders"
```

---

## Phase 3: Polish and Final Pages

### Task 3.1: Create How It Works Page (Henry)

**Files:**
- Create: `src/app/how-it-works/page.tsx`

**Step 1: Create the how it works page**

```typescript
// src/app/how-it-works/page.tsx
import Link from 'next/link'

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <div className="max-w-3xl mx-auto px-4 py-16">
        <Link
          href="/results"
          className="inline-flex items-center text-slate-600 hover:text-slate-800 mb-8"
        >
          ← Back to results
        </Link>

        <h1 className="text-3xl font-bold text-slate-900 mb-8">
          How We Calculate Your Recommendations
        </h1>

        <div className="prose prose-slate max-w-none">
          <section className="bg-white rounded-xl shadow-md p-8 mb-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">
              1. Analyze Your Spending
            </h2>
            <p className="text-slate-600 mb-4">
              When you upload your credit card statement, we extract each
              transaction and categorize it into one of 9 spending categories:
            </p>
            <ul className="grid grid-cols-2 gap-2 text-sm text-slate-600">
              <li>Groceries</li>
              <li>Dining</li>
              <li>Gas</li>
              <li>Travel</li>
              <li>Transit</li>
              <li>Streaming</li>
              <li>Drugstore</li>
              <li>Recurring Bills</li>
              <li>Other</li>
            </ul>
          </section>

          <section className="bg-white rounded-xl shadow-md p-8 mb-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">
              2. Calculate Raw Rewards
            </h2>
            <p className="text-slate-600 mb-4">
              For each credit card, we multiply your monthly spending in each
              category by the card's reward rate and point value:
            </p>
            <div className="bg-slate-50 rounded-lg p-4 font-mono text-sm">
              <p>Annual Rewards = Σ (Monthly Spend × Multiplier × Point Value) × 12</p>
            </div>
            <p className="text-slate-600 mt-4">
              For example, if you spend $500/month on groceries and a card
              offers 4x points worth $0.01 each:
            </p>
            <div className="bg-slate-50 rounded-lg p-4 font-mono text-sm">
              <p>$500 × 4 × $0.01 × 12 = $240/year</p>
            </div>
          </section>

          <section className="bg-white rounded-xl shadow-md p-8 mb-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">
              3. Account for Annual Fees
            </h2>
            <p className="text-slate-600 mb-4">
              We subtract the annual fee to get the net value:
            </p>
            <div className="bg-slate-50 rounded-lg p-4 font-mono text-sm">
              <p>Net Value = Annual Rewards - Annual Fee</p>
            </div>
          </section>

          <section className="bg-white rounded-xl shadow-md p-8 mb-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">
              4. Add Preference Bonuses
            </h2>
            <p className="text-slate-600 mb-4">
              Based on your questionnaire answers, we add value for perks you
              care about:
            </p>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Perk</th>
                  <th className="text-right py-2">Value</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="py-2">Airport Lounge Access</td>
                  <td className="text-right">$150</td>
                </tr>
                <tr className="border-b">
                  <td className="py-2">No Foreign Transaction Fees</td>
                  <td className="text-right">$100</td>
                </tr>
                <tr className="border-b">
                  <td className="py-2">Travel Insurance</td>
                  <td className="text-right">$100</td>
                </tr>
                <tr className="border-b">
                  <td className="py-2">Trip Cancellation</td>
                  <td className="text-right">$75</td>
                </tr>
                <tr className="border-b">
                  <td className="py-2">Mobile Device Insurance</td>
                  <td className="text-right">$60</td>
                </tr>
                <tr>
                  <td className="py-2">Roadside Assistance</td>
                  <td className="text-right">$60</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="bg-white rounded-xl shadow-md p-8 mb-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">
              5. Apply Constraints
            </h2>
            <p className="text-slate-600 mb-4">
              We apply practical constraints based on your preferences:
            </p>
            <ul className="list-disc list-inside space-y-2 text-slate-600">
              <li>
                <strong>Costco Shoppers:</strong> Amex cards receive a -$200
                penalty since Costco only accepts Mastercard
              </li>
              <li>
                <strong>Loyalty Programs:</strong> Cards earning points you
                already collect get a +$50 bonus
              </li>
              <li>
                <strong>Fee Tolerance:</strong> If you want no-fee cards only,
                we filter out all fee cards
              </li>
            </ul>
          </section>

          <section className="bg-white rounded-xl shadow-md p-8 mb-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">
              Final Score Formula
            </h2>
            <div className="bg-blue-50 rounded-lg p-4 font-mono text-sm text-blue-900">
              <p>Final Score = Net Value + Perk Bonus + Loyalty Bonus + Network Penalty</p>
            </div>
            <p className="text-slate-600 mt-4">
              Cards are ranked by their final score, showing you which cards
              will deliver the most value based on <em>your actual spending</em>.
            </p>
          </section>

          <section className="bg-slate-800 text-white rounded-xl shadow-md p-8">
            <h2 className="text-xl font-semibold mb-4">Transparency Note</h2>
            <p className="text-slate-300">
              CardMatch is a free tool. We do not receive affiliate commissions.
              The "Apply Now" links go directly to card issuers' websites.
              Our recommendations are based purely on the scoring algorithm
              described above.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add src/app/how-it-works/page.tsx
git commit -m "feat: create how it works page explaining methodology"
```

---

### Task 3.2: Create Environment Variables Template (Pete)

**Files:**
- Create: `.env.example`
- Modify: `.gitignore`

**Step 1: Create environment template**

```bash
# .env.example
OPENROUTER_API_KEY=sk-or-v1-your-api-key-here
```

**Note:** Get your API key from https://openrouter.ai/keys

**Step 2: Add .env.local to gitignore (should already be there from create-next-app)**

Verify `.gitignore` contains:
```
.env*.local
```

**Step 3: Commit**

```bash
git add .env.example
git commit -m "chore: add environment variables template"
```

---

## Phase 4: Integration Testing

### Task 4.1: Run Full Test Suite (Both)

**Step 1: Run all tests**

```bash
npm run test:run
```

Expected: All tests pass

### Task 4.2: Run Build (Both)

**Step 1: Run production build**

```bash
npm run build
```

Expected: Build succeeds without errors

### Task 4.3: Manual Testing (Both)

**Step 1: Start dev server**

```bash
npm run dev
```

**Step 2: Test complete flow**

1. Visit http://localhost:3000
2. Upload a test RBC credit card statement PDF
3. Complete questionnaire
4. Verify results show ranked cards
5. Test spending sliders
6. Test comparison mode
7. Visit How It Works page

### Task 4.4: Final Commit (Both)

```bash
git add .
git commit -m "feat: complete CardMatch MVP implementation"
```

---

## Summary

**Pete (Backend) Tasks:**
- 0.1: Type definitions
- 0.2: Cards data JSON
- 0.3: Merchants data JSON
- 0.5: Dependencies, test setup, and path alias verification
- 1.1: Merchant categorizer
- 1.2: Rewards calculator
- 1.3: Scorer
- 1.4: PDF parser (with statement period detection)
- 2.1: PDF parse API route (with monthly normalization)
- 2.2: Zod schemas + LLM categorize API route (OpenRouter)
- 3.2: Environment variables

**Henry (Frontend) Tasks:**
- 0.4: Layout and metadata
- 1.5: Upload page UI
- 1.6: Questionnaire page UI
- 2.3: Results page UI
- 3.1: How It Works page

**Parallel Execution:**
- Phase 0: All tasks can run in parallel after 0.1 (types) is complete
- Phase 1: Backend (1.1-1.4) and Frontend (1.5-1.6) can run in parallel
- Phase 2: Backend (2.1-2.2) and Frontend (2.3) can run in parallel
- Phase 3-4: Joint testing and integration
