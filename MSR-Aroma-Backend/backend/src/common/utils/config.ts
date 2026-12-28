export function requireSecret(name: string, minLength = 32) {
  const value = process.env[name]
  if (!value || value.length < minLength) {
    throw new Error(`${name} must be set to a secret of at least ${minLength} characters.`)
  }
  return value
}

export function allowedOrigins() {
  const values = (process.env.FRONTEND_ORIGIN ?? 'http://127.0.0.1:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
  if (!values.length) throw new Error('At least one FRONTEND_ORIGIN must be configured.')
  return values
}

/**
 * Reset tokens are deliberately returned only by an explicitly opted-in local
 * development server.  `NODE_ENV !== 'production'` is not sufficient here:
 * staging commonly uses a non-production value too.
 */
export function mayExposeDevelopmentResetTokens() {
  if (process.env.NODE_ENV !== 'development' || process.env.EXPOSE_LOCAL_DEVELOPMENT_RESET_TOKENS !== 'true') {
    return false
  }
  try {
    const database = new URL(process.env.DATABASE_URL ?? '')
    const localHost = database.hostname === '127.0.0.1' || database.hostname === 'localhost' || database.hostname === '::1'
    const databaseName = database.pathname.replace(/^\//, '')
    return localHost && (databaseName === 'msr_dev' || databaseName.startsWith('msr_test_'))
  } catch {
    return false
  }
}

export function isLocalDevelopmentDatabase() {
  try {
    const database = new URL(process.env.DATABASE_URL ?? '')
    return process.env.NODE_ENV === 'development' &&
      (database.hostname === '127.0.0.1' || database.hostname === 'localhost' || database.hostname === '::1') &&
      database.pathname === '/msr_dev'
  } catch {
    return false
  }
}
