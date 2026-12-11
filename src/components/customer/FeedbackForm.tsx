import { useId, useRef, useState, type FormEvent } from 'react'
import { Star } from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'
import { cleanRatings, feedbackFields, type FeedbackField, type FeedbackRatings } from '../../data/customerFeedback'
import { recordEvent } from '../../data/marketingAnalytics'
import type { CopyKey } from '../../i18n/copy'
import { feedbackLabels } from '../../i18n/tools'
import '../../styles/feedback.css'

export function FeedbackForm({ compact = false }: { compact?: boolean }) {
  const { language, t } = useLanguage()
  const id = useId()
  const [ratings, setRatings] = useState<FeedbackRatings>({})
  const [message, setMessage] = useState<CopyKey | null>(null)
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)
  const submitted = message === 'feedbackThankYou'
  const locale = language === 'ar' ? 'ar-AE' : 'en-AE'

  function choose(field: FeedbackField, score?: number) {
    setRatings((previous) => ({ ...previous, [field]: score }))
    setMessage(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current || submitted) return
    const clean = cleanRatings(ratings)
    if (!Object.keys(clean).length) {
      setMessage('feedbackRequired')
      return
    }
    submitting.current = true
    setPending(true)
    try {
      const saved = await recordEvent('customer_feedback', { ratings: clean })
      setMessage(saved ? 'feedbackThankYou' : 'storageError')
    } catch {
      setMessage('storageError')
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  function question(field: FeedbackField) {
    const nps = field === 'recommendation'
    const stars = compact && field === 'overall'
    const numbers = Array.from({ length: nps ? 11 : 5 }, (_, index) => nps ? index : index + 1)
    return <fieldset key={field} name={field} disabled={submitted || pending}>
      <legend>{feedbackLabels[field][language]}</legend>
      {nps && <p>{t('feedbackNpsGuide')}</p>}
      <div className={'rating-choices' + (stars ? ' rating-choices--stars' : '')}>
        {numbers.map((score) => <label className={'rating-option' + (stars && score <= (ratings.overall ?? 0) ? ' rating-option--filled' : '')} key={score}>
          <input type="radio" name={field} value={score} checked={ratings[field] === score} onChange={() => choose(field, score)} />
          <span>{stars && <Star size={24} aria-hidden="true" />}{score.toLocaleString(locale)}</span>
        </label>)}
        {ratings[field] !== undefined && <button type="button" className="rating-clear" onClick={() => choose(field)}>{t('feedbackSkip')}</button>}
      </div>
    </fieldset>
  }

  return <form className="feedback-form" onSubmit={(event) => void submit(event)} aria-label={t('feedbackForm')} aria-busy={pending} aria-describedby={id + '-guide'}>
    <p id={id + '-guide'} className="feedback-guide">{t('feedbackGuide')}</p>
    {compact ? <>
      {question('overall')}
      <details className="feedback-details">
        <summary>{t('feedbackMore')}</summary>
        <div className="feedback-extra">{feedbackFields.filter((field) => field !== 'overall').map(question)}</div>
      </details>
    </> : feedbackFields.map(question)}
    <button type="submit" className="button button--forest" disabled={submitted || pending}>{t('feedbackSend')}</button>
    {message && <p className="feedback-confirmation" role={submitted ? 'status' : 'alert'}>{t(message)}</p>}
  </form>
}
