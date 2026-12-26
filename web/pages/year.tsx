import { Button, Column, Grid, Select, SelectItem } from '@carbon/react'
import { Link, useParams, useSearchParams } from 'react-router'
import { MONTHS, todayInJakarta } from '../../shared/dates.ts'
import { kindLabel } from '../../shared/holiday.ts'
import { useApi, useTitle } from '../lib/api.ts'
import type { HolidayList, Meta, RegionList } from '../lib/api.ts'

export default function Year() {
  const params = useParams()
  const [search, setSearch] = useSearchParams()
  const wilayah = search.get('wilayah') ?? ''
  const regions = useApi<RegionList>('/regions')
  const provinceCode = wilayah.slice(0, 2)
  const province = regions.data?.provinces.find((p) => p.code === provinceCode)
  const meta = useApi<Meta>('/meta')
  const current = Number(todayInJakarta().slice(0, 4))
  const year = Number(params.year ?? (meta.data?.years.some((y) => y.year === current) ? current : meta.data?.years[0]?.year ?? current))
  const q = wilayah ? `&wilayah=${wilayah}` : ''
  const nasional = useApi<HolidayList>(Number.isInteger(year) ? `/holidays?year=${year}&kind=libur_nasional${q}` : null)
  const cuti = useApi<HolidayList>(Number.isInteger(year) ? `/holidays?year=${year}&kind=cuti_bersama${q}` : null)
  const daerah = useApi<HolidayList>(Number.isInteger(year) && wilayah ? `/holidays?year=${year}&kind=libur_daerah${q}` : null)
  const fakultatif = useApi<HolidayList>(Number.isInteger(year) && wilayah ? `/holidays?year=${year}&kind=libur_fakultatif${q}` : null)
  useTitle(Number.isInteger(year) ? `Tahun ${year}` : 'Tahun')
  const info = meta.data?.years.find((y) => y.year === year)
  const items = [...(nasional.data?.items ?? []), ...(cuti.data?.items ?? []), ...(daerah.data?.items ?? []), ...(fakultatif.data?.items ?? [])].sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind))
  const error = nasional.error ?? cuti.error ?? daerah.error ?? fakultatif.error
  const dayTo = (date: string) => `/hari/${date}${wilayah ? `?wilayah=${wilayah}` : ''}`
  const yearTo = (y: number) => `/tahun/${y}${wilayah ? `?wilayah=${wilayah}` : ''}`
  const setWilayah = (code: string) => setSearch((prev) => { const next = new URLSearchParams(prev); if (code) next.set('wilayah', code); else next.delete('wilayah'); return next })

  return (
    <Grid className="page">
      <Column sm={4} md={8} lg={12}>
        <h1 className="type-page">Tahun {year}</h1>
        {!wilayah && <p className="type-lead mt-4 text-secondary">Pilih daerah untuk melihat libur daerah.</p>}
        <div className="mt-6 flex flex-wrap items-end gap-4">
          <Select id="tahun-provinsi" labelText="Provinsi" value={provinceCode} onChange={(e) => setWilayah(e.target.value)}>
            <SelectItem value="" text="Indonesia" />
            {(regions.data?.provinces ?? []).map((p) => <SelectItem key={p.code} value={p.code} text={p.name} />)}
          </Select>
          <Select id="tahun-kabupaten" labelText="Kabupaten atau kota" value={wilayah.includes('.') ? wilayah : ''} disabled={!province} onChange={(e) => setWilayah(e.target.value || provinceCode)}>
            <SelectItem value="" text={province ? `Seluruh ${province.name}` : 'Pilih provinsi lebih dulu'} />
            {(province?.children ?? []).map((c) => <SelectItem key={c.code} value={c.code} text={c.name} />)}
          </Select>
        </div>
        {meta.data && <p className="mt-4 flex flex-wrap gap-4">{meta.data.years.map((y) => y.year === year ? <span key={y.year} className="type-item" aria-current="page">{y.year}</span> : <Link key={y.year} className="cds--link" to={yearTo(y.year)}>{y.year}</Link>)}</p>}
        {info && <p className="type-body mt-6 text-secondary">Dasar hukum: <a className="cds--link" href={info.legalUrl}>{info.legal}</a></p>}
      </Column>
      <Column sm={4} md={8} lg={16} className="mt-8">
        {error ? <div><p className="type-lead mb-4">{error.message}</p><Button kind="tertiary" onClick={() => { nasional.retry(); cuti.retry(); daerah.retry(); fakultatif.retry() }}>Coba lagi</Button></div>
          : !nasional.data || !cuti.data || (wilayah && (!daerah.data || !fakultatif.data)) ? (
            <ul className="divide-y divide-line" aria-busy="true" aria-label="Memuat daftar libur">
              {Array.from({ length: 8 }, (_, i) => <li key={i} className="row-skel" />)}
            </ul>
          ) : items.length === 0 ? <p className="type-lead text-secondary">Belum ada libur nasional untuk tahun ini.</p>
          : <ul className="divide-y divide-line">{items.map((item) => (
            <li key={`${item.date}-${item.kind}`}>
              <Link className="row-link" to={dayTo(item.date)}>
                <span className="cds--link tnum">{Number(item.date.slice(8))} {MONTHS[Number(item.date.slice(5, 7)) - 1]} {item.date.slice(0, 4)}</span>
                <span className="type-body">{item.name}</span>
                <span className="type-help text-secondary">{kindLabel(item.kind)}</span>
                <span className="type-help text-secondary">{item.weekday}</span>
              </Link>
            </li>
          ))}</ul>}
      </Column>
    </Grid>
  )
}
