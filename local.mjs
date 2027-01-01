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
   for await(let part of req){body+=part;if(body.length>260000){res.writeHead(413);res.end();return}}
  }
  const request=new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:body||undefined})
  const response=await worker.fetch(request,{DB})
  res.writeHead(response.status,{'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...Object.fromEntries(response.headers)})
  res.end(await response.text())
 }catch{if(!res.headersSent)res.writeHead(400);res.end()}
}).listen(port,'0.0.0.0',()=>console.log('Resenhudos Poker • porta '+port))

import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
const leagueKey=process.env.RANK_SIGNING_KEY||randomBytes(32)
const digest=(scope,text)=>createHmac('sha256',leagueKey).update(scope).update(text).digest('hex')
function profile(id){return digest('player:',id).slice(0,24)}
export function makeLeague(){
 const events=new Map(), links=new Map()
 function save(event,receipt){
  if(events.has(event.key))return
  events.set(event.key,{event,receipt})
  for(const a of event.players){
   if(!links.has(a.key))links.set(a.key,new Set())
   for(const b of event.players)links.get(a.key).add(b.key)
  }
 }
 function restore(receipt){
  if(typeof receipt!=='string'||receipt.length>3200||receipt[64]!=='.')return
  let body=receipt.slice(65),sig=Buffer.from(receipt.slice(0,64),'hex')
  if(sig.length!==32||!timingSafeEqual(sig,Buffer.from(digest('score:',body),'hex')))return
  save(JSON.parse(body),receipt)
 }
 return {
 record(g){
  if(!g.roster||g.roster.length<2)return
  let mystery=g.kind==='mystery',primary=g.result?.pots[0]?.names||[]
  const players=g.roster.map(({id,name})=>{
   let winner=g.result?.winners.find(w=>w.name===name)
   let points=mystery?(g.p.some(p=>p.id===id)?g.gained:0):primary.includes(name)&&primary.length===1?3:winner?1:0
   return {key:profile(id),name,points}
  })
  const e={key:g.roundKey,game:mystery?'mist':'poker',players}
  const body=JSON.stringify(e)
  save(e,digest('score:',body)+'.'+body)
 },
 sync(id,d){
  if(Array.isArray(d.restore))for(const item of d.restore.slice(0,80))restore(item)
  if(d.uploadOnly)return {ok:true}
  let root=profile(id),group=new Set([root])
  for(const k of group)for(const other of links.get(k)||[])group.add(other)
  let rows=new Map(),history=[]
  for(const {event,receipt} of events.values()){
   if(!group.has(event.players[0].key))continue
   history.push(receipt)
   for(const p of event.players){
    if(!rows.has(p.key))rows.set(p.key,{key:p.key,name:p.name,mine:p.key===root,poker:[0,0,0],mist:[0,0,0]})
    const stat=rows.get(p.key)[event.game]
    stat[0]+=p.points;stat[1]++;if(p.points>0)stat[2]++
   }
  }
  return {rows:[...rows.values()],history}
 }
 }
}
DB.league=makeLeague()
