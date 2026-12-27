# Deployment

A push to `main` runs `.github/workflows/deploy.yml`: tests, build, SQL from `data/holidays.json`, `data/regions.json` and `data/regional.json`, find or create the D1 database `kalender`, migrations, then the Worker. A pull request does the same on the Worker and database `kalender-preview`. The deploy does not fetch a holiday API.

Repository secrets:

- `CLOUDFLARE_API_TOKEN` (Workers and D1 edit rights) and `CLOUDFLARE_ACCOUNT_ID`
- `BACKBLAZE_ENDPOINT`, `BACKBLAZE_BUCKETNAME`, `BACKBLAZE_KEYID`, `BACKBLAZE_APPLICATIONKEY`

The Cloudflare secrets are required. After the Worker is live, the deploy copies `data/holidays.json` to `kalender/holidays.json` on B2. The site does not read that copy, so a missing B2 secret does not stop the site: the run names the missing secret in a warning and skips the copy. When all four are set and B2 refuses the copy, the run fails, but the site is already live.

`BACKBLAZE_ENDPOINT` is the Endpoint shown on the bucket page, for example `s3.us-west-004.backblazeb2.com`. It was missing in the first deploy on 27 Dec 2026, which stopped that deploy before anything went live.

Roll back: revert the commit on `main`. A migration is never edited after it has been deployed, add a new one.
