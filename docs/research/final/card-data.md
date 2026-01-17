# Card Data Reference

Ready-to-use data for CardMatch Canada. This document provides the `cards.json` schema and 16 Canadian credit cards with accurate reward structures.

---

## Point Valuation Constants

Use these `pointValue` constants for reward calculations:

| Currency | Value (CAD) | Notes |
|----------|-------------|-------|
| Amex Membership Rewards | $0.020 | Transferable to Aeroplan/Avios. High flexibility. [^1] |
| Aeroplan | $0.015 | Dynamic pricing on AC, fixed charts on partners. [^2] |
| Scene+ | $0.010 | Cash-equivalent. Redeemable at Sobeys/groceries. [^3] |
| CIBC Aventura | $0.012 | Conservative estimate. Chart maximization is difficult. [^4] |
| BMO Rewards | $0.0067 | 150 pts = $1. Lowest value major currency. [^5] |
| PC Optimum | $0.001 | 10,000 pts = $10. Grocery-only redemption. |
| Cashback | $0.01 | Direct dollar value. |

---

## Category Definitions

Map merchant names to these categories:

| Category | Description | Example Merchants |
|----------|-------------|-------------------|
| `groceries` | Supermarkets, grocery stores | Loblaws, Sobeys, Metro, No Frills, Real Canadian Superstore |
| `dining` | Restaurants, cafes, food delivery | Tim Hortons, McDonald's, Uber Eats, DoorDash |
| `gas` | Gas stations, EV charging | Shell, Petro-Canada, Esso, Canadian Tire Gas |
| `travel` | Airlines, hotels, booking sites | Air Canada, WestJet, Expedia, Airbnb |
| `transit` | Rideshare, public transit, parking | Uber, Lyft, Presto, transit authorities |
| `streaming` | Digital subscriptions | Netflix, Spotify, Disney+, YouTube Premium |
| `drugstore` | Pharmacies | Shoppers Drug Mart, Rexall, pharmacies |
| `recurring` | Bills, subscriptions, utilities | Hydro, phone, internet, insurance |
| `other` | Everything else | Base rate for uncategorized spend |

---

## cards.json

```json
[
  {
    "id": "amex-cobalt",
    "name": "American Express Cobalt Card",
    "issuer": "American Express",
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
    "notes": "5x capped at $2,500/month. Monthly fee $12.99. Lacks Trip Cancellation. Not accepted at Loblaws/Costco.",
    "applyUrl": "https://www.americanexpress.com/ca/en/credit-cards/cobalt-card/"
  },
  {
    "id": "amex-gold-rewards",
    "name": "American Express Gold Rewards Card",
    "issuer": "American Express",
    "annualFee": 250,
    "rewardType": "points",
    "pointValue": 0.02,
    "multipliers": {
      "groceries": 2,
      "dining": 2,
      "gas": 2,
      "travel": 2,
      "transit": 1,
      "streaming": 1,
      "drugstore": 2,
      "recurring": 1,
      "other": 1
    },
    "perks": {
      "loungeAccess": true,
      "travelInsurance": true,
      "tripCancellation": true,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 1200,
      "requirement": "60,000 pts after $3,000 spend in 3 months"
    },
    "notes": "Charge card. $100 annual travel credit. 4 Plaza Premium lounge passes/year.",
    "applyUrl": "https://www.americanexpress.com/en-ca/credit-cards/gold-rewards-card/"
  },
  {
    "id": "td-aeroplan-visa-infinite",
    "name": "TD Aeroplan Visa Infinite Card",
    "issuer": "TD Bank",
    "annualFee": 139,
    "rewardType": "points",
    "pointValue": 0.015,
    "multipliers": {
      "groceries": 1.5,
      "dining": 1,
      "gas": 1.5,
      "travel": 1.5,
      "transit": 1,
      "streaming": 1,
      "drugstore": 1,
      "recurring": 1,
      "other": 1
    },
    "perks": {
      "loungeAccess": false,
      "travelInsurance": true,
      "tripCancellation": true,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 600,
      "requirement": "Up to 50,000 pts. $1,000 spend in 3 months + renewal bonus."
    },
    "notes": "Free first checked bag for cardholder + 8 companions on AC. Nexus fee rebate.",
    "applyUrl": "https://www.td.com/ca/en/personal-banking/products/credit-cards/aeroplan/aeroplan-visa-infinite-card"
  },
  {
    "id": "cibc-aventura-visa-infinite",
    "name": "CIBC Aventura Visa Infinite Card",
    "issuer": "CIBC",
    "annualFee": 139,
    "rewardType": "points",
    "pointValue": 0.012,
    "multipliers": {
      "groceries": 1.5,
      "dining": 1,
      "gas": 1.5,
      "travel": 2,
      "transit": 1,
      "streaming": 1,
      "drugstore": 1.5,
      "recurring": 1,
      "other": 1
    },
    "perks": {
      "loungeAccess": true,
      "travelInsurance": true,
      "tripCancellation": true,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 450,
      "requirement": "Up to 45,000 pts with spend requirements"
    },
    "notes": "4 complimentary lounge visits/year. Nexus fee rebate. Mobile Device Insurance.",
    "applyUrl": "https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/aventura-visa-infinite-card.html"
  },
  {
    "id": "scotiabank-passport-visa-infinite",
    "name": "Scotiabank Passport Visa Infinite",
    "issuer": "Scotiabank",
    "annualFee": 150,
    "rewardType": "points",
    "pointValue": 0.01,
    "multipliers": {
      "groceries": 3,
      "dining": 2,
      "gas": 1,
      "travel": 1,
      "transit": 2,
      "streaming": 1,
      "drugstore": 1,
      "recurring": 1,
      "other": 1
    },
    "perks": {
      "loungeAccess": true,
      "travelInsurance": true,
      "tripCancellation": true,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": true,
      "priceProtection": true
    },
    "signupBonus": {
      "value": 350,
      "requirement": "Up to 35,000 Scene+ pts. $1,000 spend in 3 months."
    },
    "notes": "NO Foreign Transaction Fees (saves 2.5%). 6 lounge visits/year. Scene+ redeemable at Sobeys.",
    "applyUrl": "https://www.scotiabank.com/ca/en/personal/credit-cards/visa/passport-infinite-card.html"
  },
  {
    "id": "tangerine-money-back",
    "name": "Tangerine Money-Back Credit Card",
    "issuer": "Tangerine",
    "annualFee": 0,
    "rewardType": "cashback",
    "pointValue": 0.01,
    "multipliers": {
      "groceries": 2,
      "dining": 2,
      "gas": 2,
      "travel": 0.5,
      "transit": 2,
      "streaming": 0.5,
      "drugstore": 2,
      "recurring": 2,
      "other": 0.5
    },
    "perks": {
      "loungeAccess": false,
      "travelInsurance": false,
      "tripCancellation": false,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 100,
      "requirement": "10% cashback on first $1,000 spend"
    },
    "notes": "User selects 2-3 categories for 2% (3 with Tangerine savings). 0.5% on everything else. No earning cap.",
    "applyUrl": "https://www.tangerine.ca/en/personal/spend/credit-cards/money-back-credit-card"
  },
  {
    "id": "scotia-momentum-visa-infinite",
    "name": "Scotiabank Momentum Visa Infinite",
    "issuer": "Scotiabank",
    "annualFee": 120,
    "rewardType": "cashback",
    "pointValue": 0.01,
    "multipliers": {
      "groceries": 4,
      "dining": 1,
      "gas": 2,
      "travel": 1,
      "transit": 2,
      "streaming": 4,
      "drugstore": 1,
      "recurring": 4,
      "other": 1
    },
    "perks": {
      "loungeAccess": false,
      "travelInsurance": true,
      "tripCancellation": true,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 200,
      "requirement": "10% on first $2,000 + First Year Free"
    },
    "notes": "4% on Groceries/Recurring Bills. $25,000 annual cap per category. Mobile Device Insurance.",
    "applyUrl": "https://www.scotiabank.com/ca/en/personal/credit-cards/visa/momentum-infinite-card.html"
  },
  {
    "id": "amex-simplycash-preferred",
    "name": "SimplyCash Preferred Card from Amex",
    "issuer": "American Express",
    "annualFee": 119.88,
    "rewardType": "cashback",
    "pointValue": 0.01,
    "multipliers": {
      "groceries": 4,
      "dining": 2,
      "gas": 4,
      "travel": 2,
      "transit": 2,
      "streaming": 2,
      "drugstore": 2,
      "recurring": 2,
      "other": 2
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
      "value": 400,
      "requirement": "10% on first $4,000 in 4 months"
    },
    "notes": "2% BASE rate on everything. 4% Gas/Groceries capped at $30,000/year then 2%. Monthly fee $9.99.",
    "applyUrl": "https://www.americanexpress.com/en-ca/credit-cards/simply-cash-preferred/"
  },
  {
    "id": "cibc-dividend-visa-infinite",
    "name": "CIBC Dividend Visa Infinite",
    "issuer": "CIBC",
    "annualFee": 120,
    "rewardType": "cashback",
    "pointValue": 0.01,
    "multipliers": {
      "groceries": 4,
      "dining": 2,
      "gas": 4,
      "travel": 1,
      "transit": 2,
      "streaming": 1,
      "drugstore": 1,
      "recurring": 2,
      "other": 1
    },
    "perks": {
      "loungeAccess": false,
      "travelInsurance": true,
      "tripCancellation": true,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 200,
      "requirement": "10% on first $2,000"
    },
    "notes": "4% Gas/Groceries, 2% Dining/Transit/Recurring. $20,000 combined annual cap. Journie gas discount.",
    "applyUrl": "https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/dividend-visa-infinite-card.html"
  },
  {
    "id": "bmo-cashback-world-elite",
    "name": "BMO CashBack World Elite Mastercard",
    "issuer": "BMO",
    "annualFee": 120,
    "rewardType": "cashback",
    "pointValue": 0.01,
    "multipliers": {
      "groceries": 5,
      "dining": 1,
      "gas": 3,
      "travel": 1,
      "transit": 4,
      "streaming": 1,
      "drugstore": 1,
      "recurring": 2,
      "other": 1
    },
    "perks": {
      "loungeAccess": true,
      "travelInsurance": true,
      "tripCancellation": true,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": true,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 260,
      "requirement": "10% cashback + FYF"
    },
    "notes": "5% groceries but ONLY $500/month cap. 4% transit $300/mo. 3% gas $300/mo. Includes Roadside Assistance.",
    "applyUrl": "https://www.bmo.com/en-ca/main/personal/credit-cards/bmo-cashback-world-elite-mastercard/"
  },
  {
    "id": "pc-financial-world-elite",
    "name": "PC Financial World Elite Mastercard",
    "issuer": "PC Financial",
    "annualFee": 0,
    "rewardType": "points",
    "pointValue": 0.001,
    "multipliers": {
      "groceries": 30,
      "dining": 10,
      "gas": 30,
      "travel": 10,
      "transit": 10,
      "streaming": 10,
      "drugstore": 45,
      "recurring": 10,
      "other": 10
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
      "value": 20,
      "requirement": "20,000 pts on first purchase"
    },
    "notes": "PC Optimum points. 3% at Loblaw banners, 4.5% at Shoppers. 3pts/L at Esso. Travel Medical included. Req: $80k income.",
    "applyUrl": "https://www.pcfinancial.ca/en/credit-cards/world-elite/"
  },
  {
    "id": "rogers-world-elite",
    "name": "Rogers World Elite Mastercard",
    "issuer": "Rogers Bank",
    "annualFee": 0,
    "rewardType": "cashback",
    "pointValue": 0.01,
    "multipliers": {
      "groceries": 1.5,
      "dining": 1.5,
      "gas": 1.5,
      "travel": 3,
      "transit": 1.5,
      "streaming": 1.5,
      "drugstore": 1.5,
      "recurring": 1.5,
      "other": 1.5
    },
    "perks": {
      "loungeAccess": true,
      "travelInsurance": true,
      "tripCancellation": true,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 25,
      "requirement": "$25 on first purchase"
    },
    "notes": "3% on USD (nets 0.5% after 2.5% FX). Rogers customers: 2% + 1.5x bill redemption = 3% effective. 5 Roam Like Home days.",
    "applyUrl": "https://www.rogersbank.com/en/rogers_red_worldelite_mastercard_details/"
  },
  {
    "id": "cibc-dividend-visa-no-fee",
    "name": "CIBC Dividend Visa Card",
    "issuer": "CIBC",
    "annualFee": 0,
    "rewardType": "cashback",
    "pointValue": 0.01,
    "multipliers": {
      "groceries": 2,
      "dining": 1,
      "gas": 1,
      "travel": 0.5,
      "transit": 1,
      "streaming": 0.5,
      "drugstore": 0.5,
      "recurring": 1,
      "other": 0.5
    },
    "perks": {
      "loungeAccess": false,
      "travelInsurance": false,
      "tripCancellation": false,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 0,
      "requirement": "None"
    },
    "notes": "Entry-level. 2% groceries is strong for no-fee. Journie gas discount available.",
    "applyUrl": "https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/dividend-visa-card.html"
  },
  {
    "id": "td-cash-back-visa-infinite",
    "name": "TD Cash Back Visa Infinite",
    "issuer": "TD Bank",
    "annualFee": 139,
    "rewardType": "cashback",
    "pointValue": 0.01,
    "multipliers": {
      "groceries": 3,
      "dining": 1,
      "gas": 3,
      "travel": 1,
      "transit": 3,
      "streaming": 1,
      "drugstore": 1,
      "recurring": 3,
      "other": 1
    },
    "perks": {
      "loungeAccess": false,
      "travelInsurance": true,
      "tripCancellation": false,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": true,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 350,
      "requirement": "10% on first $3,500 + FYF"
    },
    "notes": "3% Gas/Grocery/Recurring/Transit. $15,000 cap per category. TD Auto Club Deluxe (member-based roadside).",
    "applyUrl": "https://www.td.com/ca/en/personal-banking/products/credit-cards/cash-back/cash-back-visa-infinite-card"
  },
  {
    "id": "rbc-avion-visa-infinite",
    "name": "RBC Avion Visa Infinite",
    "issuer": "RBC",
    "annualFee": 120,
    "rewardType": "points",
    "pointValue": 0.02,
    "multipliers": {
      "groceries": 1,
      "dining": 1,
      "gas": 1,
      "travel": 1.25,
      "transit": 1,
      "streaming": 1,
      "drugstore": 1,
      "recurring": 1,
      "other": 1
    },
    "perks": {
      "loungeAccess": false,
      "travelInsurance": true,
      "tripCancellation": true,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 750,
      "requirement": "35,000-55,000 pts upon approval (no spend required)"
    },
    "notes": "Transfer to BA Avios, Cathay, AA. Fixed flight redemption chart. 3c/L at Petro-Canada. Mobile Device Insurance.",
    "applyUrl": "https://www.rbcroyalbank.com/credit-cards/travel/rbc-avion-visa-infinite.html"
  },
  {
    "id": "tangerine-money-back-no-fee",
    "name": "Tangerine Money-Back Credit Card (Entry)",
    "issuer": "Tangerine",
    "annualFee": 0,
    "rewardType": "cashback",
    "pointValue": 0.01,
    "multipliers": {
      "groceries": 2,
      "dining": 2,
      "gas": 2,
      "travel": 0.5,
      "transit": 2,
      "streaming": 0.5,
      "drugstore": 2,
      "recurring": 2,
      "other": 0.5
    },
    "perks": {
      "loungeAccess": false,
      "travelInsurance": false,
      "tripCancellation": false,
      "purchaseProtection": true,
      "extendedWarranty": true,
      "roadside": false,
      "noForeignFees": false,
      "priceProtection": false
    },
    "signupBonus": {
      "value": 100,
      "requirement": "10% on first $1,000"
    },
    "notes": "Same as World Elite but lower income req ($12k). No Mobile Device or Rental Car insurance.",
    "applyUrl": "https://www.tangerine.ca/en/personal/spend/credit-cards/money-back-credit-card"
  }
]
```

---

## Implementation Notes

### Spending Caps (Critical for Accurate Calculations)

| Card | Cap Type | Cap Amount | Categories Affected |
|------|----------|------------|---------------------|
| Amex Cobalt | Monthly | $2,500 | 5x groceries/dining |
| BMO CashBack WE | Monthly | $500/$300 | Groceries/$300 transit,gas |
| Scotia Momentum | Annual | $25,000 | Per category |
| CIBC Dividend Infinite | Annual | $20,000 | Combined 4%/2% categories |
| Amex SimplyCash Pref | Annual | $30,000 | 4% gas/groceries |
| TD Cash Back Infinite | Annual | $15,000 | Per category |

### Network Acceptance Considerations

- **Costco**: Mastercard ONLY
- **Loblaws/No Frills**: Does NOT accept Amex
- **Walmart**: Accepts all, but may code as "General Merchandise" not "Grocery"

### Cards by Network

**Visa**: TD Aeroplan, CIBC Aventura, Scotiabank Passport, Scotia Momentum, CIBC Dividend, TD Cash Back
**Mastercard**: BMO CashBack, PC Financial, Rogers, Tangerine
**Amex**: Cobalt, Gold Rewards, SimplyCash Preferred

---

## Data Freshness

- **Last Updated**: January 2026
- **Source**: Official issuer websites, Prince of Travel, RateHub, CreditCardGenius
- **Verify Before Launch**: Annual fees and signup bonuses change frequently

---

## Sources

[^1]: The Points Guy, "What are American Express Membership Rewards points worth?" - https://thepointsguy.com/credit-cards/amex-points-value/

[^2]: Prince of Travel, "How Much Are Points Worth? (Quarter 3 2025)" - https://princeoftravel.com/guides/quarterly-valuation-updates/

[^3]: RateHub, "The value of a Scotia Scene+ point" - https://www.ratehub.ca/credit-cards/scotia-reward-point-value

[^4]: RateHub, "The Value of CIBC Aventura Points" - https://www.ratehub.ca/credit-cards/cibc-aventura-point-value

[^5]: RateHub, "The Value of a BMO Rewards Point" - https://www.ratehub.ca/credit-cards/bmo-rewards-point-value

[^6]: Frugal Flyer, "How Much Are Bank Loyalty Program Points Worth?" - https://frugalflyer.ca/blog/how-much-are-bank-loyalty-program-points-worth/
