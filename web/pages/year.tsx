import { Button, Column, Grid, Tag } from '@carbon/react'
import { Link, useParams } from 'react-router'
import { MONTHS, todayInJakarta } from '../../shared/dates.ts'
import { kindLabel } from '../../shared/holiday.ts'
import { useApi, useTitle } from '../lib/api.ts'
import type { HolidayList, Meta } from '../lib/api.ts'

export default function Year() {
  const params = useParams()
  const meta = useApi<Meta>('/meta')
  const current = Number(todayInJakarta().slice(0, 4))
  const year = Number(params.year ?? (meta.data?.years.some((y) => y.year === current) ? current : meta.data?.years[0]?.year ?? current))
  const nasional = useApi<HolidayList>(Number.isInteger(year) ? `/holidays?year=${year}&kind=libur_nasional` : null)
  const cuti = useApi<HolidayList>(Number.isInteger(year) ? `/holidays?year=${year}&kind=cuti_bersama` : null)
  useTitle(Number.isInteger(year) ? `Tahun ${year}` : 'Tahun')
  const info = meta.data?.years.find((y) => y.year === year)
  const items = [...(nasional.data?.items ?? []), ...(cuti.data?.items ?? [])].sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind))
  const error = nasional.error ?? cuti.error

  return (
    <Grid className="page">
      <Column sm={4} md={8} lg={12}>
        <h1 className="type-page">Tahun {year}</h1>
        <p className="type-lead mt-4 text-secondary">Setiap hari Minggu adalah hari libur. Daftar ini hanya libur nasional dan cuti bersama.</p>
        {meta.data && <p className="mt-4 flex flex-wrap gap-3">{meta.data.years.map((y) => <Button key={y.year} as={Link} to={`/tahun/${y.year}`} kind={y.year === year ? 'primary' : 'tertiary'} size="sm">{y.year}</Button>)}</p>}
        {info && <p className="type-body mt-6 text-secondary">Sumber data: {info.source}. Dasar hukum: <a className="cds--link" href={info.legalUrl}>{info.legal}</a></p>}
      </Column>
      <Column sm={4} md={8} lg={16} className="mt-8">
        {error ? <div><p className="type-lead mb-4">{error.message}</p><Button kind="tertiary" onClick={() => { nasional.retry(); cuti.retry() }}>Coba lagi</Button></div>
          : !nasional.data || !cuti.data ? <p className="type-body text-secondary">Memuat daftar libur</p>
          : items.length === 0 ? <p className="type-lead text-secondary">Belum ada libur nasional untuk tahun ini.</p>
          : <ul className="divide-y divide-line">{items.map((item) => (
            <li key={`${item.date}-${item.kind}`} className="flex flex-wrap items-baseline gap-3 py-3">
              <Link className="cds--link tnum" to={`/hari/${item.date}`}>{Number(item.date.slice(8))} {MONTHS[Number(item.date.slice(5, 7)) - 1]} {item.date.slice(0, 4)}</Link>
              <span className="type-body">{item.name}</span>
              <Tag type={item.kind === 'cuti_bersama' ? 'cool-gray' : 'blue'} size="sm">{kindLabel(item.kind)}</Tag>
              <span className="type-help text-secondary">{item.weekday}</span>
            </li>
          ))}</ul>}
      </Column>
    </Grid>
  )
}
