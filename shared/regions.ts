import { isDate } from './dates.ts'
import type { LocalKind } from './holiday.ts'

export type RegionKind = 'provinsi' | 'kabupaten' | 'kota'
export type RegionNode = { code: string; name: string; kind: RegionKind; zone: string; parent: string | null }
export type Regions = { legal: string; legalUrl: string; provinces: { code: string; name: string; zone: string; children: { code: string; name: string; kind: 'kabupaten' | 'kota' }[] }[] }
export type LocalHoliday = { date: string; name: string; kind: LocalKind }
export type RegionalEntry = { code: string; year: number; source: string; sourceUrl: string; holidays: LocalHoliday[] }
export type Regional = { version: 1; updatedAt: string; entries: RegionalEntry[] }

const CODE = /^\d{2}(\.\d{2})?$/
const ZONES = new Set(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'])

export function zoneLabel(zone: string) {
  return zone === 'Asia/Jayapura' ? 'WIT' : zone === 'Asia/Makassar' ? 'WITA' : 'WIB'
}

export function parseRegions(raw: unknown): Regions {
  if (!raw || typeof raw !== 'object') throw new Error('Regions are not an object')
  const data = raw as Regions
  if (typeof data.legal !== 'string' || typeof data.legalUrl !== 'string' || !Array.isArray(data.provinces) || data.provinces.length !== 38) throw new Error('Region list is invalid')
  const seen = new Set<string>()
  for (const province of data.provinces) {
    if (!CODE.test(province.code) || province.code.includes('.') || !province.name.trim() || !ZONES.has(province.zone)) throw new Error(`Province ${province.code} is invalid`)
    if (seen.has(province.code)) throw new Error(`Duplicate region ${province.code}`)
    seen.add(province.code)
    for (const child of province.children) {
      if (!child.code.startsWith(`${province.code}.`) || (child.kind !== 'kabupaten' && child.kind !== 'kota') || !child.name.trim()) throw new Error(`Child ${child.code} is invalid`)
      if (seen.has(child.code)) throw new Error(`Duplicate region ${child.code}`)
      seen.add(child.code)
    }
  }
  if (seen.size !== 38 + 514) throw new Error('Region count is not 38 provinces and 514 kabupaten or kota')
  return data
}

export function flattenRegions(regions: Regions): RegionNode[] {
  return regions.provinces.flatMap((province) => [
    { code: province.code, name: province.name, kind: 'provinsi' as const, zone: province.zone, parent: null },
    ...province.children.map((child) => ({ code: child.code, name: child.name, kind: child.kind, zone: province.zone, parent: province.code })),
  ])
}

export function findRegion(regions: Regions, code: string) {
  return flattenRegions(regions).find((region) => region.code === code) ?? null
}

export function parseRegional(raw: unknown, regions: Regions): Regional {
  if (!raw || typeof raw !== 'object') throw new Error('Regional calendar is not an object')
  const data = raw as Regional
  if (data.version !== 1 || typeof data.updatedAt !== 'string' || !Array.isArray(data.entries)) throw new Error('Regional metadata is invalid')
  const known = new Set(flattenRegions(regions).map((region) => region.code))
  const seen = new Set<string>()
  const entries = data.entries.map((entry) => {
    if (!known.has(entry.code) || !Number.isInteger(entry.year)) throw new Error('Regional entry region is invalid')
    if (typeof entry.source !== 'string' || !entry.sourceUrl.startsWith('https://') || !new URL(entry.sourceUrl).hostname.endsWith('.go.id')) throw new Error('Regional source must be an official go.id page')
    const holidays = entry.holidays.map((holiday) => {
      if (!isDate(holiday.date) || !holiday.date.startsWith(`${entry.year}-`) || (holiday.kind !== 'libur_daerah' && holiday.kind !== 'libur_fakultatif') || !holiday.name.trim()) throw new Error('Regional holiday is invalid')
      const key = `${entry.code}:${holiday.date}:${holiday.kind}`
      if (seen.has(key)) throw new Error(`Duplicate regional holiday ${key}`)
      seen.add(key)
      return { date: holiday.date, name: holiday.name.trim(), kind: holiday.kind }
    })
    return { code: entry.code, year: entry.year, source: entry.source.trim(), sourceUrl: entry.sourceUrl, holidays }
  })
  return { version: 1, updatedAt: data.updatedAt, entries }
}

export function localHolidays(regional: Regional, code: string, year: number) {
  const codes = code.includes('.') ? [code.slice(0, 2), code] : [code]
  const rows = regional.entries.filter((entry) => entry.year === year && codes.includes(entry.code)).sort((a, b) => a.code.localeCompare(b.code))
  const byKey = new Map<string, LocalHoliday>()
  for (const entry of rows) for (const holiday of entry.holidays) byKey.set(`${holiday.date}:${holiday.kind}`, holiday)
  return [...byKey.values()]
}
