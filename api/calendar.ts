import { dayOf, kindLabel, type Holiday, type Kind, type Override } from '../shared/holiday.ts'
import { isDate, monthDates, padMonth, yearDates } from '../shared/dates.ts'
import { zoneLabel } from '../shared/regions.ts'

type YearRow = { year: number; source: string; source_url: string; legal: string; legal_url: string }
type HolidayRow = { date: string; name: string; kind: Holiday['kind'] }
type OverrideRow = { date: string; is_holiday: number; name: string | null; is_cuti_bersama: number }

async function years(db: D1Database) {
  return (await db.prepare('SELECT year, source, source_url, legal, legal_url FROM year_info ORDER BY year').all<YearRow>()).results
}

export async function holidaysForYear(db: D1Database, year: number) {
  return (await db.prepare('SELECT date, name, kind FROM holiday WHERE year = ? ORDER BY date, kind').bind(year).all<HolidayRow>()).results
}

export type RegionRow = { code: string; parent: string | null; name: string; kind: string; zone: string }
export async function regionOf(db: D1Database, code: string) {
  return db.prepare('SELECT code, parent, name, kind, zone FROM region WHERE code = ?').bind(code).first<RegionRow>()
}

export async function localFor(db: D1Database, code: string, year: number) {
  const codes = code.includes('.') ? [code.slice(0, 2), code] : [code]
  const marks = codes.map(() => '?').join(',')
  const rows = (await db.prepare(`SELECT date, name, kind FROM regional_holiday WHERE year = ? AND code IN (${marks}) ORDER BY code, date`).bind(year, ...codes).all<HolidayRow>()).results
  const sources = (await db.prepare(`SELECT source, source_url FROM regional_source WHERE year = ? AND code IN (${marks}) ORDER BY code, source`).bind(year, ...codes).all<{ source: string; source_url: string }>()).results
  const byKey = new Map<string, Holiday>()
  for (const row of rows) byKey.set(`${row.date}:${row.kind}`, { date: row.date, name: row.name, kind: row.kind })
  return { holidays: [...byKey.values()], sources: sources.map((row) => ({ source: row.source, sourceUrl: row.source_url })) }
}

async function overrideOn(db: D1Database, date: string): Promise<Override | null> {
  const row = await db.prepare('SELECT date, is_holiday, name, is_cuti_bersama FROM override WHERE date = ?').bind(date).first<OverrideRow>()
  return row ? { isHoliday: Boolean(row.is_holiday), name: row.name, isCutiBersama: Boolean(row.is_cuti_bersama) } : null
}

export async function overridesForYear(db: D1Database, year: number) {
  const rows = (await db.prepare('SELECT date, is_holiday, name, is_cuti_bersama FROM override WHERE date LIKE ?').bind(`${year}-%`).all<OverrideRow>()).results
  return Object.fromEntries(rows.map((r) => [r.date, { isHoliday: Boolean(r.is_holiday), name: r.name, isCutiBersama: Boolean(r.is_cuti_bersama) }]))
}

export async function meta(db: D1Database) {
  const info = await years(db)
  const updatedAt = (await db.prepare("SELECT value FROM meta WHERE key = 'updatedAt'").first<{ value: string }>())?.value ?? null
  const counts = await Promise.all(info.map(async (y) => {
    const holidays = await holidaysForYear(db, y.year)
    return {
      year: y.year,
      source: y.source,
      sourceUrl: y.source_url,
      legal: y.legal,
      legalUrl: y.legal_url,
      liburNasional: holidays.filter((h) => h.kind === 'libur_nasional').length,
      cutiBersama: holidays.filter((h) => h.kind === 'cuti_bersama').length,
    }
  }))
  const provinces = (await db.prepare("SELECT COUNT(*) AS n FROM region WHERE kind = 'provinsi'").first<{ n: number }>())?.n ?? 0
  const places = (await db.prepare("SELECT COUNT(*) AS n FROM region WHERE kind != 'provinsi'").first<{ n: number }>())?.n ?? 0
  return { updatedAt, zone: 'Asia/Jakarta', years: counts, provinces, places }
}

export async function regions(db: D1Database) {
  const rows = (await db.prepare('SELECT code, parent, name, kind, zone FROM region ORDER BY code').all<RegionRow>()).results
  return {
    provinces: rows.filter((row) => row.kind === 'provinsi').map((province) => ({
      code: province.code, name: province.name, zone: province.zone, zoneLabel: zoneLabel(province.zone),
      children: rows.filter((row) => row.parent === province.code).map((child) => ({ code: child.code, name: child.name, kind: child.kind })),
    })),
  }
}

async function place(db: D1Database, code?: string) {
  if (!code) return { region: null, missing: false }
  const region = await regionOf(db, code)
  return { region, missing: !region }
}

export async function listHolidays(db: D1Database, year: number, month?: number, kind?: Kind, code?: string) {
  const placed = await place(db, code)
  if (placed.missing) return null
  const holidays = await holidaysForYear(db, year)
  if (!holidays.length && !(await db.prepare('SELECT year FROM year_info WHERE year = ?').bind(year).first())) return null
  const local = code ? await localFor(db, code, year) : { holidays: [], sources: [] }
  const combined = [...holidays, ...local.holidays]
  const overrides = await overridesForYear(db, year)
  const dates = month ? monthDates(year, month) : yearDates(year)
  const items = dates.flatMap((date) => {
    const day = dayOf(date, combined, overrides[date] ?? null)
    return day.marks.filter((m) => !kind || m.kind === kind).map((m) => ({ date, name: m.name, kind: m.kind, label: kindLabel(m.kind), weekday: day.weekday }))
  })
  return { year, month: month ?? null, kind: kind ?? null, wilayah: placed.region, total: items.length, items }
}

export async function oneDay(db: D1Database, date: string, code?: string) {
  if (!isDate(date)) return null
  const placed = await place(db, code)
  if (placed.missing) return null
  const year = Number(date.slice(0, 4))
  const known = await db.prepare('SELECT year FROM year_info WHERE year = ?').bind(year).first()
  if (!known) return null
  const local = code ? await localFor(db, code, year) : { holidays: [], sources: [] }
  const holidays = [...await holidaysForYear(db, year), ...local.holidays]
  return { ...dayOf(date, holidays, await overrideOn(db, date)), wilayah: placed.region, zoneLabel: zoneLabel(placed.region?.zone ?? 'Asia/Jakarta') }
}

export async function oneMonth(db: D1Database, year: number, month: number, code?: string) {
  const placed = await place(db, code)
  if (placed.missing) return null
  const known = await db.prepare('SELECT year, source, source_url, legal, legal_url FROM year_info WHERE year = ?').bind(year).first<YearRow>()
  if (!known) return null
  const local = code ? await localFor(db, code, year) : { holidays: [], sources: [] }
  const holidays = [...await holidaysForYear(db, year), ...local.holidays]
  const overrides = await overridesForYear(db, year)
  const days = monthDates(year, month).map((date) => dayOf(date, holidays, overrides[date] ?? null))
  return { year, month, id: padMonth(year, month), source: known.source, wilayah: placed.region, zoneLabel: zoneLabel(placed.region?.zone ?? 'Asia/Jakarta'), localSources: local.sources, localDays: local.holidays.length, days }
}
