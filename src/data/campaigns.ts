import welcomeImage from '../assets/hero.webp'
import familyImage from '../assets/seating/family.webp'
import businessImage from '../assets/interior.webp'
import mezzeImage from '../assets/menu-hero.webp'
import tasteImage from '../assets/story.webp'
import celebrationImage from '../assets/seating/private.webp'
import { campaigns as coreCampaigns, type Campaign, type ReferralCode, referrals, campaignStatus } from './campaignsCore'
export * from './campaignsCore'
const images: Record<string,string> = { welcomeImage, familyImage, businessImage, mezzeImage, tasteImage, celebrationImage }
export const campaigns: readonly Campaign[] = coreCampaigns.map(c => ({...c,image:images[c.image] ?? c.image}))
export function findCampaign(id: string | null) { return campaigns.find(c => c.id === id) }
export function promotionCampaign(code: string) { return campaigns.find(c => c.code === code) ?? (Object.hasOwn(referrals,code) ? findCampaign(referrals[code as ReferralCode].campaignId) : undefined) }
export function resolveReferral(value: string | null, date?: string) { const code = value?.trim().toUpperCase(); if (!code || !Object.hasOwn(referrals, code)) return null; const referral = referrals[code as ReferralCode]; const campaign = findCampaign(referral.campaignId); if (!campaign || campaignStatus(campaign,date) !== 'active') return null; return {code:code as ReferralCode,campaign,...referral} }
