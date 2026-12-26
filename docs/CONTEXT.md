# Context

What the owner asked for and decided. Dates are in 2026.

- 27 Dec: take the holiday calendar data, the calendar API behaviour and the calendar URLs from [bot-absensi-pusaka](https://github.com/bangisa/bot-absensi-pusaka). Do not take the attendance bot.
- 27 Dec: make this repo a web app with the stack and workflow of [referensiweb](https://github.com/arumiworks/referensiweb): Hono, React, Carbon, Cloudflare Workers, D1, GitHub CI/CD, pnpm.
- 27 Dec: public site and a read-only API for other sites. No login and no write page.
- 27 Dec: show national holidays, joint leave, and every Sunday as a holiday.
- 27 Dec: store a JSON snapshot on Backblaze B2 as an offsite copy of our own data.
- 27 Dec: the site must not depend on an outside holiday API. The repo holds its own copy. An agent updates that copy from an official SKB, using the skill `update-calendar`.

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
