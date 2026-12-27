import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { z } from 'zod'
import { isDate } from '../shared/dates.ts'
import { KINDS } from '../shared/holiday.ts'
import { llms, mcp } from './agent.ts'
import { schoolCalendars, schoolMonth, schoolOn, schoolYear } from './school.ts'
import { listHolidays, meta, oneDay, oneMonth, regions } from './calendar.ts'

export type Env = {
  Bindings: {
    DB: D1Database
    ASSETS: Fetcher
  }
}

const blank = <T extends z.ZodType>(t: T) => z.preprocess((v) => (v === '' ? undefined : v), t.optional())
const HolidayQuery = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  month: blank(z.coerce.number().int().min(1).max(12)),
  kind: blank(z.enum(KINDS)),
  wilayah: blank(z.string().regex(/^\d{2}(\.\d{2})?$/)),
})
const MonthQuery = z.object({ year: z.coerce.number().int().min(2000).max(2100), month: z.coerce.number().int().min(1).max(12), wilayah: blank(z.string().regex(/^\d{2}(\.\d{2})?$/)) })
const SchoolPlace = { wilayah: z.string().regex(/^\d{2}(\.\d{2})?$/), hari_sekolah: z.enum(['5', '6']).transform((v) => (v === '5' ? 5 as const : 6 as const)) }
const SchoolYearQuery = z.object({ ...SchoolPlace, tahun_ajaran: z.string().regex(/^\d{4}[/-]\d{4}$/).transform((v) => v.replace('-', '/')) })
const SchoolMonthQuery = z.object({ ...SchoolPlace, year: z.coerce.number().int().min(2000).max(2100), month: z.coerce.number().int().min(1).max(12) })
const SchoolDayQuery = z.object({ ...SchoolPlace, date: z.string().refine(isDate) })
const DayQuery = z.object({ date: z.string(), wilayah: blank(z.string().regex(/^\d{2}(\.\d{2})?$/)) })

const app = new Hono<Env>()
app.use('/api/*', cors({ origin: '*', allowMethods: ['GET'] }))
app.use('/api/*', async (c, next) => { await next(); if (c.res.ok) c.header('Cache-Control', 'public, max-age=300') })
const missing = { message: 'Data ini tidak ditemukan.' }

app.get('/api/v1/meta', async (c) => c.json(await meta(c.env.DB)))
app.get('/api/v1/regions', async (c) => c.json(await regions(c.env.DB)))
app.get('/api/v1/holidays', async (c) => {
  const f = HolidayQuery.safeParse(c.req.query())
  if (!f.success) return c.json({ message: 'Pilihan ini tidak dikenali. Periksa tahun, bulan, dan daerah.', issues: f.error.issues.map((i) => i.path.join('.')) }, 400)
  const r = await listHolidays(c.env.DB, f.data.year, f.data.month, f.data.kind, f.data.wilayah)
  return r ? c.json(r) : c.json(missing, 404)
})
app.get('/api/v1/day', async (c) => {
  const f = DayQuery.safeParse(c.req.query())
  if (!f.success || !isDate(f.data.date)) return c.json({ message: 'Tulis tanggal seperti 2026-12-27.' }, 400)
  const r = await oneDay(c.env.DB, f.data.date, f.data.wilayah)
  return r ? c.json(r) : c.json(missing, 404)
})
app.get('/api/v1/month', async (c) => {
  const f = MonthQuery.safeParse(c.req.query())
  if (!f.success) return c.json({ message: 'Pilihan ini tidak dikenali. Periksa tahun, bulan, dan daerah.' }, 400)
  const r = await oneMonth(c.env.DB, f.data.year, f.data.month, f.data.wilayah)
  return r ? c.json(r) : c.json(missing, 404)
})

const schoolHelp = 'Isi wilayah dengan kode daerah, dan hari_sekolah dengan 5 atau 6.'
const noSchool = { message: 'Kalender pendidikan untuk daerah atau waktu ini belum tersedia.' }
app.get('/api/v1/school-calendars', async (c) => c.json(await schoolCalendars(c.env.DB)))
app.get('/api/v1/school-year', async (c) => {
  const f = SchoolYearQuery.safeParse(c.req.query())
  if (!f.success) return c.json({ message: `${schoolHelp} Tulis tahun_ajaran seperti 2026/2027.`, issues: f.error.issues.map((i) => i.path.join('.')) }, 400)
  const r = await schoolYear(c.env.DB, f.data.tahun_ajaran, f.data.wilayah, f.data.hari_sekolah)
  return r ? c.json(r) : c.json(noSchool, 404)
})
app.get('/api/v1/school-month', async (c) => {
  const f = SchoolMonthQuery.safeParse(c.req.query())
  if (!f.success) return c.json({ message: `${schoolHelp} Periksa juga tahun dan bulan.`, issues: f.error.issues.map((i) => i.path.join('.')) }, 400)
  const r = await schoolMonth(c.env.DB, f.data.year, f.data.month, f.data.wilayah, f.data.hari_sekolah)
  return r ? c.json(r) : c.json(noSchool, 404)
})
app.get('/api/v1/school-day', async (c) => {
  const f = SchoolDayQuery.safeParse(c.req.query())
  if (!f.success) return c.json({ message: `${schoolHelp} Tulis tanggal seperti 2026-12-27.`, issues: f.error.issues.map((i) => i.path.join('.')) }, 400)
  const r = await schoolOn(c.env.DB, f.data.date, f.data.wilayah, f.data.hari_sekolah)
  return r ? c.json(r) : c.json(noSchool, 404)
})

app.get('/llms.txt', async (c) => c.text(llms(new URL(c.req.url).origin, await meta(c.env.DB))))
app.use('/mcp', cors({ origin: '*', allowMethods: ['POST'], allowHeaders: ['Content-Type', 'Accept', 'Mcp-Protocol-Version', 'Mcp-Session-Id', 'Authorization'] }))
app.post('/mcp', async (c) => {
  const body = await c.req.json().catch(() => undefined)
  if (body === undefined) return c.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Invalid JSON.' } }, 400)
  const r = await mcp(body, c.env.DB)
  return r ? c.json(r) : c.body(null, 202)
})
app.all('/mcp', (c) => c.text('Send JSON-RPC with POST.', 405, { Allow: 'POST' }))

app.get('/assets/*', async (c) => { const r = await c.env.ASSETS.fetch(c.req.raw); return r.headers.get('Content-Type')?.startsWith('text/html') ? c.text('Not found', 404) : r })
app.notFound((c) => c.json({ message: 'Alamat ini tidak ditemukan.' }, 404))
app.onError((e, c) => { console.error(e); return c.json({ message: 'Data belum bisa dimuat. Coba lagi.' }, 500) })

export default app
