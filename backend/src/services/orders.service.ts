import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { calculateAmounts, getDeliveryService, getPickupSlot, getPromotion } from '../../../src/data/orderMath'
import { createMenuRepository } from '../repositories/menu.repository'
import { MemoryRepository } from '../repositories/memory'
export const orderInput = z.object({
  items:z.array(z.object({itemId:z.string().min(1).max(100),variantId:z.string().max(100).nullable().default(null),quantity:z.number().int().min(1).max(20)}).strict()).min(1).max(75),
  fulfillment:z.discriminatedUnion('mode',[z.object({mode:z.literal('delivery'),emirate:z.string().max(50)}).strict(),z.object({mode:z.literal('pickup'),slot:z.string().max(50)}).strict()]),
  payment:z.enum(['cash','card','apple-pay']).default('cash'),promoCode:z.string().max(50).default('')
}).strict()
export const stages=['pending','confirmed','preparing','ready','completed','cancelled'] as const
export function quoteOrder(input:z.infer<typeof orderInput>,menu=createMenuRepository()) {
  const items=input.items.map(line=>{
    const item=menu.read(line.itemId)
    const variant=item?.variants.find(v=>v.id===line.variantId)??null
    if(!item?.available || (item.variants.length ? !variant : line.variantId!==null)) throw new Error('INVALID_DISH')
    const dish={item,variant,unitPrice:Math.round((variant?.priceAED??item.priceAED)*100)}
    return {itemId:line.itemId,variantId:line.variantId,name:{ar:dish.item.nameAr,en:dish.item.nameEn},variant:dish.variant?.name??null,quantity:line.quantity,unitPrice:dish.unitPrice}
  })
  const subtotal=items.reduce((sum,item)=>sum+item.unitPrice*item.quantity,0)
  const f=input.fulfillment
  const service=f.mode==='delivery'?getDeliveryService(f.emirate):getPickupSlot(f.slot)
  if(!service) throw new Error('INVALID_FULFILLMENT')
  if(f.mode==='delivery' && subtotal<(getDeliveryService(f.emirate)?.minimum??0)) throw new Error('MINIMUM_ORDER')
  if(input.promoCode && getPromotion(input.promoCode,subtotal).status!=='applied') throw new Error('INVALID_PROMOTION')
  return {items,mode:f.mode,payment:input.payment,window:service.window,amounts:calculateAmounts(subtotal,f,input.promoCode),currency:'AED',amountUnit:'fils'}
}
type Order=ReturnType<typeof quoteOrder> & {id:string,status:typeof stages[number],createdAt:string,ownerId:string}
export function createOrderService(menu=createMenuRepository()){
  const repo=new MemoryRepository<Order>()
  return {
    quote:(input:z.infer<typeof orderInput>)=>quoteOrder(input,menu),
    create(input:z.infer<typeof orderInput>,ownerId='test'){if(repo.size>=10000)throw new Error('CAPACITY');return repo.save({...quoteOrder(input,menu),id:randomUUID(),ownerId,status:'pending',createdAt:new Date().toISOString()})},
    get:(id:string)=>repo.get(id),list:()=>repo.list(),
    transition(id:string,status:Order['status']){
      const order=repo.get(id);if(!order)return undefined
      if(status==='cancelled' ? !['pending','confirmed'].includes(order.status) : stages.indexOf(status)!==stages.indexOf(order.status)+1 || order.status==='completed'||order.status==='cancelled')throw new Error('INVALID_TRANSITION')
      return repo.save({...order,status})
    }
  }
}
