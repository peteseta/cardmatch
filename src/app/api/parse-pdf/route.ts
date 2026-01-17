import { NextRequest, NextResponse } from 'next/server'
import { parseRBCStatement } from '@/lib/pdf-parser'
import { categorizeTransactions } from '@/lib/categorizer'
import { calculateSpendingByCategory } from '@/lib/rewards-calculator'

export const runtime = 'nodejs'

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

export async function POST(request: NextRequest) {
  try {
    const contentLength = request.headers.get('content-length')
    if (contentLength && parseInt(contentLength) > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 5MB.' },
        { status: 413 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 5MB.' },
        { status: 413 }
      )
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Invalid file type. Only PDF files are accepted.' },
        { status: 400 }
      )
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const { transactions, period, monthlyMultiplier } = await parseRBCStatement(buffer)

    const { categorized, unknowns } = categorizeTransactions(transactions)

    const rawSpending = calculateSpendingByCategory(categorized)

    const spending: Record<string, number> = {}
    for (const [category, amount] of Object.entries(rawSpending)) {
      spending[category] = Math.round(amount * monthlyMultiplier * 100) / 100
    }

    return NextResponse.json({
      transactions,
      categorized: Object.fromEntries(categorized),
      unknowns,
      spending,
      statementPeriod: period
        ? {
            startDate: period.startDate.toISOString(),
            endDate: period.endDate.toISOString(),
            daysInPeriod: period.daysInPeriod,
          }
        : null,
      isNormalized: monthlyMultiplier !== 1,
    })
  } catch (error) {
    console.error('PDF parsing error:', error)
    return NextResponse.json({ error: 'Failed to parse PDF' }, { status: 500 })
  }
}
