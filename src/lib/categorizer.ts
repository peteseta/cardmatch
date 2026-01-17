import merchantsData from '@/data/merchants.json'
import type { Transaction, Category } from './types'

const merchants: Record<string, Category> = merchantsData as Record<string, Category>

const sortedMerchantKeys = Object.keys(merchants).sort((a, b) => b.length - a.length)

const MIN_SUBSTRING_LENGTH = 5

export function categorizeMerchant(merchantName: string): Category | null {
  const normalized = merchantName.toUpperCase().trim()

  if (merchants[normalized]) {
    return merchants[normalized]
  }

  for (const key of sortedMerchantKeys) {
    if (key.length >= MIN_SUBSTRING_LENGTH) {
      if (normalized.includes(key)) {
        return merchants[key]
      }
    } else {
      const pattern = new RegExp(`(^|[^A-Z0-9])${key}([^A-Z0-9]|$)`)
      if (pattern.test(normalized)) {
        return merchants[key]
      }
    }
  }

  return null
}

interface CategorizedTransaction extends Transaction {
  category: Category
}

interface CategorizeResult {
  categorized: Map<Category, CategorizedTransaction[]>
  unknowns: Transaction[]
}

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
