# Deployment

A push to `main` runs `.github/workflows/deploy.yml`: tests, build, SQL from `data/holidays.json`, `data/regions.json` and `data/regional.json`, find or create the D1 database `kalender`, migrations, then the Worker. A pull request does the same on the Worker and database `kalender-preview`. The deploy does not fetch a holiday API.

Repository secrets:

- `CLOUDFLARE_API_TOKEN` (Workers and D1 edit rights) and `CLOUDFLARE_ACCOUNT_ID`
- `BACKBLAZE_BUCKETNAME`, `BACKBLAZE_KEYID`, `BACKBLAZE_APPLICATIONKEY`
- `BACKBLAZE_ENDPOINT`, optional

The Cloudflare secrets are required. After the Worker is live, the deploy copies `data/holidays.json` to `kalender/holidays.json` on B2. The site does not read that copy, so a missing B2 secret does not stop the site: the run names the missing secret in a warning and skips the copy. When they are set and B2 refuses the copy, the run fails, but the site is already live.

The owner wants the same endpoint as their other repos. `kbm` keeps it as a secret, which cannot be read back. The endpoint belongs to the Backblaze account, so without that secret `pnpm archive` asks Backblaze for it with the key. The key needs Read and Write access to the bucket in `BACKBLAZE_BUCKETNAME`. When it does not have that, the run says which part is wrong. The first deploy on 27 Dec 2026 stopped because this secret was empty.

Roll back: revert the commit on `main`. A migration is never edited after it has been deployed, add a new one.
