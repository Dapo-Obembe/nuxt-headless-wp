/** Only same-site relative paths. Blocks open redirects such as //evil.com or /\evil.com. */
export function safeRedirect(target: unknown, fallback = '/dashboard'): string {
  if (typeof target !== 'string') return fallback
  if (!target.startsWith('/') || target.startsWith('//') || target.includes('\\')) return fallback
  return target
}
