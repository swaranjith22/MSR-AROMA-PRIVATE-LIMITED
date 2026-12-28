import assert from 'node:assert/strict'

const base = process.env.LIVE_API_URL ?? 'http://127.0.0.1:4000/api/v1'
const origin = process.env.LIVE_FRONTEND_ORIGIN ?? 'http://127.0.0.1:3000'
const email = process.env.LIVE_EMAIL
const password = process.env.LIVE_PASSWORD
if (!email || !password) throw new Error('Set LIVE_EMAIL and LIVE_PASSWORD for a non-MFA development account.')

let refreshCookie
function captureCookie(response) {
  const cookie = response.headers.getSetCookie?.()[0] ?? response.headers.get('set-cookie')
  const match = cookie && /^msr_refresh=([^;]+)/.exec(cookie)
  if (match) refreshCookie = `msr_refresh=${match[1]}`
  return cookie
}
async function request(path, expectedStatus, options = {}) {
  const { method = 'GET', token, body, browser = false, cookie = refreshCookie } = options
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  if (browser) {
    headers.Origin = origin
    headers['X-CSRF-Protection'] = '1'
    if (cookie) headers.Cookie = cookie
  }
  const response = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const text = await response.text()
  let data = null
  if (text) { try { data = JSON.parse(text) } catch { data = text } }
  assert.equal(response.status, expectedStatus, `${path} returned ${response.status}: ${text}`)
  return { response, data, cookie: captureCookie(response) }
}

await request('/health', 200)
await request('/auth/me', 401)
await request('/auth/refresh', 401, { method: 'POST' })
const login = await request('/auth/login', 200, { method: 'POST', body: { email, password, rememberMe: false } })
assert.ok(login.data.accessToken, 'Live account must complete login without a pending MFA challenge.')
assert.ok(refreshCookie, 'Login must set an HttpOnly refresh cookie.')
assert.match(login.cookie, /HttpOnly/i)
assert.match(login.cookie, /SameSite=Lax/i)
assert.match(login.cookie, /Path=\/api\/v1\/auth/i)
const firstAccessToken = login.data.accessToken
assert.equal((await request('/auth/me', 200, { token: firstAccessToken })).data.email, email.toLowerCase())
await request('/auth/refresh', 401, { method: 'POST', browser: false })
const beforeRefresh = refreshCookie
const refreshed = await request('/auth/refresh', 200, { method: 'POST', browser: true })
assert.ok(refreshed.data.accessToken)
assert.notEqual(refreshCookie, beforeRefresh, 'Refresh token must rotate.')
assert.equal((await request('/auth/me', 200, { token: refreshed.data.accessToken })).data.email, email.toLowerCase())
await request('/auth/logout', 204, { method: 'POST', browser: true })
await request('/auth/me', 401, { token: refreshed.data.accessToken })
await request('/auth/refresh', 401, { method: 'POST', browser: true, cookie: beforeRefresh })
console.log('Live API authentication checks passed')
