import type {RequestHandler} from 'express'
import {timingSafeEqual} from 'node:crypto'
import type {createAuthService,Role} from '../services/auth.service'
export function hasBootstrapToken(header:string|undefined){
 const configured=process.env.ADMIN_TOKEN
 if(!configured||configured.length<32)return false
 const a=Buffer.from(header??''),b=Buffer.from('Bearer '+configured)
 return a.length===b.length&&timingSafeEqual(a,b)
}
export function requireStaff(auth:ReturnType<typeof createAuthService>,...allowed:Role[]):RequestHandler{
 return (req,res,next)=>{
  res.set('Cache-Control','no-store')
  const header=req.get('authorization')??''
  if(hasBootstrapToken(header)){next();return}
  const user=header.startsWith('Bearer ')?auth.me(header.slice(7)):undefined
  if(!user){res.status(401).json({error:'UNAUTHORIZED'});return}
  if(!allowed.includes(user.role)){res.status(403).json({error:'FORBIDDEN'});return}
  next()
 }
}
export const requireBootstrap:RequestHandler=(req,res,next)=>{
 res.set('Cache-Control','no-store')
 if(!hasBootstrapToken(req.get('authorization'))){res.status(401).json({error:'UNAUTHORIZED'});return}
 next()
}
