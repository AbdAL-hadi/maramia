import { CakeSlice } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../context/LanguageContext'
import { useOrdering } from '../../context/OrderingContext'
import type { LoyaltyMembership } from '../../data/loyalty'
import { cleanBirthday, hasBirthdayInvitation, type Birthday } from '../../data/loyaltyBirthday'
import { reservationLink } from '../../data/reservationLinks'
import { useBookingClock } from '../../hooks/useBookingClock'
import type { CopyKey } from '../../i18n/copy'

export function birthdayFromForm(form: HTMLFormElement): Birthday | undefined | null {
  const data = new FormData(form)
  const day = data.get('birthday-day')
  const month = data.get('birthday-month')
  if (!day && !month) return undefined
  return cleanBirthday({ day: Number(day), month: Number(month) }) ?? null
}

export function BirthdayFields({ birthday, invalid = false }: { birthday?: Birthday; invalid?: boolean }) {
  const { t, language } = useLanguage()
  const hint = useId()
  const locale = language === 'ar' ? 'ar-AE' : 'en-AE'
  const months = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC', calendar: 'gregory' })
  return <fieldset className="loyalty-birthday-fields" aria-describedby={hint}>
    <legend>{t('birthdayOptional')}</legend>
    <p id={hint}>{t('birthdayHint')}</p>
    <div className="loyalty-birthday-selects">
      <label className="order-field"><span>{t('birthdayDay')}</span>
        <select name="birthday-day" defaultValue={birthday?.day ?? ''} aria-invalid={invalid || undefined}>
          <option value="">{t('birthdayDay')}</option>
          {Array.from({ length: 31 }, (_, index) => index + 1).map((day) =>
            <option key={day} value={day}>{day.toLocaleString(locale)}</option>)}
        </select>
      </label>
      <label className="order-field"><span>{t('birthdayMonth')}</span>
        <select name="birthday-month" defaultValue={birthday?.month ?? ''} aria-invalid={invalid || undefined}>
          <option value="">{t('birthdayMonth')}</option>
          {Array.from({ length: 12 }, (_, index) => index + 1).map((month) =>
            <option key={month} value={month}>{months.format(Date.UTC(2000, month - 1, 1))}</option>)}
        </select>
      </label>
    </div>
  </fieldset>
}

export function BirthdaySettings({ birthday }: { birthday?: Birthday }) {
  const { t } = useLanguage()
  const { saveBirthday } = useOrdering()
  const form = useRef<HTMLFormElement>(null)
  const [notice, setNotice] = useState<CopyKey>()
  const [pending, setPending] = useState(false)

  async function save(next?: Birthday) {
    if (pending) return
    setPending(true)
    const saved = await saveBirthday(next)
    setPending(false)
    setNotice(saved ? next ? 'birthdaySaved' : 'birthdayCleared' : 'storageError')
    if (saved && !next) form.current?.reset()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = birthdayFromForm(event.currentTarget)
    if (next === null) return setNotice('birthdayInvalid')
    void save(next)
  }

  const error = notice === 'birthdayInvalid' || notice === 'storageError'
  return <form ref={form} className="loyalty-birthday-settings" onSubmit={submit} onChange={() => setNotice(undefined)}>
    <BirthdayFields key={birthday ? `${birthday.month}-${birthday.day}` : 'empty'} birthday={birthday} invalid={notice === 'birthdayInvalid'} />
    <div className="editorial-actions">
      <button type="submit" className="button button--forest" disabled={pending}>{t('birthdaySave')}</button>
      {birthday && <button type="button" className="button button--line" disabled={pending} onClick={() => void save()}>{t('birthdayClear')}</button>}
    </div>
    {notice && <p className={error ? 'field-error' : undefined} role={error ? 'alert' : 'status'}>{t(notice)}</p>}
  </form>
}

export function BirthdayInvitation({ member }: { member: LoyaltyMembership }) {
  const { t } = useLanguage()
  const now = useBookingClock()
  const title = useId()
  if (!hasBirthdayInvitation(member, now)) return null
  return <section className="container loyalty-birthday-invitation" aria-labelledby={title}>
    <CakeSlice size={30} aria-hidden="true" />
    <div><h2 id={title}>{t('birthdayInviteTitle')}</h2><p>{t('birthdayInviteBody')}</p></div>
    <Link className="button button--gold" to={reservationLink(undefined, 'birthday')}>{t('birthdayInviteBook')}</Link>
  </section>
}
