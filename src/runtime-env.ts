export function requireRuntimeEnv(name: string): string {
  const value = process.env[name]
  if (!value?.trim()) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

export function authOrigin(): string {
  const url = URL.parse(requireRuntimeEnv('BETTER_AUTH_URL'))
  if (
    !url ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.hostname.includes('*') ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error('BETTER_AUTH_URL must be a single HTTP or HTTPS origin')
  }
  return url.origin
}
