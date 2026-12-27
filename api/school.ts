import { monthDates, padMonth, yearDates } from '../shared/dates.ts'
import { dayOf, type Holiday, type Override } from '../shared/holiday.ts'
import { SCHOOL_WEEK_POLICY, calendarOn, schoolDay, semesterOf, type SchoolCalendar, type SchoolPeriod, type SchoolWeek } from '../shared/school.ts'
import { holidaysForYear, localFor, overridesForYear, regionOf } from './calendar.ts'

type CalendarRow = { code: string; school_year: string; from_date: string; until_date: string; applies: string; note: string | null }
type PeriodRow = { school_year: string; kind: SchoolPeriod['kind']; from_date: string; until_date: string; name: string; week: SchoolWeek | null; estimate: number }
type SourceRow = { school_year: string; region: string; source: string; source_url: string }

async function calendarsOf(db: D1Database, province: string): Promise<SchoolCalendar[]> {
  const [calendars, periods, sources] = await Promise.all([
    db.prepare('SELECT code, school_year, from_date, until_date, applies, note FROM school_calendar WHERE code = ? ORDER BY from_date').bind(province).all<CalendarRow>(),
    db.prepare('SELECT school_year, kind, from_date, until_date, name, week, estimate FROM school_period WHERE code = ? ORDER BY from_date, week').bind(province).all<PeriodRow>(),
    db.prepare('SELECT school_year, region, source, source_url FROM school_source WHERE code = ? ORDER BY region, source').bind(province).all<SourceRow>(),
  ])
  return calendars.results.map((c) => ({
    code: c.code, schoolYear: c.school_year, from: c.from_date, until: c.until_date, applies: c.applies, ...(c.note ? { note: c.note } : {}),
    sources: sources.results.filter((s) => s.school_year === c.school_year).map((s) => ({ code: s.region, source: s.source, sourceUrl: s.source_url })),
    periods: periods.results.filter((p) => p.school_year === c.school_year).map((p) => ({ kind: p.kind, from: p.from_date, until: p.until_date, name: p.name, ...(p.week ? { week: p.week } : {}), ...(p.estimate ? { estimate: true } : {}) })),
  }))
}

/** The days between two dates, with the national and local marks of the region. */
async function daysBetween(db: D1Database, code: string, dates: string[]) {
  const years = [...new Set(dates.map((date) => Number(date.slice(0, 4))))]
  const holidays: Holiday[] = [], overrides: Record<string, Override> = {}
  for (const year of years) {
    holidays.push(...await holidaysForYear(db, year), ...(await localFor(db, code, year)).holidays)
    Object.assign(overrides, await overridesForYear(db, year))
  }
  return dates.map((date) => dayOf(date, holidays, overrides[date] ?? null))
}

const about = (calendar: SchoolCalendar, code: string) => ({
  schoolYear: calendar.schoolYear, from: calendar.from, until: calendar.until, applies: calendar.applies, note: calendar.note ?? null,
  sources: calendar.sources.filter((s) => s.code === calendar.code || s.code === code).map((s) => ({ source: s.source, sourceUrl: s.sourceUrl })),
})

export async function schoolCalendars(db: D1Database) {
  const rows = (await db.prepare('SELECT c.code, r.name, c.school_year, c.from_date, c.until_date FROM school_calendar c JOIN region r ON r.code = c.code ORDER BY c.code, c.from_date').all<{ code: string; name: string; school_year: string; from_date: string; until_date: string }>()).results
  return { weekPolicy: SCHOOL_WEEK_POLICY, items: rows.map((r) => ({ code: r.code, name: r.name, schoolYear: r.school_year, from: r.from_date, until: r.until_date })) }
}

export async function schoolYear(db: D1Database, name: string, code: string, week: SchoolWeek) {
  const region = await regionOf(db, code)
  const calendar = region && (await calendarsOf(db, code.slice(0, 2))).find((c) => c.schoolYear === name)
  if (!calendar) return null
  const first = Number(name.slice(0, 4))
  const dates = [...yearDates(first), ...yearDates(first + 1)].filter((date) => calendar.from <= date && date <= calendar.until)
  const days = (await daysBetween(db, code, dates)).map((day) => schoolDay(day, calendar, week))
  const months = [...new Set(dates.map((date) => date.slice(0, 7)))].map((id) => {
    const inMonth = days.filter((day) => day.date.startsWith(id))
    const count = (status: string) => inMonth.filter((day) => day.status === status).length
    return { id, year: Number(id.slice(0, 4)), month: Number(id.slice(5)), semester: semesterOf(id, name), effectiveDays: count('efektif'), holidays: count('libur'), schoolBreakDays: count('libur_sekolah'), weekendDays: count('akhir_pekan') }
  })
  const semesters = ([1, 2] as const).flatMap((semester) => {
    const own = months.filter((m) => m.semester === semester)
    return own.length ? [{ semester, name: semester === 1 ? 'gasal' : 'genap', effectiveDays: own.reduce((n, m) => n + m.effectiveDays, 0) }] : []
  })
  const periods = calendar.periods.filter((p) => !p.week || p.week === week)
  const shown = (kind: SchoolPeriod['kind']) => periods.filter((p) => p.kind === kind).map((p) => ({ from: p.from, until: p.until, name: p.name, isEstimate: Boolean(p.estimate) }))
  return { ...about(calendar, code), schoolWeek: week, weekPolicy: SCHOOL_WEEK_POLICY, wilayah: region, effectiveDays: semesters.reduce((n, s) => n + s.effectiveDays, 0), semesters, months, breaks: shown('libur'), activities: shown('kegiatan') }
}

export async function schoolMonth(db: D1Database, year: number, month: number, code: string, week: SchoolWeek) {
  const region = await regionOf(db, code)
  if (!region) return null
  const dates = monthDates(year, month)
  const calendars = (await calendarsOf(db, code.slice(0, 2))).filter((c) => c.from <= dates.at(-1)! && dates[0]! <= c.until)
  if (!calendars.length) return null
  const days = (await daysBetween(db, code, dates)).map((day) => schoolDay(day, calendarOn(calendars, day.date), week))
  return { year, month, id: padMonth(year, month), schoolWeek: week, wilayah: region, effectiveDays: days.filter((day) => day.isEffective).length, calendars: calendars.map((c) => about(c, code)), days }
}

export async function schoolOn(db: D1Database, date: string, code: string, week: SchoolWeek) {
  const region = await regionOf(db, code)
  const calendar = region && calendarOn(await calendarsOf(db, code.slice(0, 2)), date)
  if (!calendar) return null
  const [day] = await daysBetween(db, code, [date])
  return { ...schoolDay(day!, calendar, week), schoolWeek: week, wilayah: region, calendar: about(calendar, code) }
}
