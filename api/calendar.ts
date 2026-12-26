import { dayOf, kindLabel, type Holiday, type Kind, type Override } from '../shared/holiday.ts'
import { isDate, monthDates, padMonth, yearDates } from '../shared/dates.ts'

type YearRow = { year: number; source: string; source_url: string; legal: string; legal_url: string }
type HolidayRow = { date: string; name: string; kind: Holiday['kind'] }
type OverrideRow = { date: string; is_holiday: number; name: string | null; is_cuti_bersama: number }

async function years(db: D1Database) {
  return (await db.prepare('SELECT year, source, source_url, legal, legal_url FROM year_info ORDER BY year').all<YearRow>()).results
}

async function holidaysForYear(db: D1Database, year: number) {
  return (await db.prepare('SELECT date, name, kind FROM holiday WHERE year = ? ORDER BY date, kind').bind(year).all<HolidayRow>()).results
}

async function overrideOn(db: D1Database, date: string): Promise<Override | null> {
  const row = await db.prepare('SELECT date, is_holiday, name, is_cuti_bersama FROM override WHERE date = ?').bind(date).first<OverrideRow>()
  return row ? { isHoliday: Boolean(row.is_holiday), name: row.name, isCutiBersama: Boolean(row.is_cuti_bersama) } : null
}

async function overridesForYear(db: D1Database, year: number) {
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
  return { updatedAt, zone: 'Asia/Jakarta', years: counts }
}

export async function listHolidays(db: D1Database, year: number, month?: number, kind?: Kind) {
  const holidays = await holidaysForYear(db, year)
  if (!holidays.length && !(await db.prepare('SELECT year FROM year_info WHERE year = ?').bind(year).first())) return null
  const overrides = await overridesForYear(db, year)
  const dates = month ? monthDates(year, month) : yearDates(year)
  const items = dates.flatMap((date) => {
    const day = dayOf(date, holidays, overrides[date] ?? null)
    return day.marks.filter((m) => !kind || m.kind === kind).map((m) => ({ date, name: m.name, kind: m.kind, label: kindLabel(m.kind), weekday: day.weekday }))
  })
  return { year, month: month ?? null, kind: kind ?? null, total: items.length, items }
}

export async function oneDay(db: D1Database, date: string) {
  if (!isDate(date)) return null
  const year = Number(date.slice(0, 4))
  const known = await db.prepare('SELECT year FROM year_info WHERE year = ?').bind(year).first()
  if (!known) return null
  const holidays = await holidaysForYear(db, year)
  return dayOf(date, holidays, await overrideOn(db, date))
}

export async function oneMonth(db: D1Database, year: number, month: number) {
  const known = await db.prepare('SELECT year, source, source_url, legal, legal_url FROM year_info WHERE year = ?').bind(year).first<YearRow>()
  if (!known) return null
  const holidays = await holidaysForYear(db, year)
  const overrides = await overridesForYear(db, year)
  const days = monthDates(year, month).map((date) => dayOf(date, holidays, overrides[date] ?? null))
  return { year, month, id: padMonth(year, month), source: known.source, days }
}
