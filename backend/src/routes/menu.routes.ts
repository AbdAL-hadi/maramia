import {Router} from 'express'
import {z} from 'zod'
import {createMenuController} from '../controllers/menu.controller'
import {createMenuService} from '../services/menu.service'
import {createMenuRepository} from '../repositories/menu.repository'
import {requireStaff} from '../middlewares/admin'
const localized=z.object({ar:z.string().trim().min(1).max(200),en:z.string().trim().min(1).max(200)}).strict()
const id=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100)
const price=z.number().min(0).max(10000).refine(v=>Math.abs(v*100-Math.round(v*100))<1e-7)
const fields=z.object({
 nameAr:z.string().trim().min(1).max(200),nameEn:z.string().trim().min(1).max(200),
 descriptionAr:z.string().max(2000),descriptionEn:z.string().max(2000),
 category:z.enum(['cold-mezze','hot-mezze','charcoal-grill','traditional','sides','desserts','cold-beverages','hot-beverages']),
 priceAED:price,image:id.nullable(),ingredients:z.object({ar:z.array(z.string().max(200)).max(50),en:z.array(z.string().max(200)).max(50)}).strict(),
 dietaryTags:z.array(z.literal('vegetarian')).max(1),isSignature:z.boolean(),isFeatured:z.boolean(),available:z.boolean(),
 variants:z.array(z.object({id,name:localized,priceAED:price}).strict()).max(20).refine(v=>new Set(v.map(x=>x.id)).size===v.length)
}).strict()
import type {createAuthService} from '../services/auth.service'
export function menuRouter(auth:ReturnType<typeof createAuthService>,repo=createMenuRepository()){
 const requireAdmin=requireStaff(auth,'manager')
 const router=Router(), controller=createMenuController(createMenuService(repo))
 router.get('/',controller.list)
 router.get('/categories',controller.listCategories)
 router.get('/admin/all',requireAdmin,async(_req,res)=>{res.json(await repo.list())})
 router.get('/:id',controller.detail)
 router.post('/',requireAdmin,(req,res)=>{
  const p=fields.extend({id}).safeParse(req.body)
  if(!p.success){res.status(400).json({error:'INVALID_MENU_ITEM'});return}
  if(repo.read(p.data.id)){res.status(409).json({error:'DUPLICATE_ID'});return}
  if(repo.size>=1000){res.status(503).json({error:'CAPACITY'});return}
  res.status(201).json(repo.save({...p.data,slug:p.data.id,source:{url:'https://www.maramia.com/menus/',name:p.data.nameEn}}))
 })
 router.patch('/:id',requireAdmin,(req,res)=>{
  const old=repo.read(String(req.params.id)),p=fields.partial().safeParse(req.body)
  if(!old){res.status(404).json({error:'NOT_FOUND'});return}
  if(!p.success||!Object.keys(p.data).length){res.status(400).json({error:'INVALID_MENU_ITEM'});return}
  res.json(repo.save({...old,...p.data}))
 })
 router.delete('/:id',requireAdmin,(req,res)=>{if(!repo.remove(String(req.params.id))){res.status(404).json({error:'NOT_FOUND'});return}res.sendStatus(204)})
 return router
}
