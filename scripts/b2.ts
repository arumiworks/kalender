/** Store and read the holiday snapshot on Backblaze B2. */
import { AwsClient } from 'aws4fetch'

const ACCOUNT = 'https://api.backblazeb2.com/b2api/v4/b2_authorize_account'

export type B2Config = { endpoint: string; bucket: string; keyId: string; appKey: string }

export function b2FromEnv(env: Record<string, string | undefined>): (Omit<B2Config, 'endpoint'> & { endpoint?: string }) | null {
  const endpoint = env.BACKBLAZE_ENDPOINT, bucket = env.BACKBLAZE_BUCKETNAME, keyId = env.BACKBLAZE_KEYID, appKey = env.BACKBLAZE_APPLICATIONKEY
  if (!bucket || !keyId || !appKey) return null
  return { bucket, keyId, appKey, ...(endpoint ? { endpoint } : {}) }
}

/** The S3 address belongs to the account, so Backblaze can tell it from the key. */
export async function accountEndpoint(keyId: string, appKey: string, send: typeof fetch = fetch) {
  const r = await send(ACCOUNT, { headers: { Authorization: `Basic ${btoa(`${keyId.trim()}:${appKey.trim()}`)}` } })
  if (!r.ok) throw new Error(`B2 answered ${r.status} when asked for the account endpoint`)
  const url = ((await r.json()) as { apiInfo?: { storageApi?: { s3ApiUrl?: string } } }).apiInfo?.storageApi?.s3ApiUrl
  if (!url || !/^https:\/\/s3\.[a-z0-9-]+\.backblazeb2\.com\/?$/.test(url)) throw new Error('B2 did not return an S3 endpoint for this account')
  return url
}

export function b2Host(endpoint: string) {
  const host = endpoint.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
  return { host, region: host.split('.')[1] ?? 'us-west-000' }
}

function client(k: B2Config) {
  const { host, region } = b2Host(k.endpoint)
  return { host, aws: new AwsClient({ accessKeyId: k.keyId.trim(), secretAccessKey: k.appKey.trim(), service: 's3', region }) }
}

export async function putSnapshot(k: B2Config, key: string, body: string, send: typeof fetch = fetch) {
  const { host, aws } = client(k)
  const url = `https://${host}/${k.bucket.trim()}/${key}`
  const r = await send(await aws.sign(url, { method: 'PUT', body, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' } }))
  if (!r.ok) throw new Error(`B2 answered ${r.status} for PUT ${key}`)
}

export async function getSnapshot(k: B2Config, key: string, send: typeof fetch = fetch) {
  const { host, aws } = client(k)
  const url = `https://${host}/${k.bucket.trim()}/${key}`
  const r = await send(await aws.sign(url, { method: 'GET' }))
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`B2 answered ${r.status} for GET ${key}`)
  return await r.text()
}

export const SNAPSHOT_KEY = 'kalender/holidays.json'
