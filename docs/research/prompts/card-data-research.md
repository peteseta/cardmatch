# **Canadian Credit Card Market Assessment: Data Architecture and Strategic Analysis for CardMatch Canada**

## **Executive Summary**

The Canadian credit card landscape in 2026 presents a complex ecosystem of competing loyalty currencies, diverging interchange fee structures, and increasingly conditional reward mechanisms. For the development of **CardMatch Canada**, a simple aggregation of interest rates and annual fees is insufficient. The market has shifted from static value propositions to dynamic, lifestyle-integrated financial products where the "value" is heavily dependent on user behavior, merchant categorization, and redemption sophistication.

This report provides a comprehensive architectural blueprint for the CardMatch system. It analyzes 16 high-priority financial products across Premium Travel, Cashback, No Annual Fee, and Strategic Niche verticals. The analysis goes beyond surface-level marketing claims to expose the underlying actuarial realities of insurance coverages, the mathematical volatility of point currencies, and the strictures of spending caps that define the true net value for the consumer.

The prevailing trend in the 2025-2026 market is the "gamification" of loyalty. Issuers like American Express and Rogers Bank are using high multipliers (5x points, 3% cashback) with specific behavioral gates (monthly caps, service subscriptions) to drive ecosystem lock-in. Conversely, the "Big 5" banks (TD, CIBC, Scotiabank, BMO, RBC) are leveraging their massive balance sheet capabilities to offer insurance suites and travel perks (lounge access, Nexus rebates) that fintech competitors cannot match.

The following document is structured to serve both as a strategic market analysis and a technical specification document. It includes detailed JSON schemas for data ingestion, nuanced valuation methodologies for proprietary currencies, and deep-dive qualitative assessments of each card's position in the Canadian wallet share battleground.

## ---

**1\. Valuation Methodology and Currency Framework**

To build a robust recommendation engine, CardMatch Canada must standardize the heterogeneous nature of Canadian reward currencies. Unlike cashback, which is fungible and fixed, points currencies behave like floating exchange rates, subject to devaluation (inflation) and dynamic pricing.

The following valuation benchmarks are derived from a composite of redemption options, weighted towards high-value travel redemptions (the "aspirational" user) versus statement credits (the "convenience" user). These values serve as the pointValue constants in the data schema.

### **1.1 American Express Membership Rewards (MR)**

Valuation: $0.020 \- $0.022 CAD / Point  
The Gold Standard of Canadian loyalty currencies. The high valuation is driven by transferability. MR points transfer 1:1 to Air Canada Aeroplan and British Airways Avios.

* **The Bull Case:** Redeeming 110,000 Aeroplan points (transferred from MR) for a one-way Business Class ticket to Asia or Europe often yields a value of 4-6 cents per point (CPP).  
* **The Bear Case:** Redeeming for statement credits or Amazon purchases yields a fixed floor of 0.7 \- 1.0 CPP.  
* **Stability:** High. While individual airline charts devalue, the flexibility to choose between partners provides an "inflation hedge."  
* **System Note:** The CardMatch algorithm should highlight the "Transfer Potential" as a key value driver for high-income users. 1

### **1.2 Air Canada Aeroplan Points**

Valuation: $0.015 \- $0.018 CAD / Point  
Since its relaunch in 2020, Aeroplan has moved to a dynamic pricing model for Air Canada flights, while maintaining fixed-rate charts for partner airlines (United, Lufthansa, ANA).

* **The "Sweet Spot":** Partner awards remain the primary driver of outsized value. A Business Class flight to Europe on a partner airline is often fixed at 60k-70k points.  
* **The "floor":** Air Canada economy flights typically float around 1.0 \- 1.5 CPP.  
* **Volatility:** Medium. Air Canada frequently adjusts the "dynamic range" of their own flights based on demand.  
* **System Note:** Recommendation logic should treat Aeroplan points as "High Variance," ideal for users with flexible travel dates. 3

### **1.3 Scotiabank Scene+**

Valuation: $0.010 CAD / Point  
Scene+ (formerly Scotia Rewards \+ Cineplex SCENE) is the most "cash-like" of the major travel currencies.

* **Mechanism:** Points are redeemed against any travel charge on the card at a rate of 100 points \= $1.00.  
* **Grocery Liquidity:** Uniquely, Scene+ points can be redeemed at checkout at Sobeys, Safeway, IGA, and FreshCo at the same 1 cent/point rate. This high liquidity makes Scene+ effectively a cashback hybrid.  
* **Stability:** Very High. There is almost no risk of devaluation as the currency is pegged to CAD. 5

### **1.4 CIBC Aventura**

Valuation: $0.010 \- $0.020 CAD / Point  
Aventura operates on a hybrid model.

* **Base Value:** 1 cent per point for "Shopping with Points" on travel.  
* **The "Chart" Value:** CIBC maintains an airline award chart (e.g., 10,000-20,000 points for a short-haul flight max value $400). If a user maximizes the ticket price cap, the value can reach \~2.0 CPP. However, this requires finding availability and maxing out the base fare limit.  
* **System Note:** For general valuation, a conservative 1.2 CPP is recommended, as maximizing the chart is operationally difficult for average users. 7

### **1.5 BMO Rewards**

Valuation: $0.0067 CAD / Point  
This currency is widely regarded as the most inflated in the Canadian market.

* **The Math:** It takes 150 BMO points to offset $1.00 of travel. This results in a raw value of \~0.67 cents per point.  
* **Marketing Optical Illusion:** BMO cards often advertise multipliers like "5x points," which optically matches Amex's "5x." However, adjusted for value, BMO's 5x (3.35% return) significantly lags Amex's 5x (10% return).  
* **System Note:** CardMatch must normalize this data in the UI to prevent misleading comparisons. Displaying "Return on Spend %" is critical here alongside raw multipliers. 8

## ---

**2\. Premium Travel Cards Analysis**

The Premium Travel segment targets the mass-affluent demographic (Income $60k-$80k+). The competition here is fierce, with issuers using "lifestyle" perks (Lounge access, Nexus rebates) to justify annual fees ranging from $120 to $156.

### **2.1 American Express Cobalt Card**

Market Position: The Category Killer.  
Persona: The Urban Millennial / The Foodie.  
The American Express Cobalt Card is widely considered the single most valuable credit card in Canada for the average consumer, primarily due to its aggressive multiplier on "Eats and Drinks."

Deep Dive Analysis:  
The core value proposition is the 5x Membership Rewards points on dining and groceries. At a conservative 2.0 CPP valuation, this creates a 10% return on spend, a figure unmatched by any other Canadian issuer. This category includes restaurants, bars, food delivery (Uber Eats/DoorDash), and stand-alone grocery stores.

* **The "Loophole":** Savvy users purchase gift cards (Amazon, LCBO, Netflix) at grocery stores, effectively extending the 5x multiplier to non-category spend.  
* **The Cap:** The 5x earning is capped at **$2,500 in monthly spend**. Once this threshold is crossed, the earn rate drops to 1x. This creates a maximum annual yield of 150,000 MR points from the 5x category alone (worth \~$3,000).  
* **The Gap:** The card's insurance package is weaker than its Visa Infinite peers. Notably, it **lacks Trip Cancellation Insurance**. It includes Trip *Interruption* (coverage if you are already on the trip), but if a user breaks their leg a week before a flight, the Cobalt offers zero coverage. This is a critical deficiency for a "Travel" card.

**Data Object:**

JSON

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
    "requirement": "Earn 1,250 points for every month you spend $750 (Total 15,000 pts)"  
  },  
  "notes": "5x multiplier on Eats & Drinks is capped at $2,500 monthly spend. Monthly fee is $12.99 (total $155.88/yr). Points transfer 1:1 to Aeroplan/Avios. Lacks Trip Cancellation Insurance.",  
  "applyUrl": "https://www.americanexpress.com/ca/en/credit-cards/cobalt-card/"  
}

### **2.2 American Express Gold Rewards Card**

Market Position: The Flexible Traveler.  
Persona: The Occasional Jet-setter.  
Often confused with the Cobalt, the Gold Rewards card is a charge card (balance must be paid in full) that offers distinct travel protections and benefits that the Cobalt lacks.

Deep Dive Analysis:  
The Gold card's "Eats" multiplier is only 2x (vs Cobalt's 5x), making it inferior for daily accumulation. However, it functions as a superior travel card due to two factors:

1. **Insurance:** It includes **Trip Cancellation Insurance**, plugging the Cobalt's major gap.  
2. **Lounge Access:** It provides **4 complimentary Plaza Premium Lounge visits** annually.  
3. Travel Credit: It includes a $100 Annual Travel Credit, effectively reducing the $250 annual fee to $150.  
   For a user who travels 2-3 times a year, the lounge passes (valued at \~$50 each) and travel credit cover the annual fee entirely.

**Data Object:**

JSON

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
    "requirement": "60,000 points after spending $3,000 in first 3 months (Standard offer varies)"  
  },  
  "notes": "Charge card (no pre-set spending limit). Includes $100 Annual Travel Credit. Includes 4 Plaza Premium Lounge passes annually. 2x points on travel, gas, grocery, drugstore.",  
  "applyUrl": "https://www.americanexpress.com/en-ca/credit-cards/gold-rewards-card/"  
}

### **2.3 TD Aeroplan Visa Infinite Card**

Market Position: The Air Canada Loyalist.  
Persona: The Family Traveler.  
This card is the cornerstone of the Air Canada / TD partnership. It is less about "earning" points (where Amex Cobalt dominates) and more about "saving" money on operational travel costs.

Deep Dive Analysis:  
The primary value driver is the Free First Checked Bag benefit. This applies to the primary cardholder and up to 8 companions on the same reservation.

* *The Math:* For a family of four flying roundtrip to Orlando, checking bags costs \~$30/bag x 4 people x 2 ways \= $240. The card's annual fee is $139. The card pays for itself in one family vacation.  
* **Nexus Rebate:** The card offers a rebate on the Nexus application fee (approx $100 USD) once every 48 months.  
* **Insurance:** It features comprehensive insurance, including Trip Cancellation/Interruption and Delayed/Lost Baggage, which is critical given the operational volatility of modern airlines.

**Data Object:**

JSON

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
    "requirement": "Up to 50,000 Aeroplan points. Typically requires $1,000 spend in 3 months \+ renewal."  
  },  
  "notes": "Free first checked bag for cardholder \+ 8 companions on Air Canada flights. Nexus application fee rebate. Preferred pricing on Aeroplan reward flights. 1.5 pts on Gas/Grocery/Air Canada.",  
  "applyUrl": "https://www.td.com/ca/en/personal-banking/products/credit-cards/aeroplan/aeroplan-visa-infinite-card"  
}

### **2.4 CIBC Aventura Visa Infinite Card**

Market Position: The Flexible Banker.  
Persona: The Nexus/Lounge Seeker.  
Directly competing with TD's Aeroplan card, the CIBC Aventura leverages the "Visa Airport Companion" program to differentiate itself.

Deep Dive Analysis:  
While most Visa Infinite cards provide membership to the Visa Airport Companion program (DragonPass), they typically still require the user to pay the $32 USD entry fee per visit. The CIBC Aventura is distinct in offering 4 complimentary visits per year.

* *Value:* 4 visits x \~$45 CAD \= $180 value.  
* *Redemption:* Aventura points are flexible but best used for travel. The "Aventura Flight Chart" allows users to book flights on any airline, unlike Aeroplan which is tied to Star Alliance availability (though Aeroplan is generally more valuable for long-haul).  
* *Income Requirement:* Like all "Infinite" cards, it requires $60k personal or $100k household income.

**Data Object:**

JSON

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
    "requirement": "Up to 45,000 Aventura points. Spend requirements vary."  
  },  
  "notes": "Includes 4 complimentary airport lounge visits per year (Visa Airport Companion). Nexus fee rebate every 4 years. Mobile Device Insurance included.",  
  "applyUrl": "https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/aventura-visa-infinite-card.html"  
}

### **2.5 Scotiabank Passport Visa Infinite**

Market Position: The Global Traveler.  
Persona: The Snowbird / Digital Nomad.  
This card holds a unique strategic position in the Canadian market: it is the only major bank card under $150 that offers **No Foreign Transaction Fees**.

Deep Dive Analysis:  
Every other card on this "Premium Travel" list charges a 2.5% surcharge on foreign currency transactions. For a user spending $2,000 on a trip to the US, other cards add $50 in fees. The Scotia Passport charges $0.

* *Lounge Access:* It offers **6 complimentary lounge visits** per year, surpassing CIBC's 4 and Amex Gold's 4\. This makes it arguably the best "Perk-per-Dollar" card in Canada.  
* *Currency:* It earns Scene+ points. While not as aspirational as Aeroplan, Scene+ is highly practical. Users can redeem points for groceries at Sobeys/Safeway, effectively allowing them to "cash out" travel rewards for food if they aren't traveling.

**Data Object:**

JSON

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
    "requirement": "Up to 35,000 Scene+ points. Spend $1,000 in first 3 months."  
  },  
  "notes": "No Foreign Transaction Fees (saves 2.5%). 6 complimentary lounge visits/year. 3x Scene+ points at Sobeys/Safeway/IGA. 2x on dining/transit/entertainment.",  
  "applyUrl": "https://www.scotiabank.com/ca/en/personal/credit-cards/visa/passport-infinite-card.html"  
}

## ---

**3\. Cashback Cards Analysis**

The Cashback segment appeals to the "Rational Optimizer." These users prefer liquidity over potential value. The battleground here is **Spending Caps**. Issuers offer high multipliers (4-5%) but strictly limit the spend eligible for those rates to prevent commercial abuse.

### **3.6 Tangerine Money-Back Credit Card**

Market Position: The Customizer.  
Persona: The Gap Filler.  
Tangerine disrupts the traditional tiered model by allowing users to **choose** their bonus categories.

Deep Dive Analysis:  
Users select 2 categories (or 3 if they deposit rewards into a Tangerine Savings Account) to earn 2% cashback. All other spend earns 0.5%.

* *Strategic Use:* This card is rarely a primary card for high spenders due to the low 0.5% base rate. However, it is the perfect secondary card. A user might hold the Amex Cobalt for Food/Dining (5x), and use the Tangerine card for "Furniture," "Home Improvement," and "Parking" (2%)—categories where the Cobalt would only earn 1x.  
* *No Annual Fee:* This makes it a "keeper card" that anchors the user's credit history age without costing money.

**Data Object:**

JSON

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
    "requirement": "10% extra cashback on first $1,000 spend (capped at $100)."  
  },  
  "notes": "User selects 2-3 categories for 2% cashback. Options: Grocery, Furniture, Restaurant, Hotel, Gas, Recurring Bills, Drug Store, Home Improvement, Parking, Entertainment. No limit on cashback earned.",  
  "applyUrl": "https://www.tangerine.ca/en/personal/spend/credit-cards/money-back-credit-card"  
}

### **3.7 Scotiabank Momentum Visa Infinite**

Market Position: The Suburban Family Driver.  
Persona: The Head of Household.  
This card is engineered for the high-burn rate of family economics, specifically **Groceries** and **Recurring Bills**.

Deep Dive Analysis:  
The 4% multiplier on Groceries and Recurring Bills is market-leading.

* *The Math:* A family spending $1,200/month on groceries and $300/month on utilities/subscriptions/insurance premiums will earn \~$720/year in cashback from these two categories alone.  
* *The Cap:* The 4% rate applies to the first **$25,000 in annual spend** per category. This is a generous cap compared to monthly limits seen on other cards, allowing for "lumpy" spending (e.g., a massive grocery haul for a holiday party).  
* *Mobile Insurance:* It includes Mobile Device Insurance, covering new phones financed or purchased in full on the card.

**Data Object:**

JSON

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
    "requirement": "10% cashback on first $2,000 spend (up to $200) \+ First Year Free."  
  },  
  "notes": "4% on Groceries and Recurring Bills. 2% on Gas and Transit. Multipliers capped at $25,000 annual spend per category. Includes Mobile Device Insurance.",  
  "applyUrl": "https://www.scotiabank.com/ca/en/personal/credit-cards/visa/momentum-infinite-card.html"  
}

### **3.8 SimplyCash Preferred Card from Amex**

Market Position: The High Spender.  
Persona: The Power User.  
While Scotia Momentum wins on specific categories, the SimplyCash Preferred wins on **Base Rate**.

Deep Dive Analysis:  
This card offers a 2% flat cashback rate on all non-category purchases. This is double the industry standard of 1%. For users with significant "Uncategorized" spend—tuition, daycare, home renovations, luxury retail, medical bills—this card outperforms all others.

* *Bonus Categories:* It also offers 4% on Gas and Groceries.  
* *The Cap:* The 4% earn rate is capped at **$30,000 annual spend** (combined gas/grocery?). *Correction based on snippets:* The snippet implies a $30,000 cap *per* category or combined? 10 clarifies it is "up to a maximum of $30,000 in purchases posted to your account on this category". This suggests a shared or individual cap that needs close monitoring. The key differentiator is the "soft landing"—after the cap, it drops to the 2% base rate (not 1%), which is still excellent.

**Data Object:**

JSON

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
    "requirement": "10% cashback on first $4,000 spend (up to $400) in first 4 months."  
  },  
  "notes": "Base rate is 2% on everything. 4% on Gas/Groceries capped at $30,000 annual spend (then drops to 2%). Monthly fee $9.99. Lacks Trip Cancellation insurance.",  
  "applyUrl": "https://www.americanexpress.com/en-ca/credit-cards/simply-cash-preferred/"  
}

### **3.9 CIBC Dividend Visa Infinite**

Market Position: The Commuter.  
Persona: The Driver.  
CIBC retooled this card to compete directly with Scotia Momentum, matching the **4% Grocery** offer and adding **4% on Gas**.

Deep Dive Analysis:  
The "Killer App" for this card is the Journie Rewards partnership. Linking the card grants an additional savings of up to 10 cents per litre at Pioneer, Fas Gas, Ultramar, and Chevron stations.

* *The Math:* 4% cashback on gas at $1.50/L is 6 cents. Add the Journie discount (\~7-10 cents), and the user is saving \~13-16 cents per litre.  
* *Spending Cap:* As of August 2025, CIBC introduced a global cap of **$20,000** on the 4% categories combined? Or individual? The snippet 11 indicates a shift: "The 4% and 2% cash back offers are only available on the first $20,000 in net annual card purchases at grocery... gas...". This is a stricter cap than Scotia's $25k per category.

**Data Object:**

JSON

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
    "requirement": "10% cashback on first $2,000 spend (up to $200)."  
  },  
  "notes": "4% on Gas/EV Charging and Groceries. 2% on Dining/Transit/Recurring. Caps at $20,000 annual spend for 4%/2% categories combined (effective Aug 2025). Journie Rewards gas discount.",  
  "applyUrl": "https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/dividend-visa-infinite-card.html"  
}

### **3.10 BMO CashBack World Elite Mastercard**

Market Position: The Road Warrior.  
Persona: The Safety Conscious.  
BMO takes a different approach. It claims the highest headline rate (**5% on Groceries**) but imposes the strictest caps.

Deep Dive Analysis:  
The 5% grocery rate is capped at $500 in spend per month. This limits the maximum earnings to $25/month for groceries. This is insufficient for most families.

* *The Real Value:* The true value of this card is the **Dominion Automobile Association (DAA) Roadside Assistance**, included for free. A comparable CAA membership costs \~$80-$120/year. For a user with an older car who spends moderately on groceries, this perk alone justifies the card.  
* *Transit:* It also offers 4% on Transit (Uber/Taxi/Subway), capped at $300/month.

**Data Object:**

JSON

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
    "requirement": "10% cashback on spend, FYF waiver."  
  },  
  "notes": "Highest grocery rate (5%) but lowest cap ($500/month). 4% Transit ($300/mo cap). 3% Gas ($300/mo cap). Includes complimentary Roadside Assistance (DAA). Lounge access is membership only (no free passes).",  
  "applyUrl": "https://www.bmo.com/en-ca/main/personal/credit-cards/bmo-cashback-world-elite-mastercard/"  
}

## ---

**4\. No Annual Fee & Entry Level Cards**

The "No Annual Fee" segment has evolved from "starter cards" to sophisticated ecosystem tools. Issuers like Loblaw (PC Financial) and Rogers are using these cards to retain customers within their retail and telecom empires.

### **4.11 PC Financial Mastercard (World Elite)**

Market Position: The Grocery Loyalty Engine.  
Persona: The Loblaw Shopper.  
This card functions less like a credit card and more like a turbo-charged loyalty card for the Loblaw ecosystem (Loblaws, No Frills, Real Canadian Superstore, Shoppers Drug Mart).

Deep Dive Analysis:  
The World Elite tier (requires $80k personal income) earns 30 PC Optimum points per dollar (3%) at Loblaw grocery stores. At Shoppers Drug Mart, it earns 45 points/$1 (4.5%).

* *Redemption:* PC Optimum points are highly liquid for groceries.  
* *Insurance Surprise:* Unlike most no-fee cards, the World Elite version includes **10-day Travel Emergency Medical Insurance** (for those under 65\) and Car Rental Insurance. This is a rare find in the no-fee segment.

**Data Object:**

JSON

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
    "requirement": "20,000 points (value $20) upon first purchase."  
  },  
  "notes": "Earns PC Optimum Points. 30 pts/$1 at Loblaw banners. 45 pts/$1 at Shoppers Drug Mart. 30 pts/litre at Esso/Mobil. Includes Travel Medical Insurance (10 days). Income req: $80k personal / $150k household.",  
  "applyUrl": "https://www.pcfinancial.ca/en/credit-cards/world-elite/"  
}

### **4.12 Rogers World Elite Mastercard**

Market Position: The USD Spender / Rogers Customer.  
Persona: The Cross-Border Shopper.  
Rogers has disrupted the market with a unique value proposition: fighting FX fees with cashback.

Deep Dive Analysis:  
The card earns 3% cashback on all USD purchases.

* *The FX Math:* Canadian cards charge 2.5% on foreign transactions. By earning 3%, the user nets a **0.5% profit** on USD spend. This is superior to "No FX" cards that earn 0% or 1% rewards on foreign spend.  
* *Ecosystem Bonus:* For Rogers/Fido/Shaw customers, the card earns a flat 2% on all CAD purchases. Furthermore, if cashback is redeemed towards a Rogers bill, it gets a **1.5x bonus**, effectively turning the 2% earn rate into a **3% return**. This is the highest flat-rate return in Canada, albeit conditional on being a Rogers customer.  
* *Roaming:* It includes 5 free "Roam Like Home" days annually (value \~$75).

**Data Object:**

JSON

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
    "requirement": "$25 cashback on first purchase."  
  },  
  "notes": "3% cashback on USD purchases (nets 0.5% after 2.5% FX fee). Rogers/Fido/Shaw customers earn 2% flat rate on CAD spend \+ 1.5x redemption bonus on bills (Total 3% value). Includes DragonPass membership (no free visits).",  
  "applyUrl": "https://www.rogersbank.com/en/rogers\_red\_worldelite\_mastercard\_details/"  
}

### **4.13 Tangerine Money-Back (No Fee)**

Market Position: The Entry Level.  
Persona: The Student / Newcomer.  
Identical in reward structure to the World Elite version but accessible to those with lower income ($12,000 household income).

Deep Dive Analysis:  
It retains the 2% "Choice" categories (Groceries, etc.). The key difference is the lack of "World" benefits: no Mobile Device Insurance, no Rental Car Insurance. It is a pure rewards card.  
**Data Object:**

JSON

{  
  "id": "tangerine-money-back-no-fee",  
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
    "requirement": "10% cashback on first $1,000 spend."  
  },  
  "notes": "Entry-level version ($12k income req). User chooses 2-3 categories for 2% cashback. Lacks Mobile Device and Rental Car insurance found on World version.",  
  "applyUrl": "https://www.tangerine.ca/en/personal/spend/credit-cards/money-back-credit-card"  
}

### **4.14 CIBC Dividend Visa (No Fee)**

Market Position: The Student Staple.  
Persona: The First Credit Card.  
A simple, effective card for students or low-income earners who still spend on food.

Deep Dive Analysis:  
It offers 2% on Groceries. Most no-fee cards offer 0.5% or 1%. For a student, this is a significant difference. It also integrates with Journie Rewards for gas savings, making it a surprisingly robust card for the "no fee" tier.  
**Data Object:**

JSON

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
    "requirement": "None standard."  
  },  
  "notes": "2% on Groceries. 1% on Gas/Transit/Dining/Recurring. 0.5% on everything else. Linked with Journie Rewards for gas discounts.",  
  "applyUrl": "https://www.cibc.com/en/personal-banking/credit-cards/all-credit-cards/dividend-visa-card.html"  
}

## ---

**5\. Other Notable Cards**

### **5.15 TD Cash Back Visa Infinite**

Market Position: The Roadside Rival.  
Persona: The Commuter.  
A direct competitor to the BMO CashBack World Elite, focusing on automotive peace of mind.

Deep Dive Analysis:  
It offers 3% on Gas, Grocery, and Recurring Bills. While lower than Scotia's 4% or BMO's 5%, the caps are higher ($15,000 per category).

* *The Edge:* **TD Auto Club Deluxe**. Unlike BMO's basic coverage, TD's version covers the *member* regardless of which car they are driving (even if they are a passenger in a friend's car). This is a high-value perk (\~$100 value).  
* *Recent Changes:* As of 2025, TD added "Public Transit" to the 3% category, widening its appeal to urban commuters.

**Data Object:**

JSON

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
    "requirement": "10% cashback on first $3,500 spend \+ FYF."  
  },  
  "notes": "3% on Gas, Grocery, Recurring Bills, and Transit. Cap of $15,000 spend per category. Includes TD Auto Club Deluxe Roadside Assistance (Member-based coverage).",  
  "applyUrl": "https://www.td.com/ca/en/personal-banking/products/credit-cards/cash-back/cash-back-visa-infinite-card"  
}

### **5.16 RBC Avion Visa Infinite**

Market Position: The Reliable Classic.  
Persona: The Traditionalist.  
RBC Avion is the "Old Money" of Canadian credit cards. It doesn't compete on flash (multipliers are a low 1x), but on **Stability** and **Transfer Partners**.

Deep Dive Analysis:  
The earn rate is a pedestrian 1 point per dollar (1.25x on travel).

* *The Value:* Transferability to **British Airways Avios** and **American Airlines AAdvantage**. RBC is the *only* major Canadian bank to transfer to American Airlines (via Cathay Pacific Asia Miles or direct partners depending on the current roster).  
* *The Chart:* The "Avion Air Travel Redemption Schedule" allows a fixed point redemption for flights within zones (e.g., West Coast to Mexico for a fixed point amount), which shields users from price surges during March Break or Christmas.

**Data Object:**

JSON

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
    "requirement": "35,000 to 55,000 points upon approval (no spend required usually)."  
  },  
  "notes": "Points transfer to British Airways (Avios), Cathay Pacific, American Airlines. Fixed-rate flight redemption chart. Save 3 cents/L at Petro-Canada. Mobile Device Insurance included.",  
  "applyUrl": "https://www.rbcroyalbank.com/credit-cards/travel/rbc-avion-visa-infinite.html"  
}

## ---

**6\. Strategic Synthesis & Recommendations**

### **6.1 The "Insurance Gap" Analysis**

A critical finding for CardMatch Canada is the "Insurance Gap" in the premium segment.

* **The Problem:** The Amex Cobalt—the most popular card—lacks Trip Cancellation.  
* **The Solution:** The recommendation engine must check the user's "Travel Frequency" and "Risk Tolerance." If a user books expensive, non-refundable travel, CardMatch should recommend pairing the Cobalt with a no-fee card that *does* have insurance (though few exist) or upselling to the Amex Gold/Scotia Passport.

### **6.2 Data Normalization: The "Cap" Variable**

Spending caps are now the primary lever banks use to control profitability.

* **BMO:** Monthly cap ($500). Punishes families.  
* **Amex Cobalt:** Monthly cap ($2,500). Generous for most, limiting for high spenders.  
* Scotia/TD: Annual cap ($25,000/$15,000). Best for "lumpy" spenders.  
  Recommendation: The JSON schema must utilize a capPeriod ("monthly" vs "annual") and capAmount field to accurately calculate "Net Rewards."

### **6.3 Future Outlook: 2026 Trends**

* **Merchant Surcharging:** Following the 2022 legal settlement allowing merchants to surcharge credit card fees, we are seeing small businesses surcharging "Premium" cards (World Elite/Infinite). This increases the value of standard "Platinum" or "Gold" tier cards which carry lower merchant fees.  
* **Open Banking:** As Canada moves toward Open Banking (Consumer-Directed Finance), CardMatch should prepare to ingest real-time transaction data to match users based on *actual* spend history (e.g., "You spent $6,000 at Loblaws last year; the PC World Elite would have earned you $180 more than your current Visa").

This report provides the foundational data and strategic logic required to build a market-leading credit card recommendation engine for the Canadian market.

#### **Works cited**

1. What are American Express Membership Rewards points worth? \- The Points Guy, accessed January 16, 2026, [https://thepointsguy.com/credit-cards/amex-points-value/](https://thepointsguy.com/credit-cards/amex-points-value/)  
2. What Are Amex Points Worth? A Guide to the Amex Membership Rewards Program \- Chexy, accessed January 16, 2026, [https://chexy.co/insider/what-are-amex-points-worth](https://chexy.co/insider/what-are-amex-points-worth)  
3. How Much Are Points Worth? (Quarter 3 2025\) \- Prince of Travel, accessed January 16, 2026, [https://princeoftravel.com/guides/quarterly-valuation-updates/](https://princeoftravel.com/guides/quarterly-valuation-updates/)  
4. What Is the Value of Air Canada Aeroplan Points? \- NerdWallet, accessed January 16, 2026, [https://www.nerdwallet.com/travel/learn/value-aeroplan-miles-points](https://www.nerdwallet.com/travel/learn/value-aeroplan-miles-points)  
5. Scene+ points and rewards calculator | Scotiabank Canada, accessed January 16, 2026, [https://www.scotiabank.com/ca/en/personal/credit-cards/scene-points-rewards-calculator.html](https://www.scotiabank.com/ca/en/personal/credit-cards/scene-points-rewards-calculator.html)  
6. The value of a Scotia Scene+ point \- Ratehub.ca, accessed January 16, 2026, [https://www.ratehub.ca/credit-cards/scotia-reward-point-value](https://www.ratehub.ca/credit-cards/scotia-reward-point-value)  
7. The Value of CIBC Aventura Points \- Ratehub.ca, accessed January 16, 2026, [https://www.ratehub.ca/credit-cards/cibc-aventura-point-value](https://www.ratehub.ca/credit-cards/cibc-aventura-point-value)  
8. How Much Are Bank Loyalty Program Points Worth? | Frugal Flyer, accessed January 16, 2026, [https://frugalflyer.ca/blog/how-much-are-bank-loyalty-program-points-worth/](https://frugalflyer.ca/blog/how-much-are-bank-loyalty-program-points-worth/)  
9. The Value of a BMO Rewards Point \- Ratehub.ca, accessed January 16, 2026, [https://www.ratehub.ca/credit-cards/bmo-rewards-point-value](https://www.ratehub.ca/credit-cards/bmo-rewards-point-value)  
10. SimplyCash® Preferred from American Express | AMEX Canada, accessed January 16, 2026, [https://www.americanexpress.com/en-ca/benefits/simplycashpreferred-card/](https://www.americanexpress.com/en-ca/benefits/simplycashpreferred-card/)  
11. Information on upcoming changes to your CIBC Credit Card Account, accessed January 16, 2026, [https://www.cibc.com/content/dam/legal/pricing-dividend-en.pdf](https://www.cibc.com/content/dam/legal/pricing-dividend-en.pdf)
