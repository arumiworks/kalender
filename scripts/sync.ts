/** Fetch holiday years, fall back to the repo snapshot or B2, then write data used by SQL and the Worker. */
import { readFileSync, writeFileSync } from 'node:fs'
import { parseOverrides, parseSnapshot, type Snapshot, type YearRecord } from '../shared/holiday.ts'
import { todayInJakarta } from '../shared/dates.ts'
import { b2FromEnv, getSnapshot, putSnapshot, SNAPSHOT_KEY } from './b2.ts'
import { fetchYear } from './fetch-year.ts'
import { buildSql } from './sql.ts'

const yearsWanted = () => {
  const year = Number(todayInJakarta().slice(0, 4))
  return [year, year + 1]
}

export async function syncSnapshot(fetcher: typeof fetch = fetch): Promise<Snapshot> {
  const local = parseSnapshot(JSON.parse(readFileSync('data/holidays.json', 'utf8')))
  const years: Record<string, YearRecord> = { ...local.years }
  const errors: string[] = []
  let fetched = 0
  for (const year of yearsWanted()) {
    try { years[String(year)] = await fetchYear(year, fetcher); fetched++ }
    catch (err) { errors.push(`${year}: ${err instanceof Error ? err.message : 'failed'}`) }
  }
  if (fetched === yearsWanted().length) return { version: 1, fetchedAt: new Date().toISOString(), years }
  const b2 = b2FromEnv(process.env)
  if (b2) {
    try {
      const raw = await getSnapshot(b2, SNAPSHOT_KEY, fetcher)
      if (raw) return parseSnapshot(JSON.parse(raw))
    } catch (err) {
      errors.push(`b2: ${err instanceof Error ? err.message : 'failed'}`)
    }
  }
  if (Object.keys(local.years).length) {
    if (errors.length) console.warn(`Using the repo snapshot. ${errors.join(' | ')}`)
    return local
  }
  throw new Error(`No holiday data. ${errors.join(' | ')}`)
}

if (import.meta.main) {
  const snapshot = await syncSnapshot()
  const overrides = parseOverrides(JSON.parse(readFileSync('data/holiday-overrides.json', 'utf8')))
  writeFileSync('.sync.sql', `${buildSql(snapshot, overrides).join('\n')}\n`)
  const b2 = b2FromEnv(process.env)
  if (b2) {
    await putSnapshot(b2, SNAPSHOT_KEY, `${JSON.stringify(snapshot, null, 2)}\n`)
    console.log('Stored the holiday snapshot on B2.')
  } else {
    console.log('B2 secrets are not set. The snapshot stays in the repo and in D1.')
  }
  console.log(`Synced years ${Object.keys(snapshot.years).sort().join(', ')}.`)
}
