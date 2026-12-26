export const ZONE = 'Asia/Jakarta'
export const WEEKDAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const
export const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'] as const

const DATE = /^\d{4}-\d{2}-\d{2}$/

export function isDate(value: string) {
  if (!DATE.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value
}

export function utcDate(value: string) {
  if (!isDate(value)) throw new Error(`Invalid date ${value}`)
  return new Date(`${value}T00:00:00Z`)
}

export function weekdayIndex(value: string) { return utcDate(value).getUTCDay() }
export function isSunday(value: string) { return weekdayIndex(value) === 0 }
export function weekdayName(value: string) { return WEEKDAYS[weekdayIndex(value)]! }

export function todayIn(zone: string, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

export function todayInJakarta(now = new Date()) {
  return todayIn(ZONE, now)
}

export function formatLong(value: string) {
  const d = utcDate(value)
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

export function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function monthDates(year: number, month: number) {
  const n = daysInMonth(year, month)
  return Array.from({ length: n }, (_, i) => `${year}-${String(month).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`)
}

export function yearDates(year: number) {
  const out: string[] = []
  for (let m = 1; m <= 12; m++) out.push(...monthDates(year, m))
  return out
}

export function shiftMonth(year: number, month: number, delta: number) {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1))
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 }
}

export function padMonth(year: number, month: number) {
  return `${year}-${String(month).padStart(2, '0')}`
}
