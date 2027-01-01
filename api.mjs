import {create,code,view,processMove} from './engine.mjs'
export async function api(db,d){
 let {room,id,op}=d
 if(op==='create')await db.prepare('CREATE TABLE IF NOT EXISTS album (room TEXT PRIMARY KEY, pic TEXT)').run()
 if(typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id))throw Error('Sessão inválida')
 if(op==='create'){
 room=code()
 await db.prepare('CREATE TABLE IF NOT EXISTS games (room TEXT PRIMARY KEY, data TEXT, rev INTEGER, updated INTEGER)').run()
 await db.prepare('DELETE FROM games WHERE updated < ?').bind(Date.now()-86400000).run()
 await db.prepare('DELETE FROM album WHERE room NOT IN (SELECT room FROM games)').run()
 let g=create(id,d)
 await db.prepare('INSERT INTO games VALUES (?,?,0,?)').bind(room,JSON.stringify(g),Date.now()).run()
 return {room,...view(g,id)}
 }
 if(!/^[A-Z2-9]{7}$/.test(room))throw Error('Confira o código da mesa')
 let row=await db.prepare('SELECT data FROM games WHERE room=?').bind(room).first()
 if(!row)throw Error('Mesa não encontrada')
 let g=JSON.parse(row.data)
 if(op==='memory'||op==='album'){
  if(!g.p.some(p=>p.id===id)||(!g.p.length))throw Error('Entre na mesa primeiro')
  if(op==='album'){
   if(id!==g.p[0].id)throw Error('Só o anfitrião pode escolher a foto')
   if(d.pic==='')await db.prepare('DELETE FROM album WHERE room=?').bind(room).run()
   else{
    if(typeof d.pic!=='string'||d.pic.length>240000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(d.pic))throw Error('Escolha outra imagem')
    await db.prepare('INSERT OR REPLACE INTO album (room,pic) VALUES (?,?)').bind(room,d.pic).run()
   }
  }
  return {pic:(await db.prepare('SELECT pic FROM album WHERE room=?').bind(room).first())?.pic||''}
 }
 if(processMove(g,id,d)){
 let rev=g.version++
 let r=await db.prepare('UPDATE games SET data=?,rev=?,updated=? WHERE room=? AND rev=?').bind(JSON.stringify(g),g.version,Date.now(),room,rev).run()
 if(!r.meta.changes)throw Error('Tente de novo')
 }
 if(op==='tick'&&g.version===d.version&&g.p.some(p=>p.id===id))return {same:true,now:Date.now()}
 if(!g.p.length)await db.prepare('DELETE FROM album WHERE room=?').bind(room).run()
 return op==='leave'?{}:{room,...view(g,id)}
}
