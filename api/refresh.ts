import { todayInJakarta } from '../shared/dates.ts'
import { parseSnapshot, type Snapshot, type YearRecord } from '../shared/holiday.ts'
import { b2FromEnv, getSnapshot, putSnapshot, SNAPSHOT_KEY } from '../scripts/b2.ts'
import { fetchYear } from '../scripts/fetch-year.ts'
import { buildSql } from '../scripts/sql.ts'
import type { Env } from './index.ts'

async function currentSnapshot(db: D1Database): Promise<Snapshot | null> {
  const years = (await db.prepare('SELECT year, source, source_url, legal, legal_url FROM year_info').all<{ year: number; source: string; source_url: string; legal: string; legal_url: string }>()).results
  if (!years.length) return null
  const holidays = (await db.prepare('SELECT date, name, kind, year FROM holiday').all<{ date: string; name: string; kind: YearRecord['holidays'][number]['kind']; year: number }>()).results
  const fetchedAt = (await db.prepare("SELECT value FROM meta WHERE key = 'fetchedAt'").first<{ value: string }>())?.value ?? new Date().toISOString()
  const record: Record<string, YearRecord> = {}
  for (const y of years) {
    record[String(y.year)] = { year: y.year, source: y.source, sourceUrl: y.source_url, legal: y.legal, legalUrl: y.legal_url, holidays: holidays.filter((h) => h.year === y.year).map(({ date, name, kind }) => ({ date, name, kind })) }
  }
  return { version: 1, fetchedAt, years: record }
}

export async function refresh(env: Env['Bindings']) {
  const year = Number(todayInJakarta().slice(0, 4))
  const wanted = [year, year + 1]
  const previous = await currentSnapshot(env.DB)
  const years: Record<string, YearRecord> = { ...(previous?.years ?? {}) }
  const errors: string[] = []
  for (const y of wanted) {
    try { years[String(y)] = await fetchYear(y) }
    catch (err) { errors.push(`${y}: ${err instanceof Error ? err.message : 'failed'}`) }
  }
  let snapshot: Snapshot | null = wanted.every((y) => years[String(y)]) ? { version: 1, fetchedAt: new Date().toISOString(), years } : previous
  const b2 = b2FromEnv(env as unknown as Record<string, string | undefined>)
  if (!snapshot && b2) {
    try {
      const raw = await getSnapshot(b2, SNAPSHOT_KEY)
      if (raw) snapshot = parseSnapshot(JSON.parse(raw))
    } catch (err) {
      errors.push(`b2: ${err instanceof Error ? err.message : 'failed'}`)
    }
  }
  if (!snapshot) { console.error(`Holiday refresh failed. ${errors.join(' | ')}`); return }
  const overridesRows = (await env.DB.prepare('SELECT date, is_holiday, name, is_cuti_bersama FROM override').all<{ date: string; is_holiday: number; name: string | null; is_cuti_bersama: number }>()).results
  const overrides = { version: 1 as const, dates: Object.fromEntries(overridesRows.map((r) => [r.date, { isHoliday: Boolean(r.is_holiday), name: r.name, isCutiBersama: Boolean(r.is_cuti_bersama) }])) }
  const sql = buildSql(snapshot, overrides)
  for (let i = 0; i < sql.length; i += 50) await env.DB.batch(sql.slice(i, i + 50).map((s) => env.DB.prepare(s)))
  if (b2) {
    try { await putSnapshot(b2, SNAPSHOT_KEY, `${JSON.stringify(snapshot)}\n`) }
    catch (err) { console.error(err) }
  }
}
