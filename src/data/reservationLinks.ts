import type { Occasion, SeatingZone } from '../types/reservation'
import { occasions, reservationSettings, seatingZones } from './reservations'

export function reservationLink(seating?: SeatingZone, occasion?: Occasion) {
  const params = new URLSearchParams()
  if (seating) params.set('seating', seating)
  if (occasion) params.set('occasion', occasion)
  const query = params.toString()
  return query ? `/reservation?${query}` : '/reservation'
}

export function reservationPreferences(params: URLSearchParams) {
  const guests = Number(params.get('guests'))
  return {
    guests: Number.isInteger(guests) && guests >= 1 && guests <= reservationSettings.maxGuests ? guests : 2,
    seating: seatingZones.find((zone) => params.get('seating') === zone) ?? 'any' as const,
    occasion: occasions.find((occasion) => params.get('occasion') === occasion) ?? 'casual' as const,
  }
}
