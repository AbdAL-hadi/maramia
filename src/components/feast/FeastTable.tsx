import { ChevronLeft, ChevronRight, Move, Plus, X } from 'lucide-react'
import { useRef, useState, type CSSProperties } from 'react'
import tableImage from '../../assets/feast/round-table.webp'
import placeImage from '../../assets/feast/place-setting.webp'
import { useLanguage } from '../../context/LanguageContext'
import { feastDishScale, feastPlaceScale, feastPlaceSettings, feastSlots, feastTablePercent, type FeastDish } from '../../data/feast'
import { resolveDish } from '../../data/orderMath'
import type { MenuItem } from '../../types/menu'
import { DishMedia } from '../menu/DishMedia'

const dishImages = import.meta.glob<string>(['../../assets/feast/*.webp', '!../../assets/feast/*table.webp', '!../../assets/feast/place-setting.webp'], { eager: true, import: 'default' })
const dishAsset = (id: string) => dishImages['../../assets/feast/' + id + '.webp']
export const feastDragType = 'application/x-maramia-dish'
export const tableSize = feastSlots.length

type Props = {
  dishes: FeastDish[]
  guests: number
  page: number
  pages: number
  setPage: (page: number) => void
  add: (id: string, slot: number) => void
  move: (id: string, slot: number) => void
  remove: (id: string) => void
}

export function FeastTable({ dishes, guests, page, pages, setPage, add, move, remove }: Props) {
  const { t, language } = useLanguage()
  const table = useRef<HTMLDivElement>(null)
  const pointer = useRef<{ id: string; x: number; y: number } | null>(null)
  const [position, setPosition] = useState<{ id: string; x: number; y: number } | null>(null)
  const [highlight, setHighlight] = useState(false)
  const offset = page * tableSize
  const visible = dishes.filter(({ slot }) => slot >= offset && slot < offset + tableSize)
  const emptySlot = feastSlots.findIndex((_, index) => !visible.some(({ slot }) => slot === index + offset))
  const name = (item: MenuItem) => language === 'ar' ? item.nameAr : item.nameEn
  const places = feastPlaceSettings(guests)
  const scale = {
    '--feast-dish-size': feastDishScale + 'cqw',
    '--feast-place-size': feastPlaceScale + 'cqw',
  } as CSSProperties
  const number = (n: number) => n.toLocaleString(language === 'ar' ? 'ar-AE' : 'en-AE')

  function point(clientX: number, clientY: number) {
    const bounds = table.current!.getBoundingClientRect()
    return { x: (clientX - bounds.left) / bounds.width * 100, y: (clientY - bounds.top) / bounds.height * 100 }
  }

  function nearestSlot(x: number, y: number, eligible: (slot: number) => boolean = () => true) {
    let nearest = -1
    let distance = Infinity
    feastSlots.forEach(([left, top], index) => {
      if (!eligible(index + offset)) return
      const next = (left - x) ** 2 + (top - y) ** 2
      if (next < distance) {
        nearest = index + offset
        distance = next
      }
    })
    return nearest
  }

  return <section className="feast-table-area" aria-labelledby="feast-table-title" style={scale}>
    <div className="feast-table-caption">
      <h2 id="feast-table-title">{t('feastTable')}</h2>
      <span>{number(guests)} {t('feastPersons')}</span>
    </div>
    <div ref={table} className={'feast-table' + (highlight ? ' feast-table--drop' : '')} style={{ width: feastTablePercent(guests) + '%' }}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes(feastDragType)) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
        setHighlight(true)
      }}
      onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setHighlight(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        setHighlight(false)
        const id = event.dataTransfer.getData(feastDragType)
        if (!id) return
        const { x, y } = point(event.clientX, event.clientY)
        const existing = dishes.find((dish) => dish.itemId === id)
        const slot = nearestSlot(x, y, (slot) => !dishes.some((dish) => dish.slot === slot && dish !== existing))
        add(id, slot)
      }}>
      <img className="feast-table-photo" src={tableImage} alt="" draggable={false} />
      {places.map(([x, y], index) => <img key={index} className="feast-place-setting" src={placeImage} alt="" draggable={false}
        style={{ left: x + '%', top: y + '%' }} />)}
      {!dishes.length && <div className="feast-table-empty">
        <Plus aria-hidden="true" size={31} />
        <strong>{t('feastEmpty')}</strong>
        <a href="#feast-library">{t('feastEmptyAction')}</a>
      </div>}
      {!!visible.length && emptySlot >= 0 && <span className="feast-empty-place" aria-hidden="true"
        style={{ left: feastSlots[emptySlot][0] + '%', top: feastSlots[emptySlot][1] + '%' }}><Plus size={24} /></span>}
      {visible.map((dish) => {
        const item = resolveDish(dish)?.item
        if (!item) return null
        const [x, y] = feastSlots[dish.slot % tableSize]
        const dragging = position?.id === dish.itemId
        const sprite = dishAsset(item.id)
        return <div key={dish.itemId} className={'feast-placed' + (dragging ? ' feast-placed--moving' : '')}
          style={{ left: (dragging ? position.x : x) + '%', top: (dragging ? position.y : y) + '%' }}>
          <button type="button" className="feast-move" aria-label={t('feastMove').replace('{dish}', name(item))} aria-describedby="feast-move-help"
            onPointerDown={(event) => {
              if (event.button !== 0 || !event.isPrimary) return
              pointer.current = { id: dish.itemId, x: event.clientX, y: event.clientY }
              event.currentTarget.setPointerCapture(event.pointerId)
            }}
            onPointerMove={(event) => {
              const start = pointer.current
              if (start?.id !== dish.itemId || Math.hypot(start.x - event.clientX, start.y - event.clientY) < 5 && !dragging) return
              const current = point(event.clientX, event.clientY)
              const dx = current.x - 50
              const dy = current.y - 50
              const scale = Math.min(1, 39 / Math.hypot(dx, dy))
              setPosition({ id: dish.itemId, x: 50 + dx * scale, y: 50 + dy * scale })
            }}
            onPointerUp={(event) => {
              const start = pointer.current
              if (start?.id === dish.itemId && Math.hypot(start.x - event.clientX, start.y - event.clientY) >= 5) {
                const next = point(event.clientX, event.clientY)
                move(dish.itemId, nearestSlot(next.x, next.y))
              }
              pointer.current = null
              setPosition(null)
            }}
            onLostPointerCapture={() => {
              pointer.current = null
              setPosition(null)
            }}
            onKeyDown={(event) => {
              const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
              if (!direction) return
              event.preventDefault()
              const [dx, dy] = direction
              const slot = nearestSlot(x + dx * 32, y + dy * 30,
                (index) => (feastSlots[index - offset][0] - x) * dx + (feastSlots[index - offset][1] - y) * dy > 5)
              if (slot >= 0) move(dish.itemId, slot)
            }}>
            {sprite ? <img className="feast-sprite" src={sprite} alt="" draggable={false} /> :
              <DishMedia item={item} className="feast-plate" priority />}
            <span className="feast-move-icon" aria-hidden="true"><Move size={15} /></span>
          </button>
          <div className="feast-plate-label">
            <span>{name(item)} {dish.quantity > 1 && <bdi>×{number(dish.quantity)}</bdi>}</span>
            <button type="button" aria-label={t('feastRemove').replace('{dish}', name(item))} onClick={() => remove(dish.itemId)}><X size={15} aria-hidden="true" /></button>
          </div>
        </div>
      })}
    </div>
    <p className="feast-move-help" id="feast-move-help">{t('feastMoveHelp')}</p>
    {pages > 1 && <div className="feast-pages">
      <button type="button" aria-label={t('feastPrevious')} disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft size={20} aria-hidden="true" /></button>
      <span>{t('feastPart').replace('{page}', number(page + 1)).replace('{total}', number(pages))}</span>
      <button type="button" aria-label={t('feastNext')} disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}><ChevronRight size={20} aria-hidden="true" /></button>
    </div>}
  </section>
}

const menuImages = import.meta.glob<string>('../../assets/menu/*.webp', { eager: true, import: 'default' })

async function loadPhoto(src: string) {
  const photo = new Image()
  photo.src = src
  await photo.decode()
  return photo
}

export async function saveFeastImage(dishes: FeastDish[], pages: number, guests: number, language: 'ar' | 'en', title: string) {
  const [background, plate] = await Promise.all([loadPhoto(tableImage), loadPhoto(placeImage)])
  const canvas = document.createElement('canvas')
  const width = 1000
  const diameter = width * feastTablePercent(guests) / 100
  const margin = (width - diameter) / 2
  const stride = diameter + 26
  const seatSize = width * feastPlaceScale / 100
  const top = 70
  canvas.width = width
  canvas.height = top + pages * stride
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Image export unavailable')
  ctx.fillStyle = '#fcf9f2'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#20372c'
  ctx.font = language === 'ar' ? '700 34px Cairo, sans-serif' : '500 34px "Playfair Display", Georgia, serif'
  ctx.textAlign = 'center'
  await document.fonts.load(ctx.font)
  ctx.fillText(title, width / 2, 47)
  const places = feastPlaceSettings(guests)
  for (let page = 0; page < pages; page++) {
    const y = top + page * stride
    ctx.save()
    ctx.beginPath()
    ctx.arc(width / 2, y + diameter / 2, diameter / 2, 0, 2 * Math.PI)
    ctx.clip()
    ctx.fillStyle = '#5d3924'
    ctx.fillRect(margin, y, diameter, diameter)
    ctx.drawImage(background, margin, y, diameter, diameter)
    ctx.restore()
    for (const [px, py] of places) {
      ctx.drawImage(plate, margin + diameter * px / 100 - seatSize / 2, y + diameter * py / 100 - seatSize / 2, seatSize, seatSize)
    }
  }
  const photos = await Promise.all(dishes.map(async (dish) => {
    const item = resolveDish(dish)?.item
    if (!item) return null
    const sprite = dishAsset(item.id)
    const src = sprite || menuImages['../../assets/menu/' + item.image + '.webp']
    const photo = src ? await loadPhoto(src).catch(() => null) : null
    return { dish, item, photo, sprite }
  }))
  for (const entry of photos) {
    if (!entry) continue
    const { dish, item, photo, sprite } = entry
    const [xPercent, yPercent] = feastSlots[dish.slot % tableSize]
    const x = margin + diameter * xPercent / 100
    const y = top + stride * Math.floor(dish.slot / tableSize) + diameter * yPercent / 100
    const radius = width * feastDishScale / 200
    ctx.save()
    if (!sprite) {
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fillStyle = '#eadbba'
      ctx.fill()
      ctx.clip()
    }
    if (photo) {
      const edge = Math.min(photo.width, photo.height)
      if (sprite) ctx.drawImage(photo, x - radius, y - radius, radius * 2, radius * 2)
      else ctx.drawImage(photo, (photo.width - edge) / 2, (photo.height - edge) / 2, edge, edge, x - radius, y - radius, radius * 2, radius * 2)
    }
    ctx.restore()
    const label = (language === 'ar' ? item.nameAr : item.nameEn) + (dish.quantity > 1 ? ' ×' + dish.quantity : '')
    ctx.font = language === 'ar' ? '700 18px Cairo, sans-serif' : '600 18px "DM Sans", sans-serif'
    const labelWidth = Math.min(220, ctx.measureText(label).width + 25)
    ctx.fillStyle = '#fcf9f2'
    ctx.beginPath()
    ctx.roundRect(x - labelWidth / 2, y + radius - 9, labelWidth, 32, 15)
    ctx.fill()
    ctx.fillStyle = '#20372c'
    ctx.fillText(label, x, y + radius + 13, labelWidth - 12)
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Image encoding failed')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'maramia-feast.png'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
