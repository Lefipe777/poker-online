import {create,code,view,processMove} from './engine.mjs'
export async function api(db,d){
 let {room,id,op}=d

 if(typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id))throw Error('Sessão inválida')
 if(op==='create'){
 room=code()
 await db.prepare('CREATE TABLE IF NOT EXISTS games (room TEXT PRIMARY KEY, data TEXT, rev INTEGER, updated INTEGER)').run()
 await db.prepare('DELETE FROM games WHERE updated < ?').bind(Date.now()-86400000).run()

 let g=create(id,d)
 await db.prepare('INSERT INTO games VALUES (?,?,0,?)').bind(room,JSON.stringify(g),Date.now()).run()
 return {room,...view(g,id)}
 }
 if(!/^[A-Z2-9]{7}$/.test(room))throw Error('Confira o código da mesa')
 let row=await db.prepare('SELECT data FROM games WHERE room=?').bind(room).first()
 if(!row)throw Error('Mesa não encontrada')
 let g=JSON.parse(row.data)
 if(processMove(g,id,d)){
 let rev=g.version++
 let r=await db.prepare('UPDATE games SET data=?,rev=?,updated=? WHERE room=? AND rev=?').bind(JSON.stringify(g),g.version,Date.now(),room,rev).run()
 if(!r.meta.changes)throw Error('Tente de novo')
 }
 if(op==='tick'&&g.version===d.version&&g.p.some(p=>p.id===id))return {same:true,now:Date.now()}

 return op==='leave'?{}:{room,...view(g,id)}
}
