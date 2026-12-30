import type {DatabaseSync} from 'node:sqlite';
import type {Account} from './access.ts';
import {campaignChannels,type Partner} from './models.ts';
import {adminOnly,editable,transitions,trNow,validate,type Fields,type Plan} from './campaign-plan.ts';

export function campaignStore(db:DatabaseSync,partners:Partner[]){
 db.exec('CREATE TABLE IF NOT EXISTS campaign_plans(id TEXT PRIMARY KEY, partner TEXT NOT NULL, version INTEGER NOT NULL, record TEXT NOT NULL)');
 const read=(record:unknown):Plan=>JSON.parse(String(record));
 const allowed=(a:Account,id:string)=>!!id&&(a.role==='admin'||a.partnerId===id)&&partners.some(p=>p.id===id&&p.type!=='university');
 return {
  list(a:Account){
   const rows=a.role==='admin'?db.prepare('SELECT record FROM campaign_plans ORDER BY rowid DESC').all():db.prepare('SELECT record FROM campaign_plans WHERE partner=? ORDER BY rowid DESC').all(a.partnerId||'');
   return rows.map(r=>read(r.record));
  },
  write(a:Account,input:Record<string,unknown>,measure:(fields:Fields)=>number|null){
   const {id,action,version}=input;
   if(typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id)||typeof action!=='string')return 'Geçersiz işlem.';
   const row=db.prepare('SELECT record FROM campaign_plans WHERE id=?').get(id);
   const old=row?read(row.record):null;
   if(old&&!allowed(a,old.fields.partner)||a.role!=='admin'&&adminOnly.includes(action))return 'Bu işlem için yetkiniz yok.';
   if((old?.version??0)!==version)return 'Kayıt değişti. Güncel sürümü açın.';
   let status=old?.status||'Taslak';
   const update=['save','submit','template','audience'].includes(action);
   if(update&&(!editable(status)||old&&['template','audience'].includes(action)))return 'Bu kayıt düzenlenemez.';
   const fields=(update?input.fields:old?.fields) as Fields;
   if(!fields||typeof fields!=='object'||Array.isArray(fields)||Object.entries(fields).some(([k,v])=>!/^\w{1,40}$/.test(k)||typeof v!=='string'||v.length>(k==='image'?360000:2000)))return 'Alanları ve dosya boyutunu kontrol edin.';
   if(fields.image&&!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(fields.image))return 'Geçersiz görsel.';
   if(!allowed(a,fields.partner))return 'Yetkili bir partner seçin.';
   if(action==='extend'){
     if(!old||!['Planlandı','Duraklatıldı','Onay bekliyor'].includes(old.status))return 'Süre uzatılamıyor.';
     const end=input.end;
     if(typeof end!=='string'||end<=fields.end||end<=trNow()||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(end)||!Number.isFinite(Date.parse(end+'Z'))||new Date(end+'Z').toISOString().slice(0,16)!==end)return 'Yeni bitiş önceki tarihten sonra olmalı.';
     fields.end=end;
     fields.step='3';
     status='Revizyon bekliyor';
   }
   else if(action==='template')status='Şablon';
   else if(action==='audience')status='Kitle';
   else if(action!=='save'){
     const next=transitions[status]?.[action];
     if(typeof next!=='string')return 'Geçersiz durum değişikliği.';
     status=next;
   }
   let target=update?null:old?.target??null;
   if(action==='save'&&(!Number.isInteger(Number(fields.step||0))||Number(fields.step)<0||Number(fields.step)>4))return 'Geçersiz adım.';
   if(action==='audience'&&!fields.name?.trim())return 'Hedef kitle adı gerekli.';
   if(['submit','approve','resume'].includes(action)){
     for(let step=0;step<4;step++){
       const error=Object.values(validate(fields,step))[0];
       if(error)return error;
     }
     if(!['all',...campaignChannels].includes(fields.filterChannel)||!/^\d{4}-\d\d-\d\d$/.test(fields.filterFrom)||!/^\d{4}-\d\d-\d\d$/.test(fields.filterTo)||fields.filterFrom>fields.filterTo)return 'Analiz tarihlerini kontrol edin.';
     if(action==='submit')target=measure(fields);
     if(target===0)return 'Uygun hedef kitle bulunamadı.';
     if(fields.when==='now')fields.start=trNow();
   }
   const note=typeof input.note==='string'?input.note.trim().slice(0,500):'';
   if(['reject','revise'].includes(action)&&!note)return 'Gerekçe girin.';
   const plan:Plan={id,fields,version:(old?.version||0)+1,status,note:note||old?.note||'',updated:new Date().toISOString(),target};
   const result=old?db.prepare('UPDATE campaign_plans SET partner=?,version=?,record=? WHERE id=? AND version=?').run(fields.partner,plan.version,JSON.stringify(plan),id,old.version):db.prepare('INSERT OR IGNORE INTO campaign_plans VALUES(?,?,?,?)').run(id,fields.partner,1,JSON.stringify(plan));
   return result.changes?plan:'Kayıt değişti. Tekrar açın.';
  }
 };
}
