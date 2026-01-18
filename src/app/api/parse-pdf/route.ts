import {NextRequest, NextResponse} from 'next/server'
import * as z from 'zod'
import {OpenRouter} from '@openrouter/sdk'
import {parseRBCStatement} from '@/lib/pdf-parser'
import {categorizeTransactions} from '@/lib/categorizer'
import {calculateSpendingByCategory} from '@/lib/rewards-calculator'
import {MerchantCategorizationSchema} from '@/lib/schemas'
import type {Category, Transaction} from '@/lib/types'

export const runtime = 'nodejs'

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
const MAX_MERCHANTS = 50
const MAX_MERCHANT_LENGTH = 100

interface CategorizedTransaction extends Transaction {
    category: Category
}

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

        const spending: Record<string, number> = {}
        for (const [category, amount] of Object.entries(rawSpending)) {
            spending[category] = Math.round(amount * monthlyMultiplier * 100) / 100
        }

        return NextResponse.json({
            transactions,
            categorized: Object.fromEntries(categorized),
            unknowns: remainingUnknowns,
            spending,
            statementPeriod: period
                ? {
                    startDate: period.startDate.toISOString(),
                    endDate: period.endDate.toISOString(),
                    daysInPeriod: period.daysInPeriod,
                }
                : null,
            isNormalized: monthlyMultiplier !== 1,
            llmCategorizationUsed,
        })
    } catch (error) {
        console.error('PDF parsing error:', error)
        return NextResponse.json({error: 'Failed to parse PDF'}, {status: 500})
    }
}
