# Questionnaire Specification

Ready-to-implement preference questions for CardMatch Canada. 7 questions, ~45 seconds to complete.

---

## Design Principles

1. **No sensitive data**: No income, credit score, or debt amounts
2. **Plain language**: Avoid "FX fees", "APR", "revolving balance" [^1]
3. **Value framing**: Frame fees as trade-offs, not costs [^2]
4. **Quick**: Each question <5 seconds to answer

---

## Question Flow

### Q1: Goal (Branching Logic Gate)

**Text**: "What's your main goal for a new card?"

| Option | Label | Algorithm Effect |
|--------|-------|------------------|
| A | **Earn Rewards** – Get cash back or travel points | → Standard rewards flow |
| B | **Save on Interest** – I carry a balance and want lower rates | → Low Interest flow (out of MVP scope) |
| C | **Build Credit** – I have little or no credit history | → Filter for high-approval cards |
| D | **New to Canada** – I arrived within the last 5 years | → Filter for Newcomer programs |

**Implementation**: Options B/C/D trigger a simplified flow or warning message for MVP. Focus on Option A.

**Research Context**: 57% of credit card customers are "financially unhealthy" [^3], and 36% carry a balance [^3]. Q1 self-selects these users into appropriate flows.

---

### Q2: Fee Tolerance (Value Framing)

**Text**: "How do you feel about annual fees?"

| Option | Label | Algorithm Effect |
|--------|-------|------------------|
| A | **No fee** – I strictly want a free card | Hard filter: `annualFee === 0` |
| B | **Worth it if valuable** – I'll pay if rewards exceed the cost | Score by net value: `rewards - fee` |
| C | **Premium perks** – I want VIP lounges and travel benefits | Boost premium cards, add perk weights |

**Weight Mapping**:
```typescript
feeFilter: {
  A: { maxFee: 0 },
  B: { maxFee: Infinity, scoreByNetValue: true },
  C: { maxFee: Infinity, boostPremium: true }
}
```

**Research Context**: Satisfaction among fee-paying cardholders ($100+) improved 17 points year-over-year, while no-fee card satisfaction declined [^4]. Fee tolerance is the strongest market segmentation variable.

---

### Q3: Reward Type (Lifestyle)

**Text**: "How would you prefer to be rewarded?"

| Option | Label | Algorithm Effect |
|--------|-------|------------------|
| A | **Cash Back** – Simple statement credits or deposits | Filter: `rewardType === 'cashback'` |
| B | **Travel Points** – Flights, hotels, vacation packages | Filter: `rewardType === 'points'` with travel focus |
| C | **Flexible** – Use for travel OR cash/merchandise | Include hybrids (Amex MR, Scene+) |

**Research Context**: 47% of frequent users cite cashback as their most common reward type [^5]. Forcing them to compare complex point systems creates friction.

---

### Q4: Merchant Constraints (The "Costco Check")

**Text**: "Where do you do most of your grocery shopping?"

| Option | Label | Algorithm Effect |
|--------|-------|------------------|
| A | **Discount/Warehouse** – Costco, Walmart, No Frills | If Costco: prioritize Mastercard, deprioritize Amex |
| B | **Standard Grocers** – Loblaws, Metro, Sobeys, Safeway | Boost high grocery multipliers |
| C | **Mixed / Other** | No filter adjustment |

**Critical Logic**:
```typescript
if (answer === 'A') {
  // Costco = Mastercard only
  // Walmart/No Frills often don't take Amex
  networkPreference: 'mastercard'
  amexPenalty: -100 // Or filter out
}
```

**Research Context**: Costco's exclusive Mastercard acceptance is a uniquely Canadian constraint. Recommending Amex Cobalt to a Costco shopper without warning is a functional failure. [^10]

---

### Q5: Monthly Spend (The Anchor)

**Text**: "Roughly how much do you put on your credit card each month?"

**Format**: Slider or segmented buttons

| Range | Label | Algorithm Effect |
|-------|-------|------------------|
| $0-$500 | Low | Bias toward no-fee cards |
| $500-$1,500 | Medium | Standard scoring |
| $1,500-$3,000 | High | Unlock premium tier consideration |
| $3,000+ | Very High | Premium cards likely worth fees |

**Note**: If user uploaded statements, pre-populate this from actual data. Allow adjustment for "what-if" scenarios.

---

### Q6: Perk Priorities (Value Add)

**Text**: "Besides rewards, which features are must-haves?" *(Select all that apply)*

| Option | Label | Weight (if card has it) |
|--------|-------|-------------------------|
| ☐ | **Airport Lounge Access** | +$150 |
| ☐ | **No Foreign Transaction Fees** (Save 2.5% abroad) | +$100 |
| ☐ | **Mobile Device Insurance** | +$60 |
| ☐ | **Travel Medical Insurance** | +$100 |
| ☐ | **Roadside Assistance** | +$60 |

**Implementation**:
```typescript
preferenceBonus = selectedPerks.reduce((sum, perk) => {
  return sum + (card.perks[perk] ? perkWeights[perk] : 0)
}, 0)
```

---

### Q7: Loyalty Programs (Tie-Breaker)

**Text**: "Do you already collect any of these loyalty points?"

| Option | Label | Algorithm Effect |
|--------|-------|------------------|
| ☐ | Aeroplan | Boost Aeroplan-earning cards |
| ☐ | PC Optimum | Boost PC Financial cards |
| ☐ | Scene+ | Boost Scotiabank cards |
| ☐ | Air Miles | (Limited card options) |
| ☐ | None | No adjustment |

---

## Scoring Algorithm

```typescript
function calculateScore(card, preferences, spending) {
  // 1. Raw rewards value from spending
  const rawRewards = categories.reduce((sum, cat) => {
    return sum + (spending[cat] * card.multipliers[cat] * card.pointValue)
  }, 0)

  // 2. Annual net value
  const netValue = rawRewards - card.annualFee

  // 3. Preference bonus from perks
  const preferenceBonus = selectedPerks.reduce((sum, perk) => {
    return sum + (card.perks[perk] ? perkWeights[perk] : 0)
  }, 0)

  // 4. Loyalty program bonus
  const loyaltyBonus = userPrograms.includes(card.loyaltyProgram) ? 50 : 0

  // 5. Network penalty (Costco check)
  const networkPenalty = (costcoShopper && card.issuer === 'American Express') ? -200 : 0

  return netValue + preferenceBonus + loyaltyBonus + networkPenalty
}
```

---

## Perk Weight Reference

| Perk | Weight | Rationale |
|------|--------|-----------|
| `loungeAccess` | $150 | 4-6 visits/year × $30-50 value each [^6] |
| `noForeignFees` | $100 | $4,000 foreign spend × 2.5% = $100 [^7] |
| `travelInsurance` | $100 | Replacement cost of separate policy; 73% of Canadians plan travel but only 51% buy insurance [^8] |
| `tripCancellation` | $75 | High value but rare usage |
| `mobileDeviceInsurance` | $60 | $1,000 coverage, key for younger users [^9] |
| `roadside` | $60 | CAA membership equivalent |
| `purchaseProtection` | $30 | Nice-to-have |
| `extendedWarranty` | $20 | Rarely claimed |

---

## Questions We Cut (And Why)

| Question | Reason Cut | Alternative |
|----------|------------|-------------|
| "What is your income?" | Privacy constraint; high drop-off | Infer from monthly spend (Q5) |
| "What is your credit score?" | Privacy constraint; users estimate poorly | Q1 asks "Build Credit" as proxy |
| "Do you pay in full?" | Social desirability bias (users lie) | Q1 "Save on Interest" self-selects revolvers |
| "Which airline do you fly?" | Too granular for MVP | Q7 covers loyalty programs broadly |
| "Interest rate importance?" | Only relevant for revolvers | Q1 branches these users out |

---

## UX Recommendations

1. **Order matters**: Start with easy/aspirational (Q1, Q3), then constraints (Q4, Q5), then trade-offs (Q2, Q6, Q7)
2. **Progress indicator**: Show "Question 3 of 7"
3. **Interstitial copy**: After Q3 selection, show "Scanning 150+ cards..." animation
4. **Skip option**: Allow "Skip" on Q6/Q7 if user wants faster results
5. **Explanation tooltips**: Small "Why do we ask?" links for curious users

---

## Data Model

```typescript
interface QuestionnaireAnswers {
  goal: 'rewards' | 'interest' | 'build' | 'newcomer'
  feeTolerance: 'none' | 'worthIt' | 'premium'
  rewardType: 'cashback' | 'travel' | 'flexible'
  groceryStore: 'discount' | 'standard' | 'mixed'
  monthlySpend: number // from slider
  mustHavePerks: Array<'loungeAccess' | 'noForeignFees' | 'mobileInsurance' | 'travelInsurance' | 'roadside'>
  loyaltyPrograms: Array<'aeroplan' | 'pcOptimum' | 'scenePlus' | 'airMiles'>
}
```

---

## Sources

[^1]: Affirm Holdings, "New survey finds Canadians believe credit card fine print is more confusing than taxes, medication labels, and furniture manuals" - https://investors.affirm.com/news-releases/news-release-details/new-survey-finds-canadians-believe-credit-card-fine-print-more

[^2]: NerdWallet Canada, "2024 Canadian Consumer Credit Card Report" - https://www.nerdwallet.com/ca/p/credit-cards/2024-canadian-consumer-credit-card-report

[^3]: J.D. Power, "2024 Canada Credit Card Satisfaction Study" - https://www.jdpower.com/sites/default/files/file/2024-09/2024099%20Canada%20Credit%20Card.pdf

[^4]: J.D. Power, "2025 Canada Credit Card Satisfaction Study" - https://www.jdpower.com/sites/default/files/file/2025-09/2025102%20Canada%20Credit%20Card%20Satisfaction%20Press%20Release.pdf

[^5]: Payments Canada, "Canadian Payment Methods and Trends Report 2025" - https://www.payments.ca/sites/default/files/PaymentsCanada_Canadian_Payment_Methods_and_Trends_2025_EN.pdf

[^6]: RBC, "How do airport lounge passes work with credit cards?" - https://www.rbcroyalbank.com/en-ca/my-money-matters/money-academy/credit-and-borrowing/understanding-credit-cards/airport-lounge-access-with-credit-cards/

[^7]: RateHub, "Canada's best no foreign transaction fee credit cards for 2026" - https://www.ratehub.ca/blog/credit-cards-with-no-foreign-exchange-fees/

[^8]: TD Insurance, "Close to Home, Far from Covered: Travel Insurance Misconceptions Persist Among Canadians" - https://stories.td.com/ca/en/news/2025-06-19-close-to-home-2c-far-from-covered-3a-travel-insurance-misconcept

[^9]: CreditCardGenius, "Which Credit Cards Offer Mobile Phone Insurance In Canada?" - https://creditcardgenius.ca/blog/credit-cards-with-cell-phone-insurance-canada

[^10]: Reddit r/aircanada, "Aeroplan Credit Card Worth It?" (discusses Costco/Mastercard constraint) - https://www.reddit.com/r/aircanada/comments/1iwnsq5/aeroplan_credit_card_worth_it/
