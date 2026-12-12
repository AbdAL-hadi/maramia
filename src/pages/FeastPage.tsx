import { ClipboardList, Coins, Download, Minus, Plus, Search, ShoppingBag, Users, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { DishMedia } from '../components/menu/DishMedia'
import { FeastTable, feastDragType, saveFeastImage, tableSize } from '../components/feast/FeastTable'
import { useLanguage } from '../context/LanguageContext'
import { useOrdering } from '../context/OrderingContext'
import { defaultSelection, feastCategories, feastFood, feastGuests, feastKey, feastMenu, firstFreeSlot, isFeastDrink, moveDish, placeFeastCup, readFeast, removeFeastCup, suggestedDish } from '../data/feast'
import { aedCurrency, normalizeSearchText } from '../data/menuFilters'
import { calculateSubtotal, maxLineQuantity, resolveDish } from '../data/orderMath'
import { writeStorage } from '../hooks/storage'
import type { CopyKey } from '../i18n/copy'
import type { MenuCategory, MenuItem } from '../types/menu'
import '../styles/feast.css'

type Category = keyof typeof feastCategories | 'feastAll'
const categories: Category[] = ['feastAll', 'feastStarter', 'feastMain', 'feastDessert', 'feastDrinks']
const featured = ['hummus', 'falafel', 'chicken-musakhan', 'nabulsi-knafeh']
const featuredLibrary = [
  ...featured.flatMap((id) => feastMenu.filter((item) => item.id === id)),
  ...feastMenu.filter(({ id }) => !featured.includes(id)),
]

export default function FeastPage() {
  const { t, language } = useLanguage()
  const { addMany } = useOrdering()
  const [draft, setDraft] = useState(readFeast)
  const [budgetInput, setBudgetInput] = useState(() => String(draft.budget))
  const [category, setCategory] = useState<Category>('feastAll')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [notice, setNotice] = useState<CopyKey | null>(null)
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [addedKey, setAddedKey] = useState('')
  const pending = useRef(false)
  const { dishes, guests, budget } = draft
  const locale = language === 'ar' ? 'ar-AE' : 'en-AE'
  const name = (item: MenuItem) => language === 'ar' ? item.nameAr : item.nameEn
  const money = (fils: number) => aedCurrency[language].format(fils / 100)
  const search = normalizeSearchText(query)
  const available = featuredLibrary.filter((item) =>
    (category === 'feastAll' || (feastCategories[category] as MenuCategory[]).includes(item.category)) &&
    [item.nameAr, item.nameEn].some((label) => normalizeSearchText(label).includes(search)))
  const total = calculateSubtotal(dishes)
  const remaining = budget * 100 - total
  const used = Math.round(total / budget)
  const recommendation = suggestedDish(dishes, guests, remaining)
  const food = feastFood(dishes)
  const pages = Math.floor(Math.max(0, ...food.map(({ slot }) => slot)) / tableSize) + 1
  const activePage = Math.min(page, pages - 1)
  const cartKey = JSON.stringify(dishes.map(({ itemId, variantId, quantity }) => [itemId, variantId, quantity]).sort())
  const added = addedKey === cartKey

  useEffect(() => { writeStorage(feastKey, draft) }, [draft])

  function selectDish(id: string, target?: number) {
    const item = feastMenu.find((dish) => dish.id === id)
    if (!item) return
    const previous = dishes.find((dish) => dish.itemId === id)
    if (previous && previous.quantity >= maxLineQuantity) {
      setNotice('feastLimit')
      return
    }
    if (isFeastDrink(item.category)) {
      setNotice(null)
      setDraft((current) => {
        const line = current.dishes.find((dish) => dish.itemId === id) ?? { ...defaultSelection(item), slot: 0, quantity: 0 }
        if (line.quantity >= maxLineQuantity) return current
        const updated = { ...line, quantity: line.quantity + 1 }
        const next = { ...current, dishes: line.quantity
          ? current.dishes.map((dish) => dish.itemId === id ? updated : dish) : [...current.dishes, updated] }
        return target === undefined ? next : placeFeastCup(next, id + ':' + line.quantity, target)
      })
      return
    }
    if (previous) {
      changeQuantity(id, 1)
      if (target !== undefined && target >= 0) {
        move(id, target)
        setPage(Math.floor(target / tableSize))
      } else setPage(Math.floor(previous.slot / tableSize))
      return
    }
    const preferred = firstFreeSlot(food, activePage * tableSize)
    const slot = target !== undefined && target >= 0 ? target : preferred < (activePage + 1) * tableSize ? preferred : firstFreeSlot(food)
    setNotice(null)
    setDraft((current) => ({ ...current, dishes: [...current.dishes, { ...defaultSelection(item), slot }] }))
    setPage(Math.floor(slot / tableSize))
  }

  function changeQuantity(id: string, delta: number) {
    setNotice(null)
    setDraft((current) => ({
      ...current,
      dishes: current.dishes.map((dish) => dish.itemId === id
        ? { ...dish, quantity: Math.max(1, Math.min(maxLineQuantity, dish.quantity + delta)) } : dish),
    }))
  }

  function move(id: string, slot: number) {
    setDraft((current) => ({ ...current, dishes: moveDish(current.dishes, id, slot) }))
  }

  function moveCup(key: string, slot: number) {
    setDraft((current) => placeFeastCup(current, key, slot))
  }

  function removeCup(key: string) {
    setNotice(null)
    setDraft((current) => removeFeastCup(current, key))
  }

  function remove(id: string) {
    setNotice(null)
    const nextDishes = dishes.filter(({ itemId }) => itemId !== id)
    setDraft((current) => ({ ...current, dishes: nextDishes }))
    setPage(Math.min(activePage, Math.floor(Math.max(0, ...feastFood(nextDishes).map(({ slot }) => slot)) / tableSize)))
  }

  async function addFeast() {
    if (pending.current || added || !dishes.length) return
    pending.current = true
    setAdding(true)
    setNotice(null)
    try {
      const result = await addMany(dishes.map(({ itemId, variantId, quantity, instructions }) => ({ itemId, variantId, quantity, instructions })))
      if (result === 'ok') {
        setAddedKey(cartKey)
        setNotice('feastAdded')
      } else setNotice(result === 'limit' ? 'quizCartLimit' : 'unavailableDish')
    } finally {
      pending.current = false
      setAdding(false)
    }
  }

  async function saveImage() {
    setSaving(true)
    setNotice(null)
    try {
      await saveFeastImage(draft, pages, language, t('feastSummary'))
    } catch {
      setNotice('feastSaveError')
    } finally {
      setSaving(false)
    }
  }

  return <div className="feast-page">
    <div className="feast-shell">
      <div className="feast-heading">
        <h1>{t('feastTitle')}</h1>
        <p>{t('feastIntro')}</p>
      </div>
      <div className="feast-controls">
        <label><Users size={20} aria-hidden="true" /><span>{t('feastGuests')}</span>
          <select value={guests} onChange={(event) => setDraft({ ...draft, guests: Number(event.target.value) })}>
            {feastGuests.map((count) => <option key={count} value={count}>{count.toLocaleString(locale)} {t('feastPersons')}</option>)}
          </select>
        </label>
        <label><Coins size={20} aria-hidden="true" /><span>{t('feastBudget')}</span>
          <input type="number" inputMode="numeric" min="1" max="10000" value={budgetInput} onChange={(event) => {
            const value = event.target.value
            const next = Number(value)
            setBudgetInput(value)
            if (Number.isInteger(next) && next >= 1 && next <= 10000) setDraft({ ...draft, budget: next })
          }} onBlur={() => setBudgetInput(String(budget))} />
          <bdi>{language === 'ar' ? 'د.إ' : 'AED'}</bdi>
        </label>
      </div>
      <div className="feast-grid">
        <section id="feast-library" className="feast-panel feast-library" aria-labelledby="feast-library-title">
          <h2 id="feast-library-title">{t('feastLibrary')}</h2>
          <label className="feast-search"><Search size={18} aria-hidden="true" />
            <input type="search" placeholder={t('feastSearch')} aria-label={t('feastSearch')} value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <div className="feast-filters" role="group" aria-label={t('feastCategory')}>
            {categories.map((key) => <button type="button" key={key} aria-pressed={key === category} onClick={() => setCategory(key)}>{t(key)}</button>)}
          </div>
          <div className="feast-dishes">
            {available.map((item) => <article key={item.id} className="feast-dish" draggable onDragStart={(event) => {
              event.dataTransfer.effectAllowed = 'copy'
              event.dataTransfer.setData(feastDragType, item.id)
            }}>
              <DishMedia item={item} className="feast-thumb" />
              <div><strong>{name(item)}</strong><bdi>{money(resolveDish(defaultSelection(item))!.unitPrice)}</bdi></div>
              <button className="feast-icon-button" type="button" aria-label={t('feastAddDish').replace('{dish}', name(item))} onClick={() => selectDish(item.id)}><Plus size={18} aria-hidden="true" /></button>
            </article>)}
            {!available.length && <p className="feast-muted" role="status">{t('feastNoResults')}</p>}
          </div>
        </section>
        <FeastTable draft={draft} page={activePage} pages={pages} setPage={setPage} add={selectDish} move={move} moveCup={moveCup} removeCup={removeCup} remove={remove} />
        <section className="feast-panel feast-summary" aria-labelledby="feast-summary-title">
          <h2 id="feast-summary-title"><ClipboardList size={20} aria-hidden="true" />{t('feastSummary')}</h2>
          {!dishes.length && <p className="feast-muted">{t('feastEmptyAction')}</p>}
          <ul className="feast-lines">
            {dishes.map((dish) => {
              const resolved = resolveDish(dish)
              if (!resolved) return null
              const { item, unitPrice } = resolved
              const title = name(item)
              return <li key={item.id} className="feast-line">
                <div className="feast-line-heading"><strong>{title}</strong><bdi>{money(unitPrice * dish.quantity)}</bdi></div>
                <div className="feast-line-controls">
                  <div className="feast-quantity">
                    <button type="button" aria-label={t('feastLess').replace('{dish}', title)} disabled={dish.quantity === 1} onClick={() => changeQuantity(item.id, -1)}><Minus size={15} aria-hidden="true" /></button>
                    <bdi>{dish.quantity.toLocaleString(locale)}</bdi>
                    <button type="button" aria-label={t('feastMore').replace('{dish}', title)} disabled={dish.quantity >= maxLineQuantity} onClick={() => changeQuantity(item.id, 1)}><Plus size={15} aria-hidden="true" /></button>
                  </div>
                  {!!item.variants.length && <select aria-label={t('feastPortion').replace('{dish}', title)} value={dish.variantId ?? ''} onChange={(event) => {
                    const variantId = event.target.value
                    setNotice(null)
                    setDraft((current) => ({ ...current, dishes: current.dishes.map((line) => line.itemId === item.id ? { ...line, variantId } : line) }))
                  }}>{item.variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.name[language]}</option>)}</select>}
                  <button type="button" className="feast-line-remove" aria-label={t('feastRemove').replace('{dish}', title)} onClick={() => remove(item.id)}><X size={17} aria-hidden="true" /></button>
                </div>
              </li>
            })}
          </ul>
          <dl className={'feast-totals' + (remaining < 0 ? ' feast-over' : '')}>
            <div><dt>{t('feastSubtotal')}</dt><dd><bdi>{money(total)}</bdi></dd></div>
            <div><dt>{t(remaining < 0 ? 'feastOver' : 'feastRemaining')}</dt><dd><bdi>{money(Math.abs(remaining))}</bdi></dd></div>
          </dl>
          <div className="feast-meter"><span>{t('feastUsed')}</span><bdi>{(used / 100).toLocaleString(locale, { style: 'percent' })}</bdi>
            <progress aria-label={t('feastUsed')} value={Math.min(100, used)} max="100" />
          </div>
          {recommendation && <div className="feast-recommendation">
            <DishMedia item={recommendation} className="feast-thumb" />
            <div><h3>{t('feastSuggest')}</h3><p>{name(recommendation)} · <bdi>{money(resolveDish(defaultSelection(recommendation))!.unitPrice)}</bdi></p>
              <button type="button" onClick={() => selectDish(recommendation.id)}><Plus size={15} aria-hidden="true" />{t('feastAddDish').replace('{dish}', name(recommendation))}</button>
            </div>
          </div>}
          <div className="feast-actions">
            <button type="button" className="button button--gold" disabled={!dishes.length || adding || added} onClick={() => void addFeast()}><ShoppingBag size={19} aria-hidden="true" />{t('feastCart')}</button>
            {added && <Link className="button button--forest" to="/order">{t('feastOpenCart')}</Link>}
            <Link className="button button--line" to={'/reservation?guests=' + guests}>{t('reserve')}</Link>
            <button type="button" className="feast-save" disabled={!dishes.length || saving} onClick={() => void saveImage()}><Download size={17} aria-hidden="true" />{t('feastSave')}</button>
          </div>
          <p className="feast-notice" role="status">{notice && t(notice)}</p>
        </section>
      </div>
    </div>
  </div>
}
