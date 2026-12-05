import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createApp} from '../src/app'
import {addCalendarDays,dubaiNow} from '../../src/data/reservationTime'
test('roles, price management, reservations, loyalty, analytics and docs',async()=>{
 const previous=process.env.ADMIN_TOKEN
 const bootstrap='test-only-bootstrap-token-1234567890'
 process.env.ADMIN_TOKEN=bootstrap
 const server=createApp({port:8000,origins:[]}).listen(0,'127.0.0.1')
 try{
 await once(server,'listening')
 const address=server.address();assert(address&&typeof address!=='string')
 const base='http://127.0.0.1:'+address.port+'/api'
 async function call(path:string,method='GET',body?:unknown,token?:string){return fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)})}
 const password='sample-password-123'
 async function staff(role:string){const email=role+'@example.com';const created=await call('/admin/staff','POST',{email,password,role},bootstrap);assert.equal(created.status,201);const user=await created.json();const login=await call('/auth/login','POST',{email,password});assert.equal(login.status,200);return {...user,token:(await login.json()).token}}
 const manager=await staff('manager'),kitchen=await staff('kitchen'),host=await staff('host'),marketing=await staff('marketing')
 const reg=await call('/auth/register','POST',{email:'customer@example.com',password});assert.equal(reg.status,201);const customer=await reg.json()
 assert.equal((await call('/auth/register','POST',{email:'bad@example.com',password,role:'manager'})).status,400)
 assert.equal((await call('/admin/staff','POST',{email:'bad@example.com',password,role:'manager'},manager.token)).status,401)
 assert.equal((await call('/menu/hummus','PATCH',{priceAED:40},customer.token)).status,403)
 assert.equal((await call('/menu/hummus','PATCH',{priceAED:40},kitchen.token)).status,403)
 assert.equal((await call('/menu/hummus','PATCH',{priceAED:40},manager.token)).status,200)
 const input={items:[{itemId:'hummus',quantity:2}],fulfillment:{mode:'pickup',slot:'earliest'}}
 const response=await call('/orders','POST',input,customer.token);assert.equal(response.status,201);const order=await response.json();assert.equal(order.amounts.total,8000)
 assert.equal((await call('/orders/'+order.id+'/status','PATCH',{status:'confirmed'},host.token)).status,403)
 for(const status of ['confirmed','preparing','ready','completed'])assert.equal((await call('/orders/'+order.id+'/status','PATCH',{status},kitchen.token)).status,200)
 const points=await (await call('/loyalty/me','GET',undefined,customer.token)).json();assert.equal(points.totals.balance,130)
 const date=addCalendarDays(dubaiNow().date,1)
 const booking=await call('/reservations','POST',{date,time:720,guests:2,tableId:'T01'},customer.token);assert.equal(booking.status,201)
 assert.equal((await call('/reservations','GET',undefined,host.token)).status,200)
 assert.equal((await call('/reservations','GET',undefined,kitchen.token)).status,403)
 assert.equal((await call('/analytics/summary','GET',undefined,marketing.token)).status,200)
 assert.equal((await call('/analytics/summary','GET',undefined,customer.token)).status,403)
 const analytics=await (await call('/analytics/summary','GET',undefined,marketing.token)).json();assert.equal(analytics.completedRevenueFils,8000)
 assert.equal((await call('/admin/staff/'+kitchen.id,'DELETE',undefined,bootstrap)).status,204)
 assert.equal((await call('/orders','GET',undefined,kitchen.token)).status,401)
 const docs=await call('/docs/openapi.json');assert.equal(docs.status,200);assert.equal((await docs.json()).openapi,'3.0.3')
 const html=await call('/docs');assert.equal(html.status,200);assert.match(await html.text(),/Swagger|swagger/)
 assert.equal(html.headers.get('x-content-type-options'),'nosniff')
 assert.equal((await call('/docs/assets/swagger-ui-bundle.js')).status,200)
 }finally{if(previous===undefined)delete process.env.ADMIN_TOKEN;else process.env.ADMIN_TOKEN=previous;server.closeAllConnections();await new Promise<void>((resolve,reject)=>server.close(err=>err?reject(err):resolve()))}
})
