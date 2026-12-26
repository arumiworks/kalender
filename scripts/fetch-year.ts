import { parseKemendesaCalendar, parseRustYear, parseSecondaryYear, type YearRecord } from '../shared/holiday.ts'
import { assertAllowedUrl, fallbackYearUrl, kemendesaLatestUrl, kemendesaYearUrl, secondaryYearUrl } from '../shared/sources.ts'

const TIMEOUT = 10_000
const MAX_BYTES = 256 * 1024

export async function fetchJson(url: string, fetcher: typeof fetch = fetch) {
  const href = assertAllowedUrl(url)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT)
  try {
    const response = await fetcher(href, { signal: controller.signal, redirect: 'error', headers: { accept: 'application/json' } })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const type = response.headers.get('content-type') ?? ''
    if (!type.includes('json')) throw new Error('Response is not JSON')
    const text = await response.text()
    if (text.length > MAX_BYTES) throw new Error('Calendar file is too large')
    return JSON.parse(text) as unknown
  } finally {
    clearTimeout(timer)
  }
}

export async function fetchYear(year: number, fetcher: typeof fetch = fetch): Promise<YearRecord> {
  const errors: string[] = []
  const attempts: [string, (raw: unknown, url: string) => YearRecord][] = [
    [kemendesaYearUrl(year), parseKemendesaCalendar],
    [secondaryYearUrl(year), parseSecondaryYear],
    [fallbackYearUrl(year), parseRustYear],
  ]
  if (year === new Date().getUTCFullYear()) attempts.unshift([kemendesaLatestUrl(), parseKemendesaCalendar])
  for (const [url, parse] of attempts) {
    try {
      const parsed = parse(await fetchJson(url, fetcher), url)
      if (parsed.year !== year) throw new Error(`Year ${parsed.year} does not match ${year}`)
      return parsed
    } catch (err) {
      errors.push(`${url}: ${err instanceof Error ? err.message : 'failed'}`)
    }
  }
  throw new Error(errors.join(' | '))
}
