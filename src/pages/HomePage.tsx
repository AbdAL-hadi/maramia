import { lazy, Suspense } from 'react'
import { useOrdering } from '../context/OrderingContext'
import { Hero } from '../sections/Hero'
import { Story } from '../sections/Story'
import { SignatureDishes } from '../sections/SignatureDishes'
import { UaeExperience } from '../sections/UaeExperience'
import { Hospitality } from '../sections/Hospitality'
import { DiningOffers } from '../sections/DiningOffers'
import { HomeRewards } from '../sections/HomeRewards'
import { HomeFeedback } from '../sections/HomeFeedback'

const BirthdayInvitation = lazy(() => import('../components/loyalty/LoyaltyBirthday')
  .then(({ BirthdayInvitation }) => ({ default: BirthdayInvitation })))

export function HomePage() {
  const { loyalty } = useOrdering()
  return (
    <>
      <Hero />
      {loyalty?.birthday && <Suspense fallback={null}><BirthdayInvitation member={loyalty} /></Suspense>}
      <Story />
      <SignatureDishes />
      <UaeExperience />
      <Hospitality />
      <DiningOffers />
      <HomeRewards />
      <HomeFeedback />
    </>
  )
}
