import type {RequestHandler} from 'express'
import {timingSafeEqual} from 'node:crypto'
export const requireAdmin:RequestHandler=(req,res,next)=>{
 const configured=process.env.ADMIN_TOKEN
 if(!configured||configured.length<32){res.status(503).json({error:'ADMIN_DISABLED'});return}
 const candidate=req.get('authorization')??''
 const a=Buffer.from(candidate),b=Buffer.from('Bearer '+configured)
 if(a.length!==b.length||!timingSafeEqual(a,b)){res.status(401).json({error:'UNAUTHORIZED'});return}
 next()
}
