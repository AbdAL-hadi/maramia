import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createOrderService,orderInput} from '../src/services/orders.service'
const input=orderInput.parse({items:[{itemId:'hummus',quantity:2}],fulfillment:{mode:'pickup',slot:'earliest'}})
test('server prices and status transitions',()=>{const s=createOrderService();const o=s.create(input);assert.equal(o.amounts.total,5600);assert.equal(o.status,'pending');assert.throws(()=>s.transition(o.id,'completed'));assert.equal(s.transition(o.id,'confirmed')?.status,'confirmed');assert.equal(s.transition(o.id,'cancelled')?.status,'cancelled');assert.throws(()=>s.transition(o.id,'preparing'))})
test('invalid variant and minimum are rejected',()=>{const s=createOrderService();assert.throws(()=>s.quote({...input,items:[{itemId:'still-water',variantId:null,quantity:1}]}));assert.throws(()=>s.quote({...input,fulfillment:{mode:'delivery',emirate:'dubai'}}))})
