/** Copy the repo snapshot to Backblaze B2. The site does not read this copy. */
import { readFileSync } from 'node:fs'
import { parseSnapshot } from '../shared/holiday.ts'
import { account, b2FromEnv, putSnapshot, refusal, SNAPSHOT_KEY } from './b2.ts'

const snapshot = parseSnapshot(JSON.parse(readFileSync('data/holidays.json', 'utf8')))
const b2 = b2FromEnv(process.env)
if (!b2) {
  console.log('B2 secrets are not set. The snapshot stays in the repo.')
} else {
  const { endpoint, allowed } = await account(b2.keyId, b2.appKey)
  const why = refusal(allowed, b2.bucket, SNAPSHOT_KEY)
  if (why) throw new Error(why)
  await putSnapshot({ ...b2, endpoint: b2.endpoint ?? endpoint }, SNAPSHOT_KEY, `${JSON.stringify(snapshot, null, 2)}\n`)
  console.log('Stored the repo snapshot on B2.')
}
