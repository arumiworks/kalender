import { readFileSync, writeFileSync } from 'node:fs'
import { parseOverrides, parseSnapshot } from '../shared/holiday.ts'
import { buildSql } from './sql.ts'

const snapshot = parseSnapshot(JSON.parse(readFileSync('data/holidays.json', 'utf8')))
const overrides = parseOverrides(JSON.parse(readFileSync('data/holiday-overrides.json', 'utf8')))
writeFileSync('.sync.sql', `${buildSql(snapshot, overrides).join('\n')}\n`)
console.log(`Wrote SQL for ${Object.keys(snapshot.years).length} years.`)
