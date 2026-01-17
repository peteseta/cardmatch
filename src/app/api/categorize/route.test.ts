import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('ai', () => ({
  generateObject: vi.fn().mockResolvedValue({
    object: {
      categorizations: [
        { merchant: 'RANDOM STORE A', category: 'other' },
        { merchant: 'RANDOM STORE B', category: 'dining' },
      ],
    },
  }),
}))

vi.mock('@openrouter/ai-sdk-provider', () => ({
  createOpenRouter: vi.fn().mockReturnValue(() => ({})),
}))

describe('POST /api/categorize', () => {
  const originalEnv = process.env

  beforeEach(() => {
    vi.clearAllMocks()
    process.env = { ...originalEnv, OPENROUTER_API_KEY: 'test-key' }
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('returns 503 when API key is missing', async () => {
    delete process.env.OPENROUTER_API_KEY

    vi.resetModules()
    const { POST } = await import('./route')

    const request = new Request('http://localhost/api/categorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchants: ['TEST STORE'] }),
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(503)
    expect(data.error).toContain('not configured')
  })

  it('rejects empty merchants array', async () => {
    const { POST } = await import('./route')

    const request = new Request('http://localhost/api/categorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchants: [] }),
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toContain('No merchants provided')
  })

  it('limits merchants to MAX_MERCHANTS (50)', async () => {
    const { generateObject } = await import('ai')
    const { POST } = await import('./route')

    const merchants = Array.from({ length: 60 }, (_, i) => `STORE ${i}`)

    const request = new Request('http://localhost/api/categorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchants }),
    })

    await POST(request as any)

    expect(generateObject).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: expect.not.stringContaining('51.'),
      })
    )
  })

  it('deduplicates merchants', async () => {
    const { generateObject } = await import('ai')
    const { POST } = await import('./route')

    const request = new Request('http://localhost/api/categorize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchants: ['STORE A', 'STORE A', 'STORE B'] }),
    })

    await POST(request as any)

    expect(generateObject).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: expect.stringContaining('1. STORE A'),
      })
    )
    expect(generateObject).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: expect.stringContaining('2. STORE B'),
      })
    )
  })
})
