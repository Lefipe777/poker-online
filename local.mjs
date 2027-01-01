import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import worker from './dist/server/index.js'
const sql=new DatabaseSync(':memory:')
sql.exec('CREATE TABLE IF NOT EXISTS games (room TEXT PRIMARY KEY, data TEXT, rev INTEGER, updated INTEGER)')
export const DB={prepare(q){let st=sql.prepare(q),args=[];return {bind(...x){args=x;return this},first(){return st.get(...args)},run(){return {meta:st.run(...args)}}}}}
const port=Number(process.env.PORT||3000)
if(!process.env.TESTING)http.createServer(async(req,res)=>{
 try{
  if(req.url==='/healthz'){res.writeHead(200);res.end('ok');return}
  if(req.method==='HEAD'){res.writeHead(200);res.end();return}
  if(req.method!=='GET'&&!(req.method==='POST'&&req.url==='/api')){res.writeHead(405);res.end();return}
  let body=''
  if(req.method==='POST'){
   req.setEncoding('utf8')
   for await(let part of req){body+=part;if(body.length>245000){res.writeHead(413);res.end();return}}
  }
  const request=new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:body||undefined})
  const response=await worker.fetch(request,{DB})
  res.writeHead(response.status,{'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...Object.fromEntries(response.headers)})
  res.end(await response.text())
 }catch{if(!res.headersSent)res.writeHead(400);res.end()}
}).listen(port,'0.0.0.0',()=>console.log('Resenhudos Poker • porta '+port))
