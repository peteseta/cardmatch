# CardMatch Canada - Design Document

> Upload your credit card statements, discover your optimal card.

## Overview

A web app that analyzes users' actual spending history from credit card statements and recommends the best Canadian credit cards based on their real spending patterns and stated preferences. Unlike existing comparison tools that only ask about income and basic preferences, CardMatch calculates exactly how much rewards value each card would have earned based on historical transactions.

**Hackathon scope:** 24 hours, demo-ready MVP.

---

## User Flow

1. **Landing/Upload (`/`)** - Visual landing with card graphics (question marks, etc.), prominent upload zone for RBC PDFs, paste-CSV fallback option
2. **Questionnaire (`/questionnaire`)** - 7 quick preference questions (~45 seconds): goal, fee tolerance, reward type, grocery store, monthly spend, must-have perks, loyalty programs
3. **Results (`/results`)** - Ranked card recommendations with:
   - Annual rewards estimate per card
   - Interactive spending sliders (pre-populated from statements, adjustable for "what-if" scenarios)
   - Side-by-side comparison mode for 2-3 selected cards
   - "Apply Now" buttons linking to card application pages
4. **How It Works (`/how-it-works`)** - Transparent explanation of scoring methodology

---

## Technical Architecture

### Stack
- Next.js 16 + TypeScript
- React 19
- Tailwind CSS 4
- pdf-parse for PDF text extraction
- OpenAI (gpt-5-nano) for merchant categorization fallback
- Deployed on Vercel

### Project Structure

```
/app
  /page.tsx                    → Upload screen + visual landing
  /questionnaire/page.tsx      → Preferences flow
  /results/page.tsx            → Ranked list, sliders, comparison
  /how-it-works/page.tsx       → Scoring methodology explanation

/lib
  /pdf-parser.ts               → RBC statement parsing
  /categorizer.ts              → Merchant → category mapping
  /rewards-calculator.ts       → Calculate rewards per card
  /scorer.ts                   → Combine rewards + preferences

/data
  /cards.json                  → 16 Canadian credit cards (from research)
  /merchants.json              → Pre-seeded common merchants (~100)
  /categories.ts               → Category definitions
```

### Data Flow

1. PDF uploaded → extract text via pdf-parse → regex parse transactions (date, merchant, amount)
2. Unique merchants → check merchants.json → gpt-5-nano fallback for unknowns → all categorized
3. Sum spending per category → apply each card's reward structure → raw rewards value
4. Apply questionnaire effects: perk weights + loyalty bonus + network penalty → final score per card
5. Render results with live slider reactivity (client-side recalculation)

---

## Data Models

### Credit Card (`cards.json`)

```json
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
    "priceProtection": false
  },
  "signupBonus": {
    "value": 300,
    "requirement": "Earn 1,250 pts/month when you spend $750/month (15,000 total)"
  },
  "notes": "5x capped at $2,500/month. Monthly fee $12.99. Not accepted at Loblaws/Costco.",
  "applyUrl": "https://www.americanexpress.com/ca/en/credit-cards/cobalt-card/"
}
```

**Network values:** `visa`, `mastercard`, `amex`

**Network Acceptance Notes:**
- **Costco**: Mastercard ONLY
- **Loblaws/No Frills**: Does NOT accept Amex
- **Walmart**: Accepts all, but may code as "General Merchandise" not "Grocery"

### Pre-seeded Merchants (`merchants.json`)

```json
{
  "LOBLAWS": "groceries",
  "REAL CANADIAN SUPERSTORE": "groceries",
  "NO FRILLS": "groceries",
  "WALMART": "groceries",
  "COSTCO": "groceries",
  "SOBEYS": "groceries",
  "METRO": "groceries",
  "TIM HORTONS": "dining",
  "STARBUCKS": "dining",
  "MCDONALDS": "dining",
  "UBER EATS": "dining",
  "DOORDASH": "dining",
  "SHELL": "gas",
  "PETRO CANADA": "gas",
  "ESSO": "gas",
  "NETFLIX": "streaming",
  "SPOTIFY": "streaming",
  "DISNEY+": "streaming",
  "UBER TRIP": "transit",
  "PRESTO": "transit",
  "LYFT": "transit",
  "AIR CANADA": "travel",
  "WESTJET": "travel",
  "EXPEDIA": "travel",
  "AIRBNB": "travel",
  "SHOPPERS DRUG MART": "drugstore",
  "REXALL": "drugstore",
  "ROGERS": "recurring",
  "BELL": "recurring",
  "TELUS": "recurring",
  "HYDRO": "recurring"
}
```

Full list to include ~100 common Canadian merchants.

### Categories

- `groceries` - Supermarkets, grocery stores
- `dining` - Restaurants, cafes, food delivery
- `gas` - Gas stations, EV charging
- `travel` - Airlines, hotels, booking sites
- `transit` - Rideshare, public transit, parking
- `streaming` - Digital subscriptions (Netflix, Spotify, etc.)
- `drugstore` - Pharmacies (Shoppers Drug Mart, Rexall)
- `recurring` - Bills, subscriptions, utilities
- `other` - Everything else

---

## PDF Parsing (RBC)

### Approach
1. Use `pdf-parse` to extract raw text from RBC statement PDF
2. Regex to find transaction patterns: date + merchant description + dollar amount
3. Handle credits vs debits - ignore credits (returns) for MVP
4. Extract statement period for display

### Transaction Pattern (RBC typical)
```
Jan 15  LOBLAWS #1234 TORONTO ON         $87.43
Jan 16  UBER* TRIP HELP.UBER.COM         $23.50
```

### Fallback: Manual Entry
- Textarea accepting CSV format: `merchant,amount` per line
- Or paste directly from bank's CSV export

---

## Merchant Categorization

### Logic
1. Normalize merchant string (uppercase, trim whitespace)
2. Check if any key in `merchants.json` is a substring of the merchant string
3. If match → use that category
4. If no match → add to "unknowns" list

### LLM Fallback
- After processing all transactions, batch-send unknown merchants to gpt-5-nano
- Prompt: "Categorize these Canadian merchants into: groceries, dining, gas, travel, transit, streaming, drugstore, recurring, other. Return JSON mapping merchant → category."
- Single API call for all unknowns in one analysis

---

## Questionnaire & Preference Weighting

**Full specification:** See `docs/research/final/questionnaire.md`

### Question Flow (7 questions, ~45 seconds)

| # | Question | Purpose |
|---|----------|---------|
| Q1 | What's your main goal for a new card? | Branch: Rewards / Interest / Build Credit / Newcomer |
| Q2 | How do you feel about annual fees? | Fee filtering (None / Worth it / Premium perks) |
| Q3 | How would you prefer to be rewarded? | Cashback vs Travel Points vs Flexible |
| Q4 | Where do you do most of your grocery shopping? | Network constraint (Costco = Mastercard only) |
| Q5 | Roughly how much do you put on your card each month? | Slider, pre-populated from statement if available |
| Q6 | Which features are must-haves? (multi-select) | Perk weighting |
| Q7 | Do you already collect any loyalty points? | Loyalty program tie-breaker |

### Data Model

```typescript
interface QuestionnaireAnswers {
  goal: 'rewards' | 'interest' | 'build' | 'newcomer'
  feeTolerance: 'none' | 'worthIt' | 'premium'
  rewardType: 'cashback' | 'travel' | 'flexible'
  groceryStore: 'discount' | 'standard' | 'mixed'
  monthlySpend: number
  mustHavePerks: Array<'loungeAccess' | 'noForeignFees' | 'mobileInsurance' | 'travelInsurance' | 'roadside'>
  loyaltyPrograms: Array<'aeroplan' | 'pcOptimum' | 'scenePlus' | 'airMiles'>
}

// Card score breakdown for display
interface CardScoreBreakdown {
  card: CreditCard
  rawRewards: number          // Annual rewards before fee
  netValue: number            // Annual rewards minus annual fee (pure CAD)
  // Component scores (0-100 scale)
  rewardsScore: number        // How good are the rewards relative to other cards
  preferenceScore: number     // How well perks match user preferences  
  goalScore: number           // How well card fits user goal
  // Final normalized score
  matchScore: number          // 0-100 overall match percentage
  // Flags
  networkWarning: boolean     // True if Amex + discount grocery store
}
```

---

## Scoring Algorithm

### Design Philosophy

The scoring system separates **dollar values** (what users actually earn) from **match scores** (how well a card fits their needs). This prevents misleading users by mixing real money with arbitrary preference bonuses.

- `netValue` = Pure CAD figure (annual rewards minus annual fee)
- `matchScore` = 0-100% composite score for ranking cards

### Base Calculation
```typescript
// For each card:
rawRewardsValue = categories.reduce((sum, cat) => {
  return sum + (spending[cat] * card.multipliers[cat] * card.pointValue)
}, 0)

netValue = rawRewardsValue - card.annualFee
```

### Normalized Match Score

The match score is a weighted combination of three components, each normalized to 0-100:

| Component | Weight | Description |
|-----------|--------|-------------|
| `rewardsScore` | 50% | Card's net value normalized against best/worst cards in the filtered set |
| `preferenceScore` | 30% | Perk match (80%) + loyalty program match (20%) |
| `goalScore` | 20% | How well card fits user's stated goal |

```typescript
// Rewards score: normalized against min/max net values
rewardsScore = ((netValue - minNetValue) / (maxNetValue - minNetValue)) * 100

// Preference score: % of requested perks matched
perkScore = (perksMatched / perksRequested) * 80
loyaltyScore = card.loyaltyProgram && userPrograms.includes(card.loyaltyProgram) ? 20 : 0
preferenceScore = perkScore + loyaltyScore

// Goal score: based on fit level
goalScore = { excellent: 100, good: 75, neutral: 50, poor: 25 }[goalFit]

// Final match score (0-100)
matchScore = (rewardsScore * 0.5) + (preferenceScore * 0.3) + (goalScore * 0.2)
```

### Goal Fit Determination

| Goal | Excellent | Good | Neutral | Poor |
|------|-----------|------|---------|------|
| `rewards` | - | - | All cards | - |
| `interest` | $0 fee | <$100 fee | $100-150 fee | >$150 fee |
| `build` | $0 fee + cashback | $0 fee | - | >$100 fee |
| `newcomer` | $0 fee | <$100 fee | $100-150 fee | >$150 fee |

### Network Warning (Costco/Amex Constraint)
```typescript
// Flag Amex cards when user shops at discount grocers
networkWarning = (groceryStore === 'discount' && card.network === 'amex')

// Reduces preference score by 30 points when flagged
if (networkWarning) preferenceScore = Math.max(0, preferenceScore - 30)
```

### Annual Fee Filtering
- If user selected "No annual fee" → hard filter to `annualFee === 0`
- If user selected "Worth it if valuable" → score by net value (no filter)
- If user selected "Premium perks" → boost premium cards, no filter

### Display Breakdown

Show users two distinct values:
- **Net Value**: "$1,183/year" (actual CAD earnings after fee)
- **Match Score**: "92% match" (how well card fits their preferences)

Detailed breakdown available on expand:
- Rewards Score: 85/100
- Preference Score: 100/100  
- Goal Score: 75/100

### Spending Caps (MVP Simplification)

Many cards have earning caps that affect high spenders:

| Card | Cap Type | Cap Amount | Categories Affected |
|------|----------|------------|---------------------|
| Amex Cobalt | Monthly | $2,500 | 5x groceries/dining |
| BMO CashBack WE | Monthly | $500/$300 | Groceries/transit,gas |
| Scotia Momentum | Annual | $25,000 | Per category |
| CIBC Dividend Infinite | Annual | $20,000 | Combined 4%/2% categories |

**MVP approach:** Ignore caps in initial calculation. Add warning note on cards where user's spending exceeds the cap threshold. Full cap modeling is a future enhancement.

---

## Results UI

### Ranked List
- Cards sorted by `matchScore` descending (0-100%)
- Each card shows:
  - Name, issuer, network badge
  - **Match Score**: "92% match" (prominent, for ranking)
  - **Net Value**: "$1,183/year" (actual CAD earnings)
  - Annual fee
  - Key perk icons
  - Network warning badge if Amex + discount grocer
- Expandable row showing:
  - Category-by-category rewards breakdown
  - Score component breakdown (Rewards: 85, Prefs: 100, Goal: 75)
- "Apply Now" button (links to card application page)

### Category Spending Sliders
- One slider per spending category
- Pre-populated with actual monthly values from statement analysis
- User can drag to adjust → rankings recalculate in real-time
- "Reset to actual" button to restore original values
- Enables "what-if" exploration: "If I spent more on travel next year..."

### Comparison Mode
- Checkbox on each card to select for comparison
- Select 2-3 cards → side-by-side table view
- Rows: categories + perks
- Columns: selected cards
- Highlights winner per row
- Total row with net annual value

---

## Pages

| Route | Description |
|-------|-------------|
| `/` | Upload screen with visual design (card graphics), drag-drop PDF zone, paste fallback |
| `/questionnaire` | 7-question flow: goal, fees, rewards, grocery store, spend, perks, loyalty |
| `/results` | Ranked list, category sliders, comparison mode |
| `/how-it-works` | Explains scoring methodology, builds trust |

---

## Dependencies

```json
{
  "next": "^16",
  "react": "^19",
  "typescript": "^5",
  "tailwindcss": "^4",
  "pdf-parse": "^1.1",
  "openai": "^5"
}
```

## Environment Variables

```
OPENAI_API_KEY=sk-...
```

---

## Scope

### In Scope (MVP)
- RBC PDF parsing (happy path)
- Manual paste fallback
- 16 Canadian credit cards (see `docs/research/final/card-data.md`)
- Pre-seeded merchants (~100) + gpt-5-nano fallback
- 7-question preference questionnaire with algorithm effects
- Network constraint handling (Costco/Mastercard, Loblaws/no-Amex)
- Loyalty program bonus scoring
- Ranked results with interactive spending sliders
- Side-by-side comparison mode
- How it works page
- "Apply Now" links (real URLs)

### Out of Scope (Future)
- Multiple bank statement formats (Big 5 banks)
- Spending cap modeling (show warning for MVP, calculate accurately later)
- User accounts / saved analyses
- Persistent merchant cache across users
- Real affiliate partnerships
- Mobile optimization (desktop-first for demo)
- Interest rate optimization for balance carriers (Q1 branches these users out)
- Business credit cards
- Tangerine category selection UI (user picks 2-3 categories)

---

## Research (Completed)

All research items are complete. See `docs/research/final/`:

1. **Market research** - `market-research.md` - Market size, competitor analysis, positioning
2. **Questionnaire spec** - `questionnaire.md` - 7 questions with algorithm effects
3. **Card data** - `card-data.md` - 16 cards with complete schema, ready for `cards.json`
