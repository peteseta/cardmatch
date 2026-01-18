/**
 * @fileoverview Zod schemas for API request/response validation.
 * 
 * These schemas are used for runtime validation of data, particularly
 * for LLM-generated responses that need strict type checking.
 * 
 * @module lib/schemas
 */

import { z } from 'zod'

/**
 * Zod schema for spending categories.
 * Validates that a string is one of the valid Category values.
 * 
 * @see {@link Category} in types.ts for the TypeScript type
 */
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

/**
 * Zod schema for LLM merchant categorization responses.
 * 
 * Used to validate and parse the structured output from the LLM
 * when categorizing unknown merchants.
 * 
 * @example
 * ```typescript
 * // Expected LLM response format:
 * {
 *   "categorizations": [
 *     { "merchant": "UBER EATS", "category": "dining" },
 *     { "merchant": "SHELL GAS", "category": "gas" }
 *   ]
 * }
 * ```
 */
export const MerchantCategorizationSchema = z.object({
  categorizations: z.array(
    z.object({
      /** The original merchant name as provided to the LLM */
      merchant: z.string().describe('The original merchant name'),
      /** The assigned spending category */
      category: CategorySchema.describe('The spending category'),
    })
  ),
})

/**
 * TypeScript type inferred from MerchantCategorizationSchema.
 * Use this type when working with validated categorization data.
 */
export type MerchantCategorization = z.infer<typeof MerchantCategorizationSchema>
