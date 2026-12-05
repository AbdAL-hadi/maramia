import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createLoyaltyService} from '../src/services/loyalty.service'
import {createOrderService,orderInput} from '../src/services/orders.service'
import {createMenuRepository} from '../src/repositories/menu.repository'
test('completed orders award points once and cancellation reverses redemption',()=>{
 const loyalty=createLoyaltyService(),orders=createOrderService(createMenuRepository(),loyalty),owner='customer'
 const input=orderInput.parse({items:[{itemId:'hummus',quantity:2}],fulfillment:{mode:'pickup',slot:'earliest'}})
 const a=orders.create(input,owner)
 for(const status of ['confirmed','preparing','ready','completed'] as const)orders.transition(a.id,status)
 assert.equal(loyalty.summary(owner).totals.balance,106)
 assert.throws(()=>orders.transition(a.id,'completed'))
 const b=orders.create({...input,rewardId:'aed5'},owner)
 assert.equal(b.amounts.discount,500)
 assert.equal(loyalty.summary(owner).totals.balance,6)
 orders.transition(b.id,'cancelled')
 assert.equal(loyalty.summary(owner).totals.balance,106)
 assert.equal(loyalty.summary('another').totals.balance,50)
})
