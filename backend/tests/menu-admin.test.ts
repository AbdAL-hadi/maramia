import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createMenuRepository} from '../src/repositories/menu.repository'
import {createOrderService,orderInput} from '../src/services/orders.service'
test('catalogue updates affect server quotes and disabled dishes cannot be ordered',()=>{
 const menu=createMenuRepository(),orders=createOrderService(menu)
 const input=orderInput.parse({items:[{itemId:'hummus',quantity:2}],fulfillment:{mode:'pickup',slot:'earliest'}})
 const dish=menu.read('hummus')!;menu.save({...dish,priceAED:40})
 assert.equal(orders.quote(input).amounts.total,8000)
 menu.save({...dish,available:false});assert.throws(()=>orders.quote(input))
 menu.remove('hummus');assert.throws(()=>orders.quote(input))
})
