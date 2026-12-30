import {randomUUID} from 'node:crypto';
import type {DatabaseSync} from 'node:sqlite';
import type {Ticket,TicketStatus,Campaign,SupportFile} from './models.ts';
import * as data from './data.ts';
import {legacy,groups,empty,routing,categories,chooseStaff,deadlines,defaults,finished,states,validConfig,validate,tags,teams,type Config,type Fields} from './support.ts';

export function supportStore(db:DatabaseSync,tickets:Map<string,Ticket>,campaigns:Map<string,Campaign>,bad:(why:string)=>never){
 db.exec(`CREATE TABLE IF NOT EXISTS support_drafts(owner TEXT,id TEXT,body TEXT,PRIMARY KEY(owner,id));
 CREATE TABLE IF NOT EXISTS support_files(id TEXT PRIMARY KEY,owner TEXT,info TEXT,bytes BLOB,created INTEGER,ticket TEXT);
 CREATE TABLE IF NOT EXISTS support_policy(id INTEGER PRIMARY KEY,body TEXT);`);
 const config=()=>JSON.parse(String(db.prepare('SELECT body FROM support_policy WHERE id=1').get()?.body||JSON.stringify(defaults))) as Config;
 const staff=()=>db.prepare("SELECT username FROM accounts WHERE role='admin'").all().map(r=>String(r.username));
 const read=(id:string,owner:string)=>db.prepare('SELECT * FROM support_files WHERE id=? AND (owner=? OR ticket IS NOT NULL)').get(id,owner);
 function fields(input:unknown){
   if(!input||typeof input!=='object'||Array.isArray(input)||Object.entries(input).some(([k,v])=>!/^\w{1,32}$/.test(k)||typeof v!=='string'||v.length>1500))return bad('Form alanlarını kontrol edin.');
   return input as Fields;
 }
 function attachments(input:unknown,owner:string){
   if(!Array.isArray(input)||input.length>5)return bad('En fazla 5 dosya eklenebilir.');
   return input.map(file=>{
     if(typeof file?.id!=='string')return bad('Geçersiz dosya.');
     const row=db.prepare('SELECT info FROM support_files WHERE id=? AND owner=? AND ticket IS NULL').get(file.id,owner);
     if(!row)return bad('Dosyayı yeniden yükleyin.');
     return JSON.parse(String(row.info)) as SupportFile;
   });
 }
 return {
  read,
  info(owner:string){
    const drafts=db.prepare('SELECT body FROM support_drafts WHERE owner=? ORDER BY rowid DESC').all(owner).map(r=>JSON.parse(String(r.body)));
    return {staff:staff(),config:config(),drafts};
  },
  upload(owner:string,input:Record<string,unknown>){
    const {name,type,content}=input;
    if(typeof name!=='string'||name.length>255||typeof type!=='string'||typeof content!=='string'||!/^[A-Za-z0-9+/]+=*$/.test(content))return bad('Geçersiz dosya.');
    const b=Buffer.from(content,'base64');
    if(!b.length||b.length>5242880)return bad('Dosya sınırı 5 MB.');
    const mime=b.subarray(0,3).toString('hex')==='ffd8ff'&&b.subarray(-2).toString('hex')==='ffd9'?'image/jpeg':
      b.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&b.subarray(-8,-4).toString()==='IEND'?'image/png':
      b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP'?'image/webp':
      b.subarray(0,5).toString()==='%PDF-'&&b.subarray(-1024).includes('%%EOF')?'application/pdf':
      b.length>16&&b.subarray(4,8).toString()==='ftyp'?'video/mp4':'';
    if(!mime||type!==mime)return bad('Dosya türü veya içeriği geçersiz.');
    const file={id:randomUUID(),name,type,size:b.length};
    db.prepare('INSERT INTO support_files VALUES (?,?,?,?,?,NULL)').run(file.id,owner,JSON.stringify(file),b,Date.now());
    return file;
  },
  policy(value:unknown){
    if(!validConfig(value as Config))return bad('Süreleri, çalışma saatlerini ve tatil tarihlerini kontrol edin.');
    db.prepare('INSERT OR REPLACE INTO support_policy VALUES(1,?)').run(JSON.stringify(value));
    return value;
  },
  draft(owner:string,input:Record<string,unknown>){
    const id=String(input.id);
    if(!/^[a-f0-9-]{36}$/.test(id))return bad('Taslak kimliği geçersiz.');
    if(input.remove||[...tickets.values()].some(t=>t.requestId===id)){
      db.prepare('DELETE FROM support_drafts WHERE owner=? AND id=?').run(owner,id);
      return {};
    }
    const draft={id,fields:fields(input.fields),files:attachments(input.files,owner)};
    db.prepare('INSERT OR REPLACE INTO support_drafts VALUES(?,?,?)').run(owner,id,JSON.stringify(draft));
    return draft;
  },
  write(owner:string,input:Record<string,unknown>,old:Ticket|undefined,persist:(v:Ticket)=>void){
    // Adapt existing CRM clients without inventing a listing or assigning a retired account.
    let legacyImage='';
    if(input.fields===undefined){
      const oldCategory=String(input.category||old?.category||'');
      const category=legacy[oldCategory]||oldCategory;
      if(!old&&!categories.includes(category))return bad('Geçersiz kategori.');
      const f:Fields={...empty().fields,userId:String(input.userId||old?.userId||''),category,
       sub:groups[category]?.[0]||'',description:String(input.description||''),subject:oldCategory,
       priority:String(input.priority||old?.priority||''),team:old?.meta?.team||routing(category,''),
       assignee:staff().includes(String(input.assignee))?String(input.assignee):old?.assignee||''};
      if(old)Object.assign(f,{status:input.status,reply:input.reply||'',solution:input.solution||old.history.at(-1)?.solution||''});
      if(input.image){
        if(typeof input.image!=='string'||input.image.length>380000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(input.image))return bad('Görsel geçersiz.');
        legacyImage=input.image;
      }
      input={fields:f,files:[],version:old?.version||0,id:randomUUID()};
    }
    const rid=String(input.id);
    if(!/^[a-f0-9-]{36}$/.test(rid))return bad('Geçersiz işlem kimliği.');
    const previous=[...tickets.values()].find(t=>t.requestId===rid);
    if(!old&&previous)return previous;
    if(old&&input.version!==(old.version||0))return bad('Kayıt değişti. Güncel sürümü açın.');
    const f=fields(input.fields);
    const errors=validate(f,!!old);
    if(Object.keys(errors).length)return bad(Object.values(errors)[0]);
    const userId=old?.userId??Number(f.userId);
    if(!data.usersById.has(userId))return bad('Kullanıcı bulunamadı.');
    const state:TicketStatus=old?f.status as TicketStatus:'open';
    if(!Object.hasOwn(states,state))return bad('Durum geçersiz.');
    const people=staff();
    const assignee=f.auto?chooseStaff(people,[...tickets.values()],f.team):f.assignee||'Atanmamış';
    if(!assignee||assignee!=='Atanmamış'&&!people.includes(assignee)&&assignee!==old?.assignee)return bad('Uygun destek görevlisi bulunamadı.');
    const added=attachments(input.files,owner);
    if((old?.files?.length||0)+added.length>5)return bad('Bir kayda en fazla beş dosya eklenebilir.');
    const at=new Date().toISOString();
    const meta:Fields=old?{...old.meta}:{};
    if(!old){
      for(const k of ['source','kind','impact','sub'])meta[k]=f[k];
      const i=categories.indexOf(f.category);
      const keys=[[],['campaign','partner','branch','date','redeem'],['listing','attendance'],['partner','branch','date'],['partner'],['device','os','app','screen','frequency'],['reported','listing','report','date'],[]][i];
      for(const k of keys)if(f[k])meta[k]=f[k];
      const listing=data.listings.find(l=>l.id===meta.listing);
      if(meta.listing&&(!listing||i===2&&listing.category!=='Etkinlik'))return bad('İçerik ilişkisi geçersiz.');
      const cmp=campaigns.get(meta.campaign);
      if(meta.campaign&&(!cmp||meta.partner&&meta.partner!==cmp.partner.id))return bad('Kampanya ve partner eşleşmiyor.');
      if(cmp)meta.partner=cmp.partner.id;
      if(meta.partner&&!data.partners.some(p=>p.id===meta.partner))return bad('Partner bulunamadı.');
      if(meta.redeem&&!data.campaignEvents.some(e=>e.id===meta.redeem&&e.campaignId===meta.campaign&&e.userId===userId&&e.type==='redeem'))return bad('Kullanım kaydı eşleşmiyor.');
      if(meta.reported&&!data.usersById.has(+meta.reported))return bad('Bildirilen kullanıcı bulunamadı.');
    }
    if(f.tags&&f.tags.split('|').some(t=>!tags.includes(t)))return bad('Geçersiz etiket.');
    Object.assign(meta,{team:f.team,reason:f.priority==='Kritik'?f.reason:'',tags:f.tags||''});
    const changes:string[]=[];
    if(!old)changes.push('Kayıt açıldı');
    if(old?.status!==state)changes.push(states[state]);
    if(old?.assignee!==assignee||old?.meta?.team!==f.team)changes.push(f.team+' / '+assignee);
    if(old?.priority!==f.priority)changes.push('Öncelik '+f.priority);
    if(f.reply?.trim())changes.push('Yanıt kaydedildi');
    if(f.note?.trim())changes.push('Dahili not');
    if(f.rating&&+f.rating!==old?.rating)changes.push('Memnuniyet '+f.rating+'/5');
    if(added.length)changes.push('Ekler: '+added.map(a=>a.name).join(', '));
    if(old&&f.tags!==old.meta?.tags)changes.push('Etiketler değişti');
    const [firstDue,solutionDue]=old&&old.priority===f.priority&&old.firstDue?[old.firstDue,old.solutionDue]:deadlines(old?.createdAt||at,f.priority,config());
    const value:Ticket={...(old??{id:'TCK-'+randomUUID().slice(0,12),requestId:rid,createdAt:at,category:f.category,subject:f.subject.trim(),image:legacyImage,description:f.description.trim(),listingId:meta.listing||null}),
      meta,userId,version:(old?.version||0)+1,files:[...old?.files||[],...added],status:state,priority:f.priority,assignee,
      rating:f.rating?+f.rating:old?.rating,firstDue,solutionDue,resolvedAt:finished(state)?old?.resolvedAt||at:null,
      history:[...old?.history||[],{at,state,author:owner,action:changes.join(' · ')||'Kayıt güncellendi',note:f.note?.trim(),solution:finished(state)?f.solution.trim():undefined}],
      replies:[...old?.replies||[],...f.reply?.trim()?[{at,author:owner,text:f.reply.trim()}]:[]]};
    db.exec('BEGIN IMMEDIATE');
    try{
      for(const file of added)db.prepare('UPDATE support_files SET ticket=? WHERE id=?').run(value.id,file.id);
      db.prepare('DELETE FROM support_drafts WHERE owner=? AND id=?').run(owner,rid);
      persist(value);
      db.exec('COMMIT');
    }catch(e){db.exec('ROLLBACK');throw e}
    return value;
  }
 };
}
