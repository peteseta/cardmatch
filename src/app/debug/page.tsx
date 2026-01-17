"use client"

import { useState } from 'react'
import cardsData from '@/data/cards.json'
import { scoreAllCards } from '@/lib/scorer'
import type {
  CardScoreBreakdown,
  CreditCard,
  QuestionnaireAnswers,
  Transaction,
  Category,
} from '@/lib/types'

type ParseResponse = {
  transactions: Transaction[]
  categorized: Record<string, Category>
  unknowns: string[]
  spending: Record<Category, number>
  statementPeriod:
    | {
        startDate: string
        endDate: string
        daysInPeriod: number
      }
    | null
  isNormalized: boolean
}

const PERK_OPTIONS: QuestionnaireAnswers['mustHavePerks'] = [
  'loungeAccess',
  'noForeignFees',
  'mobileInsurance',
  'travelInsurance',
  'roadside',
]

const LOYALTY_OPTIONS: QuestionnaireAnswers['loyaltyPrograms'] = [
  'aeroplan',
  'pcOptimum',
  'scenePlus',
  'airMiles',
]

const DEFAULT_ANSWERS: QuestionnaireAnswers = {
  goal: 'rewards',
  feeTolerance: 'worthIt',
  rewardType: 'flexible',
  groceryStore: 'mixed',
  mustHavePerks: [],
  loyaltyPrograms: [],
}

const formatCurrency = (value: number) =>
  value.toLocaleString('en-CA', { style: 'currency', currency: 'CAD' })

export default function DebugPage() {
  if (process.env.NODE_ENV === 'production') {
    return (
      <div style={{ padding: '2rem', fontFamily: 'system-ui' }}>
        Debug UI disabled in production.
      </div>
    )
  }

  const [file, setFile] = useState<File | null>(null)
  const [answers, setAnswers] = useState<QuestionnaireAnswers>(DEFAULT_ANSWERS)
  const [parseResult, setParseResult] = useState<ParseResponse | null>(null)
  const [scores, setScores] = useState<CardScoreBreakdown[] | null>(null)
  const [status, setStatus] = useState<string>('')
  const [error, setError] = useState<string>('')

  const handleAnswerChange = <K extends keyof QuestionnaireAnswers>(
    key: K,
    value: QuestionnaireAnswers[K]
  ) => {
    setAnswers((prev) => ({ ...prev, [key]: value }))
  }

  const handleToggleValue = <T extends string>(
    key: 'mustHavePerks' | 'loyaltyPrograms',
    value: T
  ) => {
    setAnswers((prev) => {
      const current = prev[key] as T[]
      const exists = current.includes(value)
      const updated = exists
        ? current.filter((item) => item !== value)
        : [...current, value]

      return { ...prev, [key]: updated }
    })
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setStatus('')

    if (!file) {
      setError('Please select a PDF statement to upload.')
      return
    }

    try {
      setStatus('Parsing statement...')
      const formData = new FormData()
      formData.set('file', file)

      const response = await fetch('/api/parse-pdf', {
        method: 'POST',
        body: formData,
      })
      const payload = (await response.json()) as ParseResponse & { error?: string }

      if (!response.ok) {
        setError(payload.error ?? 'Failed to parse PDF.')
        setStatus('')
        return
      }

      setParseResult(payload)
      setStatus('Scoring cards...')

      const cards = cardsData as CreditCard[]
      const computedScores = scoreAllCards(cards, payload.spending, answers)
      setScores(computedScores)
      setStatus('Done.')
    } catch (err) {
      console.error(err)
      setError('Unexpected error while running analysis.')
      setStatus('')
    }
  }

  const handleReset = () => {
    setFile(null)
    setParseResult(null)
    setScores(null)
    setStatus('')
    setError('')
  }

  return (
    <div
      style={{
        padding: '2rem',
        maxWidth: '1100px',
        margin: '0 auto',
        fontFamily: 'system-ui',
      }}
    >
      <h1 style={{ marginBottom: '0.5rem' }}>Debug Card Match</h1>
      <p style={{ color: '#555', marginBottom: '1.5rem' }}>
        Upload a statement, set answers, and inspect parsing + scoring output.
      </p>

      <form onSubmit={handleSubmit} style={{ marginBottom: '2rem' }}>
        <fieldset style={{ border: '1px solid #ddd', padding: '1rem' }}>
          <legend style={{ padding: '0 0.5rem' }}>Inputs</legend>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontWeight: 600 }} htmlFor="statement">
              Statement PDF
            </label>
            <input
              id="statement"
              type="file"
              accept="application/pdf"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </div>

          <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <label>
              Goal
              <select
                value={answers.goal}
                onChange={(event) =>
                  handleAnswerChange('goal', event.target.value as QuestionnaireAnswers['goal'])
                }
              >
                <option value="rewards">Rewards</option>
                <option value="interest">Low interest</option>
                <option value="build">Build credit</option>
                <option value="newcomer">Newcomer</option>
              </select>
            </label>

            <label>
              Fee tolerance
              <select
                value={answers.feeTolerance}
                onChange={(event) =>
                  handleAnswerChange(
                    'feeTolerance',
                    event.target.value as QuestionnaireAnswers['feeTolerance']
                  )
                }
              >
                <option value="none">No fee</option>
                <option value="worthIt">Worth it</option>
                <option value="premium">Premium</option>
              </select>
            </label>

            <label>
              Reward type
              <select
                value={answers.rewardType}
                onChange={(event) =>
                  handleAnswerChange(
                    'rewardType',
                    event.target.value as QuestionnaireAnswers['rewardType']
                  )
                }
              >
                <option value="cashback">Cashback</option>
                <option value="travel">Travel points</option>
                <option value="flexible">Flexible</option>
              </select>
            </label>

            <label>
              Grocery store
              <select
                value={answers.groceryStore}
                onChange={(event) =>
                  handleAnswerChange(
                    'groceryStore',
                    event.target.value as QuestionnaireAnswers['groceryStore']
                  )
                }
              >
                <option value="discount">Discount</option>
                <option value="standard">Standard</option>
                <option value="mixed">Mixed</option>
              </select>
            </label>

          </div>

          <div style={{ marginTop: '1rem', display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <div>
              <p style={{ marginBottom: '0.5rem', fontWeight: 600 }}>Must-have perks</p>
              {PERK_OPTIONS.map((perk) => (
                <label key={perk} style={{ display: 'block' }}>
                  <input
                    type="checkbox"
                    checked={answers.mustHavePerks.includes(perk)}
                    onChange={() => handleToggleValue('mustHavePerks', perk)}
                  />{' '}
                  {perk}
                </label>
              ))}
            </div>

            <div>
              <p style={{ marginBottom: '0.5rem', fontWeight: 600 }}>Loyalty programs</p>
              {LOYALTY_OPTIONS.map((program) => (
                <label key={program} style={{ display: 'block' }}>
                  <input
                    type="checkbox"
                    checked={answers.loyaltyPrograms.includes(program)}
                    onChange={() => handleToggleValue('loyaltyPrograms', program)}
                  />{' '}
                  {program}
                </label>
              ))}
            </div>
          </div>

          <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
            <button type="submit">Run analysis</button>
            <button type="button" onClick={handleReset}>
              Clear results
            </button>
          </div>
        </fieldset>
      </form>

      {status && (
        <p style={{ marginBottom: '1rem', fontWeight: 600, color: '#0a558c' }}>{status}</p>
      )}
      {error && (
        <p style={{ marginBottom: '1rem', fontWeight: 600, color: '#b00020' }}>{error}</p>
      )}

      {parseResult && (
        <section style={{ marginBottom: '2rem' }}>
          <h2>Parsed statement</h2>
          <p>
            Statement period:{' '}
            {parseResult.statementPeriod
              ? `${parseResult.statementPeriod.startDate} → ${parseResult.statementPeriod.endDate}`
              : 'Not detected'}{' '}
            ({parseResult.statementPeriod?.daysInPeriod ?? 'n/a'} days)
          </p>
          <p>Normalized: {parseResult.isNormalized ? 'Yes' : 'No'}</p>

          <h3>Spending summary</h3>
          <ul>
            {Object.entries(parseResult.spending).map(([category, amount]) => (
              <li key={category}>
                {category}: {formatCurrency(amount)}
              </li>
            ))}
          </ul>

          <h3>Unknown merchants</h3>
          {parseResult.unknowns.length > 0 ? (
            <ul>
              {parseResult.unknowns.map((merchant) => (
                <li key={merchant}>{merchant}</li>
              ))}
            </ul>
          ) : (
            <p>None</p>
          )}

          <h3>Transactions</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Date</th>
                  <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Merchant</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {parseResult.transactions.map((transaction, index) => (
                  <tr key={`${transaction.merchant}-${index}`}>
                    <td style={{ padding: '4px 0' }}>{transaction.date}</td>
                    <td style={{ padding: '4px 0' }}>{transaction.merchant}</td>
                    <td style={{ padding: '4px 0', textAlign: 'right' }}>
                      {formatCurrency(transaction.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3>Merchant categorization</h3>
          <pre style={{ background: '#f7f7f7', padding: '1rem', overflowX: 'auto' }}>
            {JSON.stringify(parseResult.categorized, null, 2)}
          </pre>
        </section>
      )}

      {scores && (
        <section>
          <h2>Card ranking</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Card</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Annual fee</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Raw rewards</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Net value</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Preference bonus</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Loyalty bonus</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Network penalty</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Goal bonus</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Final score</th>
                </tr>
              </thead>
              <tbody>
                {scores.map((result) => (
                  <tr key={result.card.id}>
                    <td style={{ padding: '6px 0' }}>{result.card.name}</td>
                    <td style={{ padding: '6px 0', textAlign: 'right' }}>
                      {formatCurrency(result.card.annualFee)}
                    </td>
                    <td style={{ padding: '6px 0', textAlign: 'right' }}>
                      {formatCurrency(result.rawRewards)}
                    </td>
                    <td style={{ padding: '6px 0', textAlign: 'right' }}>
                      {formatCurrency(result.netValue)}
                    </td>
                    <td style={{ padding: '6px 0', textAlign: 'right' }}>
                      {formatCurrency(result.preferenceBonus)}
                    </td>
                    <td style={{ padding: '6px 0', textAlign: 'right' }}>
                      {formatCurrency(result.loyaltyBonus)}
                    </td>
                    <td style={{ padding: '6px 0', textAlign: 'right' }}>
                      {formatCurrency(result.networkPenalty)}
                    </td>
                    <td style={{ padding: '6px 0', textAlign: 'right' }}>
                      {formatCurrency(result.goalBonus)}
                    </td>
                    <td style={{ padding: '6px 0', textAlign: 'right', fontWeight: 600 }}>
                      {formatCurrency(result.finalScore)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
