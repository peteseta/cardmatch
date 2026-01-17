import { z } from 'zod'

export const CategorySchema = z.enum([
  'groceries',
  'dining',
  'gas',
  'travel',
  'transit',
  'streaming',
  'drugstore',
  'recurring',
  'other',
])

export const MerchantCategorizationSchema = z.object({
  categorizations: z.array(
    z.object({
      merchant: z.string().describe('The original merchant name'),
      category: CategorySchema.describe('The spending category'),
    })
  ),
})

export type MerchantCategorization = z.infer<typeof MerchantCategorizationSchema>
