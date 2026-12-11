import { Link } from 'react-router-dom'
import { SageSprig } from '../components/Brand'
import { FeedbackForm } from '../components/customer/FeedbackForm'
import { useLanguage } from '../context/LanguageContext'

export function HomeFeedback() {
  const { t } = useLanguage()
  return <section id="guest-ratings" className="home-feedback section-space" aria-labelledby="home-feedback-title" tabIndex={-1}>
    <div className="container home-feedback-grid">
      <div className="home-feedback-copy">
        <p className="eyebrow">{t('feedbackTitle')}</p>
        <h2 id="home-feedback-title">{t('feedbackHomeTitle')}</h2>
        <p className="section-text">{t('feedbackHomeIntro')}</p>
        <p className="feedback-local-note">{t('feedbackLocalNote')}</p>
        <Link className="button button--line" to="/feedback">{t('feedbackFullForm')}</Link>
        <SageSprig className="home-feedback-sprig" />
      </div>
      <div className="home-feedback-card">
        <h3>{t('feedbackHero')}</h3>
        <FeedbackForm compact />
      </div>
    </div>
  </section>
}
