# Context

What the owner asked for and decided. Dates are in 2026.

- 27 Dec: take the holiday calendar data, the calendar API behaviour and the calendar URLs from [bot-absensi-pusaka](https://github.com/bangisa/bot-absensi-pusaka). Do not take the attendance bot.
- 27 Dec: make this repo a web app with the stack and workflow of [referensiweb](https://github.com/arumiworks/referensiweb): Hono, React, Carbon, Cloudflare Workers, D1, GitHub CI/CD, pnpm.
- 27 Dec: public site and a read-only API for other sites. No login and no write page.
- 27 Dec: show national holidays, joint leave, and every Sunday as a holiday.
- 27 Dec: store a JSON snapshot on Backblaze B2 as an offsite copy of our own data.
- 27 Dec: the site must not depend on an outside holiday API. The repo holds its own copy. An agent updates that copy from an official SKB, using the skill `update-calendar`.
- 27 Dec: every province and kabupaten or kota has a calendar derived from the national one, adjusted to the region. The region list follows Kepmendagri. A local day is stored only from an official regional decision. A kabupaten or kota inherits the province days.
- 27 Dec: fill the calendar down to every kabupaten and kota, Jawa Tengah first. Other provinces wait until the owner asks.
- 27 Dec: the calendar also gives effective school days for five and six school days, following policy, so that education apps can read them here.
- 27 Dec: visitor pages show nothing about the source repo, no link and no name.
- 27 Dec: visitor screens follow `deslop-ui`, and visitor text follows `bahasa-indonesia-plain`. `DESIGN.md` wins when a design rule conflicts.

## Official pages used for local days

- Bali 2026: `https://bulelengkab.go.id/uploads/konten/58_surat-edaran-gubernur-bali-nomor-b3080016261594pkbkpsdm-tentang-hari-libur-nasional-dan-cuti-bersama-tahun-2026_2026-01-05-09-01-55.pdf`
- Bali 2027: `https://brida.bulelengkab.go.id/informasi/detail/bank-data/28_surat-edaran-gubernur-bali-nomor-b3080016274173pkbkpsdm-tentang-hari-libur-nasional-dan-cuti-bersama-tahun-2027`
- Kabupaten Gunungkidul 2026: `https://desadengok.gunungkidulkab.go.id/assets/files/dokumen/20251220110532Surat_Edaran_Bupati_Libur_Nasional_dan_Cuti_Bersama_2026%20(1).pdf`
- Aceh 2026: `https://jdih.acehprov.go.id/dih/detail/99542367-2af1-4be7-8995-63ce84878950`
- Kabupaten Timor Tengah Utara 2026: `https://lpplrspdttu-tvbiinmaffo.ttukab.go.id/umum/pemkab-ttu-tetapkan-hari-kerja-yang-diliburkan-dalam-rangka-pekan-suci-2026/`
- Kabupaten Sabu Raijua 2026: `https://bkpsdmd.saburaijuakab.go.id/assets/upload/dokumen/Penetapan_Hari_Yang_Diliburkan_2026.pdf`
- Papua 2026: `https://orgs.papua.go.id/uploads/dokumen/1767001875_5cd565e2b1a39322ec54.pdf`
- Papua Tengah 2026: `https://jdih.papuatengahprov.go.id/wp-content/uploads/2026/03/PDF-SK-298-2025HARI-LIBUR-RESMI-DAN-CUTI-BERSAMA-DI-WILAYAH-PROVINSI-PAPUA-TENGAH-TAHUN-2026.pdf`

Regions already searched, with what is still missing, are in [REGIONS.md](REGIONS.md).

## Official pages used for the first copy

- 2026: `https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2026`
- 2027: `https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027`

## Research URLs

These came from the bot, or were added when a bot URL failed. They help an agent find a list. They are not read by the site.

- `https://api.kemendesa.link/libur-nasional/api/is-holiday?date=`
- `https://api.kemendesa.link/libur-nasional/api/holidays/latest`
- `https://api.kemendesa.link/libur-nasional/api/holidays/YYYY.json`
- `https://data-libur-nasional-indonesia.vercel.app/api/libur?date=`
- `https://data-libur-nasional-indonesia.vercel.app/api/libur?year=`
- `https://rust.am/data/libur-YYYY.json`
