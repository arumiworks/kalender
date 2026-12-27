import { env } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import worker from '../api/index.ts'

const get = async (path: string) => { const r = await worker.request(`https://kalender.test${path}`, {}, env as never); return { status: r.status, headers: r.headers, body: (r.headers.get('Content-Type')?.includes('json') ? await r.json() : await r.text()) as any } }
const rpc = async (method: string, params?: unknown) => { const r = await worker.request('https://kalender.test/mcp', { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }, env as never); return (await r.json()) as any }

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
    expect((await get('/api/v1/day?date=27-12-2026')).body.message).toBe('Tulis tanggal seperti 2026-12-27.')
    expect((await get('/api/v1/holidays?year=1999')).body.message).toBe('Pilihan ini tidak dikenali. Periksa tahun, bulan, dan daerah.')
    expect((await get('/api/v1/month?year=2024&month=1')).body.message).toBe('Data ini tidak ditemukan.')
  })
  it('lists every province and kabupaten or kota', async () => {
    const { body } = await get('/api/v1/regions')
    expect(body.provinces).toHaveLength(38)
    expect(body.provinces.reduce((n: number, p: { children: unknown[] }) => n + p.children.length, 0)).toBe(514)
  })
  it('adds a Bali local day and keeps it off the national calendar', async () => {
    const bali = await get('/api/v1/day?date=2026-06-17&wilayah=51.03')
    expect(bali.body.marks.some((m: { kind: string; name: string }) => m.kind === 'libur_daerah' && m.name === 'Hari Raya Suci Galungan')).toBe(true)
    expect(bali.body.zoneLabel).toBe('WITA')
    const aceh = await get('/api/v1/day?date=2026-06-17&wilayah=11.01')
    expect(aceh.body.marks.some((m: { kind: string }) => m.kind === 'libur_daerah' || m.kind === 'libur_fakultatif')).toBe(false)
    const yogyakarta = await get('/api/v1/day?date=2026-06-17&wilayah=34.71')
    expect(yogyakarta.body.marks.some((m: { kind: string }) => m.kind === 'libur_fakultatif')).toBe(false)
    const gunungkidul = await get('/api/v1/day?date=2026-06-17&wilayah=34.03')
    expect(gunungkidul.body.marks.some((m: { kind: string; name: string }) => m.kind === 'libur_fakultatif' && m.name === 'Hari Raya Galungan')).toBe(true)
    expect(gunungkidul.body.isHoliday).toBe(false)
    const national = await get('/api/v1/day?date=2026-06-17')
    expect(national.body.marks.some((m: { kind: string }) => m.kind === 'libur_daerah' || m.kind === 'libur_fakultatif')).toBe(false)
    expect((await get('/api/v1/month?year=2026&month=6&wilayah=99')).status).toBe(404)
  })
  it('serves the Papua decision to its kabupaten and kota with the source', async () => {
    const { body } = await get('/api/v1/month?year=2026&month=12&wilayah=91.71')
    const on = (date: string) => body.days.find((d: { date: string }) => d.date === date)
    expect(on('2026-12-21').isHoliday).toBe(true)
    expect(on('2026-12-27').marks.map((m: { kind: string }) => m.kind)).toEqual(['libur_daerah', 'minggu'])
    expect(body.zoneLabel).toBe('WIT')
    expect(body.localSources).toHaveLength(1)
    expect((await get('/api/v1/day?date=2026-12-21')).body.isHoliday).toBe(false)
  })
  it('gives Sukoharjo its own day and every Jawa Tengah region a source', async () => {
    const on = async (code: string) => (await get(`/api/v1/day?date=2026-12-10&wilayah=${code}`)).body
    expect((await on('33.11')).marks.map((m: { kind: string }) => m.kind)).toEqual(['libur_daerah'])
    expect((await on('33.12')).isHoliday).toBe(false)
    expect((await on('33')).isHoliday).toBe(false)
    const own = (await get('/api/v1/month?year=2026&month=12&wilayah=33.11')).body
    expect(own.localSources).toHaveLength(2)
    expect(own.localDays).toBe(1)
    const { body: list } = await get('/api/v1/regions')
    const children = list.provinces.find((p: { code: string }) => p.code === '33').children
    expect(children).toHaveLength(35)
    for (const year of [2026, 2027]) for (const child of children) expect((await get(`/api/v1/month?year=${year}&month=1&wilayah=${child.code}`)).body.localSources.length).toBeGreaterThan(0)
  })
})

describe('school days', () => {
  const year = async (code: string, week: number, name = '2026/2027') => (await get(`/api/v1/school-year?tahun_ajaran=${name}&wilayah=${code}&hari_sekolah=${week}`)).body
  const counts = (body: { months: { effectiveDays: number }[] }) => body.months.map((m) => m.effectiveDays)
  it('counts five and six school days', async () => {
    const five = await year('33', 5), six = await year('33', 6)
    expect(counts(five)).toEqual([15, 19, 22, 22, 21, 14, 19, 18, 15, 22, 16, 13, 0])
    expect(counts(six)).toEqual([17, 24, 26, 27, 25, 17, 23, 21, 18, 26, 20, 16, 0])
    expect(five.semesters.map((s: { effectiveDays: number }) => s.effectiveDays)).toEqual([113, 103])
    expect([five.effectiveDays, six.effectiveDays]).toEqual([216, 260])
    expect(five.months.at(-1).semester).toBe(2)
    expect(counts(await year('33', 5, '2025/2026'))).toEqual([19, 18, 12, 21, 16, 13, 0])
  })
  it('takes the local day of Sukoharjo and the calendar of Demak', async () => {
    expect((await year('33.11', 5)).effectiveDays).toBe(215)
    expect((await year('33.12', 5)).effectiveDays).toBe(216)
    expect((await year('33.21', 6)).sources).toHaveLength(2)
    expect((await year('33.12', 6)).sources).toHaveLength(1)
  })
  it('gives the reason for a day off', async () => {
    const on = async (date: string, week: number, code = '33') => (await get(`/api/v1/school-day?date=${date}&wilayah=${code}&hari_sekolah=${week}`)).body
    expect((await on('2026-12-10', 5, '33.11')).reasons).toEqual(['Pemilihan Kepala Desa Serentak di Kabupaten Sukoharjo'])
    expect((await on('2026-12-12', 5)).status).toBe('akhir_pekan')
    expect((await on('2026-12-12', 6)).status).toBe('efektif')
    expect((await on('2026-12-22', 6)).status).toBe('libur_sekolah')
    expect((await on('2026-12-25', 6)).status).toBe('libur')
    expect((await on('2027-02-10', 5)).isEstimate).toBe(true)
    expect((await on('2026-07-13', 5)).activities).toEqual(['Masa pengenalan lingkungan sekolah'])
  })
  it('joins two school years in one month and stops where the data stops', async () => {
    const july = (await get('/api/v1/school-month?year=2026&month=7&wilayah=33&hari_sekolah=5')).body
    expect(july.calendars).toHaveLength(2)
    expect(july.effectiveDays).toBe(15)
    const last = (await get('/api/v1/school-month?year=2027&month=7&wilayah=33&hari_sekolah=5')).body
    expect(last.days.at(-1).status).toBe('belum_ada')
    expect((await get('/api/v1/school-month?year=2027&month=8&wilayah=33&hari_sekolah=5')).status).toBe(404)
    expect((await get('/api/v1/school-year?tahun_ajaran=2026/2027&wilayah=51&hari_sekolah=5')).status).toBe(404)
    expect((await get('/api/v1/school-year?tahun_ajaran=2026/2027&wilayah=33')).status).toBe(400)
    expect((await get('/api/v1/school-calendars')).body.items).toHaveLength(2)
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
    const school = await rpc('tools/call', { name: 'get_school_year', arguments: { tahun_ajaran: '2026/2027', wilayah: '33', hari_sekolah: 6 } })
    expect(JSON.parse(school.result.content[0].text).effectiveDays).toBe(260)
  })
})
