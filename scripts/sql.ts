import type { Overrides, Snapshot } from '../shared/holiday.ts'
import { flattenRegions, type Regional, type Regions } from '../shared/regions.ts'

const q = (v: string | number | null) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replaceAll("'", "''")}'`)

export function buildSql(snapshot: Snapshot, overrides: Overrides, regions: Regions, regional: Regional) {
  const sql = ['DELETE FROM holiday;', 'DELETE FROM year_info;', 'DELETE FROM override;', 'DELETE FROM regional_holiday;', 'DELETE FROM regional_source;', 'DELETE FROM region;', 'DELETE FROM meta;']
  for (const region of flattenRegions(regions)) {
    sql.push(`INSERT INTO region (code, parent, name, kind, zone) VALUES (${q(region.code)}, ${q(region.parent)}, ${q(region.name)}, ${q(region.kind)}, ${q(region.zone)});`)
  }
  for (const entry of regional.entries) {
    sql.push(`INSERT INTO regional_source (code, year, source, source_url) VALUES (${q(entry.code)}, ${entry.year}, ${q(entry.source)}, ${q(entry.sourceUrl)});`)
    for (const holiday of entry.holidays) sql.push(`INSERT INTO regional_holiday (code, date, name, kind, year, source, source_url) VALUES (${q(entry.code)}, ${q(holiday.date)}, ${q(holiday.name)}, ${q(holiday.kind)}, ${entry.year}, ${q(entry.source)}, ${q(entry.sourceUrl)});`)
  }
  for (const year of Object.values(snapshot.years).sort((a, b) => a.year - b.year)) {
    sql.push(`INSERT INTO year_info (year, source, source_url, legal, legal_url) VALUES (${year.year}, ${q(year.source)}, ${q(year.sourceUrl)}, ${q(year.legal)}, ${q(year.legalUrl)});`)
    for (const h of year.holidays) sql.push(`INSERT INTO holiday (date, name, kind, year) VALUES (${q(h.date)}, ${q(h.name)}, ${q(h.kind)}, ${year.year});`)
  }
  for (const [date, o] of Object.entries(overrides.dates)) {
    sql.push(`INSERT INTO override (date, is_holiday, name, is_cuti_bersama) VALUES (${q(date)}, ${o.isHoliday ? 1 : 0}, ${q(o.name)}, ${o.isCutiBersama ? 1 : 0});`)
  }
  sql.push(`INSERT INTO meta (key, value) VALUES ('updatedAt', ${q(snapshot.updatedAt)});`)
  sql.push(`INSERT INTO meta (key, value) VALUES ('years', ${q(Object.keys(snapshot.years).sort().join(','))});`)
  return sql
}
