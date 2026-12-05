import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../src/app'
import { readConfig } from '../src/config'
test('health, unknown route, CORS and malformed JSON', async () => {
  const server = createApp({ port: 8000, origins: ['http://localhost:5173'] }).listen(0, '127.0.0.1')
  try {
    await once(server, 'listening')
    const address = server.address()
    assert(address && typeof address !== 'string')
    const base = 'http://127.0.0.1:' + address.port
    const health = await fetch(base + '/api/health', { headers: { Origin: 'http://localhost:5173' } })
    assert.equal(health.status, 200)
    assert.equal(health.headers.get('access-control-allow-origin'), 'http://localhost:5173')
    assert.deepEqual(await health.json(), { status: 'ok', service: 'maramia-backend' })
    const denied = await fetch(base + '/api/health', { headers: { Origin: 'https://example.com' } })
    assert.equal(denied.headers.get('access-control-allow-origin'), null)
    assert.equal((await fetch(base + '/missing')).status, 404)
    assert.equal((await fetch(base + '/api/health', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' })).status, 400)
  } finally {
    server.closeAllConnections()
    await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve()))
  }
})
test('configuration validates ports and origins', () => {
  assert.equal(readConfig({}).port, 8000)
  assert.throws(() => readConfig({ PORT: '70000' }))
  assert.throws(() => readConfig({ CORS_ORIGINS: '*' }))
})
