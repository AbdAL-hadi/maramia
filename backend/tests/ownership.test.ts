import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createApp} from '../src/app'
test('customer ownership is enforced on order reads and cancellation',async()=>{
 const server=createApp({port:8000,origins:[]}).listen(0,'127.0.0.1')
 try{
 await once(server,'listening')
 const address=server.address();assert(address&&typeof address!=='string')
 const base='http://127.0.0.1:'+address.port+'/api'
 async function call(path:string,method='GET',body?:unknown,token?:string){return fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)})}
 const a=await (await call('/auth/register','POST',{email:'a@example.com',password:'sample-password-123'})).json()
 const b=await (await call('/auth/register','POST',{email:'b@example.com',password:'sample-password-123'})).json()
 const input={items:[{itemId:'hummus',quantity:2}],fulfillment:{mode:'pickup',slot:'earliest'}}
 assert.equal((await call('/orders','POST',input)).status,401)
 const created=await call('/orders','POST',input,a.token);assert.equal(created.status,201)
 const order=await created.json()
 assert.equal((await call('/orders/'+order.id,'GET',undefined,b.token)).status,404)
 assert.equal((await call('/orders/'+order.id+'/cancel','PATCH',undefined,b.token)).status,404)
 assert.equal((await call('/orders/'+order.id,'GET',undefined,a.token)).status,200)
 assert.equal((await (await call('/orders/mine','GET',undefined,b.token)).json()).length,0)
 }finally{server.closeAllConnections();await new Promise<void>((resolve,reject)=>server.close(err=>err?reject(err):resolve()))}
})
