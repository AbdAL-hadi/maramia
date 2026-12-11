import '../styles/tools.css'
import image from '../assets/hospitality.webp'
import { EditorialHero } from '../components/experience/EditorialHero'
import { useLanguage } from '../context/LanguageContext'
import { FeedbackForm } from '../components/customer/FeedbackForm'
import '../styles/hospitality.css'

export default function FeedbackPage() {
  const { t } = useLanguage()

  return <div className="editorial-page feedback-page">
    <EditorialHero variant="restaurant" image={image} label={t('feedbackTitle')} title={t('feedbackHero')} intro={t('feedbackIntro')}>
      <a className="button button--gold" href="#guest-ratings">{t('feedbackForm')}</a>
    </EditorialHero>
    <section className="editorial-section" id="guest-ratings" tabIndex={-1} aria-labelledby="feedback-heading">
      <div className="container feedback-container">
        <h2 id="feedback-heading">{t('feedbackForm')}</h2>
        <FeedbackForm />
      </div>
    </section>
  </div>
}
