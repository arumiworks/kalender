import { readFileSync } from 'node:fs'
import { parseOverrides, parseSnapshot } from '../shared/holiday.ts'
import { parseRegional, parseRegions } from '../shared/regions.ts'
import { parseSchool } from '../shared/school.ts'
import { isOfficialUrl, SOURCES } from '../shared/sources.ts'

const snapshot = parseSnapshot(JSON.parse(readFileSync('data/holidays.json', 'utf8')))
parseOverrides(JSON.parse(readFileSync('data/holiday-overrides.json', 'utf8')))
const regions = parseRegions(JSON.parse(readFileSync('data/regions.json', 'utf8')))
parseRegional(JSON.parse(readFileSync('data/regional.json', 'utf8')), regions)
parseSchool(JSON.parse(readFileSync('data/school.json', 'utf8')), regions)
const sources = JSON.parse(readFileSync('content/sources.json', 'utf8')) as typeof SOURCES & Record<string, string>
if (sources.primaryBaseUrl !== SOURCES.primaryBaseUrl || sources.secondaryBaseUrl !== SOURCES.secondaryBaseUrl) throw new Error('Research URLs drifted from shared/sources.ts')
for (const year of Object.values(snapshot.years)) {
  if (!year.holidays.some((h) => h.kind === 'libur_nasional')) throw new Error(`${year.year} has no national holiday`)
  if (!isOfficialUrl(year.sourceUrl) || !isOfficialUrl(year.legalUrl)) throw new Error(`${year.year} must cite an official source`)
}
console.log(`Content is valid for ${Object.keys(snapshot.years).sort().join(', ')} and ${regions.provinces.length} provinces.`)
