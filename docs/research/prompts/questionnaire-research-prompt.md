# Research Prompt: Credit Card Preference Questionnaire Design

## Context

We're building **CardMatch Canada** - a web app that recommends credit cards based on users' actual spending history plus their stated preferences.

**The problem:** We need to ask users about their preferences to weight non-spending factors (lounge access, insurance, annual fee tolerance, etc.) but we can't ask too many questions or users will drop off. We need the most effective questions that capture what actually matters to consumers.

**Our approach:**
- Users upload statements → we calculate raw rewards value for each card
- Users answer preference questions → we add bonus points to cards that match their preferences
- Final ranking = rewards value + preference bonus - annual fee

---

## Research Questions

### 1. What Do Consumers Actually Care About?

Research what factors matter most to Canadian credit card users when choosing a card:

- Rewards rate / earning potential
- Annual fee (and fee tolerance thresholds)
- Sign-up bonuses
- Travel perks (lounge access, travel insurance, trip cancellation)
- Purchase protection / extended warranty
- Foreign transaction fees
- Interest rates (for those who carry balances)
- Roadside assistance
- Specific loyalty programs (Aeroplan, Scene+, PC Optimum, etc.)
- Cashback vs points preference
- Card brand acceptance (Visa vs Mastercard vs Amex)
- Mobile wallet / digital experience
- Customer service reputation
- Credit limit

### 2. Priority Ranking

Which of these factors have the biggest impact on card choice? Rank by importance based on consumer research, surveys, or behavioral data.

### 3. Question Design

For the top 5-10 factors, suggest:
- The best way to phrase each question
- Response format (yes/no, multiple choice, slider scale, etc.)
- How to keep questions quick and low-friction

### 4. Segmentation

Are there distinct user segments with different priorities?
- Travel hackers vs cashback maximizers
- High spenders vs everyday users
- Those who carry balances vs pay in full
- Frequent travelers vs domestic-only

Should we ask a segmentation question upfront to customize subsequent questions?

### 5. Psychological Factors

- What makes users trust a recommendation?
- Do users prefer more questions (feels thorough) or fewer (faster)?
- Should we explain why we're asking each question?

---

## Constraints

- **Maximum 10 questions** - ideally 5-7 for a smooth UX
- **Quick to answer** - each question should take <5 seconds
- **No sensitive info** - we're not asking about income, credit score, etc.
- **Canadian context** - focus on factors relevant to Canadian cards/programs

---

## Desired Output

1. **Recommended question list** (5-10 questions) with:
   - Question text
   - Response options
   - What preference/weight it maps to
   - Why this question matters

2. **Questions we considered but cut** - and why (helps us defend our choices)

3. **Flow recommendation** - what order should questions appear?

4. **Sources** - what research/data supports these recommendations?

This will directly inform our questionnaire implementation in the app.
