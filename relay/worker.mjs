const origin='https://vich21000.github.io'
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','Vary':'Origin'}
const response=(data={},status=200)=>Response.json(data,{status,headers})
export default {async fetch(req,env){
 if(req.headers.get('Origin')!==origin)return new Response(null,{status:403})
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 if(req.method!=='POST'||req.headers.get('Content-Type')!=='application/json'||Number(req.headers.get('Content-Length'))>8192)return response({},400)
 try{
 const {id,secret,payload}=await req.json(),path=new URL(req.url).pathname
 const valid=(str,n)=>typeof str==='string'&&str.length===n&&/^[a-zA-Z0-9_-]+$/.test(str)
 if(!valid(id,32))return response({},400)
 const db=env.DB, now=Date.now()
 const sql=(q,...args)=>db.prepare(q).bind(...args)
 if(path==='/check'){
   const row=await sql('SELECT 1 FROM pairs WHERE id=? AND expires>? AND payload IS NULL',id,now).first()
   return response({},row?200:410)
 }
 if(path==='/send'){
   if(typeof payload!=='string'||payload.length>7000||payload.length<50||!/^[a-zA-Z0-9_-]+$/.test(payload))return response({},400)
   const row=await sql('UPDATE pairs SET payload=? WHERE id=? AND expires>? AND payload IS NULL RETURNING id',payload,id,now).first()
   return response({},row?200:410)
 }
 if(!valid(secret,43))return response({},400)
 if(path==='/start'){
   await sql('DELETE FROM pairs WHERE expires<=?',now).run()
   await sql('INSERT INTO pairs(id,secret,expires) VALUES(?,?,?)',id,secret,now+300000).run()
   return response()
 }
 if(path==='/cancel'){await sql('DELETE FROM pairs WHERE id=? AND secret=?',id,secret).run();return response()}
 if(path==='/poll'){
   const row=await sql('DELETE FROM pairs WHERE id=? AND secret=? AND expires>? AND payload IS NOT NULL RETURNING payload',id,secret,now).first()
   if(row)return response(row)
   const pending=await sql('SELECT 1 FROM pairs WHERE id=? AND secret=? AND expires>?',id,secret,now).first()
   return response({},pending?200:410)
 }
 return response({},404)
 }catch{return response({},400)}
},async scheduled(event,env){await env.DB.prepare('DELETE FROM pairs WHERE expires<=?').bind(Date.now()).run()}}
