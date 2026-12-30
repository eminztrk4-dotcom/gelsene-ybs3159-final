import {test} from 'node:test';
import assert from 'node:assert/strict';
import {aggregate,prepare,range,scale,selectMetric,suggestedTime,type Feed} from './weekly-activity.ts';
import type {User} from './models.ts';
const feed:Feed={
 users:[{id:1}] as User[],filters:{from:'2026-10-05',to:'2026-10-05',channel:'all'},
 engagements:[],campaignEvents:['2026-10-04T22:25:00Z','2026-10-05T00:30:00Z','2026-10-05T23:30:00Z','2026-10-05'].map((at,i)=>({userId:1,at,id:String(i),campaignId:'a',channel:i?'push':'home',type:i?'open':'redeem'}))
};
test('İstanbul gece yarısı, izinli kaynaklar, tarih ve kanal',()=>{
 const local=prepare(feed,'Europe/Istanbul');
 assert.equal(local.skipped,1);
 assert.deepEqual(selectMetric(local,'meaningful').current.map(p=>p.hour),[1,3]);
 assert.equal(selectMetric(local,'redeem').current.length,1);
 assert.equal(selectMetric(local,'open').current.length,1);
 assert.equal(selectMetric(prepare({...feed,filters:{...feed.filters,channel:'home'}},'UTC'),'meaningful').current.length,0);
 assert.throws(()=>prepare({...feed,filters:{...feed.filters,from:''}},'UTC'));
});
test('Boş saat, eksik gün, aynı kullanıcının farklı saatleri',()=>{
 const data=prepare(feed,'Europe/Istanbul');
 const r=aggregate(selectMetric(data,'users').current,range(24),data.start,1,true,false);
 assert.equal(r.total,1);assert.equal(r.daily[0],1);
 assert.equal(r.cells[0][2],0);assert.equal(r.cells[1][1],null);
 assert.equal(r.hourly[1],1);assert.equal(r.hourly[3],1);
 assert.equal(aggregate([],range(24),data.start,7,false,false).peak,0);
});
test('Uzun dönem, farklı gün sayıları ve günlük ortalama',()=>{
 const d=prepare(feed,'UTC').start;
 const points=range(304).map(i=>({date:d+i,day:i%7,hour:12,user:1,type:'open'}));
 const r=aggregate(points,range(24),d,304,false,true);
 assert.equal(r.total,1);assert.equal(r.counts[0],44);assert.equal(r.counts[6],43);
 assert.deepEqual(r.daily,range(7).fill(1));
 assert.equal(aggregate(points,[12],d,304,true,true).total,1);
 assert.equal(aggregate(points,[11],d,304,false,false).total,0);
});
test('Sıfır, tek zirve, eşit değerler ve uç değer',()=>{
 assert.equal(scale([[0,null]]).colors.get(0),0);
 assert.equal(scale([[0,932]]).colors.get(932),8);
 assert.equal(scale([range(168).fill(5)]).colors.get(5),4);
 const colors=scale([[...range(150).map(n=>n%10),1e9]]).colors;
 assert.equal(colors.get(1e9),8);assert.ok(colors.get(9)!<8);
});
test('Kampanya başlangıcı bir sonraki zirveden 30 dakika önce, Türkiye saatinde',()=>{
 const now=new Date('2026-09-01T05:00:00Z');
 assert.equal(suggestedTime(4,12,'UTC',now).start,'2026-09-04T14:30');
 assert.equal(suggestedTime(0,0,'Europe/Istanbul',now).start,'2026-09-06T23:30');
});
