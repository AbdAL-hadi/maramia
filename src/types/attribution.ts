import type { ReferralCode } from '../data/campaignsCore'
export const sources = ['direct', 'instagram', 'influencer', 'other', 'facebook', 'tiktok', 'whatsapp', 'print'] as const
export type AcquisitionSource = typeof sources[number]
export type EventAttribution = { source: AcquisitionSource; campaignId?: string; referral?: ReferralCode }
