import { z } from 'zod'
import { isDate } from '../shared/dates.ts'
import { KINDS } from '../shared/holiday.ts'
import { listHolidays, meta, oneDay, oneMonth, regions } from './calendar.ts'

const tool = <S extends z.ZodObject>(description: string, input: S, run: (a: z.infer<S>, db: D1Database) => Promise<unknown>) => ({ description, input, run })
const TOOLS = {
  get_day: tool('Read one date: weekday, whether it is a holiday, and the national holiday, joint leave, local day or Sunday marks.',
    z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('Date as YYYY-MM-DD'), wilayah: z.string().regex(/^\d{2}(\.\d{2})?$/).optional().describe('Province code such as 51, or kabupaten/kota code such as 51.03') }),
    async (a, db) => { if (!isDate(a.date)) return null; return oneDay(db, a.date, a.wilayah) }),
  list_holidays: tool('List holidays in a year, optionally one month, one kind, or one region. Sunday is a holiday in this calendar.',
    z.object({ year: z.number().int().min(2000).max(2100), month: z.number().int().min(1).max(12).optional(), kind: z.enum(KINDS).optional(), wilayah: z.string().regex(/^\d{2}(\.\d{2})?$/).optional() }),
    (a, db) => listHolidays(db, a.year, a.month, a.kind, a.wilayah)),
  get_month: tool('Read every day of one month, including Sundays and working days. Pass wilayah to use that region calendar.',
    z.object({ year: z.number().int().min(2000).max(2100), month: z.number().int().min(1).max(12), wilayah: z.string().regex(/^\d{2}(\.\d{2})?$/).optional() }),
    (a, db) => oneMonth(db, a.year, a.month, a.wilayah)),
  get_meta: tool('List the years this calendar holds, with sources and counts.', z.object({}), (_, db) => meta(db)),
  list_regions: tool('List every province and its kabupaten or kota, with the local time zone.', z.object({}), (_, db) => regions(db)),
}

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> }
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26']

export async function mcp(body: unknown, db: D1Database) {
  const m = body as Rpc
  const fail = (code: number, message: string) => ({ jsonrpc: '2.0', id: m?.id ?? null, error: { code, message } })
  if (typeof m !== 'object' || m === null || Array.isArray(m) || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return fail(-32600, 'Send one JSON-RPC 2.0 message.')
  if (m.id === undefined) return null
  const ok = (result: unknown) => ({ jsonrpc: '2.0', id: m.id, result })
  if (m.method === 'ping') return ok({})
  if (m.method === 'initialize') {
    const asked = String(m.params?.protocolVersion ?? '')
    return ok({ protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: 'kalender', version: '1' }, instructions: 'Read-only Indonesian holiday calendar. Start with get_meta, then get_day or list_holidays.' })
  }
  if (m.method === 'tools/list') return ok({ tools: Object.entries(TOOLS).map(([name, t]) => ({ name, description: t.description, inputSchema: z.toJSONSchema(t.input, { io: 'input' }), annotations: { readOnlyHint: true, openWorldHint: false } })) })
  if (m.method === 'tools/call') {
    const name = String(m.params?.name ?? '')
    const t = TOOLS[name as keyof typeof TOOLS]
    if (!t) return fail(-32602, 'Unknown tool.')
    const parsed = t.input.safeParse(m.params?.arguments ?? {})
    if (!parsed.success) return ok({ isError: true, content: [{ type: 'text', text: 'Argumen tidak lengkap.' }] })
    const result = await t.run(parsed.data as never, db)
    if (result == null) return ok({ isError: true, content: [{ type: 'text', text: 'Data ini tidak ditemukan.' }] })
    return ok({ content: [{ type: 'text', text: JSON.stringify(result) }] })
  }
  return fail(-32601, 'Unknown method.')
}

export function llms(origin: string, info: Awaited<ReturnType<typeof meta>>) {
  return [
    '# Kalender',
    '',
    'Kalender libur nasional, cuti bersama, libur daerah, dan hari Minggu. Setiap provinsi dan kabupaten atau kota punya kalender sendiri. API hanya dibaca, tanpa kunci.',
    '',
    `- ${origin}/api/v1/meta`,
    `- ${origin}/api/v1/holidays?year=2026&month=12&kind=libur_nasional`,
    `- ${origin}/api/v1/day?date=2026-12-27`,
    `- ${origin}/api/v1/regions`,
    `- ${origin}/api/v1/month?year=2026&month=6&wilayah=51.03`,
    `- ${origin}/mcp`,
    '',
    `Tahun: ${info.years.map((y) => y.year).join(', ') || 'belum ada'}.`,
    '',
  ].join('\n')
}
