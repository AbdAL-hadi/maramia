import type { RequestHandler } from 'express'
import { z } from 'zod'
import { createMenuService } from '../services/menu.service'
import { categories } from '../repositories/menu.repository'
const querySchema = z.object({
  category: z.enum(['all','cold-mezze','hot-mezze','charcoal-grill','traditional','sides','desserts','cold-beverages','hot-beverages']).default('all'),
  search: z.string().trim().max(200).default(''),
  vegetarian: z.enum(['true','false']).default('false').transform(x => x === 'true'),
  sort: z.enum(['menu','price-asc','price-desc']).default('menu'),
}).strict()
export function createMenuController(service = createMenuService()) {
  const list: RequestHandler = async (req, res) => {
    const query = querySchema.safeParse(req.query)
    if (!query.success) { res.status(400).json({ error: 'INVALID_QUERY' }); return }
    const { search, ...filters } = query.data
    const items = await service.list({ ...filters, query: search })
    res.json({ items, total: items.length })
  }
  const detail: RequestHandler = async (req, res) => {
    const id = z.string().min(1).max(100).safeParse(req.params.id)
    if (!id.success) { res.status(400).json({ error: 'INVALID_ID' }); return }
    const item = await service.find(id.data)
    if (!item) { res.status(404).json({ error: 'MENU_ITEM_NOT_FOUND' }); return }
    res.json(item)
  }
  const listCategories: RequestHandler = (_req, res) => { res.json(categories) }
  return { list, detail, listCategories }
}
