"use client"

import React, { useState } from 'react'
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

function ScoreBar({ value }: { value: number }) {
  const color = value >= 75 ? '#4caf50' : value >= 50 ? '#ff9800' : '#f44336'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'flex-end' }}>
      <span style={{ fontSize: '0.85em', minWidth: '24px', textAlign: 'right' }}>{value}</span>
      <div style={{ 
        width: '40px', 
        height: '8px', 
        background: '#e0e0e0', 
        borderRadius: '4px',
        overflow: 'hidden'
      }}>
        <div style={{ 
          width: `${value}%`, 
          height: '100%', 
          background: color,
          borderRadius: '4px'
        }} />
      </div>
    </div>
  )
}

// Combined result from multiple statements
interface CombinedParseResult {
  transactions: Transaction[]
  categorized: Record<string, Category>
  unknowns: Transaction[]
  spending: Record<Category, number>
  averageMonthlySpending: Record<Category, number>
  statementPeriods: Array<{
    startDate: string
    endDate: string
    daysInPeriod: number
  }>
  totalMonths: number
  fileCount: number
}

export default function DebugPage() {
  const [files, setFiles] = useState<File[]>([])
  const [answers, setAnswers] = useState<QuestionnaireAnswers>(DEFAULT_ANSWERS)
  const [parseResult, setParseResult] = useState<CombinedParseResult | null>(null)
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

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files
    if (selectedFiles) {
      setFiles((prev) => [...prev, ...Array.from(selectedFiles)])
    }
  }

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setStatus('')

    if (files.length === 0) {
      setError('Please select at least one PDF statement to upload.')
      return
    }

    try {
      const allResults: ParseResponse[] = []
      
      for (let i = 0; i < files.length; i++) {
        setStatus(`Parsing statement ${i + 1} of ${files.length}...`)
        const formData = new FormData()
        formData.set('file', files[i])

        const response = await fetch('/api/parse-pdf', {
          method: 'POST',
          body: formData,
        })
        const payload = (await response.json()) as ParseResponse & { error?: string }

        if (!response.ok) {
          setError(`Failed to parse PDF ${i + 1}: ${payload.error ?? 'Unknown error'}`)
          setStatus('')
          return
        }
        
        allResults.push(payload)
      }

      setStatus('Combining results...')

      // Merge all results
      const combinedTransactions: Transaction[] = []
      const combinedCategorized: Record<string, Category> = {}
      const combinedUnknowns: Transaction[] = []
      const combinedSpending: Record<Category, number> = {
        groceries: 0, dining: 0, gas: 0, travel: 0, transit: 0,
        streaming: 0, drugstore: 0, recurring: 0, other: 0
      }
      const statementPeriods: CombinedParseResult['statementPeriods'] = []
      let totalDays = 0

      for (const result of allResults) {
        combinedTransactions.push(...result.transactions)
        combinedUnknowns.push(...result.unknowns)
        
        // Merge categorized merchants
        Object.assign(combinedCategorized, result.categorized)
        
        // Sum spending
        for (const [category, amount] of Object.entries(result.spending)) {
          combinedSpending[category as Category] = (combinedSpending[category as Category] || 0) + amount
        }
        
        // Track statement periods
        if (result.statementPeriod) {
          statementPeriods.push(result.statementPeriod)
          totalDays += result.statementPeriod.daysInPeriod
        }
      }

      // Calculate total months (approximate: 30 days = 1 month)
      const totalMonths = Math.max(1, Math.round(totalDays / 30))
      
      // Calculate average monthly spending
      const averageMonthlySpending: Record<Category, number> = {} as Record<Category, number>
      for (const [category, total] of Object.entries(combinedSpending)) {
        averageMonthlySpending[category as Category] = Math.round((total / totalMonths) * 100) / 100
      }

      const combined: CombinedParseResult = {
        transactions: combinedTransactions,
        categorized: combinedCategorized,
        unknowns: combinedUnknowns,
        spending: combinedSpending,
        averageMonthlySpending,
        statementPeriods,
        totalMonths,
        fileCount: files.length,
      }

      setParseResult(combined)
      setStatus('Scoring cards...')

      const cards = cardsData as CreditCard[]
      // Use average monthly spending for scoring (this is what cards expect)
      const computedScores = scoreAllCards(cards, averageMonthlySpending as SpendingByCategory, answers)
      
      // Extend with category-by-category rewards breakdown
      const extendedScores: ExtendedCardBreakdown[] = computedScores.map((score) => {
        const rewardsResult = calculateRewards(score.card, averageMonthlySpending as SpendingByCategory)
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
    setFiles([])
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
        <PipelineStep label="1. PDF Upload" done={files.length > 0} active={files.length === 0} />
        <Arrow />
        <PipelineStep label="2. Parse Transactions" done={!!parseResult} active={files.length > 0 && !parseResult} />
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
              Statement PDFs (select multiple)
            </label>
            <input
              id="statement"
              type="file"
              accept="application/pdf"
              multiple
              onChange={handleFileChange}
            />
            {files.length > 0 && (
              <div style={{ marginTop: '0.5rem' }}>
                <p style={{ fontSize: '0.85em', color: '#666', marginBottom: '0.25rem' }}>
                  {files.length} file{files.length > 1 ? 's' : ''} selected:
                </p>
                <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.85em' }}>
                  {files.map((f, index) => (
                    <li key={index} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {f.name}
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(index)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#b00020',
                          cursor: 'pointer',
                          fontSize: '0.9em',
                          padding: '0 4px',
                        }}
                      >
                        remove
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
          <h2>Combined Statement Results</h2>
          <div style={{ 
            background: '#e3f2fd', 
            padding: '1rem', 
            borderRadius: '8px',
            marginBottom: '1rem'
          }}>
            <p style={{ margin: '0 0 0.5rem', fontWeight: 600 }}>
              {parseResult.fileCount} statement{parseResult.fileCount > 1 ? 's' : ''} analyzed, 
              covering approximately {parseResult.totalMonths} month{parseResult.totalMonths > 1 ? 's' : ''}
            </p>
            {parseResult.statementPeriods.length > 0 && (
              <div style={{ fontSize: '0.85em', color: '#666' }}>
                <p style={{ margin: '0 0 0.25rem' }}>Statement periods:</p>
                <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                  {parseResult.statementPeriods.map((period, index) => (
                    <li key={index}>
                      {new Date(period.startDate).toLocaleDateString()} → {new Date(period.endDate).toLocaleDateString()} ({period.daysInPeriod} days)
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <h3>Spending Summary</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', marginBottom: '1rem' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', borderBottom: '2px solid #ddd', padding: '8px 4px' }}>Category</th>
                  <th style={{ textAlign: 'right', borderBottom: '2px solid #ddd', padding: '8px 4px' }}>Total Spent</th>
                  <th style={{ textAlign: 'right', borderBottom: '2px solid #ddd', padding: '8px 4px', background: '#e8f5e9' }}>Avg Monthly</th>
                  <th style={{ textAlign: 'right', borderBottom: '2px solid #ddd', padding: '8px 4px', color: '#666' }}>Projected Annual</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(parseResult.spending).map(([category, total]) => (
                  <tr key={category}>
                    <td style={{ padding: '6px 4px', textTransform: 'capitalize' }}>{category}</td>
                    <td style={{ padding: '6px 4px', textAlign: 'right' }}>{formatCurrency(total)}</td>
                    <td style={{ padding: '6px 4px', textAlign: 'right', background: '#e8f5e9', fontWeight: 500 }}>
                      {formatCurrency(parseResult.averageMonthlySpending[category as Category])}
                    </td>
                    <td style={{ padding: '6px 4px', textAlign: 'right', color: '#666' }}>
                      {formatCurrency(parseResult.averageMonthlySpending[category as Category] * 12)}
                    </td>
                  </tr>
                ))}
                <tr style={{ fontWeight: 600, borderTop: '2px solid #ddd' }}>
                  <td style={{ padding: '8px 4px' }}>Total</td>
                  <td style={{ padding: '8px 4px', textAlign: 'right' }}>
                    {formatCurrency(Object.values(parseResult.spending).reduce((a, b) => a + b, 0))}
                  </td>
                  <td style={{ padding: '8px 4px', textAlign: 'right', background: '#e8f5e9' }}>
                    {formatCurrency(Object.values(parseResult.averageMonthlySpending).reduce((a, b) => a + b, 0))}
                  </td>
                  <td style={{ padding: '8px 4px', textAlign: 'right', color: '#666' }}>
                    {formatCurrency(Object.values(parseResult.averageMonthlySpending).reduce((a, b) => a + b, 0) * 12)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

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
          <p style={{ color: '#666', marginBottom: '0.5rem' }}>
            Click a card row to expand category breakdown and card details.
          </p>
          <p style={{ color: '#666', fontSize: '0.85em', marginBottom: '1rem' }}>
            <strong>Scoring weights:</strong> Rewards 50% | Preferences 30% | Goal 20%
          </p>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', borderBottom: '2px solid #ddd', padding: '8px 4px' }}>#</th>
                  <th style={{ textAlign: 'left', borderBottom: '2px solid #ddd', padding: '8px 4px' }}>Card</th>
                  <th style={{ textAlign: 'right', borderBottom: '2px solid #ddd', padding: '8px 4px' }}>Fee</th>
                  <th style={{ textAlign: 'right', borderBottom: '2px solid #ddd', padding: '8px 4px' }}>Net Value</th>
                  <th style={{ textAlign: 'center', borderBottom: '2px solid #ddd', padding: '8px 4px', background: '#f5f5f5' }} colSpan={3}>
                    Component Scores (0-100)
                  </th>
                  <th style={{ textAlign: 'right', borderBottom: '2px solid #ddd', padding: '8px 4px', background: '#e3f2fd' }}>Match</th>
                </tr>
                <tr>
                  <th style={{ borderBottom: '1px solid #ddd' }}></th>
                  <th style={{ borderBottom: '1px solid #ddd' }}></th>
                  <th style={{ borderBottom: '1px solid #ddd' }}></th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', fontSize: '0.8em', color: '#666' }}>(CAD/yr)</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', fontSize: '0.75em', color: '#666', background: '#f5f5f5', padding: '4px' }}>Rewards</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', fontSize: '0.75em', color: '#666', background: '#f5f5f5', padding: '4px' }}>Prefs</th>
                  <th style={{ textAlign: 'right', borderBottom: '1px solid #ddd', fontSize: '0.75em', color: '#666', background: '#f5f5f5', padding: '4px' }}>Goal</th>
                  <th style={{ borderBottom: '1px solid #ddd', background: '#e3f2fd' }}></th>
                </tr>
              </thead>
              <tbody>
                {scores.map((result, index) => (
                  <React.Fragment key={result.card.id}>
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
                      <td style={{ padding: '10px 4px', fontWeight: 600, color: index === 0 ? '#1565c0' : '#333' }}>
                        {index + 1}
                      </td>
                      <td style={{ padding: '10px 4px' }}>
                        <strong>{result.card.name}</strong>
                        {result.networkWarning && (
                          <span style={{ 
                            marginLeft: '0.5rem', 
                            color: '#b00020', 
                            fontSize: '0.75em',
                            background: '#ffebee',
                            padding: '2px 6px',
                            borderRadius: '4px'
                          }}>
                            Amex not accepted
                          </span>
                        )}
                        <br />
                        <span style={{ fontSize: '0.85em', color: '#666' }}>
                          {result.card.issuer} · {result.card.network.toUpperCase()} · {result.card.rewardType}
                        </span>
                      </td>
                      <td style={{ padding: '10px 4px', textAlign: 'right', color: result.card.annualFee === 0 ? '#2e7d32' : '#666' }}>
                        {result.card.annualFee === 0 ? 'Free' : formatCurrency(result.card.annualFee)}
                      </td>
                      <td style={{ padding: '10px 4px', textAlign: 'right', fontWeight: 500 }}>
                        <span style={{ color: result.netValue >= 0 ? '#2e7d32' : '#b00020' }}>
                          {formatCurrency(result.netValue)}
                        </span>
                      </td>
                      <td style={{ padding: '10px 4px', textAlign: 'right', background: '#f5f5f5' }}>
                        <ScoreBar value={result.rewardsScore} />
                      </td>
                      <td style={{ padding: '10px 4px', textAlign: 'right', background: '#f5f5f5' }}>
                        <ScoreBar value={result.preferenceScore} />
                      </td>
                      <td style={{ padding: '10px 4px', textAlign: 'right', background: '#f5f5f5' }}>
                        <ScoreBar value={result.goalScore} />
                      </td>
                      <td style={{ 
                        padding: '10px 4px', 
                        textAlign: 'right', 
                        fontWeight: 700, 
                        fontSize: '1.1em',
                        background: '#e3f2fd',
                        color: '#1565c0'
                      }}>
                        {result.matchScore}%
                      </td>
                    </tr>
                    {expandedCard === result.card.id && (
                      <tr key={`${result.card.id}-details`}>
                        <td colSpan={8} style={{ background: '#fafafa', padding: '1.5rem' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1.5rem' }}>
                            {/* Score Breakdown */}
                            <div>
                              <h4 style={{ margin: '0 0 0.75rem', color: '#1565c0' }}>Score Breakdown</h4>
                              <div style={{ fontSize: '0.9em' }}>
                                <div style={{ marginBottom: '0.5rem' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                                    <span>Rewards (50%)</span>
                                    <strong>{result.rewardsScore}</strong>
                                  </div>
                                  <div style={{ background: '#e0e0e0', height: '6px', borderRadius: '3px' }}>
                                    <div style={{ 
                                      background: '#4caf50', 
                                      height: '100%', 
                                      width: `${result.rewardsScore}%`,
                                      borderRadius: '3px'
                                    }} />
                                  </div>
                                </div>
                                <div style={{ marginBottom: '0.5rem' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                                    <span>Preferences (30%)</span>
                                    <strong>{result.preferenceScore}</strong>
                                  </div>
                                  <div style={{ background: '#e0e0e0', height: '6px', borderRadius: '3px' }}>
                                    <div style={{ 
                                      background: '#2196f3', 
                                      height: '100%', 
                                      width: `${result.preferenceScore}%`,
                                      borderRadius: '3px'
                                    }} />
                                  </div>
                                </div>
                                <div style={{ marginBottom: '0.75rem' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                                    <span>Goal Fit (20%)</span>
                                    <strong>{result.goalScore}</strong>
                                  </div>
                                  <div style={{ background: '#e0e0e0', height: '6px', borderRadius: '3px' }}>
                                    <div style={{ 
                                      background: '#ff9800', 
                                      height: '100%', 
                                      width: `${result.goalScore}%`,
                                      borderRadius: '3px'
                                    }} />
                                  </div>
                                </div>
                                <div style={{ 
                                  borderTop: '1px solid #ddd', 
                                  paddingTop: '0.5rem',
                                  display: 'flex',
                                  justifyContent: 'space-between'
                                }}>
                                  <span style={{ fontWeight: 600 }}>Match Score</span>
                                  <strong style={{ color: '#1565c0', fontSize: '1.1em' }}>{result.matchScore}%</strong>
                                </div>
                              </div>
                              <p style={{ fontSize: '0.75em', color: '#666', marginTop: '0.75rem' }}>
                                Raw rewards: {formatCurrency(result.rawRewards)}/yr
                              </p>
                            </div>

                            {/* Category Rewards Breakdown */}
                            <div>
                              <h4 style={{ margin: '0 0 0.75rem' }}>Category Rewards (monthly)</h4>
                              <table style={{ width: '100%', fontSize: '0.85em' }}>
                                <thead>
                                  <tr>
                                    <th style={{ textAlign: 'left', paddingBottom: '4px' }}>Category</th>
                                    <th style={{ textAlign: 'right', paddingBottom: '4px' }}>Spend</th>
                                    <th style={{ textAlign: 'center', paddingBottom: '4px' }}>Rate</th>
                                    <th style={{ textAlign: 'right', paddingBottom: '4px' }}>Earn</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {CATEGORIES.map((cat) => (
                                    <tr key={cat} style={{ 
                                      background: result.card.multipliers[cat] > 1 ? '#e8f5e9' : 'transparent'
                                    }}>
                                      <td style={{ padding: '2px 0' }}>{cat}</td>
                                      <td style={{ textAlign: 'right', padding: '2px 0' }}>
                                        {formatCurrency(parseResult?.spending[cat] ?? 0)}
                                      </td>
                                      <td style={{ 
                                        textAlign: 'center', 
                                        padding: '2px 0',
                                        color: result.card.multipliers[cat] > 1 ? '#2e7d32' : '#666',
                                        fontWeight: result.card.multipliers[cat] > 1 ? 600 : 400
                                      }}>
                                        {result.card.multipliers[cat]}x
                                      </td>
                                      <td style={{ textAlign: 'right', padding: '2px 0' }}>
                                        {formatCurrency(result.categoryRewards[cat])}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>

                            {/* Card Multipliers */}
                            <div>
                              <h4 style={{ margin: '0 0 0.75rem' }}>Card Details</h4>
                              <p style={{ fontSize: '0.85em', color: '#666', margin: '0 0 0.5rem' }}>
                                Point value: <strong>${result.card.pointValue}</strong> per point
                              </p>
                              <p style={{ fontSize: '0.85em', margin: '0 0 0.5rem' }}>
                                <strong>Best categories:</strong>
                              </p>
                              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.85em' }}>
                                {CATEGORIES
                                  .filter((cat) => result.card.multipliers[cat] > 1)
                                  .sort((a, b) => result.card.multipliers[b] - result.card.multipliers[a])
                                  .map((cat) => (
                                    <li key={cat} style={{ color: '#2e7d32' }}>
                                      {cat}: {result.card.multipliers[cat]}x
                                    </li>
                                  ))}
                              </ul>
                              {result.card.notes && (
                                <p style={{ fontSize: '0.8em', color: '#666', marginTop: '0.75rem', fontStyle: 'italic' }}>
                                  {result.card.notes}
                                </p>
                              )}
                            </div>

                            {/* Card Perks */}
                            <div>
                              <h4 style={{ margin: '0 0 0.75rem' }}>Perks</h4>
                              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.85em' }}>
                                {Object.entries(result.card.perks)
                                  .filter(([, has]) => has)
                                  .map(([perk]) => (
                                    <li key={perk} style={{ color: '#2e7d32' }}>
                                      {perk}
                                      {answers.mustHavePerks.includes(perk as typeof answers.mustHavePerks[number]) && (
                                        <span style={{ color: '#1565c0', fontWeight: 600 }}> (wanted)</span>
                                      )}
                                    </li>
                                  ))}
                              </ul>
                              {result.card.loyaltyProgram && (
                                <p style={{ fontSize: '0.85em', marginTop: '0.75rem' }}>
                                  Loyalty: <strong>{result.card.loyaltyProgram}</strong>
                                  {answers.loyaltyPrograms.includes(result.card.loyaltyProgram) && (
                                    <span style={{ color: '#2e7d32', fontWeight: 600 }}> (matched!)</span>
                                  )}
                                </p>
                              )}
                              {result.networkWarning && (
                                <p style={{ 
                                  fontSize: '0.85em', 
                                  marginTop: '0.75rem', 
                                  color: '#b00020',
                                  background: '#ffebee',
                                  padding: '0.5rem',
                                  borderRadius: '4px'
                                }}>
                                  Amex not accepted at discount grocers (Costco, No Frills, etc.)
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
