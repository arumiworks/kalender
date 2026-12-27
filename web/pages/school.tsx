import { Button, Column, Grid, Select, SelectItem } from '@carbon/react'
import { useRef } from 'react'
import { Link, useSearchParams } from 'react-router'
import { MONTHS, WEEKDAYS, formatLong, todayInJakarta } from '../../shared/dates.ts'
import type { SchoolStatus } from '../../shared/school.ts'
import { useApi, useTitle } from '../lib/api.ts'
import type { RegionList, SchoolCalendars, SchoolMonth, SchoolYear } from '../lib/api.ts'

const STATUS: Record<SchoolStatus, [string, string]> = {
  efektif: ['Hari efektif', 'Efektif'],
  libur: ['Libur', 'Libur'],
  libur_sekolah: ['Libur sekolah', 'Libur'],
  akhir_pekan: ['Akhir pekan', 'Pekan'],
  belum_ada: ['Belum ada data', '-'],
}
const span = (from: string, until: string) => (from === until ? formatLong(from) : `${formatLong(from)} sampai ${formatLong(until)}`)

export default function School() {
  useTitle('Hari efektif sekolah')
  const [params, setParams] = useSearchParams()
  const top = useRef<HTMLHeadingElement>(null)
  const regions = useApi<RegionList>('/regions')
  const list = useApi<SchoolCalendars>('/school-calendars')
  const codes = [...new Set(list.data?.items.map((i) => i.code))]
  const wilayah = params.get('wilayah') || (codes[0] ?? '')
  const provinceCode = wilayah.slice(0, 2)
  const province = regions.data?.provinces.find((p) => p.code === provinceCode)
  const known = codes.includes(provinceCode)
  const week = params.get('hari') === '6' ? '6' : '5'
  const years = (list.data?.items ?? []).filter((i) => i.code === provinceCode)
  const today = todayInJakarta()
  const tahun = years.find((y) => y.schoolYear === params.get('tahun-ajaran')) ?? years.find((y) => y.from <= today && today <= y.until) ?? years.at(-1)
  const place = `wilayah=${wilayah}&hari_sekolah=${week}`
  const year = useApi<SchoolYear>(known && tahun ? `/school-year?tahun_ajaran=${tahun.schoolYear}&${place}` : null)
  const data = year.data?.schoolYear === tahun?.schoolYear ? year.data : undefined
  const months = data?.months ?? []
  const month = months.find((m) => m.id === params.get('bulan')) ?? months.find((m) => m.id === today.slice(0, 7)) ?? months[0]
  const grid = useApi<SchoolMonth>(month ? `/school-month?year=${month.year}&month=${month.month}&${place}` : null)
  const set = (next: Record<string, string>) => setParams((prev) => { const n = new URLSearchParams(prev); for (const [k, v] of Object.entries(next)) { if (v) n.set(k, v); else n.delete(k) } return n })
  const linkTo = (id: string) => { const n = new URLSearchParams(params); n.set('bulan', id); return `?${n}` }
  const failed = list.error ?? regions.error ?? year.error ?? grid.error
  const retry = () => { list.retry(); regions.retry(); year.retry(); grid.retry() }

  return (
    <Grid className="page">
      <Column sm={4} md={8} lg={12}>
        <h1 className="type-page">Hari efektif sekolah</h1>
        {data && <p className="type-lead mt-4 text-secondary">{data.applies}</p>}
      </Column>
      <Column sm={4} md={8} lg={16} className="mt-8">
        <div className="flex flex-wrap items-end gap-4">
          <Select id="sekolah-provinsi" labelText="Provinsi" value={provinceCode} onChange={(e) => set({ wilayah: e.target.value })}>
            {(regions.data?.provinces ?? []).filter((p) => codes.includes(p.code) || p.code === provinceCode).map((p) => <SelectItem key={p.code} value={p.code} text={p.name} />)}
          </Select>
          <Select id="sekolah-kabupaten" labelText="Kabupaten atau kota" value={wilayah.includes('.') ? wilayah : ''} disabled={!known} onChange={(e) => set({ wilayah: e.target.value || provinceCode })}>
            <SelectItem value="" text={province ? `Seluruh ${province.name}` : 'Memuat daerah'} />
            {(province?.children ?? []).map((c) => <SelectItem key={c.code} value={c.code} text={c.name} />)}
          </Select>
          <Select id="sekolah-tahun" labelText="Tahun ajaran" value={tahun?.schoolYear ?? ''} disabled={!tahun} onChange={(e) => set({ 'tahun-ajaran': e.target.value, bulan: '' })}>
            {years.map((y) => <SelectItem key={y.schoolYear} value={y.schoolYear} text={y.schoolYear} />)}
          </Select>
          <Select id="sekolah-hari" labelText="Hari sekolah" value={week} onChange={(e) => set({ hari: e.target.value })}>
            <SelectItem value="5" text="5 hari, Senin sampai Jumat" />
            <SelectItem value="6" text="6 hari, Senin sampai Sabtu" />
          </Select>
        </div>
      </Column>
      <Column sm={4} md={8} lg={16} className="mt-8">
        {failed ? <div><p className="type-lead mb-4">{failed.message}</p><Button kind="tertiary" onClick={retry}>Coba lagi</Button></div>
          : list.data && !known ? <p className="type-lead">Kalender pendidikan {province?.name ?? 'daerah ini'} belum tersedia. Pilih provinsi lain.</p>
          : !data || !month ? <p className="type-body text-secondary" aria-busy="true">Memuat hari efektif</p>
          : (
            <>
              <ul className="space-y-1">{data.semesters.map((s) => <li key={s.semester} className="type-lead">Semester {s.name}: <span className="tnum">{s.effectiveDays}</span> hari efektif</li>)}</ul>
              {data.note && <p className="type-body mt-4 text-secondary">{data.note}</p>}
              <h2 ref={top} className="type-section mt-10 scroll-mt-16">{MONTHS[month.month - 1]} {month.year}</h2>
              <p className="type-body mt-2 text-secondary"><span className="tnum">{month.effectiveDays}</span> hari efektif</p>
              {grid.data?.id !== month.id ? <div className="cal mt-4" aria-busy="true" aria-label="Memuat kalender">{Array.from({ length: 35 }, (_, i) => <div key={i} className="cal-skel" />)}</div> : (
                <div className="cal mt-4" role="grid" aria-label={`Hari efektif ${MONTHS[month.month - 1]} ${month.year}`}>
                  {WEEKDAYS.map((d) => <div key={d} className="type-help bg-muted px-2 py-2">{d}</div>)}
                  {Array.from({ length: WEEKDAYS.indexOf(grid.data.days[0]!.weekday as typeof WEEKDAYS[number]) }, (_, i) => <div key={`p${i}`} />)}
                  {grid.data.days.map((day) => {
                    const text = [...day.reasons, ...day.activities].join(', ') || STATUS[day.status][0]
                    return (
                      <Link key={day.date} to={`/hari/${day.date}?wilayah=${wilayah}`} aria-current={day.date === today ? 'date' : undefined} className={day.isEffective ? undefined : 'off'}>
                        <span className="tnum type-item">{Number(day.date.slice(8))}</span>
                        <span className="cal-mark type-help text-secondary" title={text}><span className="mark-full">{text}</span><span className="mark-short">{STATUS[day.status][1]}</span></span>
                      </Link>
                    )
                  })}
                </div>
              )}
              <h2 className="type-section mt-10">Hari efektif per bulan</h2>
              <ul className="mt-4 divide-y divide-line">{months.map((m) => (
                <li key={m.id}>
                  <Link className="row-link" to={linkTo(m.id)} aria-current={m.id === month.id ? 'true' : undefined} onClick={() => top.current?.scrollIntoView?.()}>
                    <span className="cds--link">{MONTHS[m.month - 1]} {m.year}</span>
                    <span className="type-body tnum">{m.effectiveDays} hari efektif</span>
                  </Link>
                </li>
              ))}</ul>
              <h2 className="type-section mt-10">Libur sekolah</h2>
              <ul className="mt-4 divide-y divide-line">{data.breaks.map((b) => <li key={`${b.from}${b.name}`} className="py-3"><p className="type-body">{b.name}</p><p className="type-help text-secondary">{span(b.from, b.until)}</p></li>)}</ul>
              <p className="type-body mt-4 text-secondary">Libur nasional, cuti bersama, dan libur daerah juga tidak dihitung sebagai hari efektif.</p>
              <h2 className="type-section mt-10">Sumber</h2>
              {data.sources.map((s) => <p key={s.sourceUrl} className="type-body mt-4 text-secondary"><a className="cds--link" href={s.sourceUrl}>{s.source}</a></p>)}
              <p className="type-body mt-4 text-secondary">{data.weekPolicy.text} Dasarnya <a className="cds--link" href={data.weekPolicy.sourceUrl}>{data.weekPolicy.source}</a>.</p>
            </>
          )}
      </Column>
    </Grid>
  )
}
