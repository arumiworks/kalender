# Context

What the owner asked for and decided. Dates are in 2026.

- 27 Dec: take the holiday calendar data, the calendar API behaviour and the calendar URLs from [bot-absensi-pusaka](https://github.com/bangisa/bot-absensi-pusaka). Do not take the attendance bot.
- 27 Dec: make this repo a web app with the stack and workflow of [referensiweb](https://github.com/arumiworks/referensiweb): Hono, React, Carbon, Cloudflare Workers, D1, GitHub CI/CD, pnpm.
- 27 Dec: public site and a read-only API for other sites. No login and no write page.
- 27 Dec: keep the source URLs, and use a working fallback, including 2027, when those URLs fail.
- 27 Dec: store a JSON snapshot on Backblaze B2 so the calendar can recover if every provider fails.
- 27 Dec: show national holidays, joint leave, and every Sunday as a holiday.

## Source URLs

From the bot:

- `https://api.kemendesa.link/libur-nasional/api/is-holiday?date=`
- `https://api.kemendesa.link/libur-nasional/api/holidays/latest`
- `https://api.kemendesa.link/libur-nasional/api/holidays/YYYY.json`
- `https://data-libur-nasional-indonesia.vercel.app/api/libur?date=`
- `https://data-libur-nasional-indonesia.vercel.app/api/libur?year=`

Fallback used only when those fail:

- `https://rust.am/data/libur-YYYY.json`

On 27 Dec 2026 the Kemendesa host answered 404. The secondary host had 2026 only. The fallback had 2026 and 2027.
