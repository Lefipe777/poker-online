import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8')
let js=read('engine.mjs')+'\n'+read('api.mjs').replace(/^import .*$/m,'')
let page=read('index.html')
fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true})
if(fs.existsSync('.openai/hosting.json'))fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
fs.writeFileSync('dist/server/index.js',js+`
export default {async fetch(req,env){
 const headers={"Cache-Control":"no-store"}
 if(req.method==='GET')return new Response(${JSON.stringify(page)},{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
 try{
 if(!req.headers.get('content-type')?.includes('application/json'))throw Error('Formato inválido')
 return Response.json(await api(env.DB,await req.json()),{headers})
 }catch(e){return Response.json({error:e.message.includes('SQL')?'Mesa indisponível':e.message},{headers})}
}}
`)

