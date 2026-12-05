import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../src/app'
import { menuRepository } from '../src/repositories/menu.repository'
import { menuCatalog } from '../../src/data/menu'
test('repository preserves the original catalogue and isolates mutations', async () => {
  const items = await menuRepository.list()
  assert.deepEqual(items, menuCatalog)
  assert.equal(items.length, 49)
  const item = await menuRepository.find('hummus')
  assert(item)
  item.priceAED = 999
  assert.equal((await menuRepository.find('hummus'))?.priceAED, 28)
})
test('menu HTTP endpoints and validation', async () => {
  const server = createApp({ port: 8000, origins: [] }).listen(0, '127.0.0.1')
  try {
    await once(server, 'listening')
    const address = server.address()
    assert(address && typeof address !== 'string')
    const base = 'http://127.0.0.1:' + address.port + '/api/menu'
    const all = await fetch(base)
    assert.equal(all.status, 200)
    assert.equal((await all.json()).total, 49)
    const categories = await fetch(base + '/categories')
    assert.equal(Object.keys(await categories.json()).length, 8)
    const detail = await fetch(base + '/hummus')
    assert.equal((await detail.json()).priceAED, 28)
    const filtered = await fetch(base + '?category=cold-mezze&search=hum&vegetarian=true')
    const result = await filtered.json()
    assert(result.items.some((x: {id: string}) => x.id === 'hummus'))
    assert(result.items.every((x: {category: string}) => x.category === 'cold-mezze'))
    const arabic = await fetch(base + '?search=' + encodeURIComponent('مسخن'))
    assert((await arabic.json()).items.some((x: {id: string}) => x.id === 'chicken-musakhan'))
    const sorted = await (await fetch(base + '?sort=price-asc')).json()
    assert.deepEqual(sorted.items.map((x: {priceAED: number}) => x.priceAED), sorted.items.map((x: {priceAED: number}) => x.priceAED).sort((a: number,b: number) => a-b))
    assert.equal((await fetch(base + '/not-a-dish')).status, 404)
    assert.equal((await fetch(base + '?category=invalid')).status, 400)
    assert.equal((await fetch(base + '?search=a&search=b')).status, 400)
  } finally {
    server.closeAllConnections()
    await new Promise<void>((resolve,reject) => server.close(err => err ? reject(err) : resolve()))
  }
})
