import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '../web/app.tsx'

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

// Answers are cached for the whole file, so every test uses the same stored years.
describe('pages', () => {
  it('shows the month calendar from the API', async () => {
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      if (url.includes('/api/v1/meta')) return Response.json({ updatedAt: '2026-12-26T00:00:00Z', zone: 'Asia/Jakarta', years: [{ year: 2026, source: 'SKB 3 Menteri', sourceUrl: 'https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2026', legal: 'SKB', legalUrl: 'https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2026', liburNasional: 17, cutiBersama: 8 }, { year: 2027 }] })
      if (url.includes('/api/v1/regions')) return Response.json({ provinces: [{ code: '51', name: 'Bali', zone: 'Asia/Makassar', zoneLabel: 'WITA', children: [{ code: '51.03', name: 'Kabupaten Badung', kind: 'kabupaten' }] }] })
      if (url.includes('/api/v1/month')) {
        return Response.json({
          year: 2026, month: 12, id: '2026-12', source: 'SKB 3 Menteri', wilayah: null, zoneLabel: 'WIB', localSources: [], localDays: 0,
          days: [
            { date: '2026-12-25', weekday: 'Jumat', isSunday: false, isHoliday: true, marks: [{ kind: 'libur_nasional', name: 'Kelahiran Yesus Kristus' }] },
            { date: '2026-12-27', weekday: 'Minggu', isSunday: true, isHoliday: true, marks: [{ kind: 'minggu', name: 'Hari Minggu' }] },
          ],
        })
      }
      return new Response('missing', { status: 404 })
    })
    render(<MemoryRouter initialEntries={['/?tahun=2026&bulan=12']}><App /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: 'Kalender libur' })).toBeTruthy()
    expect((await screen.findAllByText('Kelahiran Yesus Kristus')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Hari Minggu').length).toBeGreaterThan(0)
    expect(screen.getByText('Libur nasional')).toBeTruthy()
    expect(document.querySelector('a[href*="github.com"]')).toBeNull()
    expect(screen.queryByText('Libur nasional, cuti bersama, libur daerah, dan setiap hari Minggu. Waktu WIB.')).toBeNull()
  })
  const answer = (year: number, month: number) => async (input: string) => {
    const url = String(input)
    if (url.includes('/api/v1/meta')) return Response.json({ updatedAt: null, zone: 'Asia/Jakarta', years: [{ year: 2026 }, { year: 2027 }], provinces: 38, places: 514 })
    if (url.includes('/api/v1/regions')) return Response.json({ provinces: [] })
    if (url.includes(`/api/v1/month?year=${year}&month=${month}`)) return Response.json({ year, month, id: '', source: 'SKB 3 Menteri', wilayah: null, zoneLabel: 'WIB', localSources: [], localDays: 0, days: [{ date: `${year}-${String(month).padStart(2, '0')}-01`, weekday: 'Kamis', isSunday: false, isHoliday: false, marks: [] }] })
    if (url.includes('/api/v1/day?date=2026-12-25')) return Response.json({ date: '2026-12-25', weekday: 'Jumat', isSunday: false, isHoliday: true, marks: [{ kind: 'libur_nasional', name: 'Kelahiran Yesus Kristus' }], wilayah: null, zoneLabel: 'WIB' })
    return Response.json({ message: 'Data ini tidak ditemukan.' }, { status: 404 })
  }
  const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement
  it('stops at the first and the last stored month', async () => {
    vi.stubGlobal('fetch', answer(2026, 1))
    render(<MemoryRouter initialEntries={['/?tahun=2026&bulan=1']}><App /></MemoryRouter>)
    await waitFor(() => expect(button('Bulan sebelumnya').disabled).toBe(true))
    expect(button('Bulan berikutnya').disabled).toBe(false)
    cleanup()
    render(<MemoryRouter initialEntries={['/?tahun=2027&bulan=12']}><App /></MemoryRouter>)
    await waitFor(() => expect(button('Bulan berikutnya').disabled).toBe(true))
    expect(button('Bulan sebelumnya').disabled).toBe(false)
  })
  it('says when a year is not stored yet', async () => {
    vi.stubGlobal('fetch', answer(2026, 1))
    render(<MemoryRouter initialEntries={['/?tahun=2028&bulan=1']}><App /></MemoryRouter>)
    expect(await screen.findByText('Kalender 2028 belum tersedia. Pilih tahun lain.')).toBeTruthy()
    expect(screen.queryByText('Coba lagi')).toBeNull()
  })
  it('says when a regional decision adds no day', async () => {
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input)
      if (!url.includes('/api/v1/month')) return answer(2026, 1)(input)
      return Response.json({ year: 2026, month: 2, id: '2026-02', source: 'SKB 3 Menteri', wilayah: null, zoneLabel: 'WIB', localSources: [{ source: 'Edaran Gubernur', sourceUrl: 'https://jatengprov.go.id/' }], localDays: 0, days: [{ date: '2026-02-01', weekday: 'Minggu', isSunday: true, isHoliday: true, marks: [{ kind: 'minggu', name: 'Hari Minggu' }] }] })
    })
    render(<MemoryRouter initialEntries={['/?tahun=2026&bulan=2&wilayah=33.02']}><App /></MemoryRouter>)
    expect(await screen.findByText('Sumber daerah di bawah tidak menambah hari libur. Kalender mengikuti libur nasional dan cuti bersama.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Edaran Gubernur' })).toBeTruthy()
  })
  it('speaks about the chosen date, not about today', async () => {
    vi.stubGlobal('fetch', answer(2026, 1))
    render(<MemoryRouter initialEntries={['/hari/2026-12-25']}><App /></MemoryRouter>)
    expect(await screen.findByText('Tanggal ini hari libur.')).toBeTruthy()
    cleanup()
    render(<MemoryRouter initialEntries={['/hari/2028-01-01']}><App /></MemoryRouter>)
    expect(await screen.findByText('Kalender untuk tanggal ini belum tersedia.')).toBeTruthy()
  })
  it('shows effective school days and asks again for six days', async () => {
    const asked: string[] = []
    vi.stubGlobal('fetch', async (input: string) => {
      const url = String(input); asked.push(url)
      if (url.includes('/school-calendars')) return Response.json({ items: [{ code: '33', name: 'Jawa Tengah', schoolYear: '2026/2027', from: '2026-07-13', until: '2027-07-11' }] })
      if (url.includes('/school-year')) return Response.json({ schoolYear: '2026/2027', applies: 'Untuk SMA.', note: null, sources: [{ source: 'Pedoman', sourceUrl: 'https://pdk.jatengprov.go.id/' }], weekPolicy: { text: 'Sekolah memilih.', source: 'Perpres', sourceUrl: 'https://setkab.go.id/' }, effectiveDays: 19, semesters: [{ semester: 1, name: 'gasal', effectiveDays: url.endsWith('=6') ? 24 : 19 }], months: [{ id: '2026-08', year: 2026, month: 8, effectiveDays: 19 }], breaks: [{ from: '2026-12-21', until: '2027-01-01', name: 'Libur akhir semester gasal', isEstimate: false }] })
      if (url.includes('/school-month')) return Response.json({ id: '2026-08', effectiveDays: 19, days: [{ date: '2026-08-17', weekday: 'Senin', status: 'libur', isEffective: false, isEstimate: false, reasons: ['Proklamasi Kemerdekaan'], activities: [] }] })
      return answer(2026, 1)(input)
    })
    render(<MemoryRouter initialEntries={['/sekolah']}><App /></MemoryRouter>)
    expect(await screen.findByText('Proklamasi Kemerdekaan')).toBeTruthy()
    expect(screen.getByText('21 Desember 2026 sampai 1 Januari 2027')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Hari sekolah'), { target: { value: '6' } })
    await waitFor(() => expect(asked.some((url) => url.includes('/school-year') && url.endsWith('hari_sekolah=6'))).toBe(true))
    expect(await screen.findByText('24')).toBeTruthy()
  })
})
