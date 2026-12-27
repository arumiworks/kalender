# Architecture

```
content/      Official pages, and research URLs that only an agent uses
data/         Our holiday copy, the region list, local days, and the empty override file
shared/       Dates, holiday parsing and official-source checks
scripts/      Year writer, SQL, B2 archive, D1 helper
migrations/   D1 tables
api/          Hono Worker: /api/v1, /llms.txt, /mcp
web/          React pages
tests/        Vitest: parsing (Node), API (workerd), web (jsdom)
```

**Own data.** `data/holidays.json` is the calendar. A deploy writes that file to D1. The Worker reads D1 only. It does not call a holiday API, and it does not read B2.

**Update.** An agent follows `.claude/skills/update-calendar/SKILL.md`, checks the official SKB, and writes the year with `pnpm calendar:year`. A merge then deploys the new copy.

**Days.** National holidays and joint leave come from our copy. A region adds the local days of its province, and of the kabupaten or kota when one is chosen. Sunday is added when the date is read. An override can replace the stored marks for one date. Sunday still counts.

**Regions.** `data/regions.json` holds 38 provinces and 514 kabupaten or kota. Each province has a time zone. `data/regional.json` holds local days, and every regional decision on file. A decision that adds no day is stored with an empty list, so the site can show its source.

**School days.** `data/school.json` holds the official school calendar of a province: breaks and activities, some for only five or six school days. `shared/school.ts` joins them with the holidays of the region when a date is read, so a new SKB or local day changes the count by itself. See [SCHOOL.md](SCHOOL.md).

**Routes.** `/`, `/tahun`, `/tahun/:year`, `/hari/:date`, `/sekolah`, `/panduan`.
