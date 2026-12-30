import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {supportStore} from './support-api.ts';
import {empty,defaults,deadlines,validConfig,validate,sameIssue,chooseStaff,categories,groups} from './support.ts';
import {listings,campaigns} from './data.ts';
import type {Ticket} from './models.ts';

function setup(){
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE accounts(username TEXT,role TEXT); INSERT INTO accounts VALUES ('a','admin'),('b','admin'),('c','cafe')");
 const tickets=new Map<string,Ticket>();
 const store=supportStore(db,tickets,new Map(campaigns.map(c=>[c.id,c])),message=>{throw Error(message)});
 const write=(input:Record<string,unknown>,old?:Ticket)=>store.write('a',input,old,t=>tickets.set(t.id,t));
 const d=empty(5200);
 Object.assign(d.fields,{subject:'Sentetik test',description:'Bir\niki',category:categories[2],sub:groups[categories[2]][0]});
 return {db,tickets,store,write,d};
}
test('Taslak sahibi, mükerrer istek, atama ve boş içerik ilişkisi',()=>{
 const {db,store,write,d,tickets}=setup();
 store.draft('a',d);
 assert.equal(store.info('b').drafts.length,0);
 assert.deepEqual(store.info('a').staff,['a','b']);
 d.fields.auto='1';
 const t=write(d);
 assert.equal(store.info('a').drafts.length,0);
 assert.equal(t.listingId,null);
 assert.equal(write(d).id,t.id);
 assert.equal(tickets.size,1);
 assert.equal(chooseStaff(store.info('a').staff,[t],t.meta!.team),'b');
 assert.ok(sameIssue(t,d.fields));
 db.close();
});
test('Gerçek seçim, geçmiş, dahili not, çözüm ve eşzamanlı güncelleme',()=>{
 const {db,write,d}=setup();
 d.fields.listing='geçersiz';
 assert.throws(()=>write(d));
 d.fields.listing=listings.find(l=>l.category==='Etkinlik')!.id;
 const t=write(d);
 assert.equal(t.listingId,d.fields.listing);
 const change={...empty(),version:1,fields:{...d.fields,status:'resolved',note:'Sadece ekip'}};
 assert.throws(()=>write(change,t));
 const solved=write({...change,fields:{...change.fields,solution:'Tamamlandı'}},t);
 assert.equal(solved.history.length,2);
 assert.equal(solved.history[1].note,'Sadece ekip');
 assert.equal(solved.replies?.length,0);
 assert.ok(solved.resolvedAt);
 assert.throws(()=>write(change,solved));
 assert.ok(!sameIssue(solved,d.fields));
 db.close();
});
test('SLA, mesai, hafta sonu ve tatil tarihlerinin etkisi',()=>{
 const policy={...defaults,work:true,holidays:'2026-10-05'};
 assert.ok(validConfig(policy));
 assert.equal(deadlines('2026-10-02T14:55:00.000Z','Kritik',policy)[0],'2026-10-06T06:10:00.000Z');
 assert.ok(!validConfig({...policy,end:8}));
 assert.ok(!validConfig({...policy,holidays:'2026-02-31'}));
});
test('Dosya tipi, yetkisiz görevli, kritik öncelik ve sınırlar',()=>{
 const {db,store,d,write}=setup();
 assert.throws(()=>store.upload('a',{type:'image/jpeg',content:'YWJj',name:'x.jpg'}));
 assert.throws(()=>write({...d,fields:{...d.fields,assignee:'c'}}));
 assert.ok(validate({...d.fields,priority:'Kritik'}).reason);
 assert.ok(validate({...d.fields,subject:'a'.repeat(121)}).subject);
 assert.ok(validate({...d.fields,description:'a'.repeat(1501)}).description);
 db.close();
});
