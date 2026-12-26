# Deployment

A push to `main` runs `.github/workflows/deploy.yml`: tests, build, SQL from `data/holidays.json`, `data/regions.json` and `data/regional.json`, find or create the D1 database `kalender`, migrations, then the Worker. A pull request does the same on the Worker and database `kalender-preview`. The deploy does not fetch a holiday API.

Repository secrets:

- `CLOUDFLARE_API_TOKEN` (Workers and D1 edit rights) and `CLOUDFLARE_ACCOUNT_ID`
- `BACKBLAZE_ENDPOINT`, `BACKBLAZE_BUCKETNAME`, `BACKBLAZE_KEYID`, `BACKBLAZE_APPLICATIONKEY`

After the Worker is live, the deploy copies `data/holidays.json` to `kalender/holidays.json` on B2. The site does not read that copy.

Roll back: revert the commit on `main`. A migration is never edited after it has been deployed, add a new one.
