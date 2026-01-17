# Research Prompt: Canadian Credit Card Data Extraction

## Context

We're building **CardMatch Canada** and need detailed reward structure data for 10-15 popular Canadian credit cards. A user posted "The big guide to Canadian credit cards" on r/personalfinancecanada which has curated card information - this is our starting point.

---

## Task

Extract and compile credit card data in a structured format for these cards (adjust list based on what's most popular/relevant):

### Target Cards (suggested, adjust as needed)

**Premium Travel:**
1. American Express Cobalt Card
2. American Express Gold Rewards
3. TD Aeroplan Visa Infinite
4. CIBC Aventura Visa Infinite
5. Scotiabank Passport Visa Infinite

**Cashback:**
6. Tangerine Money-Back Credit Card
7. Scotiabank Momentum Visa Infinite
8. SimplyCash Preferred Card from Amex
9. CIBC Dividend Visa Infinite
10. BMO CashBack World Elite Mastercard

**No Annual Fee:**
11. PC Financial Mastercard
12. Rogers World Elite Mastercard
13. Tangerine Money-Back (no fee version)
14. CIBC Dividend Visa (no fee version)

**Other Notable:**
15. TD Cash Back Visa Infinite
16. RBC Avion Visa Infinite

---

## Data Needed Per Card

For each card, extract:

```json
{
  "id": "slug-format-name",
  "name": "Official Card Name",
  "issuer": "Bank/Issuer Name",
  "annualFee": 120,
  "rewardType": "points" | "cashback",
  "pointValue": 0.01,  // Dollar value per point (for points cards)
  "multipliers": {
    "groceries": 5,
    "dining": 5,
    "gas": 1,
    "travel": 2,
    "transit": 2,
    "streaming": 3,
    "drugstore": 1,
    "recurring": 1,
    "other": 1
  },
  "perks": {
    "loungeAccess": true/false,
    "travelInsurance": true/false,
    "tripCancellation": true/false,
    "purchaseProtection": true/false,
    "extendedWarranty": true/false,
    "roadside": true/false,
    "noForeignFees": true/false,
    "priceProtection": true/false
  },
  "signupBonus": {
    "value": 300,  // Approximate dollar value
    "requirement": "Spend $X in Y months"
  },
  "notes": "Any special conditions, spending caps, etc.",
  "applyUrl": "https://..."
}
```

---

## Sources to Check

1. **Reddit:** "The big guide to Canadian credit cards" on r/personalfinancecanada

2. **Globe and Mail Credit Card Guides (from the Reddit thread):**
   - https://www.theglobeandmail.com/business/article-cash-back-credit-cards-guide-canada/
   - https://www.theglobeandmail.com/business/article-balance-transfer-credit-cards-guide-canada/
   - https://www.theglobeandmail.com/business/article-travel-credit-cards-guide-canada/
   - https://www.theglobeandmail.com/business/article-credit-cards-guide-canada-methodology/

3. **Official card issuer websites** - for current/accurate terms

4. **Comparison sites:** RateHub.ca, CreditCardGenius.ca, GreedyRates

5. **Prince of Travel** - good for travel card valuations

---

## Important Notes

- **Point valuations:** For points cards, include your estimate of point value (e.g., Amex MR = ~$0.02, Aeroplan = ~$0.015). Note that valuations are subjective.
- **Category definitions:** Use these category names consistently:
  - `groceries` - Supermarkets (Loblaws, Sobeys, etc.)
  - `dining` - Restaurants, cafes, food delivery
  - `gas` - Gas stations
  - `travel` - Airlines, hotels, booking sites
  - `transit` - Uber, public transit, parking
  - `streaming` - Netflix, Spotify, subscriptions
  - `drugstore` - Shoppers Drug Mart, pharmacies
  - `recurring` - Bills, subscriptions
  - `other` - Everything else (base rate)
- **Spending caps:** Note any earning caps (e.g., "5x on first $30k/year, then 1x")
- **Current as of:** Note the date of data collection

---

## Desired Output

1. **JSON file** with all cards in the schema above
2. **Notes document** with:
   - Any cards you recommend adding/removing from the list
   - Caveats about point valuations
   - Any category mapping challenges (e.g., some cards have unique categories)
   - Data freshness concerns

This will become our `cards.json` data file for the app.
