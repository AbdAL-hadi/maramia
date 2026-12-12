import { readStorage } from '../hooks/storage'
import type { DishSelection, MenuCategory, MenuItem } from '../types/menu'
import { menuCatalog } from './menu'
import { maxLineQuantity, resolveDish } from './orderMath'

export const feastKey = 'maramia.feast.v1'
export const feastMenu = menuCatalog.filter(({ available }) => available)
export const feastGuests = [2, 3, 4, 5, 6, 7, 8] as const
// The same positions drive the interactive table and the exported image.
function ringPositions(count: number, radius: number, startAngle: number) {
  return Array.from({ length: count }, (_, index) => {
    const angle = startAngle + index * 2 * Math.PI / count
    return [50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle)] as const
  })
}

const servingRing = ringPositions(8, 24, Math.PI)
export const feastSlots = [
  [50, 50] as const, servingRing[0], servingRing[4], servingRing[5], servingRing[7],
  servingRing[6], servingRing[2], servingRing[1], servingRing[3],
]
export const feastDishScale = 12
export const feastPlaceScale = 10
export const feastDrinkScale = 5.2

export function feastTablePercent(guests: number) {
  return 72 + (guests - 2) * 4.5
}

export function feastPlaceSettings(guests: number) {
  const angle = guests === 2 ? Math.PI : -Math.PI / 2
  const plates = ringPositions(guests, 40, angle)
  const drinks = ringPositions(guests, 41, angle - Math.PI / 8)
  return plates.map((plate, index) => ({ plate, drink: drinks[index] }))
}

export type FeastDish = DishSelection & { slot: number }
export type FeastDraft = { guests: number; budget: number; dishes: FeastDish[]; cupPositions: (string | null)[] }
type FeastCup = { key: string; dish: FeastDish }

export const feastCategories = {
  feastStarter: ['cold-mezze', 'hot-mezze', 'sides'],
  feastMain: ['traditional', 'charcoal-grill'],
  feastDessert: ['desserts'],
  feastDrinks: ['cold-beverages', 'hot-beverages'],
} satisfies Record<string, MenuCategory[]>

export function isFeastDrink(category?: MenuCategory) {
  return category === 'cold-beverages' || category === 'hot-beverages'
}

export function feastFood(dishes: readonly FeastDish[]) {
  return dishes.filter((dish) => !isFeastDrink(resolveDish(dish)?.item.category))
}

export function feastCups(dishes: readonly FeastDish[], guests: number, positions: readonly (string | null)[]) {
  const cups: FeastCup[] = dishes.flatMap((dish) => isFeastDrink(resolveDish(dish)?.item.category)
    ? Array.from({ length: dish.quantity }, (_, index) => ({ key: dish.itemId + ':' + index, dish }))
    : [])
  const remaining = new Map(cups.map((cup) => [cup.key, cup]))
  const occupied = Array.from({ length: guests }, (_, index) => {
    const key = positions[index]
    const cup = key ? remaining.get(key) : undefined
    if (cup) remaining.delete(cup.key)
    return cup
  })
  const queue = remaining.values()
  return {
    seats: occupied.map((cup) => cup ?? queue.next().value),
    extra: Math.max(0, cups.length - guests),
  }
}

export function placeFeastCup(draft: FeastDraft, key: string, target: number): FeastDraft {
  if (target < 0 || target >= draft.guests) return draft
  const { seats } = feastCups(draft.dishes, draft.guests, draft.cupPositions)
  const current = seats.findIndex((cup) => cup?.key === key)
  const cupPositions = seats.map((cup) => cup?.key ?? null)
  if (current >= 0) cupPositions[current] = cupPositions[target]
  cupPositions[target] = key
  return { ...draft, cupPositions }
}

export function removeFeastCup(draft: FeastDraft, key: string): FeastDraft {
  const { seats } = feastCups(draft.dishes, draft.guests, draft.cupPositions)
  const removed = seats.find((cup) => cup?.key === key)
  if (!removed) return draft

  const { itemId, quantity } = removed.dish
  const prefix = itemId + ':'
  const removedIndex = Number(key.slice(prefix.length))
  const cupPositions = seats.map((cup) => {
    if (!cup || cup.key === key) return null
    if (cup.dish.itemId !== itemId) return cup.key
    const index = Number(cup.key.slice(prefix.length))
    return prefix + (index > removedIndex ? index - 1 : index)
  })
  const dishes = quantity === 1
    ? draft.dishes.filter((dish) => dish.itemId !== itemId)
    : draft.dishes.map((dish) => dish.itemId === itemId ? { ...dish, quantity: quantity - 1 } : dish)
  return { ...draft, dishes, cupPositions }
}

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
      const resolved = dish && resolveDish(dish)
      if (!resolved || !Number.isInteger(dish.quantity) || dish.quantity < 1 || dish.quantity > maxLineQuantity) continue
      const drink = isFeastDrink(resolved.item.category)
      if (!drink && (!Number.isInteger(dish.slot) || dish.slot < 0 || dish.slot >= Math.ceil(feastMenu.length / feastSlots.length) * feastSlots.length)) continue
      if (dishes.some((existing) => existing.itemId === dish.itemId || !drink && existing.slot === dish.slot && !isFeastDrink(resolveDish(existing)?.item.category))) continue
      dishes.push({ itemId: dish.itemId, variantId: dish.variantId, quantity: dish.quantity, slot: drink ? 0 : dish.slot, instructions: '' })
    }
  }
  const cupPositions = Array.isArray(stored?.cupPositions)
    ? stored.cupPositions.slice(0, feastGuests[feastGuests.length - 1]).map((key) => typeof key === 'string' ? key : null)
    : []
  return { guests, budget, dishes, cupPositions }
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
    if (dish.slot === slot && !isFeastDrink(resolveDish(dish)?.item.category)) return { ...dish, slot: current.slot }
    return dish
  })
}
