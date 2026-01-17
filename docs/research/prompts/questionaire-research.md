# **Behavioral Economics in Fintech: Optimizing Preference Elicitation for Credit Card Recommendation Engines in the Canadian Market**

## **Executive Summary**

The Canadian credit card market functions within a complex ecosystem defined by tightening macroeconomic conditions, evolving consumer behaviors, and a bifurcated competitive landscape. For platforms like **CardMatch Canada**, the challenge of recommendation extends beyond mere mathematical optimization of rewards; it requires a nuanced understanding of user intent, risk tolerance, and lifestyle preferences. This report presents a comprehensive strategic framework for designing a preference questionnaire that balances high-fidelity data capture with low-friction user experience (UX), strictly adhering to privacy constraints regarding sensitive financial data.

Our analysis, grounded in 2024-2025 market data from J.D. Power, Payments Canada, and various behavioral studies, reveals a critical dichotomy in the Canadian user base. While a significant portion of the population (57%) is classified as "financially unhealthy," driving a surge in demand for cashback and essential spending support, a resilient premium segment continues to value experiential perks like airport lounge access and comprehensive insurance. This polarization necessitates a recommendation engine that can dynamically pivot between "wealth optimization" and "debt management" modes based on minimal user input.

The proposed solution is a streamlined, seven-question instrument designed to capture the highest-variance preference factors—Fee Tolerance, Reward Type, Merchant Constraints, and Perk Valuation—while utilizing the user’s uploaded statement data to infer spending capacity. This report details the theoretical underpinnings, prioritized factor analysis, and specific implementation strategies required to deploy this questionnaire effectively.

## ---

**1\. The Macro-Environmental Context**

To design an effective preference elicitation tool, one must first understand the environment in which the user operates. The Canadian financial landscape of 2024–2025 is characterized by distinct pressures that alter how consumers perceive value in credit products.

### **1.1 The Deterioration of Financial Health**

The primary contextual factor influencing current credit card preferences is the decline in consumer financial stability. According to the *J.D. Power 2024 Canada Credit Card Satisfaction Study*, 57% of credit card customers are now categorized as "financially unhealthy," a marked increase from 52% in 2023\.1 This metric is not merely a statistic; it is a behavioral determinant. Financially unhealthy users exhibit higher price sensitivity, lower tolerance for annual fees, and a marked preference for immediate liquidity (cashback) over deferred gratification (travel points).

The data indicates a contraction in average monthly spending from $1,618 in 2023 to $1,342 in 2024 1, alongside an increase in revolving debt. For the 36% of customers carrying a balance, the mathematical value of rewards is often negated by interest charges. A recommendation engine that fails to detect this state—and blindly pushes high-rate rewards cards—risks eroding trust and engaging in what could be perceived as predatory design. Therefore, the questionnaire must implicitly segment users based on their primary financial goal: reward maximization versus cost minimization.

### **1.2 The Resilience of the Premium Segment**

Conversely, the "financially healthy" segment (43% of the market) remains highly engaged with premium products. Satisfaction among holders of high-annual-fee cards ($100+) improved by 17 points year-over-year, significantly outperforming the no-fee segment.3 This resilience suggests that for a specific subset of users, the "sticker shock" of annual fees is mitigated by the perceived utility of perks such as travel insurance and lounge access. This bifurcation means that **Fee Tolerance** is the single most discriminatory variable in the recommendation algorithm. It effectively splits the user base into two distinct funnels with minimal overlap in product suitability.

### **1.3 The Regulatory and Competitive Landscape**

The competitive environment is further shaped by regulatory pressures and newcomer dynamics. Recent agreements reducing interchange fees for small businesses 4 place pressure on issuers to sustain reward levels, potentially leading to devaluations that make "stable" rewards like cashback more attractive. Simultaneously, the influx of newcomers—Canada targets approximately 500,000 permanent residents annually—has created a "credit invisible" segment that prioritizes approval odds over rewards.5 For these users, standard recommendation logic fails because their eligibility is the primary constraint, not their preference.

## ---

**2\. Comprehensive Analysis of Consumer Preference Factors**

This section evaluates the specific attributes that drive credit card selection in Canada, ranking them by their impact on user satisfaction and decision-making utility.

### **2.1 Rewards: The Fundamental Value Proposition**

The debate between cashback and travel points is the central axis of credit card preference.

Cashback dominance:  
Cashback remains the default preference for the mass market. Payments Canada data indicates that 47% of frequent users cite cashback as their most common reward type.5 The psychological driver here is cognitive ease and liquidity. In an inflationary environment, cashback is perceived as a direct offset to rising costs of living (groceries, gas). It requires no "redemption capability" or knowledge of award charts.  
Travel Points and the "Aspirational Gap":  
While cashback wins on volume, travel rewards (Aeroplan, Avion, Scene+) win on emotional engagement. For the "Travel Optimizer" segment, the perceived value of a business class flight redemption far exceeds the equivalent cash value. However, the complexity of programs like Aeroplan—which recently shifted to a revenue-based earning model 6—means that only sophisticated users can fully extract this value. The questionnaire must therefore distinguish between users who want travel rewards and those who know how to use them. A user who selects "Travel" but wants "Simplicity" is better suited for a fixed-value point system (e.g., Expedia for TD) than a dynamic chart like Aeroplan.

### **2.2 Annual Fees: The Psychological Hurdle**

Fee Aversion vs. Value Recognition:  
Annual fees represent a significant psychological barrier. "No Annual Fee" is consistently ranked as a top consideration factor in surveys.7 However, the J.D. Power data showing higher satisfaction among fee-paying customers 3 suggests that fee aversion is often irrational—users avoid fees even when the net value (Rewards minus Fee) is positive.

* **Strategic Implication:** The questionnaire should not ask "What is the maximum fee you will pay?" as this triggers loss aversion. Instead, it should frame fees in terms of value exchange: "Are you willing to pay a fee if the perks outweigh the cost?"

### **2.3 Insurance: The "Sleep Well" Factor**

Insurance benefits are often undervalued at the point of sale but are critical for retention and satisfaction.

* **Travel Medical:** With 73% of Canadians planning travel, yet only 51% purchasing separate insurance 8, credit card coverage bridges a vital gap. For older demographics or families, this can be worth hundreds of dollars per trip.  
* **Mobile Device Insurance:** This has emerged as a key driver for younger demographics (Gen Z/Millennials). With smartphones costing upwards of $1,500, coverage for loss/theft is a tangible benefit. Coverage typically caps at $1,000 with a deductible, but for many, this replaces monthly carrier insurance costs.9

### **2.4 Travel Perks: The Lounge Ecosystem**

Access to airport lounges (Maple Leaf Lounges, Plaza Premium via DragonPass) is a primary differentiator for the premium market. The perceived value of this perk has increased as airport congestion worsens. However, the ecosystem is fragmented. Some cards offer "6 passes per year" (Visa Airport Companion), while others offer unlimited access or specific airline lounges (Aeroplan Infinite Privilege).11

* **Segment Relevance:** This factor is binary. For non-travelers, it is noise. For frequent flyers, it is a dealbreaker.

### **2.5 Foreign Transaction (FX) Fees**

Standard Canadian credit cards charge a 2.5% fee on foreign currency transactions. With the rise of cross-border shopping and "snowbird" lifestyles, cards offering 0% FX fees (e.g., Scotiabank Passport, Brim) have carved out a niche.13 For a user spending $5,000 annually abroad, this fee waiver is worth $125—equivalent to many annual fees.

### **2.6 Merchant Acceptance: The "Costco Constraint"**

A uniquely Canadian constraint is Costco's exclusive acceptance of Mastercard. For households where Costco represents a significant portion of "grocery" spend, a Visa or Amex card cannot serve as a primary vehicle.14 Recommending an Amex Cobalt (often touted as the best grocery card) to a loyal Costco shopper without a warning is a functional failure of the recommendation engine.

## ---

**3\. Priority Ranking of Factors**

Based on the intersection of consumer demand and algorithmic impact, we rank the factors as follows. This ranking informs the weight assignments in the CardMatch engine.

| Rank | Factor | Rationale for Prioritization |
| :---- | :---- | :---- |
| **1** | **Fee Tolerance** | **The Gatekeeper.** This is the strongest filter. A user strictly opposed to fees will almost never convert on a premium card, regardless of theoretical value. It defines the product tier immediately. |
| **2** | **Reward Archetype** | **The Directional Pilot.** The split between Cashback (Pragmatists) and Travel (Aspirers) determines the fundamental category of the card. Mixing these results confuses the user. |
| **3** | **Merchant Constraints** | **The Utility Check.** Specifically the "Costco Factor." Ignoring this leads to a recommendation that is physically unusable for the user's primary spend. |
| **4** | **Perk Requirements** | **The Tie-Breaker.** When rewards mathematics are similar, specific perks (Lounge, FX, Mobile Ins) dictate the winner. High leverage for the premium segment. |
| **5** | **Debt Status** | **The Ethics Check.** If a user carries debt, Interest Rate (APR) must supersede Rewards in ranking priority to ensure responsible recommendation. |
| **6** | **Credit Tier (Proxy)** | **The Eligibility Check.** While we cannot ask for credit scores directly (per constraints), we must infer eligibility or use "Newcomer" status to filter out unrealistic options. |
| **7** | **Brand Preference** | **The Soft Factor.** Preferences for specific banking ecosystems (e.g., "I bank with TD") are relevant but secondary to value. |

## ---

**4\. Segmentation Strategy**

The research supports the existence of four distinct personas that the questionnaire must identify and serve.

### **4.1 The "Essentials Pragmatist" (Mass Market)**

* **Profile:** High spend on groceries and gas; sensitive to inflation; prefers cashback; likely fee-averse.  
* **Behavior:** Redeems rewards as statement credits to reduce monthly bills.  
* **Key Data Points:** 47% of market.5  
* **Questionnaire Focus:** Needs to easily identify "Cashback" and "Groceries" as priorities.

### **4.2 The "Premium Optimizer" (Travel Hacker)**

* **Profile:** High income; frequent traveler; understands point valuations; willing to pay high fees for lounge access/insurance.  
* **Behavior:** Hoards points for high-value redemptions (Business Class).  
* **Key Data Points:** Immune to fee satisfaction dips.3  
* **Questionnaire Focus:** Must allow selection of specific perks (Lounge, No FX).

### **4.3 The "Revolver" (Debt-Focused)**

* **Profile:** Carries a balance; stressed by interest rates; looking for relief.  
* **Behavior:** Financial health is "unhealthy."  
* **Key Data Points:** 36% of users.1  
* **Questionnaire Focus:** Needs an "off-ramp" from the rewards flow to see Low Interest/Balance Transfer cards.

### **4.4 The "Newcomer" (Credit Builder)**

* **Profile:** New to Canada (\<5 years); no credit history; often high income/assets but low credit score.  
* **Behavior:** Seeks approval certainty above all else.  
* **Key Data Points:** 500k annual influx.5  
* **Questionnaire Focus:** Needs a specific "I am new to Canada" trigger to filter for Newcomer programs (e.g., Scotiabank StartRight).

## ---

**5\. Psychological Factors in Questionnaire Design**

Designing for financial products requires navigating trust, anxiety, and cognitive load.

### **5.1 Trust Signals and the "Labor Illusion"**

Users are paradoxically more trusting of algorithms that appear to "do work." A questionnaire that is *too* short (e.g., 2 questions) may feel superficial. A length of 5-7 questions strikes the balance of gathering enough data to justify the recommendation without causing fatigue.3

* **Recommendation:** Use "interstitial" micro-copy. After the user selects "Travel Rewards," a small animation or text saying *"Scanning 150+ Travel Cards..."* builds anticipation and trust in the result.15

### **5.2 Framing Effects**

How a question is asked determines the answer.

* *Bad:* "What is your budget for an annual fee?" (Triggers loss aversion; users default to $0).  
* *Good:* "Are you willing to pay an annual fee if the rewards are worth more than the cost?" (Triggers value assessment; rationalizes the fee).7

### **5.3 Cognitive Ease**

Financial literacy varies. Terms like "FX Fees," "APR," or "Revolving Balance" cause friction. The questionnaire must use plain language.

* *Instead of "Do you require 0% FX?"* use *"Do you want to save the 2.5% fee on foreign currency purchases?"*

## ---

**6\. Recommended Question List (The "CardMatch 7")**

Based on the priority ranking and constraints, we propose the following 7-question flow. This design avoids sensitive income/credit score requests while capturing the necessary psychographic and behavioral data.

### **Question 1: The Goal (The Branching Logic)**

* **Text:** "To get started, what is your main goal for this new card?"  
* **Response Options:**  
  * A) **Earn Rewards** (Get cash back or travel points on my spending)  
  * B) **Save on Interest** (I carry a balance and want a lower rate)  
  * C) **Build Credit** (I have little or no credit history)  
  * D) **I'm New to Canada** (I arrived within the last 5 years)  
* **Why this matters:** This is the most critical logic gate.  
  * *Selection A* directs to the standard Rewards flow.  
  * *Selection B* directs to a Low Interest flow (prioritizing APR over rewards).  
  * *Selection C/D* activates "Credit Builder" filters to ensure approval odds are prioritized over high rewards.13

### **Question 2: Fee Tolerance (Value Framing)**

* **Text:** "How do you feel about annual fees?"  
* **Response Options:**  
  * A) **No Annual Fee.** (I strictly want a free card).  
  * B) **I'm okay with a fee** (As long as the rewards earn me more than the cost).  
  * C) **I want premium perks** (I'm willing to pay for VIP lounges & travel benefits).  
* **Preference Mapping:**  
  * *A \-\> Hard Filter: Fee \= $0.*  
  * *B \-\> Calculation: Net Value (Rewards \- Fee).*  
  * *C \-\> Boost: Premium Cards \+ Perk Weights.*  
* **Why this matters:** Captures the bifurcation of the market without asking for a dollar budget. It identifies the "Premium" segment immediately.3

### **Question 3: Reward Archetype (Lifestyle)**

* **Text:** "How would you prefer to be rewarded?"  
* **Response Options:**  
  * A) **Cash Back** (Simple statement credits or deposits).  
  * B) **Travel Points** (Flights, hotels, and vacation packages).  
  * C) **Flexible Points** (Use for travel OR cash/merchandise).  
* **Preference Mapping:**  
  * *A \-\> Filter: Cashback Cards.*  
  * *B \-\> Filter: Travel Cards (Aeroplan, Avion, etc.).*  
  * *C \-\> Include Hybrid (Amex MR, Scene+).*  
* **Why this matters:** 47% of users want cashback. Forcing them to compare complex point systems creates friction. This aligns the output with their mental model.5

### **Question 4: Merchant Constraints (The "Costco" Check)**

* **Text:** "Where do you do most of your grocery shopping?"  
* **Response Options:**  
  * A) **Discount Grocers** (Costco, Walmart, No Frills).  
  * B) **Standard Grocers** (Loblaws, Metro, Sobeys, Safeway).  
  * C) **Mixed / Other**.  
* **Preference Mapping:**  
  * *A \-\> **Critical Logic:** If Costco is implied, prioritize Mastercard. Deprioritize Amex (often categorized as General Merchandise at Walmart/No Frills).*  
  * *B \-\> Boost cards with high grocery multipliers (e.g., Amex Cobalt, Scotiabank Gold).*  
* **Why this matters:** This serves as a proxy for "Network Acceptance" without asking technical questions about Visa vs. Mastercard. It addresses the unique Canadian market structure.14

### **Question 5: Monthly Spend (The Anchor)**

* **Text:** "Roughly how much do you put on your credit card each month?"  
* **Response Format:** Slider ($0 \- $5,000+) with visual bands (Low, Medium, High).  
* **Preference Mapping:**  
  * Used to calculate "Raw Rewards Value."  
  * *Low Spend (\<$1,000):* Algorithm biases toward No-Fee cards (math rarely justifies high fees).  
  * *High Spend ($2,500+):* Algorithm unlocks Premium tiers.  
* **Why this matters:** Recommending a $150 fee card to a $500/month spender is mathematically unsound. This question ensures fiscal responsibility in the recommendation.1

### **Question 6: Perk Priorities (The Value Add)**

* **Text:** "Besides rewards, which features are 'must-haves' for you?" (Select all that apply)  
* **Response Options (Multi-select):**  
  * \[ \] **Airport Lounge Access**  
  * \[ \] **No Foreign Transaction Fees** (Save 2.5% on currency exchange)  
  * \[ \] **Mobile Device Insurance** (Coverage for lost/stolen phones)  
  * \[ \] **Travel Medical Insurance**  
  * \[ \] **Roadside Assistance**  
* **Preference Mapping:**  
  * Each selection adds a static "Preference Bonus" value to the card's final score (e.g., Lounge \= \+$150 perceived value).  
* **Why this matters:** Captures non-monetary value. Mobile insurance is a key driver for younger demographics; FX fees for travelers.9

### **Question 7: Brand/Ecosystem Preference (Optional Tie-Breaker)**

* **Text:** "Do you collect any of these loyalty points?"  
* **Response Options:**  
  * \[ \] Aeroplan  
  * \[ \] PC Optimum  
  * \[ \] Scene+  
  * \[ \] Air Miles  
  * \[ \] None  
* **Preference Mapping:**  
  * Boosts co-branded cards associated with the selected program.  
* **Why this matters:** Leverages existing loyalty. A user already collecting Aeroplan is "sticky" to that ecosystem.6

## ---

**7\. Questions Considered But Cut**

To adhere to the strict constraint of \<10 questions and low friction, several factors were analyzed and excluded.

| Question Topic | Reason for Exclusion | Alternative / Mitigation |
| :---- | :---- | :---- |
| **"What is your annual income?"** | **Constraint Violation:** The prompt explicitly forbids sensitive info. Asking for income is a high-friction "drop-off" point in early funnels. | **Spend Proxy:** We infer spending capacity from Q5 (Monthly Spend) and the uploaded statements. While income determines eligibility for some Visa Infinite cards ($60k), we can handle this by displaying a "Requirements" badge on the results page rather than filtering upfront. |
| **"What is your Credit Score?"** | **Constraint Violation:** Explicitly forbidden. Users are also notoriously bad at estimating this accurately. | **Self-Assessment Proxy:** Question 1 (Goal) asks if they want to "Build Credit," acting as a soft filter for those with poor history. We assume "Standard" eligibility for others and show approval odds at the application stage (via soft check partners like TransUnion if integrated later). |
| **"Do you pay your balance in full?"** | **Social Desirability Bias:** Users lie about debt. | **Goal Proxy:** Question 1 asks "Save on Interest." If they select this, we treat them as a revolver. If they select "Earn Rewards," we assume they pay in full (or aspire to). |
| **"Which specific airline do you fly?"** | **Too Granular:** Adds complexity for a small optimization. | **General Travel:** We group all travel cards. Specific airline affinity is handled by Q7 (Loyalty Programs). |

## ---

**8\. Flow Recommendation and Logic**

The ordering of questions is designed to build commitment (Sunk Cost Fallacy) before asking for harder data.

**Phase 1: The "Hook" (Low Cognitive Load)**

* **Step 1: Q1 (Goal).** Easy, aspirational, and sets the context. "We are here to help you achieve X."  
* **Step 2: Q3 (Reward Type).** Fun, lifestyle-oriented.

**Phase 2: The "Constraints" (Medium Load)**

* **Step 3: Q4 (Merchant/Costco).** Feels like personalization.  
* **Step 4: Q5 (Monthly Spend).** Requires a moment of estimation. Placing it mid-flow ensures they are already invested.

**Phase 3: The "Trade-offs" (High Engagement)**

* **Step 5: Q2 (Fee Tolerance).** Now that we know what they want (Rewards), we ask what they are willing to pay for it.  
* **Step 6: Q6 (Perks).** The "cherry on top." Adds excitement.  
* **Step 7: Q7 (Loyalty).** Easy finish.

**Phase 4: The Result**

* **Algorithm Output:** Ranking \= (Raw Rewards Value based on Spend) \+ (Perk Bonus Value) \- (Annual Fee \* Fee Aversion Factor).  
* **Display:** Show the card that wins mathematically, but explain *why* using the survey answers.

## ---

**9\. Conclusion**

The design of the CardMatch Canada questionnaire is a strategic exercise in behavioral economics. By acknowledging the market's bifurcation—between the "financially unhealthy" mass market seeking cashback/liquidity and the "premium" segment seeking experience/insurance—the recommended 7-question flow effectively segments users without invasive financial queries.

The instrument prioritizes **Fee Tolerance** and **Reward Archetype** as the primary filters, while cleverly using **Merchant Preference** (Costco) as a proxy for technical network constraints. This approach respects the user's time (taking \<45 seconds) and privacy (no income/credit score asks) while gathering sufficient signal to power a robust, personalized recommendation engine. By implementing this flow, CardMatch Canada can differentiate itself through "empathetic accuracy"—recommending cards that not only mathematically fit the user's spend but also align with their financial reality and lifestyle aspirations.

### **Sources Cited**

* 1: J.D. Power 2024/2025 Canada Credit Card Satisfaction Studies.  
* 5: Payments Canada Trends Reports (2024/2025).  
* 7: NerdWallet & Affirm consumer surveys on fees and transparency.  
* 11: Analysis of Airport Lounge access (DragonPass/Visa/Amex).  
* 9: Mobile Device Insurance coverage limits and value.  
* 8: TD Insurance travel insurance consumer behavior data.  
* 6: Aeroplan program changes and revenue-based earning models.  
* 14: Reddit community analysis on Costco/Mastercard constraints.  
* 13: Newcomer credit card programs and needs.  
* 15: UX best practices for fintech trust signals and onboarding.

#### **Works cited**

1. Declining Financial Health Puts Strain on Credit Card Customers in Canada, JD Power Finds, accessed January 16, 2026, [https://www.jdpower.com/sites/default/files/file/2024-09/2024099%20Canada%20Credit%20Card.pdf](https://www.jdpower.com/sites/default/files/file/2024-09/2024099%20Canada%20Credit%20Card.pdf)  
2. Declining Financial Health Puts Strain on Credit Card Customers in Canada, J.D. Power Finds, accessed January 16, 2026, [https://financialpost.com/pmn/business-wire-news-releases-pmn/declining-financial-health-puts-strain-on-credit-card-customers-in-canada-j-d-power-finds](https://financialpost.com/pmn/business-wire-news-releases-pmn/declining-financial-health-puts-strain-on-credit-card-customers-in-canada-j-d-power-finds)  
3. Debt Burden, Merchant Surcharges and Declining Financial Outlook Temper Credit Card Customer Satisfaction in Canada, JD Power Finds, accessed January 16, 2026, [https://www.jdpower.com/sites/default/files/file/2025-09/2025102%20Canada%20Credit%20Card%20Satisfaction%20Press%20Release.pdf](https://www.jdpower.com/sites/default/files/file/2025-09/2025102%20Canada%20Credit%20Card%20Satisfaction%20Press%20Release.pdf)  
4. Government reduces credit card fees by 27 per cent for small business owners \- Canada.ca, accessed January 16, 2026, [https://www.canada.ca/en/department-finance/news/2024/10/government-reduces-credit-card-fees-by-27-per-cent-for-small-business-owners.html](https://www.canada.ca/en/department-finance/news/2024/10/government-reduces-credit-card-fees-by-27-per-cent-for-small-business-owners.html)  
5. CANADIAN PAYMENT METHODS AND TRENDS REPORT 2025, accessed January 16, 2026, [https://www.payments.ca/sites/default/files/PaymentsCanada\_Canadian\_Payment\_Methods\_and\_Trends\_2025\_EN.pdf](https://www.payments.ca/sites/default/files/PaymentsCanada_Canadian_Payment_Methods_and_Trends_2025_EN.pdf)  
6. A Digestible Guide to Air Canada's Revenue-Based Aeroplan Program (2026), accessed January 16, 2026, [https://princeoftravel.com/guides/digestible-guide-to-aeroplan/](https://princeoftravel.com/guides/digestible-guide-to-aeroplan/)  
7. 2024 Canadian Consumer Credit Card Report \- NerdWallet Canada, accessed January 16, 2026, [https://www.nerdwallet.com/ca/p/credit-cards/2024-canadian-consumer-credit-card-report](https://www.nerdwallet.com/ca/p/credit-cards/2024-canadian-consumer-credit-card-report)  
8. Close to Home, Far from Covered: Travel Insurance Misconceptions Persist Among Canadians | TD Stories, accessed January 16, 2026, [https://stories.td.com/ca/en/news/2025-06-19-close-to-home-2c-far-from-covered-3a-travel-insurance-misconcept](https://stories.td.com/ca/en/news/2025-06-19-close-to-home-2c-far-from-covered-3a-travel-insurance-misconcept)  
9. Which Credit Cards Offer Mobile Phone Insurance In Canada? | creditcardGenius, accessed January 16, 2026, [https://creditcardgenius.ca/blog/credit-cards-with-cell-phone-insurance-canada](https://creditcardgenius.ca/blog/credit-cards-with-cell-phone-insurance-canada)  
10. Credit Card Mobile Device Insurance – What You Need to Know | Ratehub.ca, accessed January 16, 2026, [https://www.ratehub.ca/blog/credit-card-mobile-phone-device-insurance-in-canada/](https://www.ratehub.ca/blog/credit-card-mobile-phone-device-insurance-in-canada/)  
11. How do airport lounge passes work with credit cards? \- My Money Matters \- Royal Bank, accessed January 16, 2026, [https://www.rbcroyalbank.com/en-ca/my-money-matters/money-academy/credit-and-borrowing/understanding-credit-cards/airport-lounge-access-with-credit-cards/](https://www.rbcroyalbank.com/en-ca/my-money-matters/money-academy/credit-and-borrowing/understanding-credit-cards/airport-lounge-access-with-credit-cards/)  
12. Air Canada Maple Leaf Lounges, accessed January 16, 2026, [https://www.aircanada.com/ca/en/aco/home/fly/premium-services/maple-leaf-lounges.html](https://www.aircanada.com/ca/en/aco/home/fly/premium-services/maple-leaf-lounges.html)  
13. Best Credit Cards for Newcomers to Canada \- NerdWallet, accessed January 16, 2026, [https://www.nerdwallet.com/ca/p/best/credit-cards/best-credit-cards-for-newcomers-to-canada](https://www.nerdwallet.com/ca/p/best/credit-cards/best-credit-cards-for-newcomers-to-canada)  
14. Aeroplan Credit Card Worth It? : r/aircanada \- Reddit, accessed January 16, 2026, [https://www.reddit.com/r/aircanada/comments/1iwnsq5/aeroplan\_credit\_card\_worth\_it/](https://www.reddit.com/r/aircanada/comments/1iwnsq5/aeroplan_credit_card_worth_it/)  
15. Fintech UX & trust signals: How secure banking apps stop fraud fear | by Ankur Singh, accessed January 16, 2026, [https://medium.com/design-bootcamp/fintech-ux-trust-signals-how-secure-banking-apps-stop-fraud-fear-051d1edd1699](https://medium.com/design-bootcamp/fintech-ux-trust-signals-how-secure-banking-apps-stop-fraud-fear-051d1edd1699)  
16. New survey finds Canadians believe credit card fine print is more confusing than taxes, medication labels, and furniture manuals | Affirm Holdings, Inc. | November 25, 2025, accessed January 16, 2026, [https://investors.affirm.com/news-releases/news-release-details/new-survey-finds-canadians-believe-credit-card-fine-print-more](https://investors.affirm.com/news-releases/news-release-details/new-survey-finds-canadians-believe-credit-card-fine-print-more)  
17. 2024 Canada Credit Card Satisfaction Study | J.D. Power, accessed January 16, 2026, [https://www.jdpower.com/business/press-releases/2024-canada-credit-card-satisfaction-study](https://www.jdpower.com/business/press-releases/2024-canada-credit-card-satisfaction-study)  
18. 2025 Canada Credit Card Satisfaction Study | J.D. Power, accessed January 16, 2026, [https://www.jdpower.com/business/press-releases/2025-canada-credit-card-satisfaction-study](https://www.jdpower.com/business/press-releases/2025-canada-credit-card-satisfaction-study)  
19. CANADIAN PAYMENT METHODS AND TRENDS REPORT 2024, accessed January 16, 2026, [https://www.payments.ca/sites/default/files/PaymentsCanada\_Canadian\_Payment\_Methods\_and\_Trends\_Report\_2024\_En.pdf](https://www.payments.ca/sites/default/files/PaymentsCanada_Canadian_Payment_Methods_and_Trends_Report_2024_En.pdf)  
20. Canada's best no foreign transaction fee credit cards for 2026 \- Ratehub.ca, accessed January 16, 2026, [https://www.ratehub.ca/blog/credit-cards-with-no-foreign-exchange-fees/](https://www.ratehub.ca/blog/credit-cards-with-no-foreign-exchange-fees/)  
21. Visa Infinite Privilege Credit Card, accessed January 16, 2026, [https://www.visa.ca/en\_CA/pay-with-visa/cards/credit-cards/infinite-privilege.html](https://www.visa.ca/en_CA/pay-with-visa/cards/credit-cards/infinite-privilege.html)  
22. Credit made simple: Credit Cards for Newcomers | TD Canada Trust, accessed January 16, 2026, [https://www.td.com/ca/en/personal-banking/solutions/new-to-canada/credit-cards-for-newcomers](https://www.td.com/ca/en/personal-banking/solutions/new-to-canada/credit-cards-for-newcomers)  
23. Fintech UX best practices for designing finance apps \- Merge Rocks, accessed January 16, 2026, [https://merge.rocks/blog/ux-design-best-practices-for-fintech-apps](https://merge.rocks/blog/ux-design-best-practices-for-fintech-apps)  
24. How To Make a Product Recommendation Quiz (+3 Real Examples) \- SplitBase, accessed January 16, 2026, [https://splitbase.com/blog/product-recommendation-quiz](https://splitbase.com/blog/product-recommendation-quiz)
