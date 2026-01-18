/**
 * @fileoverview PDF statement parser for RBC credit card statements.
 * 
 * This module extracts transaction data and statement period information
 * from RBC credit card PDF statements. It handles text extraction, 
 * transaction parsing, and period normalization.
 * 
 * @module lib/pdf-parser
 * 
 * @example
 * ```typescript
 * import { parseRBCStatement } from '@/lib/pdf-parser'
 * 
 * const pdfBuffer = await file.arrayBuffer()
 * const { transactions, period, monthlyMultiplier } = await parseRBCStatement(Buffer.from(pdfBuffer))
 * 
 * // Normalize spending to monthly amounts
 * const monthlySpending = actualSpending * monthlyMultiplier
 * ```
 */

import { PDFParse } from 'pdf-parse'
import { getData } from 'pdf-parse/worker'
import type { Transaction, StatementPeriod } from './types'

/**
 * Primary regex pattern for statement period extraction.
 * Matches format: "STATEMENT FROM DEC 05, 2025 TO JAN 5, 2026"
 * (Both dates have explicit years)
 */
const STATEMENT_PERIOD_PATTERN =
  /STATEMENT\s+FROM\s+(\w+\s+\d{1,2}),?\s+(\d{4})\s+TO\s+(\w+\s+\d{1,2}),?\s+(\d{4})/i

/**
 * Fallback regex pattern for older statement format.
 * Matches format: "STATEMENT FROM NOV 05 TO DEC 4, 2025"
 * (Single year at end, applies to both dates)
 */
const STATEMENT_PERIOD_PATTERN_ALT =
  /STATEMENT\s+FROM\s+(\w+\s+\d{1,2})\s+TO\s+(\w+\s+\d{1,2}),?\s+(\d{4})/i

/**
 * Returns the PDF.js worker data URL for client-side PDF parsing.
 * Required for pdf-parse library initialization.
 * 
 * @returns Data URL for the PDF.js worker
 */
export function getPdfWorkerDataUrl(): string {
  return getData()
}

// Initialize PDF parser with worker
PDFParse.setWorker(getPdfWorkerDataUrl())

/**
 * Result of parsing a PDF statement.
 */
export interface ParseResult {
  /** Array of parsed transactions */
  transactions: Transaction[]
  /** Statement period metadata, or null if not detected */
  period: StatementPeriod | null
  /** Multiplier to normalize spending to monthly amounts */
  monthlyMultiplier: number
}

/**
 * Parses a date string like "NOV 05 2025" into a Date object.
 * 
 * @internal
 * @param dateStr - Date string in format "MMM DD YYYY"
 * @returns Parsed Date object, or null if parsing fails
 */
function parseStatementDate(dateStr: string): Date | null {
  const cleaned = dateStr.replace(',', '')
  const parsed = new Date(cleaned)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

/**
 * Extracts the statement period from PDF text.
 * 
 * @description
 * Supports two formats:
 * 1. Modern: "STATEMENT FROM DEC 05, 2025 TO JAN 5, 2026" (explicit years)
 * 2. Legacy: "STATEMENT FROM NOV 05 TO DEC 4, 2025" (single year)
 * 
 * For legacy format with year-boundary statements (e.g., Dec to Jan),
 * automatically adjusts the start date to the previous year.
 * 
 * @param text - Full text extracted from the PDF
 * @returns Statement period with start/end dates and day count, or null if not found
 * 
 * @example
 * ```typescript
 * const period = extractStatementPeriod(pdfText)
 * if (period) {
 *   console.log(`${period.startDate} to ${period.endDate}`)
 *   console.log(`${period.daysInPeriod} days`)
 * }
 * ```
 */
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

/**
 * Calculates the multiplier to normalize spending to a full month.
 * 
 * @description
 * If a statement covers 15 days, the multiplier would be ~2.03 (30.44/15)
 * to project the spending to a full month.
 * 
 * Uses 30.44 days as the average month length (365.25/12).
 * 
 * @param period - Statement period, or null if unknown
 * @returns Multiplier to convert statement spending to monthly estimate.
 *          Returns 1 if period is null (assumes full month).
 * 
 * @example
 * ```typescript
 * const multiplier = getMonthlyMultiplier({ daysInPeriod: 15, ... })
 * // multiplier ≈ 2.03
 * const monthlySpending = statementSpending * multiplier
 * ```
 */
export function getMonthlyMultiplier(period: StatementPeriod | null): number {
  if (!period) return 1
  const DAYS_IN_MONTH = 30.44
  return DAYS_IN_MONTH / period.daysInPeriod
}

/**
 * Parses individual transactions from PDF text.
 * 
 * @description
 * Extracts transactions from RBC statement format:
 * ```
 * NOV 04 NOV 05 MERCHANT NAME LOCATION
 * Reference: 12345678
 * $123.45
 * ```
 * 
 * Skips payment/credit lines (negative amounts with -$).
 * 
 * @param text - Full text extracted from the PDF
 * @returns Array of parsed transactions
 * 
 * @example
 * ```typescript
 * const transactions = parseRBCTransactions(pdfText)
 * // [{ date: "NOV 04", merchant: "LOBLAWS #1234", amount: 125.50 }, ...]
 * ```
 */
export function parseRBCTransactions(text: string): Transaction[] {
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

/**
 * Parses an RBC credit card statement PDF.
 * 
 * @description
 * Main entry point for PDF parsing. Extracts text from the PDF,
 * parses transactions and statement period, and calculates the
 * monthly normalization multiplier.
 * 
 * @param pdfBuffer - Buffer containing the PDF file data
 * @returns Parsed transactions, period metadata, and monthly multiplier
 * @throws Error if PDF parsing fails
 * 
 * @example
 * ```typescript
 * // In an API route or server component
 * const file = formData.get('file') as File
 * const bytes = await file.arrayBuffer()
 * const buffer = Buffer.from(bytes)
 * 
 * const { transactions, period, monthlyMultiplier } = await parseRBCStatement(buffer)
 * 
 * // Calculate normalized monthly spending
 * const totalSpending = transactions.reduce((sum, tx) => sum + tx.amount, 0)
 * const monthlySpending = totalSpending * monthlyMultiplier
 * ```
 */
export async function parseRBCStatement(pdfBuffer: Buffer): Promise<ParseResult> {
  const parser = new PDFParse({ data: pdfBuffer })

  try {
    const { text } = await parser.getText()

    const transactions = parseRBCTransactions(text)
    const period = extractStatementPeriod(text)
    const monthlyMultiplier = getMonthlyMultiplier(period)

    return { transactions, period, monthlyMultiplier }
  } finally {
    await parser.destroy()
  }
}
