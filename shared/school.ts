import { isDate, weekdayIndex } from './dates.ts'
import type { Day } from './holiday.ts'
import { flattenRegions, type Regions } from './regions.ts'

export type SchoolWeek = 5 | 6
export type SchoolPeriod = { kind: 'libur' | 'kegiatan'; from: string; until: string; name: string; week?: SchoolWeek; estimate?: boolean }
export type SchoolSource = { code: string; source: string; sourceUrl: string }
export type SchoolCalendar = { code: string; schoolYear: string; from: string; until: string; applies: string; note?: string; sources: SchoolSource[]; periods: SchoolPeriod[] }
export type School = { version: 1; updatedAt: string; calendars: SchoolCalendar[] }
export type SchoolStatus = 'efektif' | 'libur' | 'libur_sekolah' | 'akhir_pekan' | 'belum_ada'
export type SchoolDay = { date: string; weekday: string; status: SchoolStatus; isEffective: boolean; isEstimate: boolean; reasons: string[]; activities: string[] }

/** Who decides between five and six school days. */
export const SCHOOL_WEEK_POLICY = {
  text: 'Sekolah bersama komite sekolah memilih lima atau enam hari sekolah dalam seminggu.',
  source: 'Peraturan Presiden Nomor 87 Tahun 2017 Pasal 9',
  sourceUrl: 'https://setkab.go.id/inilah-materi-perpres-no-87-tahun-2017-tentang-penguatan-pendidikan-karakter/',
} as const

const official = (url: unknown) => typeof url === 'string' && url.startsWith('https://') && new URL(url).hostname.endsWith('.go.id')

export function parseSchool(raw: unknown, regions: Regions): School {
  if (!raw || typeof raw !== 'object') throw new Error('School data is not an object')
  const data = raw as School
  if (data.version !== 1 || typeof data.updatedAt !== 'string' || !Array.isArray(data.calendars)) throw new Error('School metadata is invalid')
  const known = new Set(flattenRegions(regions).map((region) => region.code))
  const seen = new Set<string>()
  for (const c of data.calendars) {
    const key = `${c.code} ${c.schoolYear}`
    if (!known.has(c.code) || c.code.includes('.')) throw new Error(`School calendar ${key} must belong to a province`)
    const [first, last] = String(c.schoolYear).split('/').map(Number)
    if (!/^\d{4}\/\d{4}$/.test(c.schoolYear) || last !== first! + 1) throw new Error(`School year ${key} is invalid`)
    if (seen.has(key)) throw new Error(`Duplicate school calendar ${key}`)
    seen.add(key)
    if (!isDate(c.from) || !isDate(c.until) || c.from > c.until || c.from < `${first}-07-01` || c.until > `${last}-07-31`) throw new Error(`School calendar ${key} has invalid dates`)
    if (data.calendars.some((o) => o !== c && o.code === c.code && o.from <= c.until && c.from <= o.until)) throw new Error(`School calendar ${key} overlaps another`)
    if (!c.applies?.trim()) throw new Error(`School calendar ${key} does not say which schools it covers`)
    if (!Array.isArray(c.sources) || !c.sources.some((s) => s.code === c.code)) throw new Error(`School calendar ${key} has no source`)
    for (const s of c.sources) if (!known.has(s.code) || !s.code.startsWith(c.code) || !s.source?.trim() || !official(s.sourceUrl)) throw new Error('School source must be an official go.id page')
    for (const p of c.periods) {
      if ((p.kind !== 'libur' && p.kind !== 'kegiatan') || !p.name?.trim() || (p.week !== undefined && p.week !== 5 && p.week !== 6)) throw new Error(`School period in ${key} is invalid`)
      if (!isDate(p.from) || !isDate(p.until) || p.from > p.until || p.from < c.from || p.until > c.until) throw new Error(`School period ${p.name} is outside ${key}`)
    }
  }
  return data
}

/** A holiday or a joint leave wins over a school break, so the reason is the one people know. */
export function schoolDay(day: Day, calendar: SchoolCalendar | undefined, week: SchoolWeek): SchoolDay {
  const weekday = weekdayIndex(day.date)
  const holidays = day.marks.filter((m) => m.kind !== 'minggu' && m.kind !== 'libur_fakultatif').map((m) => m.name)
  const now = (calendar?.periods ?? []).filter((p) => p.from <= day.date && day.date <= p.until && (!p.week || p.week === week))
  const breaks = now.filter((p) => p.kind === 'libur')
  const status: SchoolStatus = !calendar ? 'belum_ada' : holidays.length ? 'libur' : weekday === 0 || (week === 5 && weekday === 6) ? 'akhir_pekan' : breaks.length ? 'libur_sekolah' : 'efektif'
  const isEffective = status === 'efektif'
  return {
    date: day.date, weekday: day.weekday, status, isEffective,
    isEstimate: status === 'libur_sekolah' && breaks.every((p) => p.estimate),
    reasons: status === 'libur' ? holidays : status === 'libur_sekolah' ? breaks.map((p) => p.name) : [],
    activities: isEffective ? now.filter((p) => p.kind === 'kegiatan').map((p) => p.name) : [],
  }
}

export function calendarOn(calendars: SchoolCalendar[], date: string) {
  return calendars.find((c) => c.from <= date && date <= c.until)
}

/** Semester 1 is July to December of the first year. The July after it still belongs to semester 2. */
export function semesterOf(date: string, schoolYear: string): 1 | 2 {
  return date.slice(0, 4) === schoolYear.slice(0, 4) ? 1 : 2
}
