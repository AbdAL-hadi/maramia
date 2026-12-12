import { readStorage } from '../hooks/storage'
import type { DishSelection, MenuCategory, MenuItem } from '../types/menu'
import { menuCatalog } from './menu'
import { maxLineQuantity, resolveDish } from './orderMath'

export const feastKey = 'maramia.feast.v1'
export const feastMenu = menuCatalog.filter(({ available }) => available)
export const feastGuests = [2, 3, 4, 5, 6, 7, 8] as const
export const feastSlots = [
  [50, 48], [21, 43], [79, 43], [79, 70], [21, 70],
  [50, 77], [50, 19], [26, 24], [74, 24],
] as const

export type FeastDish = DishSelection & { slot: number }
export type FeastDraft = { guests: number; budget: number; dishes: FeastDish[] }

export const feastCategories = {
  feastStarter: ['cold-mezze', 'hot-mezze', 'sides'],
  feastMain: ['traditional', 'charcoal-grill'],
  feastDessert: ['desserts'],
  feastDrinks: ['cold-beverages', 'hot-beverages'],
} satisfies Record<string, MenuCategory[]>

export function defaultSelection(item: MenuItem): DishSelection {
  return { itemId: item.id, variantId: item.variants[0]?.id ?? null, quantity: 1, instructions: '' }
}

export function readFeast(): FeastDraft {
  const stored = readStorage<Partial<FeastDraft> | null>(feastKey, null)
  const guests = feastGuests.find((count) => count === stored?.guests) ?? 4
  const budget = typeof stored?.budget === 'number' && Number.isInteger(stored.budget) && stored.budget >= 1 && stored.budget <= 10000 ? stored.budget : 400
  const dishes: FeastDish[] = []
  if (Array.isArray(stored?.dishes)) {
    for (const dish of stored.dishes.slice(0, feastMenu.length)) {
      if (!dish || !resolveDish(dish) || !Number.isInteger(dish.quantity) || dish.quantity < 1 || dish.quantity > maxLineQuantity) continue
      if (!Number.isInteger(dish.slot) || dish.slot < 0 || dish.slot >= Math.ceil(feastMenu.length / feastSlots.length) * feastSlots.length) continue
      if (dishes.some((existing) => existing.itemId === dish.itemId || existing.slot === dish.slot)) continue
      dishes.push({ itemId: dish.itemId, variantId: dish.variantId, quantity: dish.quantity, slot: dish.slot, instructions: '' })
    }
  }
  return { guests, budget, dishes }
}

export function suggestedDish(dishes: readonly FeastDish[], guests: number, remaining: number) {
  const existing = new Set(dishes.map(({ itemId }) => itemId))
  const mainCount = dishes.reduce((total, dish) => {
    const item = resolveDish(dish)?.item
    return total + (item && feastCategories.feastMain.some((category) => category === item.category) ? dish.quantity : 0)
  }, 0)
  const preferred = mainCount < guests / 2 ? ['chicken-musakhan', 'mixed-grill', 'palestinian-maftoul'] : ['nabulsi-knafeh', 'fattoush', 'hummus']
  const affordable = (item: MenuItem) => !existing.has(item.id) && (resolveDish(defaultSelection(item))?.unitPrice ?? Infinity) <= remaining
  for (const id of preferred) {
    const item = feastMenu.find((item) => item.id === id && affordable(item))
    if (item) return item
  }
  return feastMenu.find(affordable)
}

export function firstFreeSlot(dishes: readonly FeastDish[], start = 0) {
  const occupied = new Set(dishes.map(({ slot }) => slot))
  let slot = start
  while (occupied.has(slot)) slot++
  return slot
}

export function moveDish(dishes: FeastDish[], id: string, slot: number) {
  const current = dishes.find((dish) => dish.itemId === id)
  if (!current || current.slot === slot) return dishes
  return dishes.map((dish) => {
    if (dish.itemId === id) return { ...dish, slot }
    if (dish.slot === slot) return { ...dish, slot: current.slot }
    return dish
  })
}
