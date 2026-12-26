export const SOURCES = {
  repo: 'https://github.com/bangisa/bot-absensi-pusaka',
  primaryBaseUrl: 'https://api.kemendesa.link/libur-nasional/api',
  secondaryBaseUrl: 'https://data-libur-nasional-indonesia.vercel.app/api',
  fallbackHost: 'https://rust.am',
} as const

export const ALLOWED_HOSTS = new Set(['api.kemendesa.link', 'data-libur-nasional-indonesia.vercel.app', 'rust.am'])
export const OFFICIAL_HOSTS = new Set(['setneg.go.id', 'www.setneg.go.id', 'kemenag.go.id', 'www.kemenag.go.id', 'kemenkopmk.go.id', 'www.kemenkopmk.go.id'])

export function isOfficialUrl(url: string) {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password && OFFICIAL_HOSTS.has(parsed.hostname)
  } catch {
    return false
  }
}

export function kemendesaYearUrl(year: number) {
  return `${SOURCES.primaryBaseUrl}/holidays/${year}.json`
}
export function kemendesaLatestUrl() {
  return `${SOURCES.primaryBaseUrl}/holidays/latest`
}
export function secondaryYearUrl(year: number) {
  return `${SOURCES.secondaryBaseUrl}/libur?year=${year}`
}
export function fallbackYearUrl(year: number) {
  return `${SOURCES.fallbackHost}/data/libur-${year}.json`
}

export function assertAllowedUrl(url: string) {
  const parsed = new URL(url)
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || !ALLOWED_HOSTS.has(parsed.hostname)) {
    throw new Error(`URL is not an allowed holiday source: ${url}`)
  }
  return parsed.href
}
