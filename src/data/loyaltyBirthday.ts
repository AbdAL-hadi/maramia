import type { LoyaltyMembership } from './loyalty'
import { addCalendarDays, dubaiInstant, dubaiNow } from './reservationTime'

export type Birthday = { month: number; day: number }

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function cleanBirthday(value: unknown): Birthday | undefined {
  if (!value || typeof value !== 'object') return
  const { month, day } = value as Partial<Birthday>
  if (typeof month !== 'number' || !Number.isInteger(month) || month < 1 || month > 12) return
  if (typeof day !== 'number' || !Number.isInteger(day) || day < 1 || day > daysInMonth(2000, month)) return
  return { month, day }
}

function calendarDate(year: number, month: number, day: number) {
  const clamped = Math.min(day, daysInMonth(year, month))
  return [year, String(month).padStart(2, '0'), String(clamped).padStart(2, '0')].join('-')
}

export function hasBirthdayInvitation(member: LoyaltyMembership, now: Date) {
  const birthday = member.birthday
  if (!birthday) return false
  const today = dubaiNow(now).date
  const [year, month, day] = today.split('-').map(Number)
  const end = addCalendarDays(today, 7)
  const thisYear = calendarDate(year, birthday.month, birthday.day)
  const upcoming = thisYear >= today ? thisYear : calendarDate(year + 1, birthday.month, birthday.day)
  if (upcoming > end) return false

  const pastMonth = new Date(Date.UTC(year, month - 7, 1))
  const cutoffDate = calendarDate(pastMonth.getUTCFullYear(), pastMonth.getUTCMonth() + 1, day)
  const cutoff = dubaiInstant(cutoffDate, 0).getTime()
  const visits = new Set(member.ledger.flatMap((entry) =>
    entry.type === 'visit' && entry.reference && entry.timestamp >= cutoff && entry.timestamp <= now.getTime() ? [entry.reference] : [],
  ))
  return visits.size >= 3
}
