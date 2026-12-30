import {supportStore} from './support-api.ts';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { randomBytes, scrypt, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { termsVersion, noticeVersion } from './registration-documents.ts';
import { eventPromotionAudiences, rfmSegmentNames, rolePages, taskRoles, type Account, type Role } from './access.ts';
import * as data from './data.ts';
import { campaignChannels, MEANINGFUL_TYPES, QUALIFIED_TYPES, type Campaign, type Channel, type EventPromotion, type Listing, type RfmDraft, type Task, type Ticket } from './models.ts';
import { interests, intakeStatuses, type IntakeKind, type IntakeRecord } from './intake.ts';
import type { PartnerTransaction } from './rfm';

const partnerTransactions:PartnerTransaction[]=data.partners
  .filter(partner=>partner.type==='business')
  .flatMap((partner,index)=>{
    const intervals=[4,9,17,28,49,73,95];
    const recent=intervals[index%intervals.length]!;
    const occurrences=1+((index*7+Math.floor(index/3))%8);
    return Array.from({length:occurrences},(_,sequence)=>({
      id:partner.id+'-'+(sequence+1),
      partnerId:partner.id,
      at:data.isoDate(recent+sequence*(2+index%6)),
      amount:(150+((index*59+sequence*83)%11)*85)*100,
      status:sequence>0&&(index+sequence)%13===0?'cancelled' as const:'completed' as const,
    }));
  });

const directory = fileURLToPath(new URL('./.crm-local/',import.meta.url));
const dist = fileURLToPath(new URL('./dist/',import.meta.url));
mkdirSync(directory,{recursive:true,mode:0o700});
import { campaignStore } from './campaign-store.ts';
import { audienceIndex } from './campaign-plan.ts';
const database = new DatabaseSync(join(directory,'crm.sqlite'));
const plans=campaignStore(database,data.partners);
database.exec(`
  CREATE TABLE IF NOT EXISTS ads (id TEXT PRIMARY KEY, partnerId TEXT NOT NULL, record TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS profile_actions (
    id INTEGER PRIMARY KEY, userId INTEGER NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL,
    due TEXT NOT NULL, author TEXT NOT NULL, at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS accounts (username TEXT PRIMARY KEY, role TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, partner_id TEXT);
  CREATE TABLE IF NOT EXISTS demo_sms (
    id TEXT PRIMARY KEY, userId INTEGER NOT NULL, campaignId TEXT NOT NULL,
    campaign TEXT NOT NULL, message TEXT NOT NULL, author TEXT NOT NULL, at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS registration_terms (
    username TEXT PRIMARY KEY REFERENCES accounts(username) ON DELETE CASCADE,
    terms_version TEXT NOT NULL, accepted_at TEXT NOT NULL, notice_version TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS demo_partners (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL,
    contact_name TEXT NOT NULL, phone TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS changes (sequence INTEGER PRIMARY KEY, resource TEXT NOT NULL, record TEXT NOT NULL, actor TEXT NOT NULL, role TEXT NOT NULL, action TEXT NOT NULL, at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS web_intake (
    id TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, kind TEXT NOT NULL CHECK(kind IN ('registration','contact')),
    name TEXT NOT NULL, email TEXT NOT NULL, topic TEXT NOT NULL, message TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('Yeni','İnceleniyor','Tamamlandı','İptal')),
    created_at TEXT NOT NULL, acknowledged_at TEXT NOT NULL
  );
`);
if(!database.prepare('PRAGMA table_info(accounts)').all().some(row=>row.name==='partner_id'))database.exec('ALTER TABLE accounts ADD COLUMN partner_id TEXT');
database.exec("UPDATE accounts SET role='cafe',partner_id='BUS01' WHERE role='marketing'; UPDATE accounts SET role='community',partner_id='COM01' WHERE role='support';");
const initialCredentialFile=join(directory,'ilk-giris.txt');
if(existsSync(initialCredentialFile)){
  const credentials=readFileSync(initialCredentialFile,'utf8').split(/\r?\n/).filter(Boolean).map(line=>{const [username,...rest]=line.split('\t');const canonical=username==='marketing'?'cafe':username==='support'?'community':username;return [canonical,...rest].join('\t');}).join('\r\n')+'\r\n';
  writeFileSync(initialCredentialFile,credentials,{mode:0o600});
}
const accountLookup = database.prepare('SELECT username,role,salt,hash,partner_id FROM accounts WHERE username=?');
for (const row of database.prepare('SELECT id,name,type FROM demo_partners').all()) {
  data.partners.push({id:String(row.id), name:String(row.name), type:row.type==='business'?'business':'community'});
}
const accountCount = database.prepare('SELECT count(*) AS count FROM accounts').get()?.count;
if (!accountCount) {
  const insert = database.prepare('INSERT INTO accounts(username,role,salt,hash,partner_id) VALUES (?,?,?,?,?)');
  const credentials = [
    {username:'admin',role:'admin' as const,partnerId:null},
    {username:'cafe',role:'cafe' as const,partnerId:'BUS01'},
    {username:'community',role:'community' as const,partnerId:'COM01'},
  ].map(account=>({...account,password:randomBytes(18).toString('base64url')}));
  const credentialPath = join(directory,'ilk-giris.txt');
  writeFileSync(credentialPath, credentials.map(a=>a.username+'\t'+a.password).join('\r\n')+'\r\n',{mode:0o600,flag:'wx'});
  database.exec('BEGIN');
  try {
    for(const account of credentials){
      const salt=randomBytes(16).toString('hex');
      insert.run(account.username,account.role,salt,scryptSync(account.password,salt,64).toString('hex'),account.partnerId);
    }
    database.exec('COMMIT');
  } catch(error){database.exec('ROLLBACK');throw error;}
}
// İlk demo açılışında reklam ekranının KPI, grafik ve tablo durumlarını gösterecek örnek kayıtları ekle.
// Var olan kayıtlar varsa seed çalışmaz; kullanıcı tarafından girilen veriler korunur.
const adCount=Number(database.prepare('SELECT count(*) AS count FROM ads').get()?.count||0);
if(adCount===0){
  const samples=[
    {partnerId:'BUS01',title:'Haftanın kahve fırsatı',description:'Öğrencilere hafta içi filtre kahvede %15 indirim.',placement:'Ana sayfa',start:'2026-12-21',end:'2026-12-28',status:'İncelemede',price:750,payment:'Bekliyor'},
    {partnerId:'COM01',title:'Yılbaşı etkinliği',description:'Dönem sonu müzik ve tanışma buluşması.',placement:'Keşfet',start:'2026-12-25',end:'2026-12-31',status:'İncelemede',price:350,payment:'Bekliyor'},
    {partnerId:'BUS02',title:'Öğrenci menüsü',description:'Öğrenci kimliğiyle alınan menü fırsatını keşfedin.',placement:'Kampanyalar',start:'2026-12-18',end:'2026-12-25',status:'Durduruldu',price:500,payment:'Bekliyor'},
    {partnerId:'BUS03',title:'Canlı müzik gecesi',description:'Yerel sanatçılarla canlı müzik akşamı.',placement:'Keşfet',start:'2026-12-10',end:'2026-12-17',status:'Durduruldu',price:450,payment:'Ödendi'},
    {partnerId:'BUS04',title:'Yeni dönem açılışı',description:'Yeni dönem için işletme tanıtım duyurusu.',placement:'Ana sayfa',start:'2026-12-27',end:'2027-01-03',status:'Düzeltme istendi',price:600,payment:'Belirlenmedi'},
    {partnerId:'BUS05',title:'Hafta sonu tatlı menüsü',description:'Hafta sonu tatlı seçeneklerini ve fiyatlarını tanıtın.',placement:'Kampanyalar',start:'2026-12-12',end:'2026-12-19',status:'Reddedildi',price:300,payment:'Belirlenmedi'},
  ];
  const insertAd=database.prepare('INSERT INTO ads(id,partnerId,record) VALUES(?,?,?)');
  for(const [index,item] of samples.entries()){
    const partner=data.partners.find(value=>value.id===item.partnerId);
    if(!partner)continue;
    const value={id:`AD-DEMO-${String(index+1).padStart(3,'0')}`,partnerId:partner.id,partner:partner.name,title:item.title,description:item.description,target:'',image:'',start:item.start,end:item.end,placement:item.placement,status:item.status,note:item.status==='Düzeltme istendi'?'Açıklamaya hedef kitle ve teklif koşullarını ekleyin.':item.status==='Reddedildi'?'Bu tarih aralığında reklam alanı uygun değil.':'',price:item.price,payment:item.payment,created:new Date(item.start+'T09:00:00.000Z').toISOString()};
    insertAd.run(value.id,partner.id,JSON.stringify(value));
  }
}
// Mevcut ilk demo seed'ini genişlet: toplamda 12 onaylı ve 5 incelemede/düzeltme bekleyen kayıt.
if(!database.prepare('SELECT id FROM ads WHERE id=?').get('AD-DEMO-007')){
  const extra=[
    ['BUS06','Kampüs kahve molası','Kahve ve sıcak içeceklerde öğrenci indirimi.','Ana sayfa','2026-12-21','2026-12-28','Durduruldu',680,'Bekliyor'],
    ['BUS07','Akşam yemeği fırsatı','Hafta içi öğrenci menüsü fırsatı.','Kampanyalar','2026-12-22','2026-12-29','Durduruldu',520,'Bekliyor'],
    ['BUS08','Yeni sezon tatlıları','Yeni tatlı menüsünü yerel öğrencilere tanıtın.','Keşfet','2026-12-23','2026-12-30','Durduruldu',430,'Bekliyor'],
    ['BUS09','Canlı müzik programı','Hafta sonu canlı müzik programı duyurusu.','Keşfet','2026-12-24','2026-12-31','Durduruldu',790,'Bekliyor'],
    ['BUS10','Öğrenci kahvaltısı','Güne uygun fiyatlı kahvaltı menüsüyle başlayın.','Ana sayfa','2026-12-25','2027-01-01','Durduruldu',610,'Bekliyor'],
    ['BUS11','Kitapçıda dönem fırsatı','Dönem sonu kitap ve kırtasiye fırsatları.','Kampanyalar','2026-12-26','2027-01-02','Durduruldu',475,'Bekliyor'],
    ['BUS12','Tatlı ve kahve ikilisi','Kahve yanında tatlı menüsü kampanyası.','Ana sayfa','2026-12-27','2027-01-03','Durduruldu',720,'Bekliyor'],
    ['BUS13','Yeni yıl etkinlik takvimi','Bandırma çevresindeki yeni yıl etkinliklerini duyurun.','Keşfet','2026-12-28','2027-01-04','Durduruldu',560,'Bekliyor'],
    ['BUS14','Öğrenciye özel menü','Uygun fiyatlı öğle yemeği menüsü.','Kampanyalar','2026-12-29','2027-01-05','Durduruldu',640,'Bekliyor'],
    ['BUS15','Hafta sonu buluşması','Arkadaşlarla buluşmak için hafta sonu fırsatı.','Ana sayfa','2026-12-30','2027-01-06','Durduruldu',830,'Bekliyor'],
    ['BUS16','Yeni işletme tanıtımı','İşletme ve sunduğu hizmetlerle ilgili kısa tanıtım.','Keşfet','2026-12-31','2027-01-07','İncelemede',500,'Belirlenmedi'],
    ['BUS17','Topluluk atölyesi','Yeni dönem öğrenci atölyesi duyurusu.','Keşfet','2027-01-01','2027-01-08','İncelemede',390,'Belirlenmedi'],
    ['BUS18','Kış menüsü tanıtımı','Kış menüsünü öğrenci kitlesine tanıtın.','Kampanyalar','2027-01-02','2027-01-09','İncelemede',570,'Belirlenmedi'],
  ] as const;
  const insertAd=database.prepare('INSERT OR IGNORE INTO ads(id,partnerId,record) VALUES(?,?,?)');
  for(const [index,[partnerId,title,description,placement,start,end,status,price,payment]] of extra.entries()){
    const partner=data.partners.find(value=>value.id===partnerId);
    if(!partner)continue;
    const value={id:`AD-DEMO-${String(index+7).padStart(3,'0')}`,partnerId:partner.id,partner:partner.name,title,description,target:'',image:'',start,end,placement,status,note:'',price,payment,created:new Date(start+'T09:00:00.000Z').toISOString()};
    insertAd.run(value.id,partner.id,JSON.stringify(value));
  }
}
// Demo durumlarını bir kez yenile: 12 yayında, 5 inceleme bekliyor, 2 tamamlanmış.
database.exec('CREATE TABLE IF NOT EXISTS ads_demo_migrations (version TEXT PRIMARY KEY)');
if(!database.prepare('SELECT version FROM ads_demo_migrations WHERE version=?').get('statuses-v2')){
  const liveIds=new Set(['AD-DEMO-001','AD-DEMO-003',...Array.from({length:10},(_,i)=>`AD-DEMO-${String(i+7).padStart(3,'0')}`)]);
  const pendingIds=new Set(['AD-DEMO-002','AD-DEMO-005','AD-DEMO-017','AD-DEMO-018','AD-DEMO-019']);
  const demoAds=database.prepare("SELECT id,record FROM ads WHERE id LIKE 'AD-DEMO-%'").all() as {id:string;record:string}[];
  for(const row of demoAds){
    const ad=JSON.parse(row.record) as Record<string,unknown>;
    ad.status=liveIds.has(row.id)?'Onaylandı':pendingIds.has(row.id)?(row.id==='AD-DEMO-005'?'Düzeltme istendi':'İncelemede'):row.id==='AD-DEMO-006'?'Reddedildi':'Durduruldu';
    ad.payment=liveIds.has(row.id)?(Number(ad.price)>650?'Ödendi':'Bekliyor'):'Belirlenmedi';
    database.prepare('UPDATE ads SET record=? WHERE id=?').run(JSON.stringify(ad),row.id);
  }
  database.prepare('INSERT INTO ads_demo_migrations(version) VALUES(?)').run('statuses-v2');
}
const restrictions=new Set<number>();
function applyProfile(userId:number,kind:string,text:string,at:string){
  const user=data.usersById.get(userId);
  if(!user)return;
  if(kind==='restrict')restrictions.add(userId);
  if(kind==='restore')restrictions.delete(userId);
  if(kind==='sms'||kind==='push'||kind==='email'){
    user.consents[kind]=text==='granted';
    (user.consentHistory??=[]).push({channel:kind,status:text==='granted'?'granted':'withdrawn',at});
  }
}
for(const row of database.prepare('SELECT * FROM profile_actions ORDER BY id').all()){
  applyProfile(Number(row.userId),String(row.kind),String(row.text),String(row.at));
}
const campaignMap = new Map(data.campaigns.map(c=>[c.id,c]));
const ticketMap = new Map(data.tickets.map(t=>[t.id,t]));
const taskMap = new Map(data.tasks.map(t=>[t.id,t]));
const eventPromotionMap = new Map<string,EventPromotion>();
const rfmDraftMap = new Map<string,RfmDraft>();
const listingMap = new Map<string,Listing>(data.listings.map(item=>[item.id,item]));
const audit: {role:Role;action:string;at:string}[] = [];
function applyChange(resource:string, value:Campaign|Ticket|Task|EventPromotion|RfmDraft|Listing) {
  if(resource==='campaign') campaignMap.set(value.id,value as Campaign);
  if(resource==='ticket') ticketMap.set(value.id,value as Ticket);
  if(resource==='task') taskMap.set(value.id,value as Task);
  if(resource==='event-promotion') eventPromotionMap.set(value.id,value as EventPromotion);
  if(resource==='rfm-draft') rfmDraftMap.set(value.id,value as RfmDraft);
  if(resource==='listing') listingMap.set(value.id,value as Listing);
}
for(const row of database.prepare('SELECT * FROM changes ORDER BY sequence').all()) {
  applyChange(String(row.resource),JSON.parse(String(row.record)));
  audit.unshift({role:row.role as Role,action:String(row.action),at:String(row.at)});
}
function saveChange(account:Account,resource:string,value:Campaign|Ticket|Task|EventPromotion|RfmDraft|Listing,action:string) {
  const at=new Date().toISOString();
  database.prepare('INSERT INTO changes(resource,record,actor,role,action,at) VALUES (?,?,?,?,?,?)')
    .run(resource,JSON.stringify(value),account.username,account.role,action,at);
  applyChange(resource,value);
  audit.unshift({role:account.role,action,at});
}

const tokenHash = (value:string)=>createHash('sha256').update(value).digest('hex');
const sessionLifetime = 8*60*60*1000;
const sessions = new Map<string,{account:Account;expires:number}>();
const attempts = new Map<string,{count:number;until:number}>();
const derive = promisify(scrypt);
const anonymousSalt = randomBytes(16).toString('hex');
const anonymousHash = randomBytes(64);
const port=Number(process.env.CRM_PORT || 5174);
const origin='http://127.0.0.1:'+port;
const cookieName='gelsene_crm_session';
const cookie=(token='',maxAge=0)=>cookieName+'='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+maxAge;
const sessionToken=(req:IncomingMessage)=>req.headers.cookie?.match(/(?:^|; *)gelsene_crm_session=([\w-]{43})(?:;|$)/)?.[1] || '';
function send(res:ServerResponse,status:number,value:unknown) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(value));
}
class RequestError extends Error {
  status:number;
  constructor(status:number,message:string){super(message);this.status=status;}
}
const bad = (message='Alanları kontrol edip tekrar deneyin.'):never=>{throw new RequestError(400,message);};
async function body(req:IncomingMessage):Promise<Record<string,unknown>> {
  if(req.headers['content-type']?.split(';')[0] !== 'application/json') throw new RequestError(415,'JSON gerekli.');
  const chunks:Buffer[]=[];
  let size=0;
  for await(const chunk of req){
    size+=chunk.length;
    if(size>(req.url==='/api/support/upload'?7000000:req.url==='/api/tickets'?450000:req.url?.startsWith('/api/tickets/')||req.url==='/api/support/draft'?64000:['/api/plans','/api/ads/create','/api/ads/resubmit'].includes(req.url||'') ? 450000 : 8192))throw new RequestError(413,'İstek çok büyük.');
    chunks.push(chunk);
  }
  try {
    const result=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if(!result||typeof result!=='object'||Array.isArray(result))return bad();
    return result;
  } catch {return bad();}
}
const field=(value:unknown)=>typeof value==='string'?value.trim():'';
const oneOf=<T extends string>(value:unknown, options:readonly T[]):T=>{
  if(typeof value!=='string'||!options.includes(value as T))return bad();
  return value as T;
};
const date=(value:unknown) => {
  const result=field(value);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(result)||Number.isNaN(Date.parse(result))||new Date(result).toISOString().slice(0,10)!==result)return bad('Geçerli bir tarih seçin.');
  return result;
};
const title=(value:unknown)=>{
  const result=field(value);
  if(!result||result.length>140)return bad('Başlık 1–140 karakter olmalı.');
  return result;
};
const signedIn=(role:Role,roles:Role[])=>{
  if(!roles.includes(role))throw new RequestError(403,'Bu işlem için yetkiniz yok.');
};
const syntheticTimestamp=()=> '2026-10-31T23:59:59.000Z';
const newId=(prefix:string)=>prefix+'-'+randomBytes(8).toString('hex');
function snapshot(account:Account) {
  const admin=account.role==='admin';
  const cafe=account.role==='cafe';
  const community=account.role==='community';
  const ownerScoped=cafe||community;
  const partnerId=ownerScoped?account.partnerId:undefined;
  const partner=partnerId?data.partners.find(item=>item.id===partnerId):undefined;
  const allListings=[...listingMap.values()];
  const ownedListings=partnerId?allListings.filter(item=>item.ownerId===partnerId):[];
  const ownedListingIds=new Set(ownedListings.map(item=>item.id));
  const ownedEngagements=partnerId?data.engagements.filter(item=>ownedListingIds.has(item.listingId)):[];
  const ownedEngagementIds=new Set(ownedEngagements.map(item=>item.id));
  const ownedCampaigns=partnerId?[...campaignMap.values()].filter(item=>item.partner.id===partnerId):[];
  const ownedCampaignIds=new Set(ownedCampaigns.map(item=>item.id));
  const ownedCampaignEvents=cafe?data.campaignEvents.filter(item=>ownedCampaignIds.has(item.campaignId)):[];
  const visibleUserIds=new Set([...ownedEngagements.map(item=>item.userId),...ownedCampaignEvents.map(item=>item.userId)]);
  const ownerUsers=partnerId?data.users.filter(item=>visibleUserIds.has(item.id)).map(user=>{
    const events=ownedEngagements.filter(item=>item.userId===user.id);
    const campaignTouches=ownedCampaignEvents.filter(item=>item.userId===user.id);
    const dates=[...events.filter(item=>item.status==='valid'&&MEANINGFUL_TYPES.has(item.type)).map(item=>item.at),...campaignTouches.map(item=>item.at)].sort();
    const { contact: _privateContact, location: _privateLocation, ...visibleUser } = user;
    return {...visibleUser,consents:{push:false,email:false},consentHistory:[],engagementIds:events.map(item=>item.id),meaningfulDays:[...new Set(events.filter(item=>item.status==='valid'&&MEANINGFUL_TYPES.has(item.type)).map(item=>item.at.slice(0,10)))],lastMeaningful:dates.at(-1)||null,qualified:events.filter(item=>QUALIFIED_TYPES.has(item.type)&&item.status==='valid').length};
  }):[];
  const campaignsAllowed=admin||cafe;
  const directory=admin?JSON.parse(readFileSync(new URL('./partner-directory.json',import.meta.url),'utf8')):null;
  const serviceAllowed=admin;
  const limitedUsers=data.users.map(({id,label,channel})=>({id,label,channel}));
  return {
    account,pages:rolePages[account.role],directory,
    users:admin?data.users.map(u=>({...u,meaningfulDays:[...u.meaningfulDays]})):
      ownerScoped?ownerUsers:serviceAllowed?limitedUsers:[{id:1}],
    listings:admin?allListings:ownerScoped?ownedListings:[],
    engagements:admin?data.engagements:ownerScoped?ownedEngagements:[],
    partners:admin?data.partners:ownerScoped&&partner?[partner]:[],
    campaigns:admin?[...campaignMap.values()].reverse():cafe?ownedCampaigns:[],
    campaignEvents:admin?data.campaignEvents:cafe?ownedCampaignEvents:[],
    eventPromotions:admin?[...eventPromotionMap.values()].reverse():community?[...eventPromotionMap.values()].filter(item=>ownedListingIds.has(item.listingId)).reverse():[],
    rfmDrafts:admin?[...rfmDraftMap.values()].reverse():ownerScoped?[...rfmDraftMap.values()].filter(item=>item.partnerId===partnerId).reverse():[],
    costs:admin?data.costs:cafe?data.costs.filter(item=>ownedCampaignIds.has(item.campaignId)):[],
    tickets:serviceAllowed?[...ticketMap.values()].reverse():[],
    profileActions:admin?database.prepare('SELECT * FROM profile_actions ORDER BY id DESC').all():[],
    sms:admin?database.prepare('SELECT * FROM demo_sms ORDER BY at DESC').all():[],
    tasks:admin?[...taskMap.values()].reverse():[],
    audit:admin?audit:[],
    checks:admin?data.getQualityChecks():[],
    transactions:admin?partnerTransactions:cafe?partnerTransactions.filter(item=>item.partnerId===partnerId):[],
  };
}
database.exec(`CREATE TABLE IF NOT EXISTS document_reviews(
 user_id INTEGER PRIMARY KEY, decision TEXT NOT NULL CHECK(decision IN ('Doğrulanmış','Reddedildi')),
 reviewer TEXT NOT NULL, reviewed_at TEXT NOT NULL)`);
for(const row of database.prepare('SELECT user_id,decision FROM document_reviews').all()){
 const student=data.usersById.get(Number(row.user_id));
 if(student)student.verified=String(row.decision);
}
const support=supportStore(database,ticketMap,campaignMap,bad);
const intakeAttempts = new Map<string,{count:number;until:number}>();
const listIntake = database.prepare(`
  SELECT id,kind,name,email,topic,message,status,created_at AS createdAt
  FROM web_intake WHERE (?='admin' OR kind='contact') ORDER BY created_at DESC LIMIT 200
`);
function receiveIntake(input:Record<string,unknown>,kind:IntakeKind,address:string){
  const now=Date.now();
  const bucket=intakeAttempts.get(address);
  const attempt=bucket&&bucket.until>now?bucket:{count:0,until:now+60000};
  if(attempt.count>=8)throw new RequestError(429,'Bir dakika bekleyip yeniden gönderin.');
  intakeAttempts.set(address,{...attempt,count:attempt.count+1});
  if(field(input.website))return bad('Form gönderilemedi.');
  const requestId=field(input.requestId);
  if(!/^[a-f0-9-]{36}$/i.test(requestId))return bad();
  const name=field(input.name);
  const email=field(input.email).toLowerCase();
  if(!name||name.length>80)return bad('Test adınız 1–80 karakter olmalı.');
  if(email.length>254||!/^[^\s@]+@example\.(com|org|net)$/i.test(email))return bad('Yerel pilot için example.com, example.org veya example.net uzantılı bir test e-postası kullanın.');
  if(input.acknowledged!==true)return bad('Test verisi açıklamasını onaylayın.');
  const topic=kind==='registration'?oneOf(input.topic,interests):title(input.topic);
  const message=kind==='contact'?field(input.message):'';
  if(kind==='contact'&&(!message||message.length>1500))return bad('Mesaj 1–1.500 karakter olmalı.');
  const at=new Date(now).toISOString();
  const candidate=newId(kind==='registration'?'ONK':'MSG');
  database.prepare(`
    INSERT INTO web_intake(id,request_id,kind,name,email,topic,message,status,created_at,acknowledged_at)
    VALUES (?,?,?,?,?,?,?,'Yeni',?,?) ON CONFLICT(request_id) DO NOTHING
  `).run(candidate,requestId,kind,name,email,topic,message,at,at);
  const record=database.prepare('SELECT id FROM web_intake WHERE request_id=?').get(requestId);
  return {id:String(record?.id)};
}
async function registerPartner(input:Record<string,unknown>) {
  if (input.acceptedTerms !== true) return bad('Hesap açmak için kullanım koşullarını kabul etmelisin.');
  if (input.termsVersion !== termsVersion || input.noticeVersion !== noticeVersion) {
    throw new RequestError(409,'Kayıt metinleri güncellendi. Sayfayı yenileyip metinleri tekrar incele.');
  }
  const type=input.type;
  if(type!=='business' && type!=='community') return bad('Geçerli bir hesap türü seçin.');
  const email=field(input.email).toLowerCase();
  const name=field(input.organization);
  const contact=field(input.contact);
  const phone=field(input.phone).replace(/ /g,'');
  const password=typeof input.password==='string'?input.password:'';
  if(!name || !contact || name.length>120 || contact.length>120 || /[<>\x00-\x1F]/.test(name+contact))
    return bad('Kuruluş ve yetkili bilgilerini kontrol edin.');
  if(email.length>254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))
    return bad('Geçerli bir e-posta adresi girin.');
  if(!/^\+?\d{10,15}$/.test(phone)) return bad('Telefon numarasını kontrol edin.');
  if(password.trim().length<8 || password.length>256) return bad('Parola 8–256 karakter olmalı.');
  const salt=randomBytes(16).toString('hex');
  const hash=await derive(password,salt,64) as Buffer;
  const id='DEMO-'+randomBytes(16).toString('hex');
  database.exec('BEGIN IMMEDIATE');
  try {
    if(accountLookup.get(email)) throw new RequestError(409,'Bu e-posta zaten kayıtlı. Giriş ekranına dönün.');
    database.prepare('INSERT INTO demo_partners(id,name,type,contact_name,phone) VALUES (?,?,?,?,?)')
      .run(id,name,type,contact,phone);
    database.prepare('INSERT INTO accounts(username,role,salt,hash,partner_id) VALUES (?,?,?,?,?)')
      .run(email,type==='business'?'cafe':'community',salt,hash.toString('hex'),id);
    database.prepare('INSERT INTO registration_terms(username,terms_version,accepted_at,notice_version) VALUES (?,?,?,?)')
      .run(email,termsVersion,new Date().toISOString(),noticeVersion);
    database.exec('COMMIT');
  } catch(error) {
    database.exec('ROLLBACK');
    throw error;
  }
  data.partners.push({id,name,type});
  return {email};
}

async function api(req:IncomingMessage,res:ServerResponse,path:string) {
  if(req.method==='POST' && req.headers.origin!==origin)throw new RequestError(403,'Geçersiz istek kaynağı.');
  if(req.method==='POST'&&(path==='/api/public/registrations'||path==='/api/public/contact')){
    const kind=path.endsWith('/registrations')?'registration':'contact';
    return send(res,201,receiveIntake(await body(req),kind,req.socket.remoteAddress||'local'));
  }
  const key=tokenHash(sessionToken(req));
  const previous=sessions.get(key);
  const account=previous&&previous.expires>Date.now()?previous.account:null;
  if((path==='/api/login'||path==='/api/register')&&req.method==='POST') {
    const input=await body(req);
    const username=field(input.username).toLowerCase();
    const password=typeof input.password==='string'?input.password:'';
    const bucket=path+'|'+(req.socket.remoteAddress||'local');
    const now=Date.now();
    const attempt=attempts.get(bucket)||{count:0,until:0};
    if(attempt.until<=now){attempt.count=0;attempt.until=now+60000;}
    if(attempt.count>=8)throw new RequestError(429,'Çok sayıda giriş denemesi. Bir dakika sonra tekrar deneyin.');
    attempt.count++;
    attempts.set(bucket,attempt);
    if(path==='/api/register') return send(res,201,await registerPartner(input));
    const storedUsername=username==='cafe'?'marketing':username==='community'?'support':username;
    const record=(accountLookup.get(username)||accountLookup.get(storedUsername)) as ({salt:string;hash:string;partner_id:string|null}&Account)|undefined;
    const calculated=(await derive(password.slice(0,256),record?.salt||anonymousSalt,64)) as Buffer;
    const equal=timingSafeEqual(calculated,record?Buffer.from(record.hash,'hex'):anonymousHash);
    if(!record||!equal||password.length>256)throw new RequestError(401,'Kullanıcı adı veya parola hatalı.');
    attempts.delete(bucket);
    sessions.delete(key);
    for(const [id,session] of sessions)if(session.expires<=now)sessions.delete(id);
    const token=randomBytes(32).toString('base64url');
    const signed:Account={username:record.username,role:record.role,partnerId:record.partner_id||undefined};
    sessions.set(tokenHash(token),{account:signed,expires:now+sessionLifetime});
    res.setHeader('Set-Cookie',cookie(token,sessionLifetime/1000));
    return send(res,200,signed);
  }
  if(!account)throw new RequestError(401,'Oturum açmanız gerekiyor.');
  if(req.method==='GET'&&path==='/api/app-activity'){
    signedIn(account.role,['admin']);
    try {
      const config=JSON.parse(readFileSync(join(directory,'app-activity.json'),'utf8')) as {
        url:string; publishableKey:string; readerToken:string;
      };
      const url=new URL(config.url);
      if(url.protocol!=='https:')throw new Error('Invalid Supabase URL');
      const response=await fetch(new URL('/rest/v1/rpc/demo_crm_activity',url),{
        method:'POST',
        headers:{apikey:config.publishableKey,'Content-Type':'application/json'},
        body:JSON.stringify({reader_token:config.readerToken}),
        signal:AbortSignal.timeout(4500),
      });
      if(!response.ok)throw new Error('Activity feed rejected');
      return send(res,200,await response.json());
    }catch{
      throw new RequestError(503,'Uygulama akışına ulaşılamadı. Yeniden bağlanılıyor.');
    }
  }
  if(path==='/api/document-reviews'&&req.method==='POST'){
    signedIn(account.role,['admin']);
    const input=await body(req);
    const student=typeof input.id==='number'?data.usersById.get(input.id):undefined;
    if(!student)return bad('Öğrenci bulunamadı.');
    const decision=oneOf(input.decision,['Doğrulanmış','Reddedildi'] as const);
    if(student.verified!=='Beklemede')throw new RequestError(409,'Bu belge zaten incelendi. Sayfayı yenileyin.');
    database.prepare('INSERT INTO document_reviews VALUES(?,?,?,?)').run(student.id,decision,account.username,new Date().toISOString());
    student.verified=decision;
    return send(res,200,{id:student.id,verified:decision});
  }
  if(path.startsWith('/api/support/')){
    signedIn(account.role,['admin']);
    res.setHeader('Cache-Control','private, no-store');
    if(req.method==='GET'&&path==='/api/support/info')return send(res,200,support.info(account.username));
    if(req.method==='GET'&&path.startsWith('/api/support/files/')){
      const row=support.read(path.split('/').at(-1)!,account.username);
      if(!row)throw new RequestError(404,'Dosya bulunamadı.');
      const file=JSON.parse(String(row.info));
      res.setHeader('Content-Type',file.type);
      if(!file.type.startsWith('image/'))res.setHeader('Content-Disposition','attachment');
      res.end(row.bytes as Uint8Array);return;
    }
    if(req.method==='POST'){
      const input=await body(req);
      if(path==='/api/support/upload')return send(res,201,support.upload(account.username,input));
      if(path==='/api/support/draft')return send(res,200,support.draft(account.username,input));
      if(path==='/api/support/policy')return send(res,200,support.policy(input));
    }
    throw new RequestError(404,'İşlem bulunamadı.');
  }
  if(path==='/api/plans'){
    signedIn(account.role,['admin','cafe','community']);
    if(req.method==='GET')return send(res,200,plans.list(account));
    if(req.method!=='POST')return bad();
    const result=plans.write(account,await body(req),f=>{
      const s=snapshot(account);
      const users=(s.users as typeof data.users).map(u=>({...u,meaningfulDays:new Set(u.meaningfulDays)}));
      return audienceIndex({users,admin:account.role==='admin',listings:s.listings,engagements:s.engagements,campaignEvents:s.campaignEvents,
        filters:{from:f.filterFrom,to:f.filterTo,channel:f.filterChannel as Channel|'all'}}).measure(f).target;
    });
    if(typeof result==='string')return bad(result);
    return send(res,200,result);
  }
  if(req.method==='GET'&&path==='/api/web-intake'){
    signedIn(account.role,['admin']);
    return send(res,200,listIntake.all(account.role));
  }
  if(req.method==='POST'&&/^\/api\/web-intake\/(ONK|MSG)-[a-f0-9]{16}$/.test(path)){
    signedIn(account.role,['admin']);
    const input=await body(req);
    const status=oneOf(input.status,intakeStatuses);
    const id=path.split('/').at(-1)!;
    const current=database.prepare('SELECT kind,status FROM web_intake WHERE id=?').get(id) as Pick<IntakeRecord,'kind'|'status'>|undefined;
    if(!current)throw new RequestError(404,'Web kaydı bulunamadı.');
    if(current.kind==='registration')signedIn(account.role,['admin']);
    if(current.status!==status) {
      database.exec('BEGIN');
      try{
        database.prepare('UPDATE web_intake SET status=? WHERE id=?').run(status,id);
        const at=new Date().toISOString();
        const action='Web kaydı güncellendi: '+id+' · '+status;
        database.prepare('INSERT INTO changes(resource,record,actor,role,action,at) VALUES (?,?,?,?,?,?)')
          .run('web-intake','{}',account.username,account.role,action,at);
        database.exec('COMMIT');
        audit.unshift({role:account.role,action,at});
      }catch(error){database.exec('ROLLBACK');throw error;}
    }
    return send(res,200,{id,status});
  }
  if(req.method==='GET'&&path==='/api/ads'){
    signedIn(account.role,['admin','cafe']);
    const rows=account.role==='admin'?database.prepare('SELECT record FROM ads').all():database.prepare('SELECT record FROM ads WHERE partnerId=?').all(account.partnerId||'');
    return send(res,200,rows.map(row=>JSON.parse(String(row.record))).reverse());
  }
  if(req.method==='GET'&&path==='/api/workspace')return send(res,200,snapshot(account));
  if(req.method==='POST'&&path==='/api/logout'){
    sessions.delete(key);
    res.setHeader('Set-Cookie',cookie());
    return send(res,200,{});
  }
  if(req.method!=='POST')throw new RequestError(404,'İşlem bulunamadı.');
  if(path==='/api/ads/create'){
    signedIn(account.role,['cafe']);
    const input=await body(req);const partner=data.partners.find(p=>p.id===account.partnerId&&p.type==='business');
    if(!partner)return bad('İşletme kaydı bulunamadı.');
    const name=title(input.title),description=field(input.description),target=field(input.target),image=field(input.image);
    if(!description||description.length>600||target.length>500||image.length>400000)return bad();
    if(image.startsWith('data:')&&!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(image))return bad('Görsel geçersiz.');
    for(const link of [target,...(image.startsWith('data:')?[]:[image])])if(link){try{if(!['https:','http:'].includes(new URL(link).protocol))return bad();}catch{return bad('Geçerli bir bağlantı girin.')}}
    const start=date(input.start),end=date(input.end);if(end<start)return bad('Bitiş tarihi başlangıçtan önce olamaz.');
    const placement=oneOf(input.placement,['Ana sayfa','Keşfet','Kampanyalar'] as const);
    const value={id:newId('AD'),partnerId:partner.id,partner:partner.name,title:name,description,target,image,start,end,placement,status:'İncelemede',note:'',price:0,payment:'Belirlenmedi',created:new Date().toISOString()};
    database.prepare('INSERT INTO ads(id,partnerId,record) VALUES(?,?,?)').run(value.id,partner.id,JSON.stringify(value));return send(res,201,value);
  }
  if(path==='/api/ads/resubmit'){
    signedIn(account.role,['cafe']);const input=await body(req);const found=database.prepare('SELECT record FROM ads WHERE id=? AND partnerId=?').get(field(input.id),account.partnerId||'');
    if(!found)throw new RequestError(404,'Reklam bulunamadı.');
    const old=JSON.parse(String(found.record));if(old.status!=='Düzeltme istendi')return bad('Yalnızca düzeltme istenen talep düzenlenebilir.');
    const name=title(input.title),description=field(input.description),target=field(input.target),image=field(input.image);
    if(!description||description.length>600||target.length>500||image.length>400000)return bad();
    if(image.startsWith('data:')&&!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(image))return bad('Görsel geçersiz.');
    for(const link of [target,...(image.startsWith('data:')?[]:[image])])if(link){try{if(!['https:','http:'].includes(new URL(link).protocol))return bad();}catch{return bad('Geçerli bir bağlantı girin.')}}
    const start=date(input.start),end=date(input.end);if(end<start)return bad('Bitiş tarihi başlangıçtan önce olamaz.');
    const placement=oneOf(input.placement,['Ana sayfa','Keşfet','Kampanyalar'] as const);
    const value={...old,title:name,description,target,image,start,end,placement,status:'İncelemede',updated:new Date().toISOString()};
    database.prepare('UPDATE ads SET record=? WHERE id=? AND partnerId=?').run(JSON.stringify(value),old.id,account.partnerId||'');return send(res,200,value);
  }
  if(path==='/api/ads/update'){
    signedIn(account.role,['admin']);const input=await body(req);const found=database.prepare('SELECT record FROM ads WHERE id=?').get(field(input.id));if(!found)throw new RequestError(404,'Reklam bulunamadı.');
    const old=JSON.parse(String(found.record));const status=oneOf(input.status,['İncelemede','Düzeltme istendi','Reddedildi','Onaylandı','Durduruldu'] as const);
    const allowed:Record<string,string[]>={'İncelemede':['Onaylandı','Reddedildi','Düzeltme istendi'],'Düzeltme istendi':['İncelemede','Reddedildi','Onaylandı'],'Onaylandı':['Durduruldu'],'Durduruldu':['Onaylandı'],'Reddedildi':['İncelemede']};
    if(status!==old.status&&!allowed[old.status]?.includes(status))return bad('Geçersiz durum değişikliği.');
    const note=field(input.note);if(note.length>600||(['Reddedildi','Düzeltme istendi'].includes(status)&&!note))return bad('Karar açıklaması girin.');
    const price=Number(input.price);if(!Number.isFinite(price)||price<0||price>10000000)return bad('Geçerli bir ücret girin.');
    if(status==='Onaylandı'){
      const overlap=database.prepare('SELECT record FROM ads WHERE id<>?').all(old.id).map(r=>JSON.parse(String(r.record))).some(x=>x.status==='Onaylandı'&&x.placement===old.placement&&x.start<=old.end&&old.start<=x.end);
      if(overlap)return bad('Bu alanda seçilen tarihler başka bir onaylı reklamla çakışıyor.');
    }
    const value={...old,status,note,price,payment:oneOf(input.payment,['Belirlenmedi','Bekliyor','Ödendi'] as const),updated:new Date().toISOString()};
    database.prepare('UPDATE ads SET record=? WHERE id=?').run(JSON.stringify(value),old.id);return send(res,200,value);
  }
  if(path==='/api/profile-actions'){
    signedIn(account.role,['admin']);
    const input=await body(req);
    const user=typeof input.userId==='number'?data.usersById.get(input.userId):undefined;
    if(!user)return bad();
    const kind=oneOf(input.kind,['note','done','warn','restrict','restore','email','push','sms','directory_link','directory_unlink'] as const);
    const text=field(input.text);
    const due=kind==='note'?field(input.due):'';
    if(!text||text.length>800||due&&(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))))return bad();
    if(kind==='sms'||kind==='email'||kind==='push'){
      oneOf(text,['granted','withdrawn']);
      if(Boolean(user.consents[kind])===(text==='granted'))return bad('Tercih zaten kayıtlı.');
    }
    if(kind==='directory_link'||kind==='directory_unlink'){
      const directory=JSON.parse(readFileSync(new URL('./partner-directory.json',import.meta.url),'utf8'));
      if(![...directory.businesses,...directory.communities].some((item:{id:string})=>item.id===text))return bad('Rehber kaydı bulunamadı.');
      const last=database.prepare("SELECT kind FROM profile_actions WHERE userId=? AND text=? AND kind IN ('directory_link','directory_unlink') ORDER BY id DESC LIMIT 1").get(user.id,text);
      if((kind==='directory_link')===(last?.kind==='directory_link'))return bad('İlişki zaten bu durumda.');
    }
    if(kind==='done'&&!database.prepare("SELECT id FROM profile_actions WHERE userId=? AND id=? AND kind='note' AND due<>'' AND NOT EXISTS (SELECT 1 FROM profile_actions WHERE userId=? AND kind='done' AND text=?)").get(user.id,text,user.id,text))return bad();
    if((kind==='restrict'&&restrictions.has(user.id))||(kind==='restore'&&!restrictions.has(user.id)))return bad();
    const at=new Date().toISOString();
    database.prepare('INSERT INTO profile_actions(userId,kind,text,due,author,at) VALUES(?,?,?,?,?,?)').run(user.id,kind,text,due,account.username,at);
    applyProfile(user.id,kind,text,at);
    return send(res,201,{ok:true});
  }
  if(path==='/api/demo-sms'){
    signedIn(account.role,['admin']);
    const input=await body(req);
    const user=typeof input.userId==='number'?data.usersById.get(input.userId):undefined;
    if(!user?.contact.phone || !user.consents.sms || restrictions.has(user.id)) throw new RequestError(403,'Telefon veya SMS izni eksik.');
    const campaign=campaignMap.get(field(input.campaignId));
    const message=field(input.message);
    const id=field(input.id);
    if(!campaign || campaign.status!=='Yayında' || !message || message.length>320 || !/^[a-f0-9-]{36}$/.test(id))
      return bad('Kampanya ve mesaj bilgilerini kontrol edin.');
    const previous=database.prepare('SELECT * FROM demo_sms WHERE id=?').get(id);
    if(previous){
      if(previous.userId!==user.id || previous.campaignId!==campaign.id || previous.message!==message)
        throw new RequestError(409,'Bu işlem daha önce kaydedildi.');
      return send(res,200,{id});
    }
    database.prepare('INSERT INTO demo_sms(id,userId,campaignId,campaign,message,author,at) VALUES (?,?,?,?,?,?,?)')
      .run(id,user.id,campaign.id,campaign.title,message,account.username,new Date().toISOString());
    return send(res,201,{id});
  }
  if(path==='/api/rfm-drafts'){
    signedIn(account.role,['admin','cafe','community']);
    const input=await body(req);
    const segmentId=oneOf(input.segmentId,['champions','loyal','potential','new','recovery','dormant','light'] as const);
    const audienceCount=input.audienceCount;
    if(typeof audienceCount!=='number'||!Number.isSafeInteger(audienceCount)||audienceCount<1)return bad('Boş segment için taslak oluşturulamaz.');
    const partnerId=account.role==='admin'?null:account.partnerId||null;
    const segmentName=title(input.segmentName),goal=field(input.goal),approach=field(input.approach),message=field(input.message),successMetric=field(input.successMetric);
    if([goal,approach,message,successMetric].some(value=>!value||value.length>1200))return bad('Taslak alanlarını kontrol edin.');
    const value:RfmDraft={id:newId('RFM'),partnerId,segmentId,segmentName,audienceCount,goal,approach,message,successMetric,createdAt:new Date().toISOString(),status:'Taslak'};
    saveChange(account,'rfm-draft',value,'RFM kampanya taslağı oluşturuldu');
    return send(res,201,value);
  }
  if(path==='/api/event-promotions'){
    signedIn(account.role,['admin','community']);
    const input=await body(req);
    const listing=data.listings.find(item=>item.id===field(input.listingId)&&item.category==='Etkinlik'&&item.status==='published');
    if(!listing)throw new RequestError(400,'Yayındaki bir etkinlik seçin.');
    const owner=data.partners.find(item=>item.id===listing.ownerId);
    const eventType=owner?.type==='community'?'community':'city';
    if(input.eventType!==eventType)throw new RequestError(400,'Etkinlik türü seçilen etkinlikle eşleşmiyor.');
    if(account.role==='community'&&(eventType!=='community'||listing.ownerId!==account.partnerId))throw new RequestError(403,'Yalnızca kendi topluluğunuzun etkinliğini tanıtabilirsiniz.');
    const allowedAudience=eventPromotionAudiences(account.role);
    const start=date(input.start),end=date(input.end);
    if(end<start)throw new RequestError(400,'Bitiş tarihi başlangıç tarihinden önce olamaz.');
    const value:EventPromotion={id:newId('EPR'),listingId:listing.id,eventType,goal:oneOf(input.goal,['Görüntülenme','Etkinlik ilgisi','Katılım bildirimi']),audience:oneOf(input.audience,allowedAudience),channel:oneOf(input.channel,['Ana sayfada öne çıkarma','Keşfet sayfasında öne çıkarma','Push bildirimi','Kişiselleştirilmiş öneriler']),start,end,status:'Taslak',createdAt:syntheticTimestamp()};
    saveChange(account,'event-promotion',value,'Etkinlik tanıtım taslağı oluşturuldu');
    return send(res,201,value);
  }
  if(path==='/api/community-events'){
    signedIn(account.role,['community']);
    const input=await body(req),owner=data.partners.find(item=>item.id===account.partnerId&&item.type==='community');
    if(!owner)throw new RequestError(403,'Topluluk hesabı doğrulanamadı.');
    const existingId=field(input.id),existing=existingId?listingMap.get(existingId):undefined;
    if(existingId&&(!existing||existing.ownerId!==account.partnerId||existing.category!=='Etkinlik'))throw new RequestError(404,'Etkinlik bulunamadı veya yönetme yetkiniz yok.');
    const status=oneOf(input.status,['published','draft'] as const);
    const value:Listing={id:existing?.id||newId('EVT'),code:existing?.code||'E01',title:title(input.title),category:'Etkinlik',eventCategory:field(input.eventCategory)||'Diğer',ownerId:owner.id,owner:owner.name,createdAt:existing?.createdAt||new Date().toISOString().slice(0,10),eventAt:date(input.eventAt),location:field(input.location).slice(0,140),description:field(input.description).slice(0,1200),status,fee:existing?.fee||0};
    saveChange(account,'listing',value,existing?'Topluluk etkinliği güncellendi':'Topluluk etkinliği oluşturuldu');
    return send(res,existing?200:201,value);
  }
  const eventCancel=path.match(/^\/api\/community-events\/([A-Za-z0-9-]+)\/cancel$/);
  if(eventCancel){
    signedIn(account.role,['community']);
    const existing=listingMap.get(eventCancel[1]!);
    if(!existing||existing.ownerId!==account.partnerId||existing.category!=='Etkinlik')throw new RequestError(404,'Etkinlik bulunamadı veya yönetme yetkiniz yok.');
    const value:Listing={...existing,status:'cancelled'};
    saveChange(account,'listing',value,'Topluluk etkinliği iptal edildi');
    return send(res,200,value);
  }
  const promotionStop=path.match(/^\/api\/event-promotions\/([A-Za-z0-9-]+)\/stop$/);
  if(promotionStop){
    signedIn(account.role,['admin','community']);
    const promotion=eventPromotionMap.get(promotionStop[1]!);
    if(!promotion)throw new RequestError(404,'Tanıtım kaydı bulunamadı.');
    if(account.role==='community'&&(!data.listings.some(item=>item.id===promotion.listingId&&item.ownerId===account.partnerId)))throw new RequestError(403,'Bu tanıtımı yönetme yetkiniz yok.');
    const value:EventPromotion={...promotion,status:'Durduruldu'};
    saveChange(account,'event-promotion',value,'Etkinlik tanıtımı durduruldu');
    return send(res,200,value);
  }
  if(path==='/api/campaigns'){
    signedIn(account.role,['admin','cafe']);
    const input=await body(req);
    const requestedPartner=data.partners.find(p=>p.id===input.partnerId&&p.type!=='university');
    if(account.role==='cafe'&&input.partnerId!==account.partnerId)throw new RequestError(403,'Yalnızca hesabınıza bağlı işletmenin kampanyalarını yönetebilirsiniz.');
    const partner=requestedPartner;
    const budget=input.budget;
    if(!partner||typeof budget!=='number'||!Number.isSafeInteger(budget)||budget<0)return bad();
    const value:Campaign={id:newId('CMP'),title:title(input.title),partner,channel:oneOf<Channel>(input.channel,campaignChannels),start:date(input.start),budget,status:'Taslak'};
    if(input.rfmSegment!==undefined){
      signedIn(account.role,['admin','cafe']);
      const segment=input.rfmSegment;
      if(typeof segment!=='number'||!Number.isInteger(segment)||segment<0||segment>=rfmSegmentNames.length)return bad('Geçerli bir RFM segmenti seçin.');
      value.rfmSegment=segment;
    }
    saveChange(account,'campaign',value,'Kampanya taslağı oluşturuldu');
    return send(res,201,value);
  }
  if(path==='/api/tasks'){
    signedIn(account.role,['admin']);
    const input=await body(req);
    const value:Task={id:newId('TSK'),title:title(input.title),role:oneOf(input.role,taskRoles),due:date(input.due),status:'Açık'};
    saveChange(account,'task',value,'Görev oluşturuldu');
    return send(res,201,value);
  }
  if(path==='/api/tickets'||/^\/api\/tickets\/[A-Za-z0-9-]+$/.test(path)){
    signedIn(account.role,['admin']);
    const input=await body(req);
    const create=path==='/api/tickets';
    const ticket=create?undefined:ticketMap.get(path.split('/').at(-1)!);
    if(!create&&!ticket)throw new RequestError(404,'Talep bulunamadı.');
    const value=support.write(account.username,input,ticket,v=>saveChange(account,'ticket',v,'Destek kaydı '+v.id));
    return send(res,create?201:200,value);
  }
  throw new RequestError(404,'İşlem bulunamadı.');
}
const mime:Record<string,string>={'index.html':'text/html; charset=utf-8','main.js':'text/javascript; charset=utf-8','index.css':'text/css; charset=utf-8','gelsene-app-icon.png':'image/png',
  'insanlar.png':'image/png',
  'inter-latin-wght-normal.woff2':'font/woff2',
  'inter-latin-ext-wght-normal.woff2':'font/woff2',
  'barlow-condensed-latin-600-normal.woff2':'font/woff2',
  'barlow-condensed-latin-ext-600-normal.woff2':'font/woff2',
};
createServer(async(req,res)=>{
  try {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
    if(req.headers.host!=='127.0.0.1:'+port)throw new RequestError(400,'Yerel adresi kullanın.');
    const path=new URL(req.url||'/',origin).pathname;
    if(path.startsWith('/api/'))return await api(req,res,path);
    const file=['/','/on-kayit','/iletisim'].includes(path)?'index.html':path.slice(1);
    if(req.method!=='GET'||!Object.hasOwn(mime,file)||!existsSync(join(dist,file)))throw new RequestError(404,'Dosya bulunamadı.');
    res.writeHead(200,{'Content-Type':mime[file],'Cache-Control':'no-store'});
    res.end(readFileSync(join(dist,file)));
  } catch(error) {
    if(error instanceof RequestError)return send(res,error.status,{error:error.message});
    console.error(error);
    send(res,500,{error:'Sunucu işlemi tamamlayamadı.'});
  }
}).listen(port,'127.0.0.1',()=>console.log('GELSENE CRM: '+origin));
