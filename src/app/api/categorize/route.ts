import { NextRequest, NextResponse } from 'next/server'
import { generateText, Output } from 'ai'
import { createOpenRouter } from '@openrouter/ai-sdk-provider'
import { MerchantCategorizationSchema } from '@/lib/schemas'
import type { Category } from '@/lib/types'

export const runtime = 'nodejs'

const MAX_MERCHANTS = 50
const MAX_MERCHANT_LENGTH = 100

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY
    if (!apiKey) {
      console.error('OPENROUTER_API_KEY is not configured')
      return NextResponse.json(
        { error: 'Categorization service not configured' },
        { status: 503 }
      )
    }

    const openrouter = createOpenRouter({ apiKey })
    const body = await request.json()
    const { merchants } = body as { merchants: string[] }

    if (!merchants || !Array.isArray(merchants) || merchants.length === 0) {
      return NextResponse.json({ error: 'No merchants provided' }, { status: 400 })
    }

    const uniqueMerchants = [
      ...new Set(
        merchants
          .filter((merchant): merchant is string => typeof merchant === 'string')
          .map((merchant) => merchant.trim().substring(0, MAX_MERCHANT_LENGTH))
          .filter((merchant) => merchant.length > 0)
      ),
    ].slice(0, MAX_MERCHANTS)

    if (uniqueMerchants.length === 0) {
      return NextResponse.json({ error: 'No valid merchants provided' }, { status: 400 })
    }

    const { output } = await generateText({
      model: openrouter('google/gemini-2.0-flash-001'),
      output: Output.object({ schema: MerchantCategorizationSchema }),
      prompt: `Categorize these Canadian merchants into spending categories.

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
    })

    const categorizations: Record<string, Category> = {}
    for (const item of output.categorizations) {
      categorizations[item.merchant] = item.category
    }

    return NextResponse.json({ categorizations })
  } catch (error) {
    console.error('Categorization error:', error)
    return NextResponse.json({ error: 'Failed to categorize merchants' }, { status: 500 })
  }
}
