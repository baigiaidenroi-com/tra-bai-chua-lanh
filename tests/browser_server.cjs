'use strict';
// Local fake endpoint backed by actual patched GAS; no external calls.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {createRuntime}=require('./gas_mock.cjs'),{attachDrive}=require('./drive_mock.cjs');
const root=path.resolve(__dirname,'..'),r=createRuntime(root);attachDrive(r);
r.c.CoreHub.setAdminPassword('AdminTest-Only-123456');r.c.S16Security.setCodes('SANDBOX','HS01','StudentCode-01','ParentCode-01');
http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/__api') {let body='';req.on('data',b=>{body+=b;if(body.length>10000000)req.destroy();});req.on('end',()=>{
  try{const p=JSON.parse(body);r.state.now=Date.now();const out=r.c.S16Gateway.dispatch('POST',p);res.writeHead(200,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'});res.end(JSON.stringify(out));}
  catch(e){res.writeHead(500);res.end(JSON.stringify({error:e.message}));}
 });return;}
 const file=path.resolve(root,'.'+(pathname==='/'?'/sandbox.html':pathname));
 if(!file.startsWith(root+path.sep)||!(pathname.endsWith('.html')||pathname.startsWith('/assets/'))||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end('Not found');return;}
 res.writeHead(200,{'Content-Type':file.endsWith('.webp')?'image/webp':'text/html; charset=utf-8'});fs.createReadStream(file).pipe(res);
}).listen(8765,'127.0.0.1',()=>console.log('Local mock ready 8765'));
