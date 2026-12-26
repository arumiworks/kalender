import { env } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import worker from '../api/index.ts'

const get = async (path: string) => { const r = await worker.fetch(new Request(`https://kalender.test${path}`), env as never, {} as ExecutionContext); return { status: r.status, headers: r.headers, body: (r.headers.get('Content-Type')?.includes('json') ? await r.json() : await r.text()) as any } }
const rpc = async (method: string, params?: unknown) => { const r = await worker.fetch(new Request('https://kalender.test/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }), env as never, {} as ExecutionContext); return (await r.json()) as any }

describe('calendar api', () => {
  it('lists years and counts', async () => {
    const { body, headers } = await get('/api/v1/meta')
    expect(headers.get('Access-Control-Allow-Origin')).toBe('*')
    expect(body.years.map((y: { year: number }) => y.year)).toEqual([2026, 2027])
    expect(body.years[0].liburNasional).toBe(17)
  })
  it('marks Sunday as a holiday', async () => {
    const { body } = await get('/api/v1/day?date=2026-12-27')
    expect(body.isSunday).toBe(true)
    expect(body.isHoliday).toBe(true)
    expect(body.marks[0].kind).toBe('minggu')
  })
  it('returns Christmas as a national holiday', async () => {
    const { body } = await get('/api/v1/day?date=2026-12-25')
    expect(body.marks.some((m: { kind: string }) => m.kind === 'libur_nasional')).toBe(true)
  })
  it('lists a month including working days', async () => {
    const { body } = await get('/api/v1/month?year=2026&month=12')
    expect(body.days).toHaveLength(31)
    expect(body.days.find((d: { date: string }) => d.date === '2026-12-26').isHoliday).toBe(false)
  })
  it('filters holidays by kind', async () => {
    const { body } = await get('/api/v1/holidays?year=2026&kind=cuti_bersama')
    expect(body.total).toBe(8)
    expect(body.items.every((i: { kind: string }) => i.kind === 'cuti_bersama')).toBe(true)
  })
  it('rejects bad filters and unknown years', async () => {
    expect((await get('/api/v1/day?date=27-12-2026')).status).toBe(400)
    expect((await get('/api/v1/holidays?year=1999')).status).toBe(400)
    expect((await get('/api/v1/month?year=2024&month=1')).status).toBe(404)
  })
})

describe('agents', () => {
  it('serves llms.txt with absolute addresses', async () => { const r = await get('/llms.txt'); expect(r.body).toContain('https://kalender.test/mcp') })
  it('speaks MCP', async () => {
    expect((await rpc('initialize', { protocolVersion: '2025-06-18' })).result.protocolVersion).toBe('2025-06-18')
    const tools = (await rpc('tools/list')).result.tools
    expect(tools.map((t: { name: string }) => t.name)).toContain('get_day')
    const r = await rpc('tools/call', { name: 'get_day', arguments: { date: '2026-12-27' } })
    expect(JSON.parse(r.result.content[0].text).isSunday).toBe(true)
  })
})
