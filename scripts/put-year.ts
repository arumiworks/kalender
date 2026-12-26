/** Replace one year in data/holidays.json. The year file must cite an official source. */
import { readFileSync, writeFileSync } from 'node:fs'
import { parseSnapshot, parseYear } from '../shared/holiday.ts'
import { isOfficialUrl } from '../shared/sources.ts'

const file = process.argv[2]
if (!file) throw new Error('Usage: pnpm calendar:year <year.json>')
const year = parseYear(JSON.parse(readFileSync(file, 'utf8')))
if (!isOfficialUrl(year.sourceUrl) || !isOfficialUrl(year.legalUrl)) throw new Error('sourceUrl and legalUrl must be official pages on setneg.go.id, kemenag.go.id or kemenkopmk.go.id')
const snapshot = parseSnapshot(JSON.parse(readFileSync('data/holidays.json', 'utf8')))
snapshot.years[String(year.year)] = year
snapshot.updatedAt = new Date().toISOString()
writeFileSync('data/holidays.json', `${JSON.stringify(snapshot, null, 2)}\n`)
console.log(`Stored ${year.year} from ${year.sourceUrl}.`)
