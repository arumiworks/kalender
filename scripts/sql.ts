import type { Overrides, Snapshot } from '../shared/holiday.ts'

const q = (v: string | number | null) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v.replaceAll("'", "''")}'`)

export function buildSql(snapshot: Snapshot, overrides: Overrides) {
  const sql = ['DELETE FROM holiday;', 'DELETE FROM year_info;', 'DELETE FROM override;', 'DELETE FROM meta;']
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
