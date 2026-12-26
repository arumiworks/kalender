# Working in this repo

Kalender is a public Indonesian holiday calendar. National holidays and joint leave come from the URLs used by bot-absensi-pusaka. Every Sunday is a holiday. The site and the API are read-only.

## Read in this order

1. `docs/CONTEXT.md`: what the owner wants and has decided.
2. `docs/PROGRESS.md`: what is done.
3. Before any change to a screen: `DESIGN.md`.
4. `docs/architecture.md`, `docs/api.md`, `docs/deployment.md`.

## Rules

- Code, comments, commits and docs are in English. Everything a visitor reads is in Indonesian.
- Do not copy the attendance bot. Only the calendar data, calendar API behaviour and the calendar URLs belong here.
- The site has no login and no write address.
- No secrets in the repo.
- When you learn something the next agent needs, add it to `docs/PROGRESS.md` or `docs/CONTEXT.md` in the same pull request.

## Commands

| Command | Use |
|---|---|
| `pnpm install` | Install. Node 22.18 or newer, pnpm from `package.json`. |
| `pnpm verify` | Everything CI runs. Run it before you push. |
| `pnpm check:content` | Fast check of the holiday snapshot. |
| `pnpm sync` | Fetch live holiday years, fall back to the repo or B2, write SQL. |
| `pnpm db:local` | Apply migrations and the snapshot to local D1. |

## Pull requests

Branch from `main`, keep one subject per pull request, and wait for the Test check. The Preview check puts the change on a real address, printed as a notice in the run. Look at your change there on a wide and a narrow screen. A merge to `main` deploys by itself.
