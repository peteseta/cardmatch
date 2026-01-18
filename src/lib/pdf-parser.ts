import { PDFParse } from 'pdf-parse'
import { getData } from 'pdf-parse/worker'
import type { Transaction, StatementPeriod } from './types'

const STATEMENT_PERIOD_PATTERN =
  /Statement\s+Period[:\s]+(\w+\s+\d{1,2},?\s+\d{4})\s+to\s+(\w+\s+\d{1,2},?\s+\d{4})/i

export function getPdfWorkerDataUrl(): string {
  return getData()
}

PDFParse.setWorker(getPdfWorkerDataUrl())

export interface ParseResult {
  transactions: Transaction[]
  period: StatementPeriod | null
  monthlyMultiplier: number
}

function parseStatementDate(dateStr: string): Date | null {
  const cleaned = dateStr.replace(',', '')
  const parsed = new Date(cleaned)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function extractStatementPeriod(text: string): StatementPeriod | null {
  const match = text.match(STATEMENT_PERIOD_PATTERN)
  if (!match) return null

  const startDate = parseStatementDate(match[1])
  const endDate = parseStatementDate(match[2])

  if (!startDate || !endDate) return null

  const daysInPeriod =
    Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1

  return { startDate, endDate, daysInPeriod }
}

export function getMonthlyMultiplier(period: StatementPeriod | null): number {
  if (!period) return 1
  const DAYS_IN_MONTH = 30.44
  return DAYS_IN_MONTH / period.daysInPeriod
}

export function parseTransactions(text: string): Transaction[] {
  const transactions: Transaction[] = []
  const lines = text.split('\n')

  for (const line of lines) {
    const trimmed = line.trim()

    if (trimmed.includes('-$')) {
      continue
    }

    const match = trimmed.match(/^([A-Z][a-z]{2}\s+\d{1,2})\s+(.+?)\s+\$?([\d,]+\.\d{2})$/)

    if (match) {
      const [, date, merchant, amountStr] = match
      const amount = parseFloat(amountStr.replace(',', ''))

      transactions.push({
        date: date.trim(),
        merchant: merchant.trim(),
        amount,
      })
    }
  }

  return transactions
}

export async function parseRBCStatement(pdfBuffer: Buffer): Promise<ParseResult> {
  const parser = new PDFParse({ data: pdfBuffer })

  try {
    const { text } = await parser.getText()
    const preview = text.slice(0, 2000)

    console.debug('[pdf-parser] extracted text preview', {
      length: text.length,
      preview,
    })

    const transactions = parseTransactions(text)
    const period = extractStatementPeriod(text)
    const monthlyMultiplier = getMonthlyMultiplier(period)

    return { transactions, period, monthlyMultiplier }
  } finally {
    await parser.destroy()
  }
}
