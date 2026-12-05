import {randomUUID} from 'node:crypto'
import {membershipTotals,earnsPoints,rewardAccess,rewardById,welcomePoints,type LoyaltyMembership} from '../../../src/data/loyalty'
export function createLoyaltyService(){
 const members=new Map<string,LoyaltyMembership>()
 const member=(id:string)=>{let m=members.get(id);if(!m){m={version:1,id,joinedAt:Date.now(),preferences:{},ledger:[{id:randomUUID(),type:'welcome',points:welcomePoints,timestamp:Date.now()}]};members.set(id,m)}return m}
 return {
  summary(id:string){const m=member(id);return structuredClone({member:m,totals:membershipTotals(m)})},
  earn(id:string,orderId:string,netFoodFils:number){const m=member(id);if(m.ledger.some(t=>t.type==='order'&&t.reference===orderId))return;const tier=membershipTotals(m).tier;m.ledger.push({id:randomUUID(),type:'order',reference:orderId,points:earnsPoints(netFoodFils,tier),timestamp:Date.now(),earnedTier:tier.id})},
  redeem(id:string,rewardId:string,orderId:string,subtotal:number,items:readonly {itemId:string;unitPrice:number}[]){
   const m=member(id),reward=rewardById(rewardId)
   if(!reward||rewardAccess(reward,m)!=='eligible'||subtotal<reward.minimum)throw new Error('REWARD_INELIGIBLE')
   const discount=reward.benefit.kind==='fixed'?Math.min(subtotal,reward.benefit.fils):Math.max(0,...items.filter(i=>i.itemId===(reward.benefit as {itemId:string}).itemId).map(i=>i.unitPrice))
   if(!discount)throw new Error('REWARD_INELIGIBLE')
   if(m.ledger.some(t=>t.type==='redeem'&&t.reference===orderId))throw new Error('DUPLICATE_REDEMPTION')
   m.ledger.push({id:randomUUID(),type:'redeem',points:-reward.points,timestamp:Date.now(),reference:orderId,rewardId})
   return discount
  },
  reverse(id:string,orderId:string){const m=members.get(id);if(!m)return;const t=m.ledger.find(t=>t.type==='redeem'&&t.reference===orderId);if(t&&!m.ledger.some(x=>x.reverses===t.id))m.ledger.push({id:randomUUID(),type:'reversal',points:-t.points,timestamp:Date.now(),reference:orderId,reverses:t.id,rewardId:t.rewardId})}
 }
}
