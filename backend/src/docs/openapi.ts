const bearer=[{bearerAuth:[]}]
const id={name:'id',in:'path',required:true,schema:{type:'string'}}
const q=(name:string,schema:object,required=false)=>({name,in:'query',required,schema})
const string={type:'string'}, integer={type:'integer'}, boolean={type:'boolean'}
const enumOf=(values:string[])=>({type:'string',enum:values})
const object=(properties:Record<string,unknown>,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false})
const array=(items:object)=>({type:'array',items})
const credentials=object({email:{type:'string',format:'email'},password:{type:'string',minLength:12,maxLength:128}})
const category=enumOf(['cold-mezze','hot-mezze','charcoal-grill','traditional','sides','desserts','cold-beverages','hot-beverages'])
const local=object({ar:string,en:string})
const fields={nameAr:string,nameEn:string,descriptionAr:string,descriptionEn:string,category,priceAED:{type:'number',minimum:0},image:{type:'string',nullable:true},ingredients:object({ar:array(string),en:array(string)}),dietaryTags:array(enumOf(['vegetarian'])),isSignature:boolean,isFeatured:boolean,available:boolean,variants:array(object({id:string,name:local,priceAED:{type:'number'}}))}
const order=object({items:array(object({itemId:string,variantId:{type:'string',nullable:true},quantity:{type:'integer',minimum:1,maximum:20}},['itemId','quantity'])),fulfillment:{oneOf:[object({mode:enumOf(['delivery']),emirate:string}),object({mode:enumOf(['pickup']),slot:string})]},payment:enumOf(['cash','card','apple-pay']),promoCode:string,rewardId:string},['items','fulfillment'])
const booking=object({date:{type:'string',format:'date'},time:integer,guests:integer,tableId:string,occasion:enumOf(['casual','gathering','birthday','anniversary','business','celebration']),experiences:array(enumOf(['decoration','dessert','quiet','highChair','accessible']))},['date','time','guests','tableId'])
function op(summary:string,access='public',body?:object,parameters:object[]=[],success=200,example?:object){
 return {summary,description:'Access: '+access,security:access==='public'?[]:bearer,parameters,...(body?{requestBody:{required:true,content:{'application/json':{schema:body,...(example?{example}:{})}}}}:{}),responses:{[success]:{description:'Success'},'400':{description:'Invalid input'},'401':{description:'Authentication required'},'403':{description:'Forbidden'},'404':{description:'Not found'},'409':{description:'Conflict'},'429':{description:'Rate limit'},'503':{description:'Capacity or service unavailable'}}}
}
export const openapi={
 openapi:'3.0.3',info:{title:'Maramia Backend API',version:'0.2.0',description:'In-memory development prototype. Use sample data only. Order amounts are fils; menu prices are AED. All state resets on restart.'},servers:[{url:'/api'}],
 components:{securitySchemes:{bearerAuth:{type:'http',scheme:'bearer',description:'Login session token. ADMIN_TOKEN is reserved for bootstrap and break-glass administration.'}}},
 paths:{
 '/health':{get:op('Health check')},
 '/auth/register':{post:op('Register customer','public',credentials,[],201,{email:'demo@example.com',password:'sample-password-123'})},
 '/auth/login':{post:op('Login','public',credentials,[],200,{email:'demo@example.com',password:'sample-password-123'})},
 '/auth/me':{get:op('Current account','authenticated')},
 '/auth/logout':{post:op('Revoke session','authenticated',undefined,[],204)},
 '/admin/staff':{get:op('List staff','manager'),post:op('Create staff account','bootstrap token',object({...credentials.properties,role:enumOf(['manager','kitchen','host','marketing'])}),[],201)},
 '/admin/staff/{id}':{delete:op('Disable staff and revoke sessions','bootstrap token',undefined,[id],204)},
 '/menu':{get:op('Available menu','public',undefined,[q('category',enumOf(['all',...category.enum])),q('search',string),q('vegetarian',enumOf(['true','false'])),q('sort',enumOf(['menu','price-asc','price-desc']))]),post:op('Create menu item','manager',object({id:string,...fields}),[],201)},
 '/menu/categories':{get:op('Menu categories')},
 '/menu/admin/all':{get:op('All menu items','manager')},
 '/menu/{id}':{get:op('Menu item','public',undefined,[id]),patch:op('Update menu item','manager',object(fields,[]),[id]),delete:op('Delete menu item','manager',undefined,[id],204)},
 '/orders/quote':{post:op('Quote without redemption','public',order,[],200,{items:[{itemId:'hummus',quantity:2}],fulfillment:{mode:'pickup',slot:'earliest'}})},
 '/orders':{get:op('All orders','manager or kitchen'),post:op('Create order','customer',order,[],201,{items:[{itemId:'hummus',quantity:2}],fulfillment:{mode:'pickup',slot:'earliest'}})},
 '/orders/mine':{get:op('My orders','customer')},
 '/orders/{id}':{get:op('My order','customer',undefined,[id])},
 '/orders/{id}/status':{patch:op('Update order status','manager or kitchen',object({status:enumOf(['confirmed','preparing','ready','completed','cancelled'])}),[id])},
 '/orders/{id}/cancel':{patch:op('Cancel my order','customer',undefined,[id])},
 '/tables':{get:op('List tables')},
 '/tables/availability':{get:op('Available tables','public',undefined,[q('date',{type:'string',format:'date'},true),q('time',integer,true),q('guests',integer,true)])},
 '/reservations':{get:op('All reservations','manager or host'),post:op('Create reservation','customer',booking,[],201)},
 '/reservations/mine':{get:op('My reservations','customer')},
 '/reservations/{id}':{get:op('My reservation','customer',undefined,[id]),patch:op('Update my reservation','customer',booking,[id]),delete:op('Cancel my reservation','customer',undefined,[id])},
 '/loyalty/me':{get:op('My points and ledger','customer')},
 '/loyalty/rewards':{get:op('Rewards and tiers')},
 '/recommendations':{post:op('Rule-based table recommendations','public',object({occasion:enumOf(['casual','gathering','business','celebration']),guests:enumOf(['1','2','4','6']),food:enumOf(['traditional','vegetarian','grill','mezze']),atmosphere:enumOf(['main','family','terrace','private']),spend:enumOf(['light','balanced','generous'])}))},
 '/gift-cards':{post:op('Generate demo gift reference','public',object({valueAED:{type:'integer',enum:[50,100,200,500]}}),[],201)},
 '/analytics/events':{post:op('Record unverified client event','public',object({type:enumOf(['menu_view','order_completed','reservation_completed','gift_generated','quiz_complete'])}),[],204)},
 '/analytics/summary':{get:op('Server-derived demo metrics','manager or marketing')}
 }
}
