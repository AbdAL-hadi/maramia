import {Router} from 'express'
import {randomUUID} from 'node:crypto'
import {z} from 'zod'
import {tableRecommendation} from '../../../src/data/tableRecommendations'
import {tiers,rewards} from '../../../src/data/loyalty'
import {requireAdmin} from '../middlewares/admin'
import {MemoryRepository} from '../repositories/memory'
const preferences=z.object({occasion:z.enum(['casual','gathering','business','celebration']),guests:z.enum(['1','2','4','6']),food:z.enum(['traditional','vegetarian','grill','mezze']),atmosphere:z.enum(['main','family','terrace','private']),spend:z.enum(['light','balanced','generous'])}).strict()
const eventSchema=z.object({type:z.enum(['menu_view','order_completed','reservation_completed','gift_generated','quiz_complete'])}).strict()
export function featuresRouter(){
 const router=Router()
 const gifts=new MemoryRepository<{id:string,valueAED:number,demo:true}>()
 const counts=new Map<string,number>()
 router.get('/loyalty/rewards',(_req,res)=>{res.json({tiers,rewards})})
 router.post('/recommendations',(req,res)=>{const p=preferences.safeParse(req.body);if(!p.success){res.status(400).json({error:'INVALID_PREFERENCES'});return}res.json(tableRecommendation(p.data))})
 router.post('/gift-cards',(req,res)=>{const p=z.object({valueAED:z.number().refine(value => [50,100,200,500].includes(value))}).strict().safeParse(req.body);if(!p.success){res.status(400).json({error:'INVALID_VALUE'});return}if(gifts.size>=10000){res.status(503).json({error:'CAPACITY'});return}res.status(201).json(gifts.save({id:randomUUID(),valueAED:p.data.valueAED,demo:true}))})
 router.post('/analytics/events',(req,res)=>{const p=eventSchema.safeParse(req.body);if(!p.success){res.status(400).json({error:'INVALID_EVENT'});return}counts.set(p.data.type,(counts.get(p.data.type)??0)+1);res.sendStatus(204)})
 router.get('/analytics/summary',requireAdmin,(_req,res)=>{res.json({demo:true,unverifiedClientEvents:Object.fromEntries(counts)})})
 return router
}
