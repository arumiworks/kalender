# Architecture

```
content/      Official pages, and research URLs that only an agent uses
data/         Our holiday copy and the empty override file
shared/       Dates, holiday parsing and official-source checks
scripts/      Year writer, SQL, B2 archive, D1 helper
migrations/   D1 tables
api/          Hono Worker: /api/v1, /llms.txt, /mcp
web/          React pages
tests/        Vitest: parsing (Node), API (workerd), web (jsdom)
```

**Own data.** `data/holidays.json` is the calendar. A deploy writes that file to D1. The Worker reads D1 only. It does not call a holiday API, and it does not read B2.

**Update.** An agent follows `.claude/skills/update-calendar/SKILL.md`, checks the official SKB, and writes the year with `pnpm calendar:year`. A merge then deploys the new copy.

**Days.** National holidays and joint leave come from our copy. Sunday is added when the date is read. An override can replace the stored marks for one date. Sunday still counts.

**Routes.** `/`, `/tahun`, `/tahun/:year`, `/hari/:date`, `/panduan`.
