import { PDFParse } from 'pdf-parse'
import { getData } from 'pdf-parse/worker'
import type { Transaction, StatementPeriod } from './types'

const STATEMENT_PERIOD_PATTERN =
  /STATEMENT\s+FROM\s+(\w+\s+\d{1,2})\s+TO\s+(\w+\s+\d{1,2}),?\s+(\d{4})/i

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

  // Format: "NOV 05" "DEC 4" "2025" - year is shared
  const year = match[3]
  const startDate = parseStatementDate(`${match[1]} ${year}`)
  const endDate = parseStatementDate(`${match[2]} ${year}`)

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

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()

    // Skip payment/credit lines (negative amounts)
    if (trimmed.includes('-$')) {
      continue
    }

    // Match transaction header: "NOV 04 NOV 05 MERCHANT NAME LOCATION"
    // Format: TRANS_DATE POSTING_DATE DESCRIPTION
    const headerMatch = trimmed.match(
      /^([A-Z]{3}\s+\d{1,2})\s+([A-Z]{3}\s+\d{1,2})\s+(.+)$/i
    )

    if (headerMatch) {
      const [, transDate, , merchant] = headerMatch

      // Look ahead for amount on subsequent lines (skip reference number line)
      for (let j = i + 1; j < Math.min(i + 3, lines.length); j++) {
        const amountLine = lines[j].trim()
        const amountMatch = amountLine.match(/^\$?([\d,]+\.\d{2})$/)

        if (amountMatch) {
          const amount = parseFloat(amountMatch[1].replace(',', ''))
          transactions.push({
            date: transDate.trim(),
            merchant: merchant.trim(),
            amount,
          })
          break
        }
      }
    }
  }

  return transactions
}

export async function parseRBCStatement(pdfBuffer: Buffer): Promise<ParseResult> {
  const parser = new PDFParse({ data: pdfBuffer })

  try {
    const { text } = await parser.getText()

    // const preview = text.slice(0, 2000)
    // console.debug('[pdf-parser] extracted text preview', {
    //   length: text.length,
    //   preview,
    // })

    const transactions = parseTransactions(text)
    const period = extractStatementPeriod(text)
    const monthlyMultiplier = getMonthlyMultiplier(period)

    return { transactions, period, monthlyMultiplier }
  } finally {
    await parser.destroy()
  }
}
