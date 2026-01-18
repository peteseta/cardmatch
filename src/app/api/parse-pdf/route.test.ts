import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/pdf-parser', () => ({
  parseRBCStatement: vi.fn().mockResolvedValue({
    transactions: [
      { date: 'DEC 15', merchant: 'LOBLAWS #1234 TORONTO ON', amount: 87.43 },
      { date: 'DEC 16', merchant: 'TIM HORTONS #5678', amount: 5.75 },
    ],
    period: {
      startDate: new Date('2024-12-01'),
      endDate: new Date('2024-12-31'),
      daysInPeriod: 31,
    },
    monthlyMultiplier: 0.98,
  }),
}))

import { POST } from './route'

describe('POST /api/parse-pdf', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('rejects non-PDF files', async () => {
    const formData = new FormData()
    const file = new File(['test'], 'test.txt', { type: 'text/plain' })
    formData.append('file', file)

    const request = new Request('http://localhost/api/parse-pdf', {
      method: 'POST',
      body: formData,
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toContain('Invalid file type')
  })

  it('rejects files over 5MB', async () => {
    const formData = new FormData()
    const largeContent = new Uint8Array(6 * 1024 * 1024)
    const file = new File([largeContent], 'large.pdf', { type: 'application/pdf' })
    formData.append('file', file)

    const request = new Request('http://localhost/api/parse-pdf', {
      method: 'POST',
      body: formData,
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(413)
    expect(data.error).toContain('File too large')
  })

  it('rejects requests without file', async () => {
    const formData = new FormData()

    const request = new Request('http://localhost/api/parse-pdf', {
      method: 'POST',
      body: formData,
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toContain('No file provided')
  })

  it('parses valid PDF and returns categorized spending', async () => {
    const formData = new FormData()
    const file = new File(['%PDF-1.4'], 'statement.pdf', { type: 'application/pdf' })
    formData.append('file', file)

    const request = new Request('http://localhost/api/parse-pdf', {
      method: 'POST',
      body: formData,
    })

    const response = await POST(request as any)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.transactions).toBeDefined()
    expect(data.spending).toBeDefined()
    expect(data.spending.groceries).toBeGreaterThan(0)
    expect(data.spending.dining).toBeGreaterThan(0)
  })
})
