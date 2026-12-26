import { isDate, isSunday, weekdayName, yearDates } from './dates.ts'

export const KINDS = ['libur_nasional', 'cuti_bersama', 'libur_daerah', 'libur_fakultatif', 'minggu'] as const
export type Kind = (typeof KINDS)[number]
export type HolidayKind = Exclude<Kind, 'minggu'>
export type LocalKind = 'libur_daerah' | 'libur_fakultatif'

export type Holiday = { date: string; name: string; kind: HolidayKind }
export type YearRecord = {
  year: number
  source: string
  sourceUrl: string
  legal: string
  legalUrl: string
  holidays: Holiday[]
}
export type Snapshot = { version: 1; updatedAt: string; years: Record<string, YearRecord> }
export type Override = { isHoliday: boolean; name: string | null; isCutiBersama: boolean }
export type Overrides = { version: 1; dates: Record<string, Override> }

export type DayMark = { kind: Kind; name: string }
export type Day = {
  date: string
  weekday: string
  isSunday: boolean
  isHoliday: boolean
  marks: DayMark[]
}

const KIND_SET = new Set<string>(['libur_nasional', 'cuti_bersama'])

export function parseSnapshot(raw: unknown): Snapshot {
  if (!raw || typeof raw !== 'object') throw new Error('Snapshot is not an object')
  const s = raw as Snapshot
  if (s.version !== 1 || typeof s.updatedAt !== 'string' || !s.years || typeof s.years !== 'object') throw new Error('Snapshot metadata is invalid')
  const years: Record<string, YearRecord> = {}
  for (const [key, year] of Object.entries(s.years)) {
    years[key] = parseYear(year, Number(key))
  }
  if (!Object.keys(years).length) throw new Error('Snapshot has no years')
  return { version: 1, updatedAt: s.updatedAt, years }
}

export function parseYear(raw: unknown, expectYear?: number): YearRecord {
  if (!raw || typeof raw !== 'object') throw new Error('Year record is not an object')
  const y = raw as YearRecord
  if (!Number.isInteger(y.year) || y.year < 2000 || y.year > 2100) throw new Error('Year is invalid')
  if (expectYear !== undefined && y.year !== expectYear) throw new Error('Year key does not match')
  if (typeof y.source !== 'string' || !y.source.trim()) throw new Error('Source is missing')
  if (typeof y.sourceUrl !== 'string' || !y.sourceUrl.startsWith('https://')) throw new Error('Source URL is invalid')
  if (typeof y.legal !== 'string' || typeof y.legalUrl !== 'string') throw new Error('Legal source is missing')
  if (!Array.isArray(y.holidays) || y.holidays.length < 1 || y.holidays.length > 366) throw new Error('Holiday list is invalid')
  const seen = new Set<string>()
  const holidays = y.holidays.map((h) => {
    if (!h || typeof h !== 'object') throw new Error('Holiday row is invalid')
    if (!isDate(h.date) || !h.date.startsWith(`${y.year}-`)) throw new Error(`Holiday date is invalid: ${h.date}`)
    if (typeof h.name !== 'string' || !h.name.trim() || h.name.length > 300) throw new Error('Holiday name is invalid')
    if (!KIND_SET.has(h.kind)) throw new Error('Holiday kind is invalid')
    const key = `${h.date}:${h.kind}`
    if (seen.has(key)) throw new Error(`Duplicate holiday ${key}`)
    seen.add(key)
    return { date: h.date, name: h.name.trim(), kind: h.kind }
  }).sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind))
  return { year: y.year, source: y.source.trim(), sourceUrl: y.sourceUrl, legal: y.legal, legalUrl: y.legalUrl, holidays }
}

export function parseOverrides(raw: unknown): Overrides {
  if (!raw || typeof raw !== 'object') throw new Error('Overrides are not an object')
  const o = raw as Overrides
  if (o.version !== 1 || !o.dates || typeof o.dates !== 'object') throw new Error('Overrides metadata is invalid')
  const dates: Record<string, Override> = {}
  for (const [date, entry] of Object.entries(o.dates)) {
    if (!isDate(date) || !entry || typeof entry.isHoliday !== 'boolean') throw new Error(`Override ${date} is invalid`)
    dates[date] = { isHoliday: entry.isHoliday, name: entry.name ?? null, isCutiBersama: Boolean(entry.isCutiBersama) }
  }
  return { version: 1, dates }
}

export function parseKemendesaCalendar(raw: unknown, url: string): YearRecord {
  const data = raw as { metadata?: { year?: number }; data?: { date?: string; name?: string; is_cuti_bersama?: boolean }[] }
  const year = data?.metadata?.year
  if (!Number.isInteger(year) || !Array.isArray(data?.data) || data.data.length < 1) throw new Error('Kemendesa calendar is invalid')
  const urlYear = url.match(/\/(\d{4})\.json$/)?.[1]
  if (urlYear && Number(urlYear) !== year) throw new Error('Kemendesa year does not match the URL')
  const holidays: Holiday[] = data.data.map((item) => {
    if (typeof item?.date !== 'string' || typeof item?.name !== 'string' || typeof item?.is_cuti_bersama !== 'boolean') throw new Error('Kemendesa row is invalid')
    return { date: item.date, name: item.name, kind: item.is_cuti_bersama ? 'cuti_bersama' : 'libur_nasional' }
  })
  return parseYear({ year, source: 'kemendesa', sourceUrl: url, legal: 'Kalender JSON Kemendesa', legalUrl: url, holidays })
}

export function parseSecondaryYear(raw: unknown, url: string): YearRecord {
  const data = raw as { year?: number; sumber?: { name?: string; title?: string; url?: string }[]; libur_nasional?: { date?: string; name?: string }[]; cuti_bersama?: { date?: string; name?: string }[] }
  if (!Number.isInteger(data?.year) || !Array.isArray(data.libur_nasional) || !Array.isArray(data.cuti_bersama)) throw new Error('Secondary year is invalid')
  const holidays: Holiday[] = [
    ...data.libur_nasional.map((item) => ({ date: String(item.date), name: String(item.name), kind: 'libur_nasional' as const })),
    ...data.cuti_bersama.map((item) => ({ date: String(item.date), name: String(item.name), kind: 'cuti_bersama' as const })),
  ]
  const src = data.sumber?.[0]
  return parseYear({
    year: data.year,
    source: 'data-libur-nasional-indonesia',
    sourceUrl: url,
    legal: [src?.name, src?.title].filter(Boolean).join('. ') || 'Libur nasional Indonesia',
    legalUrl: src?.url || url,
    holidays,
  })
}

export function parseRustYear(raw: unknown, url: string): YearRecord {
  const data = raw as { tahun?: number; dasar_hukum?: string; sumber?: string[]; hari?: { tanggal?: string; jenis?: string; nama?: string }[] }
  if (!Number.isInteger(data?.tahun) || !Array.isArray(data.hari)) throw new Error('Fallback year is invalid')
  const holidays: Holiday[] = data.hari.map((item) => {
    if (item.jenis !== 'libur_nasional' && item.jenis !== 'cuti_bersama') throw new Error('Fallback kind is invalid')
    return { date: String(item.tanggal), name: String(item.nama), kind: item.jenis }
  })
  return parseYear({
    year: data.tahun,
    source: 'rust.am',
    sourceUrl: url,
    legal: data.dasar_hukum || 'SKB 3 Menteri',
    legalUrl: data.sumber?.[0] || url,
    holidays,
  })
}

export function holidaysOn(date: string, holidays: Holiday[], override?: Override | null): Holiday[] {
  if (override) {
    if (!override.isHoliday) return []
    return [{ date, name: override.name || (override.isCutiBersama ? 'Cuti bersama' : 'Hari libur'), kind: override.isCutiBersama ? 'cuti_bersama' : 'libur_nasional' }]
  }
  return holidays.filter((h) => h.date === date)
}

export function dayOf(date: string, holidays: Holiday[], override?: Override | null): Day {
  const marks: DayMark[] = holidaysOn(date, holidays, override).map((h) => ({ kind: h.kind, name: h.name }))
  const sunday = isSunday(date)
  if (sunday) marks.push({ kind: 'minggu', name: 'Hari Minggu' })
  return { date, weekday: weekdayName(date), isSunday: sunday, isHoliday: marks.some((mark) => mark.kind !== 'libur_fakultatif'), marks }
}

export function daysOfYear(year: number, holidays: Holiday[], overrides: Record<string, Override> = {}) {
  return yearDates(year).map((date) => dayOf(date, holidays, overrides[date] ?? null))
}

export function kindLabel(kind: Kind) {
  if (kind === 'libur_nasional') return 'Libur nasional'
  if (kind === 'cuti_bersama') return 'Cuti bersama'
  if (kind === 'libur_daerah') return 'Libur daerah'
  if (kind === 'libur_fakultatif') return 'Libur fakultatif'
  return 'Hari Minggu'
}

export function kindShort(kind: Kind) {
  if (kind === 'libur_nasional') return 'Libur'
  if (kind === 'cuti_bersama') return 'Cuti'
  if (kind === 'libur_daerah') return 'Daerah'
  if (kind === 'libur_fakultatif') return 'Khusus'
  return 'Minggu'
}
