import { PDFParse } from 'pdf-parse'
import { getData } from 'pdf-parse/worker'
import type { Transaction, StatementPeriod } from './types'

const STATEMENT_PERIOD_PATTERN =
  /STATEMENT\s+FROM\s+(\w+\s+\d{1,2}),?\s+(\d{4})\s+TO\s+(\w+\s+\d{1,2}),?\s+(\d{4})/i

// Fallback pattern for older format: "STATEMENT FROM NOV 05 TO DEC 4, 2025"
const STATEMENT_PERIOD_PATTERN_ALT =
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
  // Log first 500 chars to see what we're working with
  console.debug('[pdf-parser] Text preview for period extraction:', text.slice(0, 500))
  
  // Also search for any line containing "STATEMENT" to help debug
  const statementLines = text.split('\n').filter(line => line.toUpperCase().includes('STATEMENT'))
  console.debug('[pdf-parser] Lines containing "STATEMENT":', statementLines)
  
  // Try primary pattern first: "STATEMENT FROM DEC 05, 2025 TO JAN 5, 2026"
  let match = text.match(STATEMENT_PERIOD_PATTERN)
  console.debug('[pdf-parser] Primary regex match:', match)
  
  if (match) {
    // Format: "DEC 05" "2025" "JAN 5" "2026"
    const startYear = parseInt(match[2], 10)
    const endYear = parseInt(match[4], 10)
    const startDate = parseStatementDate(`${match[1]} ${startYear}`)
    const endDate = parseStatementDate(`${match[3]} ${endYear}`)
    
    console.debug('[pdf-parser] Parsed dates (primary):', { 
      startRaw: `${match[1]} ${startYear}`, startDate,
      endRaw: `${match[3]} ${endYear}`, endDate 
    })
    
    if (startDate && endDate) {
      const daysInPeriod =
        Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1
      console.debug('[pdf-parser] Final statement period:', { startDate, endDate, daysInPeriod })
      return { startDate, endDate, daysInPeriod }
    }
  }
  
  // Try fallback pattern: "STATEMENT FROM NOV 05 TO DEC 4, 2025"
  match = text.match(STATEMENT_PERIOD_PATTERN_ALT)
  console.debug('[pdf-parser] Fallback regex match:', match)
  
  if (!match) {
    console.debug('[pdf-parser] No statement period pattern found in text')
    return null
  }

  // Format: "NOV 05" "DEC 4" "2025" - year applies to end date
  // Start date may be in previous year if it's after the end date's month
  const year = parseInt(match[3], 10)
  const endDate = parseStatementDate(`${match[2]} ${year}`)
  
  console.debug('[pdf-parser] Parsed end date:', { raw: `${match[2]} ${year}`, parsed: endDate })
  
  if (!endDate) return null

  // First try parsing start date with the same year
  let startDate = parseStatementDate(`${match[1]} ${year}`)
  
  console.debug('[pdf-parser] Parsed start date (same year):', { raw: `${match[1]} ${year}`, parsed: startDate })
  
  if (!startDate) return null

  // If start date is after end date, start date is in the previous year
  // e.g., "DEC 5 TO JAN 4, 2025" means Dec 5, 2024 to Jan 4, 2025
  if (startDate > endDate) {
    console.debug('[pdf-parser] Start date after end date, adjusting to previous year')
    startDate = parseStatementDate(`${match[1]} ${year - 1}`)
    if (!startDate) return null
  }

  const daysInPeriod =
    Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1

  console.debug('[pdf-parser] Final statement period:', { startDate, endDate, daysInPeriod })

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
