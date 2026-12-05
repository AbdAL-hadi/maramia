import {Router,type RequestHandler} from 'express'
import {createAuthService,credentials} from '../services/auth.service'
export function authRouter(service=createAuthService()){
 const router=Router()
 const attempts=new Map<string,{count:number,until:number}>()
 const limit:RequestHandler=(req,res,next)=>{
  const now=Date.now();for(const [key,v] of attempts)if(v.until<=now)attempts.delete(key)
  const key=req.ip??'unknown';const entry=attempts.get(key)??{count:0,until:now+60000}
  if(entry.count>=10||(!attempts.has(key)&&attempts.size>=10000)){res.status(429).json({error:'RATE_LIMIT'});return}
  entry.count++;attempts.set(key,entry);next()
 }
 const token=(header:string|undefined)=>header?.startsWith('Bearer ')?header.slice(7):''
 router.use((_req,res,next)=>{res.set('Cache-Control','no-store');next()})
 router.post('/register',limit,(req,res)=>{const p=credentials.safeParse(req.body);if(!p.success){res.status(400).json({error:'INVALID_CREDENTIALS'});return}try{res.status(201).json(service.register(p.data))}catch{res.status(409).json({error:'REGISTRATION_FAILED'})}})
 router.post('/login',limit,(req,res)=>{const p=credentials.safeParse(req.body);if(!p.success){res.status(400).json({error:'INVALID_CREDENTIALS'});return}const result=service.login(p.data);if(!result){res.status(401).json({error:'INVALID_CREDENTIALS'});return}res.json(result)})
 router.get('/me',(req,res)=>{const u=service.me(token(req.get('authorization')));if(!u){res.status(401).json({error:'UNAUTHORIZED'});return}res.json(u)})
 router.post('/logout',(req,res)=>{service.logout(token(req.get('authorization')));res.sendStatus(204)})
 return router
}
