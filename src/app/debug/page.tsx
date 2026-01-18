"use client"

import { useState } from 'react'
import cardsData from '@/data/cards.json'
import { scoreAllCards } from '@/lib/scorer'
import { calculateRewards } from '@/lib/rewards-calculator'
import { CATEGORIES } from '@/lib/types'
import type {
  CardScoreBreakdown,
  CreditCard,
  QuestionnaireAnswers,
  Transaction,
  Category,
  SpendingByCategory,
} from '@/lib/types'

type ParseResponse = {
  transactions: Transaction[]
  categorized: Record<string, Category>
  unknowns: Transaction[]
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

// Extended breakdown including category rewards
interface ExtendedCardBreakdown extends CardScoreBreakdown {
  categoryRewards: Record<Category, number>
}

// Pipeline visualization helpers
function PipelineStep({ label, done, active }: { label: string; done: boolean; active: boolean }) {
  return (
    <span
      style={{
        padding: '0.4rem 0.8rem',
        borderRadius: '4px',
        fontSize: '0.85em',
        fontWeight: 500,
        background: done ? '#c8e6c9' : active ? '#bbdefb' : '#e0e0e0',
        color: done ? '#2e7d32' : active ? '#1565c0' : '#666',
        border: active ? '2px solid #1565c0' : '2px solid transparent',
      }}
    >
      {done ? '✓ ' : ''}{label}
    </span>
  )
}

function Arrow() {
  return <span style={{ color: '#999' }}>→</span>
}

export default function DebugPage() {
  const [file, setFile] = useState<File | null>(null)
  const [answers, setAnswers] = useState<QuestionnaireAnswers>(DEFAULT_ANSWERS)
  const [parseResult, setParseResult] = useState<ParseResponse | null>(null)
  const [scores, setScores] = useState<ExtendedCardBreakdown[] | null>(null)
  const [expandedCard, setExpandedCard] = useState<string | null>(null)
  const [status, setStatus] = useState<string>('')
  const [error, setError] = useState<string>('')

  if (process.env.NODE_ENV === 'production') {
    return (
      <div style={{ padding: '2rem', fontFamily: 'system-ui' }}>
        Debug UI disabled in production.
      </div>
    )
  }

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
      const computedScores = scoreAllCards(cards, payload.spending as SpendingByCategory, answers)
      
      // Extend with category-by-category rewards breakdown
      const extendedScores: ExtendedCardBreakdown[] = computedScores.map((score) => {
        const rewardsResult = calculateRewards(score.card, payload.spending as SpendingByCategory)
        return {
          ...score,
          categoryRewards: rewardsResult.categoryBreakdown,
        }
      })
      
      setScores(extendedScores)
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
        maxWidth: '1200px',
        margin: '0 auto',
        fontFamily: 'system-ui',
      }}
    >
      <h1 style={{ marginBottom: '0.5rem' }}>Debug Card Match</h1>
      <p style={{ color: '#555', marginBottom: '1rem' }}>
        Upload a statement, set answers, and inspect the entire flow from parsing to card recommendations.
      </p>

      {/* Pipeline visualization */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center',
          marginBottom: '1.5rem',
          padding: '1rem',
          background: '#f7f7f7',
          borderRadius: '8px',
          flexWrap: 'wrap',
        }}
      >
        <PipelineStep label="1. PDF Upload" done={!!file} active={!file} />
        <Arrow />
        <PipelineStep label="2. Parse Transactions" done={!!parseResult} active={!!file && !parseResult} />
        <Arrow />
        <PipelineStep label="3. Categorize Merchants" done={!!parseResult} active={false} />
        <Arrow />
        <PipelineStep label="4. Calculate Spending" done={!!parseResult} active={false} />
        <Arrow />
        <PipelineStep label="5. Score Cards" done={!!scores} active={!!parseResult && !scores} />
        <Arrow />
        <PipelineStep label="6. Rank Results" done={!!scores} active={false} />
      </div>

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

          <h3>Unknown merchants ({parseResult.unknowns.length})</h3>
          {parseResult.unknowns.length > 0 ? (
            <ul>
              {parseResult.unknowns.map((tx, index) => (
                <li key={index}>
                  {tx.merchant} - {formatCurrency(tx.amount)} ({tx.date})
                </li>
              ))}
            </ul>
          ) : (
            <p>None - all merchants categorized!</p>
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
          <h2>Card ranking ({scores.length} cards after filtering)</h2>
          <p style={{ color: '#666', marginBottom: '1rem' }}>
            Click a card row to expand category breakdown and card details.
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>#</th>
                  <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Card</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Annual fee</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Raw rewards</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Net value</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Pref bonus</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Loyalty</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Network</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Goal</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd' }}>Final score</th>
                </tr>
              </thead>
              <tbody>
                {scores.map((result, index) => (
                  <>
                    <tr
                      key={result.card.id}
                      onClick={() =>
                        setExpandedCard(expandedCard === result.card.id ? null : result.card.id)
                      }
                      style={{
                        cursor: 'pointer',
                        background: expandedCard === result.card.id ? '#f0f7ff' : 'transparent',
                      }}
                    >
                      <td style={{ padding: '6px 8px' }}>{index + 1}</td>
                      <td style={{ padding: '6px 0' }}>
                        <strong>{result.card.name}</strong>
                        <br />
                        <span style={{ fontSize: '0.85em', color: '#666' }}>
                          {result.card.issuer} · {result.card.network.toUpperCase()} ·{' '}
                          {result.card.rewardType}
                        </span>
                      </td>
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
                      <td style={{ padding: '6px 0', textAlign: 'right', color: result.networkPenalty < 0 ? '#b00020' : 'inherit' }}>
                        {formatCurrency(result.networkPenalty)}
                      </td>
                      <td style={{ padding: '6px 0', textAlign: 'right' }}>
                        {formatCurrency(result.goalBonus)}
                      </td>
                      <td style={{ padding: '6px 0', textAlign: 'right', fontWeight: 600 }}>
                        {formatCurrency(result.finalScore)}
                      </td>
                    </tr>
                    {expandedCard === result.card.id && (
                      <tr key={`${result.card.id}-details`}>
                        <td colSpan={10} style={{ background: '#fafafa', padding: '1rem' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.5rem' }}>
                            {/* Category Rewards Breakdown */}
                            <div>
                              <h4 style={{ margin: '0 0 0.5rem' }}>Category Rewards (monthly)</h4>
                              <table style={{ width: '100%', fontSize: '0.9em' }}>
                                <thead>
                                  <tr>
                                    <th style={{ textAlign: 'left' }}>Category</th>
                                    <th style={{ textAlign: 'right' }}>Spend</th>
                                    <th style={{ textAlign: 'center' }}>×</th>
                                    <th style={{ textAlign: 'right' }}>Reward</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {CATEGORIES.map((cat) => (
                                    <tr key={cat}>
                                      <td>{cat}</td>
                                      <td style={{ textAlign: 'right' }}>
                                        {formatCurrency(parseResult?.spending[cat] ?? 0)}
                                      </td>
                                      <td style={{ textAlign: 'center', color: '#666' }}>
                                        {result.card.multipliers[cat]}x
                                      </td>
                                      <td style={{ textAlign: 'right' }}>
                                        {formatCurrency(result.categoryRewards[cat])}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>

                            {/* Card Multipliers */}
                            <div>
                              <h4 style={{ margin: '0 0 0.5rem' }}>Card Multipliers</h4>
                              <p style={{ fontSize: '0.85em', color: '#666', margin: '0 0 0.5rem' }}>
                                Point value: {result.card.pointValue} per point
                              </p>
                              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.9em' }}>
                                {CATEGORIES.map((cat) => (
                                  <li key={cat} style={{ color: result.card.multipliers[cat] > 1 ? '#0a558c' : '#666' }}>
                                    {cat}: {result.card.multipliers[cat]}x
                                    {result.card.multipliers[cat] > 1 && ' ★'}
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Card Perks */}
                            <div>
                              <h4 style={{ margin: '0 0 0.5rem' }}>Perks</h4>
                              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.9em' }}>
                                {Object.entries(result.card.perks).map(([perk, has]) => (
                                  <li key={perk} style={{ color: has ? '#2e7d32' : '#999' }}>
                                    {has ? '✓' : '✗'} {perk}
                                    {has && answers.mustHavePerks.includes(perk as typeof answers.mustHavePerks[number]) && (
                                      <span style={{ color: '#0a558c' }}> (selected)</span>
                                    )}
                                  </li>
                                ))}
                              </ul>
                              {result.card.loyaltyProgram && (
                                <p style={{ fontSize: '0.85em', marginTop: '0.5rem' }}>
                                  Loyalty: <strong>{result.card.loyaltyProgram}</strong>
                                  {answers.loyaltyPrograms.includes(result.card.loyaltyProgram) && (
                                    <span style={{ color: '#2e7d32' }}> (matched!)</span>
                                  )}
                                </p>
                              )}
                              {result.card.notes && (
                                <p style={{ fontSize: '0.85em', color: '#666', marginTop: '0.5rem' }}>
                                  Note: {result.card.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
