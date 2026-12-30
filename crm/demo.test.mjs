import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,copyFileSync,readdirSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {createServer} from 'node:net';

test('İzole CRM kurulumu, rol ayrımı ve sentetik web başvurusu', {timeout:30000}, async t=>{
 const root=dirname(fileURLToPath(import.meta.url));
 const dir=mkdtempSync(join(tmpdir(),'gelsene-test-'));

 for(const f of readdirSync(root))if(/\.(ts|json)$/.test(f))copyFileSync(join(root,f),join(dir,f));
 const probe=createServer();
 probe.listen(0,'127.0.0.1'); await once(probe,'listening');
 const port=probe.address().port; await new Promise(resolve=>probe.close(resolve));
 const origin='http://127.0.0.1:'+port;
 const server=spawn(process.execPath,['server.ts'],{cwd:dir,env:{...process.env,CRM_PORT:String(port)},windowsHide:true,stdio:['ignore','pipe','inherit']});
 t.after(async()=>{if(server.exitCode===null){const closed=once(server,'close');server.kill();await closed;} rmSync(dir,{recursive:true,force:true,maxRetries:4});});
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',()=>reject(Error('CRM başlatılamadı')))});
 const call=(path,body,cookie='')=>fetch(origin+'/api/'+path,{method:body?'POST':'GET',headers:{origin,cookie,'content-type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(6000)});
 const creds=readFileSync(join(dir,'.crm-local','ilk-giris.txt'),'utf8').trim().split(/\r?\n/).map(row=>row.split('\t'));
 assert.equal(creds.length,3);
 assert.equal(new Set(creds.map(row=>row[1])).size,3);
 assert.ok(creds.every(row=>row[1].length>=20));
 assert.equal((await call('workspace')).status,401);
 const record={name:'Demo Öğrenci',email:'demo@example.org',requestId:randomUUID(),acknowledged:true,topic:'Etkinlikler'};
 assert.equal((await call('public/registrations',record)).status,201);
 const webProbe=createServer();
 webProbe.listen(0,'127.0.0.1'); await once(webProbe,'listening');
 const webPort=webProbe.address().port; await new Promise(resolve=>webProbe.close(resolve));
 const web=spawn(process.execPath,['serve.mjs'],{cwd:join(root,'../web'),env:{...process.env,CRM_PORT:String(port),PORT:String(webPort),HOST:'127.0.0.1'},windowsHide:true,stdio:['ignore','pipe','inherit']});
 t.after(async()=>{if(web.exitCode===null){const closed=once(web,'close');web.kill();await closed;}});
 await new Promise((resolve,reject)=>{web.stdout.once('data',resolve);web.once('exit',()=>reject(Error('Web başlatılamadı')))});
 const sendContact=payload=>fetch('http://127.0.0.1:'+webPort+'/api/contact',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(6000)});
 const sample={email:'demo@example.net',subject:'Etkinlik denemesi',message:'Örnek soru',acknowledged:true};
 assert.equal((await sendContact({...sample,acknowledged:false})).status,400);
 assert.equal((await sendContact({...sample,email:'demo@example.invalid'})).status,400);
 assert.equal((await sendContact(sample)).status,201);
 for(const [username,password] of creds){
  const login=await call('login',{username,password});assert.equal(login.status,200);
  const cookie=login.headers.get('set-cookie').split(';')[0];
  const response=await call('web-intake',null,cookie);
  if(username==='admin'){
   assert.equal(response.status,200);
   const inbox=await response.json();
   assert.ok(inbox.some(i=>i.email===record.email));
   assert.equal(inbox.filter(i=>i.kind==='contact'&&i.topic===sample.subject&&i.message===sample.message).length,1);
  }else{assert.equal(response.status,403);assert.equal((await call('app-activity',null,cookie)).status,403)}
 }
});
