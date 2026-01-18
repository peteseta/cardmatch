/**
 * @fileoverview Merchant categorization engine.
 * 
 * This module categorizes transaction merchants into spending categories
 * using a lookup table of known merchants. Unknown merchants are returned
 * separately for optional LLM categorization.
 * 
 * @module lib/categorizer
 * 
 * @example
 * ```typescript
 * import { categorizeTransactions, categorizeMerchant } from '@/lib/categorizer'
 * 
 * // Single merchant lookup
 * const category = categorizeMerchant('UBER EATS') // returns 'dining'
 * 
 * // Batch categorization
 * const { categorized, unknowns } = categorizeTransactions(transactions)
 * ```
 */

import merchantsData from '@/data/merchants.json'
import type { Transaction, Category } from './types'

/** Merchant name to category lookup table */
const merchants: Record<string, Category> = merchantsData as Record<string, Category>

/** 
 * Merchant keys sorted by length (longest first) for substring matching.
 * This ensures more specific matches take precedence.
 */
const sortedMerchantKeys = Object.keys(merchants).sort((a, b) => b.length - a.length)

/** 
 * Minimum length for substring matching.
 * Shorter keys use word-boundary matching to avoid false positives.
 */
const MIN_SUBSTRING_LENGTH = 5

/**
 * Categorizes a single merchant name into a spending category.
 * 
 * @description
 * Uses a two-phase matching strategy:
 * 1. Exact match (case-insensitive) against the merchant lookup table
 * 2. Substring/pattern match for partial merchant names
 * 
 * For short merchant keys (< 5 chars), uses word boundary matching
 * to avoid false positives (e.g., "GAS" shouldn't match "VEGAS").
 * 
 * @param merchantName - The merchant name from the transaction
 * @returns The spending category, or null if merchant is unknown
 * 
 * @example
 * ```typescript
 * categorizeMerchant('LOBLAWS #1234 VANCOUVER')  // returns 'groceries'
 * categorizeMerchant('UBER EATS')                 // returns 'dining'
 * categorizeMerchant('RANDOM STORE XYZ')          // returns null
 * ```
 */
export function categorizeMerchant(merchantName: string): Category | null {
  const normalized = merchantName.toUpperCase().trim()

  // Phase 1: Exact match
  if (merchants[normalized]) {
    return merchants[normalized]
  }

  // Phase 2: Substring/pattern match
  for (const key of sortedMerchantKeys) {
    if (key.length >= MIN_SUBSTRING_LENGTH) {
      // Long keys: simple substring match
      if (normalized.includes(key)) {
        return merchants[key]
      }
    } else {
      // Short keys: word boundary match to avoid false positives
      const pattern = new RegExp(`(^|[^A-Z0-9])${key}([^A-Z0-9]|$)`)
      if (pattern.test(normalized)) {
        return merchants[key]
      }
    }
  }

  return null
}

/**
 * A transaction with its assigned category.
 */
interface CategorizedTransaction extends Transaction {
  /** The spending category assigned to this transaction */
  category: Category
}

/**
 * Result of batch transaction categorization.
 */
interface CategorizeResult {
  /** 
   * Map of category to transactions in that category.
   * Each transaction includes the assigned category.
   */
  categorized: Map<Category, CategorizedTransaction[]>
  /** 
   * Transactions that could not be categorized.
   * These may be passed to LLM for categorization.
   */
  unknowns: Transaction[]
}

/**
 * Categorizes an array of transactions into spending categories.
 * 
 * @description
 * Processes each transaction through the merchant categorization engine.
 * Successfully categorized transactions are grouped by category.
 * Unknown merchants are collected separately for optional LLM processing.
 * 
 * @param transactions - Array of transactions to categorize
 * @returns Object containing categorized transactions and unknowns
 * 
 * @example
 * ```typescript
 * const transactions = [
 *   { date: 'NOV 05', merchant: 'LOBLAWS', amount: 125.50 },
 *   { date: 'NOV 06', merchant: 'UNKNOWN STORE', amount: 45.00 }
 * ]
 * 
 * const { categorized, unknowns } = categorizeTransactions(transactions)
 * 
 * // categorized.get('groceries') = [{ merchant: 'LOBLAWS', category: 'groceries', ... }]
 * // unknowns = [{ merchant: 'UNKNOWN STORE', ... }]
 * ```
 */
export function categorizeTransactions(transactions: Transaction[]): CategorizeResult {
  const categorized = new Map<Category, CategorizedTransaction[]>()
  const unknowns: Transaction[] = []

  for (const tx of transactions) {
    const category = categorizeMerchant(tx.merchant)

    if (category) {
      const existing = categorized.get(category) || []
      existing.push({ ...tx, category })
      categorized.set(category, existing)
    } else {
      unknowns.push(tx)
    }
  }

  return { categorized, unknowns }
}
