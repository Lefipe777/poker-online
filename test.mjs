import {create,processMove,view,score} from './engine.mjs'
import assert from 'node:assert/strict'
for(let [n,h] of ['AS KD QD 8S 3C','AS AH QD 8S 3C','AS AH QD QS 3C','AS AH AD QS 3C','AS 2H 3D 4S 5C','AS JS QS 9S 3S','AS AH AD KS KC','AS AH AD AC KC','9S TS JS QS KS','TS JS QS KS AS'].entries())assert.equal(score(h.split(' '))[0],String(n))
let g=create('a',{name:'Ana',mode:'magic'})
const move=(id,op,d={})=>{if(processMove(g,id,{op,version:g.version,...d}))g.version++}
move('b','join',{name:'Bob'})
assert.throws(()=>move('b','bot'))
move('a','bot');move('a','remove',{n:2});move('a','bot')
move('a','start')
assert.deepEqual(view(g,'b').p[0].h,['?','?'])
g.p[0].powers=[2];assert.throws(()=>move('a','power',{n:2}));assert.equal(view(g,'b').p[0].peek,'')
assert.throws(()=>move('a','power',{n:0}))
move('a','call');move('b','call');g.due=0;move('b','tick')
for(let k=0;k<400;k++){
 g=create('a',{name:'A',mode:'magic'})
 let n=2+k%6
 for(let j=1;j<n;j++)move('a','bot')
 for(let p of g.p)p.chips=Math.ceil(Math.random()*1000)
 let sum=g.p.reduce((s,p)=>s+p.chips,0)
 move('a','start')
 for(let z=0;g.turn>=0;z++){
 assert(z<200)
 let p=g.p[g.turn],l=view(g,p.id).limits
 if(p.bot){g.due=0;move('a','tick')}
 else if(l.raise&&Math.random()<.38)move('a','raise',{n:Math.random()<.5?l.max:l.min})
 else move('a',Math.random()<.17?'fold':'call')
 }
 assert.equal(g.p.reduce((s,p)=>s+p.chips,0),sum)
}
g=create('a',{name:'A'});move('b','join',{name:'B'});move('c','join',{name:'C'})
g.p[0].chips=50;g.p[1].chips=150;g.p[2].chips=200;move('a','start')
g.p[0].h=['AS','AD'];g.p[1].h=['KH','KD'];g.p[2].h=['QH','QD'];g.deck=['2S','4D','5C','8S','9H']
move('a','raise',{n:50});move('b','raise',{n:150});move('c','call')
assert.deepEqual(g.p.map(p=>p.chips),[150,200,50])
g=create('a',{name:'A'});move('b','join',{name:'B'});move('a','start');g.deck=['AS','KS','QS','JS','TS']
while(g.turn>=0)move(g.p[g.turn].id,'call')
assert.deepEqual(g.p.map(p=>p.chips),[1000,1000])
console.log('OK: 400 hands, ranking, privacy, bot permissions, tie and side pot')

process.env.TESTING='1'
const {DB}=await import('./local.mjs')
const {default:worker}=await import('./dist/server/index.js')
let room,rev
async function post(id,op,data={}){
 const res=await worker.fetch(new Request('https://example.org/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id,room,op,version:rev,...data})}),{DB})
 let x=await res.json();assert(!x.error,x.error);room=x.room??room;rev=x.version??rev;return x
}
let one=crypto.randomUUID(),two=crypto.randomUUID()
await post(one,'create',{name:'A'})
await post(two,'join',{name:'B'})
await post(one,'bot')
let a=await post(one,'start'),b=await post(two,'poll')
assert.equal(a.p.length,3);assert.equal(b.p[0].h[0],'?');assert.equal(a.p[1].h[0],'?')
console.log('OK: Worker + SQLite, two sessions and a bot')
import {describe} from './engine.mjs'
for(let [cards,expected] of [['AH AC 3C 4H 7S 8S 9D','AH AC'],['AS KH QD 7C 3D','AS'],['AS AH 7S 7H 3C','AS AH 7S 7H'],['AS 2C 3D 4S 5S 9D KD','AS 2C 3D 4S 5S'],['AD KD JD TD 8D 6D 3H','AD KD JD TD 8D']]){
assert.deepEqual(describe(cards.split(' ')).hits,expected.split(' '))
}
for(let n=0;n<=8;n++){
 g=create('a',{name:'A',mode:'magic'});move('b','join',{name:'B'})
 let cfg={stack:3000,sb:15,bb:35,seconds:25}
 assert.throws(()=>move('b','settings',cfg));assert.throws(()=>move('a','settings',{...cfg,sb:35}))
 move('a','settings',cfg);move('a','start')
 assert.equal(g.p[0].chips,2985);assert.equal(g.p[1].chips,2965)
 move('a','call');move('b','call');move('b','call')
 g.p[0].powers=[n===1?0:n];g.p[1].powers=[3];let time=g.deadline
 move('a','power',{n,target:1})
 assert.equal(g.deadline-time,n===7?30000:0)
 assert.throws(()=>move('a','power',{n:6}))
 assert(!view(g,'b').p[0].info);assert(!view(g,'b').p[0].peek)
 if(n===6){move('a','call');assert.throws(()=>move('b','power',{n:3,target:0}))}
 g.deadline=0;move('a','tick');assert(g.turn===-1||g.board.length)
}
console.log('OK: lobby, privacy, highlights, timers and powers')

const pic='data:image/jpeg;base64,/9j/2Q=='
await post(one,'create',{name:'Host',photo:pic})
let guest=await post(two,'join',{name:'Visitante'})
assert.equal(guest.p[0].photo,pic)
await post(one,'photo',{photo:''})
assert.equal((await post(two,'poll')).p[0].photo,'')
await assert.rejects(post(two,'photo',{photo:'data:text/html,<b>no</b>'}))
for(let n=0;n<5;n++)await post(one,'bot')
await assert.rejects(post(one,'bot'))
assert.equal((await post(one,'start')).p.length,7)
assert.equal((await post(two,'tick')).same,true)
console.log('OK: seven seats, avatar validation, sharing and removal')


await post(one,'create',{mode:'mystery',name:'A'})
await assert.rejects(post(one,'begin',{hand:0}))
await post(two,'join',{name:'B',photo:pic})
await assert.rejects(post(two,'begin',{hand:0}))
let cases=new Set()
for(let i=0;i<10;i++){
 const n=i%2?two:one,other=i%2?one:two
 await post(one,'begin',{hand:i})
 const hand=i+1,priv=await post(n,'poll'),pub=await post(other,'poll')
 assert.equal(pub.solution,undefined);assert(priv.solution);assert.equal(pub.story,priv.story)
 assert(!pub.p.some(p=>p.id));cases.add(pub.story)
 await post(other,'vote',{hand});assert((await post(n,'poll')).p.some(p=>p.vote))
 await assert.rejects(post(other,'hint',{step:0,hand}))
 await post(n,'hint',{step:0,hand})
 await assert.rejects(post(n,'hint',{step:0,hand}))
 assert.equal((await post(other,'poll')).clues.length,1)
 await assert.rejects(post(other,'solve',{hand,solved:true}))
 await post(n,'solve',{hand,solved:true})
 const end=await post(other,'poll');assert.equal(end.solution,priv.solution);assert.equal(end.points,hand*2)
}
assert.equal(cases.size,10)
console.log('OK: ten mysteries, privacy, rotation, hints, scoring')

function duo(){
 g=create('a',{name:'A',mode:'magic'})
 move('b','join',{name:'B'})
}
duo()
let drawn=[]
for(let h=0;h<6;h++){
 move('a','start')
 const m=g.p[0],v=view(g,'b').p[0]
 drawn.push(m.powers.length)
 assert.equal(new Set(m.powers).size,m.powers.length)
 assert(!v.powers&&!v.schedule&&v.energy===undefined)
 move(g.p[g.turn].id,'fold')
 assert(!g.result.contested);assert.equal(g.result.total,20)
 assert.equal(g.result.winners[0].net,10)
 assert.throws(()=>move('a','start'))
 move('b','reveal',{hand:g.hand});move('a','hide',{hand:g.hand})
 assert.deepEqual(view(g,'a').p[1].h,g.p[1].h);assert.deepEqual(view(g,'b').p[0].h,['?','?'])
}
assert.deepEqual(drawn.sort(),[0,0,0,1,1,2])
g.p[0].energy=0
move('a','start');assert.equal(g.p[0].energy,2)
duo()
move('a','powerSettings',{unlock:4,powers:1})
move('a','start');move('a','call');move('b','call')
g.p[1].powers=[6,7]
assert.throws(()=>move('b','power',{n:6}))
for(let i=0;i<2;i++){move('b','call');move('a','call')}
assert.equal(g.stage,'River')
move('b','power',{n:6});assert.throws(()=>move('b','power',{n:6}))
move('b','power',{n:7});assert.equal(g.p[1].energy,0)
g.p[1].powers=[0];assert.throws(()=>move('b','power',{n:0}))
move('b','call');move('a','call')
for(let p of g.p)assert.equal(p.show,!!p.won)
duo();move('c','join',{name:'C'});move('a','start');move('b','leave')
assert.equal(g.p[g.turn].id,'a')
move('a','leave');assert.equal(g.turn,-1);assert.equal(g.p[0].id,'c');assert.equal(g.p[0].chips,1010)
duo();move('a','start');move('a','call');move('b','call');move('b','fold')
g.result.until=0;assert.throws(()=>move('a','reveal',{hand:1}));move('a','start')
console.log('OK: draw balance, energy, river, privacy, early exit and host transfer')

duo();move('c','join',{name:'C'});move('a','start');move('b','leave');move('c','leave')
assert.equal(g.result.winners[0].name,'A');assert.equal(g.p[0].chips,1030)

const {makeLeague}=await import('./local.mjs')
let u=crypto.randomUUID(),v=crypto.randomUUID()
await post(u,'create',{name:'Alfa'})
await post(v,'join',{name:'Beta'})
await post(u,'start')
await post(u,'fold')
const rank=(id,extra={})=>DB.league.sync(id,extra)
assert.equal(rank(v).rows.find(x=>x.mine).poker[0],3)
assert.equal(rank(u).rows.find(x=>x.mine).poker[0],0)
await post(u,'create',{name:'Alfa',mode:'mystery'})
await post(v,'join',{name:'Beta'})
await post(u,'begin',{hand:0})
await post(u,'hint',{hand:1,step:0})
await post(u,'solve',{hand:1,solved:true})
let {history,rows}=rank(u)
assert.equal(history.length,2)
assert.equal(rows.length,2)
assert.equal(rows[0].mist[0],2)
assert.equal(rows[1].mist[0],2)
assert.equal(rank(crypto.randomUUID()).rows.length,0)
let restore=makeLeague()
assert.equal(restore.sync(u,{restore:[history[0]+'z']}).rows.length,0)
assert.deepEqual(restore.sync(u,{restore:[...history,...history]}).rows,rows)
console.log('OK: multi-game standings, private cohorts, signed restore and deduplication')

