import {Router,static as serveStatic} from 'express'
import {createRequire} from 'node:module'
import {dirname} from 'node:path'
import {openapi} from '../docs/openapi'
const require=createRequire(import.meta.url)
const assets=dirname(require.resolve('swagger-ui-dist/package.json'))
export function docsRouter(){
 const router=Router()
 router.get('/openapi.json',(_req,res)=>{res.json(openapi)})
 router.use((_req,res,next)=>{res.set('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; font-src 'self' data:");next()})
 router.get('/',(_req,res)=>{res.type('html').send('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Maramia API</title><link rel="stylesheet" href="/api/docs/assets/swagger-ui.css"></head><body><div id="swagger-ui"></div><script src="/api/docs/assets/swagger-ui-bundle.js"></script><script src="/api/docs/init.js"></script></body></html>')})
 router.get('/init.js',(_req,res)=>{res.type('js').send("SwaggerUIBundle({url:'/api/docs/openapi.json',dom_id:'#swagger-ui',persistAuthorization:false,validatorUrl:null})")})
 router.use('/assets',serveStatic(assets,{index:false,dotfiles:'deny',redirect:false}))
 return router
}
