/**
 * @fileoverview API route for parsing credit card statement PDFs.
 * 
 * This endpoint accepts a PDF file upload, extracts transactions,
 * categorizes merchants (using both lookup table and LLM fallback),
 * and returns normalized monthly spending data.
 * 
 * @module api/parse-pdf
 * 
 * @example
 * ```typescript
 * // Frontend usage
 * const formData = new FormData()
 * formData.set('file', pdfFile)
 * 
 * const response = await fetch('/api/parse-pdf', {
 *   method: 'POST',
 *   body: formData,
 * })
 * 
 * const data = await response.json()
 * // data.spending contains normalized monthly spending by category
 * ```
 */

import {NextRequest, NextResponse} from 'next/server'
import * as z from 'zod'
import {OpenRouter} from '@openrouter/sdk'
import {parseRBCStatement} from '@/lib/pdf-parser'
import {categorizeTransactions} from '@/lib/categorizer'
import {calculateSpendingByCategory} from '@/lib/rewards-calculator'
import {MerchantCategorizationSchema} from '@/lib/schemas'
import type {Category, Transaction} from '@/lib/types'

/** Use Node.js runtime for PDF processing */
export const runtime = 'nodejs'

/** Maximum allowed file size: 5MB */
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

/** Maximum number of merchants to send to LLM for categorization */
const MAX_MERCHANTS = 50

/** Maximum length of merchant name sent to LLM */
const MAX_MERCHANT_LENGTH = 100

/**
 * Transaction with category assignment.
 * @internal
 */
interface CategorizedTransaction extends Transaction {
    category: Category
}

/**
 * Uses LLM to categorize merchants that weren't found in the lookup table.
 * 
 * @description
 * Sends unknown merchant names to OpenRouter API (GPT-4 nano) for categorization.
 * Falls back gracefully if API key is not configured or request fails.
 * 
 * @internal
 * @param merchants - Array of merchant names to categorize
 * @returns Map of merchant name to category, or null if LLM unavailable
 * 
 * @example
 * ```typescript
 * const categorizations = await categorizeMerchantsWithLLM(['RANDOM CAFE', 'XYZ STORE'])
 * // { 'RANDOM CAFE': 'dining', 'XYZ STORE': 'other' }
 * ```
 */
async function categorizeMerchantsWithLLM(
    merchants: string[]
): Promise<Record<string, Category> | null> {
    const apiKey = process.env.OPENROUTER_API_KEY
    if (!apiKey) {
        console.warn('OPENROUTER_API_KEY not configured, skipping LLM categorization')
        return null
    }

    if (merchants.length === 0) {
        return {}
    }

    const openRouter = new OpenRouter({apiKey})

    const uniqueMerchants = [
        ...new Set(
            merchants
                .map((merchant) => merchant.trim().substring(0, MAX_MERCHANT_LENGTH))
                .filter((merchant) => merchant.length > 0)
        ),
    ].slice(0, MAX_MERCHANTS)

    if (uniqueMerchants.length === 0) {
        return {}
    }

    try {
        const jsonSchema = z.toJSONSchema(MerchantCategorizationSchema)

        const completion = await openRouter.chat.send({
            model: 'openai/gpt-5-nano',
            messages: [
                {
                    role: 'user',
                    content: `Categorize these Canadian merchants into spending categories.

Categories available:
- groceries: Supermarkets, grocery stores (Loblaws, Sobeys, Metro)
- dining: Restaurants, cafes, food delivery (Tim Hortons, Uber Eats)
- gas: Gas stations, EV charging (Shell, Petro-Canada)
- travel: Airlines, hotels, booking sites (Air Canada, Expedia)
- transit: Rideshare, public transit, parking (Uber, Presto)
- streaming: Digital subscriptions (Netflix, Spotify)
- drugstore: Pharmacies (Shoppers Drug Mart, Rexall)
- recurring: Bills, subscriptions, utilities (Rogers, Hydro)
- other: Everything else

Merchants to categorize:
${uniqueMerchants.map((merchant, index) => `${index + 1}. ${merchant}`).join('\n')}

Return the category for each merchant. If unsure, use "other".`,
                },
            ],
            "reasoning": {
                "effort": "minimal",
            },
            responseFormat: {
                type: 'json_schema',
                jsonSchema: {
                    name: 'merchant_categorization',
                    strict: true,
                    schema: jsonSchema,
                },
            },
            stream: false,
        })

        const content = completion.choices[0]?.message?.content as string | undefined
        if (!content) {
            throw new Error('No response content from API')
        }

        const output = MerchantCategorizationSchema.parse(JSON.parse(content))

        const categorizations: Record<string, Category> = {}
        for (const item of output.categorizations) {
            categorizations[item.merchant] = item.category
        }

        return categorizations
    } catch (error) {
        console.error('LLM categorization failed:', error)
        return null
    }
}

/**
 * POST /api/parse-pdf
 * 
 * Parses a credit card statement PDF and returns categorized spending data.
 * 
 * @description
 * Processing pipeline:
 * 1. Validate file (type, size)
 * 2. Extract text and transactions from PDF
 * 3. Categorize merchants using lookup table
 * 4. Categorize unknown merchants using LLM (if configured)
 * 5. Calculate spending by category
 * 6. Normalize to monthly amounts based on statement period
 * 
 * @param request - Next.js request with multipart/form-data body
 * 
 * @returns JSON response with parsed data
 * 
 * @example Request
 * ```
 * POST /api/parse-pdf
 * Content-Type: multipart/form-data
 * 
 * file: <PDF file>
 * ```
 * 
 * @example Success Response (200)
 * ```json
 * {
 *   "transactions": [
 *     { "date": "NOV 05", "merchant": "LOBLAWS #1234", "amount": 125.50 }
 *   ],
 *   "categorized": {
 *     "groceries": [{ "date": "NOV 05", "merchant": "LOBLAWS", "amount": 125.50, "category": "groceries" }]
 *   },
 *   "unknowns": [],
 *   "spending": {
 *     "groceries": 500.00,
 *     "dining": 200.00,
 *     "gas": 150.00,
 *     "travel": 0,
 *     "transit": 50.00,
 *     "streaming": 25.00,
 *     "drugstore": 75.00,
 *     "recurring": 100.00,
 *     "other": 50.00
 *   },
 *   "statementPeriod": {
 *     "startDate": "2025-11-05T00:00:00.000Z",
 *     "endDate": "2025-12-04T00:00:00.000Z",
 *     "daysInPeriod": 30
 *   },
 *   "isNormalized": false,
 *   "llmCategorizationUsed": true
 * }
 * ```
 * 
 * @example Error Response (400)
 * ```json
 * { "error": "No file provided" }
 * { "error": "Invalid file type. Only PDF files are accepted." }
 * ```
 * 
 * @example Error Response (413)
 * ```json
 * { "error": "File too large. Maximum size is 5MB." }
 * ```
 * 
 * @example Error Response (500)
 * ```json
 * { "error": "Failed to parse PDF" }
 * ```
 */
export async function POST(request: NextRequest) {
    try {
        const contentLength = request.headers.get('content-length')
        if (contentLength && parseInt(contentLength) > MAX_FILE_SIZE_BYTES) {
            return NextResponse.json(
                {error: 'File too large. Maximum size is 5MB.'},
                {status: 413}
            )
        }

        const formData = await request.formData()
        const file = formData.get('file') as File

        if (!file) {
            return NextResponse.json({error: 'No file provided'}, {status: 400})
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
            return NextResponse.json(
                {error: 'File too large. Maximum size is 5MB.'},
                {status: 413}
            )
        }

        if (file.type !== 'application/pdf') {
            return NextResponse.json(
                {error: 'Invalid file type. Only PDF files are accepted.'},
                {status: 400}
            )
        }

        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        const {transactions, period, monthlyMultiplier} = await parseRBCStatement(buffer)

        const {categorized, unknowns} = categorizeTransactions(transactions)

        // Try to categorize unknown merchants using LLM
        let remainingUnknowns = unknowns
        let llmCategorizationUsed = false

        if (unknowns.length > 0) {
            const unknownMerchantNames = unknowns.map((tx) => tx.merchant)
            const llmCategorizations = await categorizeMerchantsWithLLM(unknownMerchantNames)

            if (llmCategorizations) {
                llmCategorizationUsed = true
                remainingUnknowns = []

                for (const tx of unknowns) {
                    const category = llmCategorizations[tx.merchant]
                    if (category && category !== 'other') {
                        // Add to categorized results
                        const existing = categorized.get(category) || []
                        existing.push({...tx, category} as CategorizedTransaction)
                        categorized.set(category, existing)
                    } else {
                        // Still unknown or categorized as 'other'
                        remainingUnknowns.push(tx)
                    }
                }
            }
        }

        // Add remaining unknowns to 'other' category for rewards calculations
        if (remainingUnknowns.length > 0) {
            const otherTransactions = categorized.get('other') || []
            for (const tx of remainingUnknowns) {
                otherTransactions.push({...tx, category: 'other'} as CategorizedTransaction)
            }
            categorized.set('other', otherTransactions)
        }

        const rawSpending = calculateSpendingByCategory(categorized)

        // Normalize spending to monthly amounts
        const spending: Record<string, number> = {}
        for (const [category, amount] of Object.entries(rawSpending)) {
            spending[category] = Math.round(amount * monthlyMultiplier * 100) / 100
        }

        return NextResponse.json({
            /** All transactions extracted from the PDF */
            transactions,
            /** Transactions grouped by category */
            categorized: Object.fromEntries(categorized),
            /** Transactions that could not be categorized (remained as 'other') */
            unknowns: remainingUnknowns,
            /** Normalized monthly spending by category (CAD) */
            spending,
            /** Statement period metadata */
            statementPeriod: period
                ? {
                    startDate: period.startDate.toISOString(),
                    endDate: period.endDate.toISOString(),
                    daysInPeriod: period.daysInPeriod,
                }
                : null,
            /** Whether spending was normalized (statement period != 30 days) */
            isNormalized: monthlyMultiplier !== 1,
            /** Whether LLM was used to categorize unknown merchants */
            llmCategorizationUsed,
        })
    } catch (error) {
        console.error('PDF parsing error:', error)
        return NextResponse.json({error: 'Failed to parse PDF'}, {status: 500})
    }
}
