import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { dayOf, parseKemendesaCalendar, parseOverrides, parseRustYear, parseSecondaryYear, parseSnapshot } from '../shared/holiday.ts'
import { isSunday } from '../shared/dates.ts'
import { fetchYear } from '../scripts/fetch-year.ts'
import { isOfficialUrl } from '../shared/sources.ts'
import { account, b2FromEnv, putSnapshot, refusal } from '../scripts/b2.ts'
import { localHolidays, parseRegional, parseRegions } from '../shared/regions.ts'
import { parseSchool } from '../shared/school.ts'

const snapshot = parseSnapshot(JSON.parse(readFileSync('data/holidays.json', 'utf8')))
const overrides = parseOverrides(JSON.parse(readFileSync('data/holiday-overrides.json', 'utf8')))

describe('snapshot', () => {
  it('holds 2026 and 2027 with national holidays and joint leave', () => {
    expect(Object.keys(snapshot.years).sort()).toEqual(['2026', '2027'])
    expect(snapshot.years['2026']!.holidays.filter((h) => h.kind === 'libur_nasional')).toHaveLength(17)
    expect(snapshot.years['2026']!.holidays.filter((h) => h.kind === 'cuti_bersama')).toHaveLength(8)
    expect(snapshot.years['2027']!.holidays.filter((h) => h.kind === 'libur_nasional')).toHaveLength(18)
  })
  it('keeps the empty override file from the source repo', () => {
    expect(overrides.dates).toEqual({})
  })
  it('holds every province and kabupaten or kota', () => {
    const regions = parseRegions(JSON.parse(readFileSync('data/regions.json', 'utf8')))
    const regional = parseRegional(JSON.parse(readFileSync('data/regional.json', 'utf8')), regions)
    expect(regions.provinces).toHaveLength(38)
    expect(localHolidays(regional, '51.03', 2026).some((h) => h.name === 'Hari Raya Suci Galungan' && h.kind === 'libur_daerah')).toBe(true)
    expect(localHolidays(regional, '51.03', 2027).some((h) => h.date === '2027-01-13')).toBe(true)
    expect(localHolidays(regional, '34.03', 2026).some((h) => h.kind === 'libur_fakultatif')).toBe(true)
    expect(localHolidays(regional, '34.71', 2026)).toEqual([])
    expect(localHolidays(regional, '12.01', 2026)).toEqual([])
    expect(localHolidays(regional, '11.01', 2026).map((h) => h.date)).toEqual(['2026-05-29'])
    expect(localHolidays(regional, '91.71', 2026).filter((h) => h.kind === 'libur_fakultatif').map((h) => h.date)).toEqual(['2026-06-17', '2026-11-21'])
    expect(localHolidays(regional, '94', 2026)).toHaveLength(10)
    expect(localHolidays(regional, '91', 2027)).toEqual([])
  })
  it('refuses a local day that is not on the calendar', () => {
    const regions = parseRegions(JSON.parse(readFileSync('data/regions.json', 'utf8')))
    const entry = { code: '91', year: 2026, source: 'Uji', sourceUrl: 'https://papua.go.id/', holidays: [{ date: '2026-02-30', name: 'Uji', kind: 'libur_daerah' }] }
    expect(() => parseRegional({ version: 1, updatedAt: '', entries: [entry] }, regions)).toThrow('Regional holiday is invalid')
  })
  it('cites an official page for every stored year', () => {
    for (const year of Object.values(snapshot.years)) {
      expect(isOfficialUrl(year.sourceUrl)).toBe(true)
      expect(isOfficialUrl(year.legalUrl)).toBe(true)
    }
  })
})

describe('school calendars', () => {
  const regions = parseRegions(JSON.parse(readFileSync('data/regions.json', 'utf8')))
  const raw = () => JSON.parse(readFileSync('data/school.json', 'utf8'))
  it('holds two school years for Jawa Tengah', () => {
    expect(parseSchool(raw(), regions).calendars.map((c) => `${c.code} ${c.schoolYear}`)).toEqual(['33 2025/2026', '33 2026/2027'])
  })
  it('refuses a source that is not official, a period outside the year, and an overlap', () => {
    const source = raw(); source.calendars[0].sources[0].sourceUrl = 'https://example.com/kaldik.pdf'
    expect(() => parseSchool(source, regions)).toThrow('official go.id page')
    const period = raw(); period.calendars[1].periods[0].until = '2027-08-01'
    expect(() => parseSchool(period, regions)).toThrow('is outside')
    const overlap = raw(); overlap.calendars[0].until = '2026-07-13'
    expect(() => parseSchool(overlap, regions)).toThrow('overlaps')
  })
})

describe('days', () => {
  it('marks Sunday as a holiday even when no national holiday falls on it', () => {
    expect(isSunday('2026-12-27')).toBe(true)
    const day = dayOf('2026-12-27', snapshot.years['2026']!.holidays)
    expect(day.isHoliday).toBe(true)
    expect(day.marks).toEqual([{ kind: 'minggu', name: 'Hari Minggu' }])
  })
  it('keeps Christmas and the Sunday mark together', () => {
    const day = dayOf('2026-12-25', snapshot.years['2026']!.holidays)
    expect(day.marks.map((m) => m.kind)).toEqual(['libur_nasional'])
    const sundayChristmas = dayOf('2026-03-22', snapshot.years['2026']!.holidays)
    expect(sundayChristmas.marks.map((m) => m.kind)).toEqual(['libur_nasional', 'minggu'])
  })
  it('lets an override hide a provider holiday without hiding Sunday', () => {
    const day = dayOf('2026-12-27', snapshot.years['2026']!.holidays, { isHoliday: false, name: null, isCutiBersama: false })
    expect(day.marks.map((m) => m.kind)).toEqual(['minggu'])
  })
})

describe('providers', () => {
  it('reads the Kemendesa calendar shape', () => {
    const year = parseKemendesaCalendar({ metadata: { year: 2026 }, data: [{ date: '2026-08-17', name: 'Hari Proklamasi Kemerdekaan RI', is_cuti_bersama: false }] }, 'https://api.kemendesa.link/libur-nasional/api/holidays/2026.json')
    expect(year.holidays[0]).toEqual({ date: '2026-08-17', name: 'Hari Proklamasi Kemerdekaan RI', kind: 'libur_nasional' })
  })
  it('reads the secondary year shape', () => {
    const year = parseSecondaryYear({ year: 2026, sumber: [{ name: 'SKB', title: '2026', url: 'https://example.test/skb.pdf' }], libur_nasional: [{ date: '2026-01-01', name: 'Tahun Baru' }], cuti_bersama: [{ date: '2026-12-24', name: 'Cuti Bersama' }] }, 'https://data-libur-nasional-indonesia.vercel.app/api/libur?year=2026')
    expect(year.holidays).toHaveLength(2)
  })
  it('reads the fallback year shape', () => {
    const year = parseRustYear({ tahun: 2027, dasar_hukum: 'SKB', sumber: ['https://example.test'], hari: [{ tanggal: '2027-01-01', jenis: 'libur_nasional', nama: 'Tahun Baru 2027 Masehi' }] }, 'https://rust.am/data/libur-2027.json')
    expect(year.year).toBe(2027)
  })
  it('falls through to the next source when the first URL fails', async () => {
    const year = await fetchYear(2026, async (url) => {
      if (String(url).includes('kemendesa')) return new Response('gone', { status: 404, headers: { 'content-type': 'text/plain' } })
      if (String(url).includes('data-libur-nasional-indonesia')) {
        return new Response(JSON.stringify({ year: 2026, sumber: [{ name: 'SKB', title: '2026', url: 'https://example.test/skb.pdf' }], libur_nasional: [{ date: '2026-01-01', name: 'Tahun Baru' }], cuti_bersama: [] }), { headers: { 'content-type': 'application/json' } })
      }
      throw new Error('unexpected')
    })
    expect(year.source).toBe('data-libur-nasional-indonesia')
  })
})

describe('backup', () => {
  it('works without an endpoint and needs the other three', () => {
    expect(b2FromEnv({ BACKBLAZE_BUCKETNAME: 'uji', BACKBLAZE_KEYID: 'a', BACKBLAZE_APPLICATIONKEY: 'b' })).toEqual({ bucket: 'uji', keyId: 'a', appKey: 'b' })
    expect(b2FromEnv({ BACKBLAZE_ENDPOINT: 's3.us-west-004.backblazeb2.com', BACKBLAZE_KEYID: 'a', BACKBLAZE_APPLICATIONKEY: 'b' })).toBeNull()
  })
  it('asks Backblaze for the endpoint of the account', async () => {
    const asked: { url: string; auth: string | null }[] = []
    const reply = (body: unknown, status = 200) => (async (url: string, init?: RequestInit) => { asked.push({ url, auth: new Headers(init?.headers).get('Authorization') }); return Response.json(body, { status }) }) as unknown as typeof fetch
    expect(await account('a', 'b', reply({ apiInfo: { storageApi: { s3ApiUrl: 'https://s3.us-west-004.backblazeb2.com' } } }))).toEqual({ endpoint: 'https://s3.us-west-004.backblazeb2.com', allowed: {} })
    expect(asked).toEqual([{ url: 'https://api.backblazeb2.com/b2api/v4/b2_authorize_account', auth: 'Basic YTpi' }])
    await expect(account('a', 'b', reply({}, 401))).rejects.toThrow('B2 answered 401')
    await expect(account('a', 'b', reply({ apiInfo: { storageApi: { s3ApiUrl: 'https://example.com' } } }))).rejects.toThrow('did not return an S3 endpoint')
  })
  it('says why a key cannot store the copy', async () => {
    const capabilities = ['writeFiles']
    expect(refusal({ capabilities: ['readFiles'] }, 'uji', 'kalender/a.json')).toContain('read-only')
    expect(refusal({ capabilities, buckets: [{ name: 'lain' }] }, 'uji', 'kalender/a.json')).toContain('another bucket')
    expect(refusal({ capabilities, buckets: [{ name: 'uji' }], namePrefix: 'gambar/' }, 'uji', 'kalender/a.json')).toContain('prefix')
    expect(refusal({ capabilities, buckets: [{ name: 'uji' }], namePrefix: null }, 'uji', 'kalender/a.json')).toBeNull()
    const denied = (async () => new Response('<Error><Code>AccessDenied</Code><Message>no</Message></Error>', { status: 403 })) as unknown as typeof fetch
    await expect(putSnapshot({ endpoint: 's3.us-west-004.backblazeb2.com', bucket: 'uji', keyId: 'a', appKey: 'b' }, 'a.json', '{}', denied)).rejects.toThrow('B2 answered 403 for PUT a.json AccessDenied no')
  })
})
