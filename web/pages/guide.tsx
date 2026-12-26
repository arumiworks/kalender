import { Column, Grid } from '@carbon/react'
import { useTitle } from '../lib/api.ts'

const ROWS = [
  ['GET /api/v1/meta', 'Tahun yang tersedia, sumber, dan jumlah libur'],
  ['GET /api/v1/regions', 'Provinsi dan kabupaten atau kota, dengan zona waktu'],
  ['GET /api/v1/holidays?year=2026&month=6&wilayah=51.03', 'Daftar libur. wilayah memakai kode provinsi atau kabupaten atau kota. kind boleh libur_nasional, cuti_bersama, libur_daerah, libur_fakultatif, atau minggu'],
  ['GET /api/v1/day?date=2026-06-17&wilayah=51', 'Satu tanggal di satu daerah, termasuk hari Minggu'],
  ['GET /api/v1/month?year=2026&month=6&wilayah=51.03', 'Semua hari dalam satu bulan untuk satu daerah'],
  ['POST /mcp', 'Alat untuk agent: get_day, list_holidays, get_month, get_meta, list_regions'],
] as const

export default function Guide() {
  useTitle('API')
  return (
    <Grid className="page">
      <Column sm={4} md={8} lg={12}>
        <h1 className="type-page">API kalender</h1>
        <p className="type-lead mt-4 text-secondary">API hanya dibaca, tanpa kunci, dan boleh dipanggil dari situs lain. Jawaban disimpan lima menit.</p>
        <ul className="mt-8 divide-y divide-line">{ROWS.map(([path, text]) => <li key={path} className="py-4"><p className="type-item">{path}</p><p className="type-body mt-1 text-secondary">{text}</p></li>)}</ul>
        <p className="type-body mt-8"><a className="cds--link" href="/llms.txt">Buka panduan untuk agent</a></p>
      </Column>
    </Grid>
  )
}
