# Deployment

A push to `main` runs `.github/workflows/deploy.yml`: tests, build, holiday sync, find or create the D1 database `kalender`, migrations, snapshot, then the Worker. A pull request does the same on the Worker and database `kalender-preview`.

Repository secrets:

- `CLOUDFLARE_API_TOKEN` (Workers and D1 edit rights) and `CLOUDFLARE_ACCOUNT_ID`
- `BACKBLAZE_ENDPOINT`, `BACKBLAZE_BUCKETNAME`, `BACKBLAZE_KEYID`, `BACKBLAZE_APPLICATIONKEY`

The deploy writes those Backblaze values as Worker secrets so the daily refresh can read and write `kalender/holidays.json`.

Roll back: revert the commit on `main`. A migration is never edited after it has been deployed, add a new one.
