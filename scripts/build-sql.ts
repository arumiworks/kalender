import { readFileSync, writeFileSync } from 'node:fs'
import { parseOverrides, parseSnapshot } from '../shared/holiday.ts'
import { parseRegional, parseRegions } from '../shared/regions.ts'
import { parseSchool } from '../shared/school.ts'
import { buildSql } from './sql.ts'

const snapshot = parseSnapshot(JSON.parse(readFileSync('data/holidays.json', 'utf8')))
const overrides = parseOverrides(JSON.parse(readFileSync('data/holiday-overrides.json', 'utf8')))
const regions = parseRegions(JSON.parse(readFileSync('data/regions.json', 'utf8')))
const regional = parseRegional(JSON.parse(readFileSync('data/regional.json', 'utf8')), regions)
const school = parseSchool(JSON.parse(readFileSync('data/school.json', 'utf8')), regions)
writeFileSync('.sync.sql', `${buildSql(snapshot, overrides, regions, regional, school).join('\n')}\n`)
console.log(`Wrote SQL for ${Object.keys(snapshot.years).length} years and ${regions.provinces.length} provinces.`)
