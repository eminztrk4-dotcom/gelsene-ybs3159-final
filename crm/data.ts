import type { Campaign, CampaignCost, CampaignEvent, Channel, Engagement, EngagementStatus, EngagementType, Interaction, Listing, Partner, PartnerType, Task, Ticket, TicketStatus, User } from './models.ts';
import { MEANINGFUL_TYPES, QUALIFIED_TYPES } from './models.ts';

export const SEED=20261015;
let seed=SEED;
export function random():number{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
export function integer(min:number,max:number):number{return Math.floor(random()*(max-min+1))+min;}
export function pick<T>(items:readonly T[]):T{return items[Math.floor(random()*items.length)]!;}
export function weightedPick<T>(items:readonly (readonly [T,number])[]):T{const total=items.reduce((sum,[,weight])=>sum+weight,0);let cursor=random()*total;for(const [value,weight] of items){cursor-=weight;if(cursor<0)return value;}return items.at(-1)![0];}
export const CHANNELS:Channel[]=['instagram','organic','campus','push'];
export const EVENT_TYPES:EngagementType[]=['save','interest','follow','join_request','campaign_open','contact_request','event_view','event_click','attendance_confirmed','cancelled','spam'];
export const CATALOG:[string,string,string][]=[['E01','Kampüs tanışma buluşması','Etkinlik'],['E02','Alternatif müzik akşamı','Etkinlik'],['E03','Fotoğraf yürüyüşü','Etkinlik'],['E04','Seramik atölyesi','Etkinlik'],['E05','Yazılım topluluğu söyleşisi','Etkinlik'],['E06','Masa oyunu buluşması','Etkinlik'],['C01','Öğrenci kahve indirimi','Kampanya'],['C02','İki kişilik tatlı fırsatı','Kampanya'],['C03','Hafta içi menü avantajı','Kampanya'],['C04','Sinema öğrenci fırsatı','Kampanya'],['C05','Yerel kitapçı indirimi','Kampanya'],['C06','Atölye erken kayıt indirimi','Kampanya'],['T01','Fotoğrafçılık topluluğu tanıtımı','Topluluk'],['T02','Müzik topluluğu tanıtımı','Topluluk'],['T03','Yazılım topluluğu tanıtımı','Topluluk'],['S01','Birlikte kahve ilanı','Sosyalleşme'],['S02','Konser arkadaşı ilanı','Sosyalleşme'],['R01','Otogar–merkez ortak yolculuk ilanı','Rota paylaşımı']];
export function isoDate(daysAgo=0):string{const d=new Date(Date.UTC(2026,9,31));d.setUTCDate(d.getUTCDate()-daysAgo);return d.toISOString().slice(0,10);}
export function isoDateTime(daysAgo=0,hour=12):string{return `${isoDate(daysAgo)}T${String(hour).padStart(2,'0')}:${String(integer(0,59)).padStart(2,'0')}:00.000Z`;}
export const partners:Partner[]=[];
partners.push({id:'UNI01',type:'university',name:'Üniversite'});
for(let i=1;i<=24;i++)partners.push({id:`BUS${String(i).padStart(2,'0')}`,type:'business',name:`İşletme ${String(i).padStart(4,'0')}`});
for(let i=1;i<=33;i++)partners.push({id:`COM${String(i).padStart(2,'0')}`,type:'community',name:`Topluluk ${String(i).padStart(4,'0')}`});

const eventCategoryByCode:Record<string,string>={E01:'Kültür ve sanat',E02:'Müzik',E03:'Kültür ve sanat',E04:'Eğitim',E05:'Eğitim',E06:'Eğlence'};
export const listings:Listing[]=Array.from({length:560},(_,i)=>{const [code,title,category]=pick(CATALOG);const allowed=partners.filter(p=>category==='Kampanya'?p.type==='business':category==='Topluluk'?p.type==='community':p.type!=='university');const owner=pick(allowed);return{id:`L${String(i+1).padStart(4,'0')}`,code,title,category,eventCategory:category==='Etkinlik'?(eventCategoryByCode[code]||'Eğlence'):null,ownerId:owner.id,owner:owner.name,createdAt:isoDate(integer(0,303)),status:random()<.91?'published':'draft',fee:code==='E02'?180:code==='E04'?250:code==='E06'?50:0};});
export const listingsById=new Map(listings.map(l=>[l.id,l]));
type StudentRecord = User & Required<Pick<User, 'contact'>>;
export const users:StudentRecord[]=Array.from({length:5200},(_,index)=>({id:index+1,label:`Kullanıcı ${String(index+1).padStart(4,'0')}`,contact: {
  email: 'kullanici' + (index+1) + '@example.test',
  phone: '+90 000 000 ' + String(index+1).padStart(4,'0'),
},registeredAt:isoDate(integer(0,303)),channel:weightedPick<Channel>([['organic',42],['instagram',27],['campus',21],['push',10]]),verified:random()<.91?'Doğrulanmış':'Beklemede',consents:{push:random()<.62,email:random()<.28},engagementIds:[],lastMeaningful:null,meaningfulDays:new Set<string>(),qualified:0}));
// Seed one rejection in five unverified applications without advancing the shared RNG.
users.filter(u=>u.verified==='Beklemede').forEach((user,i)=>{
  if(i%5===4)user.verified='Reddedildi';
});
// Keep demo locations stable without changing the seeded engagement data.
const demoLocations = [
  { province: 'Balıkesir', district: 'Bandırma' },
  { province: 'Balıkesir', district: 'Erdek' },
  { province: 'Balıkesir', district: 'Edremit' },
  { province: 'Bursa', district: 'Nilüfer' },
  { province: 'Bursa', district: 'Mustafakemalpaşa' },
];
for(const user of users){
  if (user.id % 13 !== 0) user.location = demoLocations[(user.id - 1) % demoLocations.length]!;
  user.consentHistory = (['push','email'] as const).flatMap(channel=>{
    const granted=user.consents[channel];
    const changes: NonNullable<User['consentHistory']> = [{channel,at:user.registeredAt,status:granted?'granted':'denied'}];
    if(!granted&&user.id%7===0&&user.registeredAt<'2026-10-15'){
      changes[0]!.status='granted';
      changes.push({channel,at:'2026-10-15',status:'withdrawn'});
    }
    return changes;
  });
}
export const usersById=new Map(users.map(u=>[u.id,u]));
export const engagements:Engagement[]=[];
function addEngagement(u:User,day:number,type:EngagementType,status:EngagementStatus,channel:Channel):void{const listing=pick(listings.filter(l=>l.status==='published' && (type==='follow'?l.category==='Topluluk':['event_click','join_request','attendance_confirmed'].includes(type)?l.category==='Etkinlik':type==='campaign_open'?l.category==='Kampanya':type==='contact_request'?['Sosyalleşme','Rota paylaşımı'].includes(l.category):true)));const at=isoDateTime(Math.min(day, (Date.parse('2026-10-31')-Date.parse(listing.createdAt))/86400000, Math.max(0,(Date.parse('2026-10-31T00:00:00Z')-Date.parse(`${u.registeredAt}T00:00:00Z`))/86400000)),integer(8,23));const e:Engagement={id:`ENG${String(engagements.length+1).padStart(6,'0')}`,userId:u.id,listingId:listing.id,type,status,channel,at};engagements.push(e);u.engagementIds.push(e.id);if(MEANINGFUL_TYPES.has(type)&&status==='valid'){u.meaningfulDays.add(e.at.slice(0,10));if(!u.lastMeaningful||e.at>u.lastMeaningful)u.lastMeaningful=e.at;}if(QUALIFIED_TYPES.has(type)&&status==='valid')u.qualified++;}
const highEngagementUsers=users.filter(()=>random()<.20);
const occasionalUsers=users.filter(user=>!highEngagementUsers.includes(user)&&random()<.30);
const lowEngagementUsers=users.filter(user=>!highEngagementUsers.includes(user)&&!occasionalUsers.includes(user));
function pickEngagedUser():User{return weightedPick<User>([[pick(highEngagementUsers),60],[pick(occasionalUsers),30],[pick(lowEngagementUsers),10]]);}
const engagementMix:readonly (readonly [EngagementType,number])[]=[['event_view',34],['event_click',12],['campaign_open',13],['interest',14],['save',10],['follow',8],['join_request',7],['attendance_confirmed',3],['contact_request',5],['cancelled',4],['spam',2]];
for(let i=0;i<23100;i++){const u=pickEngagedUser(),type=weightedPick(engagementMix);const status:EngagementStatus=type==='cancelled'?'cancelled':type==='spam'?'spam':random()<.97?'valid':'rejected';addEngagement(u,integer(0,303),type,status,pick(CHANNELS));}
export const campaigns:Campaign[]=Array.from({length:18},(_,i)=>({id:`CMP${String(i+1).padStart(3,'0')}`,title:i<6?CATALOG[i+6]![1]:`${pick(['Kampüs keşif haftası','Öğrenci buluşması','Yerel keşif fırsatı','Topluluk etkinlik serisi'])} ${i+1}`,partner:partners[1+(i%24)]!,channel:CHANNELS[i%4]!,start:isoDate(integer(20,250)),budget:integer(1000,18000)*100,status:'Yayında'}));
const campaignById = new Map(campaigns.map(c=>[c.id,c]));
export const campaignEvents:CampaignEvent[]=Array.from({length:4200},(_,i)=>{
  const campaign=campaigns[i%campaigns.length]!;
  const user=weightedPick<User>([[pick(highEngagementUsers),50],[pick(occasionalUsers),35],[pick(lowEngagementUsers),15]]);
  const firstDay=[user.registeredAt,campaign.start].sort().at(-1)!;
  const age=(Date.parse('2026-10-31')-Date.parse(firstDay))/86400000;
  return {id:'CE'+String(i+1).padStart(5,'0'),campaignId:campaign.id,userId:user.id,type:weightedPick<CampaignEvent['type']>([['open',62],['click',21],['save',12],['redeem',5]]),channel:campaign.channel,at:isoDateTime(integer(0,age),integer(8,22))};
});
export const tickets:Ticket[]=Array.from({length:50},(_,i)=>{const age=integer(0,29),status=weightedPick<TicketStatus>([['open',24],['in_progress',18],['resolved',44],['reopened',8],['escalated',6]]),created=isoDateTime(age,integer(8,20)),resolved=status==='resolved'?new Date(Date.parse(created)+6*60*60*1000).toISOString():null;return{id:`TCK-${String(i+1).padStart(6,'0')}`,userId:integer(1,5200),listingId:pick(listings).id,category:weightedPick<string>([['Hesap erişimi',27],['Etkinlik bilgisi',25],['İçerik bildirimi',22],['Kampanya düzeltme',18],['Güvenlik bildirimi',8]]),priority:weightedPick<string>([['Düşük',12],['Normal',78],['Yüksek',10]]),status,createdAt:created,resolvedAt:resolved,assignee:weightedPick<string>([['SupportModerator 01',48],['SupportModerator 02',44],['PlatformAdmin',8]]),history:[{at:created,state:'open'},{at:resolved||isoDateTime(Math.max(0,age-integer(1,4)),22),state:status}]};});
const examples:Record<string,string> = {
  'Hesap erişimi':'Şifremi yenilemek istedim ama doğrulama e-postası gelmedi. Hesabıma tekrar nasıl girebilirim?',
  'Etkinlik bilgisi':'Katılım talebi gönderdim. Etkinlik kartında saat değişmiş görünüyor. Güncel buluşma saatini teyit eder misiniz?',
  'İçerik bildirimi':'Aynı ilan akışta iki kez görünüyor. Hangi ilanın güncel olduğunu kontrol eder misiniz?',
  'Kampanya düzeltme':'İşletmede öğrenci indirimi uygulanmadı. Kampanya koşullarını kontrol eder misiniz?',
  'Güvenlik bildirimi':'Tanımadığım bir cihazdan giriş bildirimi aldım. Açık oturumlarımı nasıl kapatabilirim?'
};
const ticketDetailExamples:Record<string,{subjects:string[];descriptions:string[];sub:string;kind:string;source:string;impact:string}>= {
  'Hesap erişimi':{
    subjects:['Doğrulama e-postası ulaşmıyor','Telefon numaramı güncelleyemiyorum','Şifre yenileme bağlantısı çalışmıyor','Öğrenci hesabıma giriş yapamıyorum'],
    descriptions:['Doğrulama e-postası gelen kutuma ulaşmıyor.','Hesabımdaki telefon numaramı güncellemek istiyorum.','Şifre yenileme bağlantısı süresi dolmuş uyarısı veriyor.','Öğrenci hesabıma giriş yapamıyorum.'],
    sub:'E-posta doğrulama',kind:'Teknik sorun',source:'Mobil uygulama',impact:'Tek kullanıcı'},
  'Etkinlik bilgisi':{
    subjects:['Etkinlik saati güncel görünmüyor','Katılım durumum listede görünmüyor','Etkinlik konumu için teyit rica ediyorum','Kontenjan bilgisi hakkında soru'],
    descriptions:['Etkinlik kartındaki saat ile bildirimdeki saat farklı.','Katılım bildirimim etkinlik detayında görünmüyor.','Etkinlik konumu yanlış noktayı gösteriyor.','Etkinlik kontenjanı hakkında bilgi rica ediyorum.'],
    sub:'Yanlış etkinlik bilgisi',kind:'Bilgi talebi',source:'Mobil uygulama',impact:'Birden fazla kullanıcı'},
  'İçerik bildirimi':{
    subjects:['Tekrarlanan etkinlik ilanı','İçerik bilgisi güncel değil','Uygunsuz açıklama için inceleme','Yanlış kategoriyle gösterilen ilan'],
    descriptions:['Aynı etkinlik akışta iki kez görünüyor.','Tarihi geçmiş ilan hâlâ yayında görünüyor.','Etkinlik açıklamasının incelenmesini rica ediyorum.','İlan yanlış kategori altında gösteriliyor.'],
    sub:'Uygunsuz içerik',kind:'Moderasyon talebi',source:'Web sitesi',impact:'Birden fazla kullanıcı'},
  'Kampanya düzeltme':{
    subjects:['İndirim oranı yanlış görünüyor','Kampanya QR kodu okunmuyor','Kampanya koşulları açıklamada eksik','Kampanya süresi kartta farklı'],
    descriptions:['Kartta yazan indirim oranı işletmedeki oranla uyuşmuyor.','Kampanya QR kodu kasada okunmadı.','Kampanyanın geçerli olduğu günler açıklamada yok.','Kampanya bitiş tarihi farklı görünüyor.'],
    sub:'Kampanya koşulları hatalı',kind:'Şikâyet',source:'Mobil uygulama',impact:'Tek işletme'},
  'Güvenlik bildirimi':{
    subjects:['Tanımadığım oturum bildirimi aldım','Şüpheli hesap etkinliği','Güvenlik e-postasını doğrulama','Hesap oturumlarını kapatma talebi'],
    descriptions:['Tanımadığım bir cihazdan giriş bildirimi aldım.','Profilimde bana ait olmayan bir değişiklik var.','Güvenlik bildiriminin kaynağını doğrulamak istiyorum.','Kayıp cihazımdaki oturumları kapatmak istiyorum.'],
    sub:'Hesap güvenliği',kind:'Güvenlik bildirimi',source:'E-posta',impact:'Tek kullanıcı'},
};
for (const [index,ticket] of tickets.entries()) {
  ticket.description = examples[ticket.category];
  const visibleIndex=tickets.length-1-index;
  if(visibleIndex>=20)continue;
  const detail=ticketDetailExamples[ticket.category];
  if(!detail)continue;
  const variant=Math.floor(visibleIndex/5)%detail.subjects.length;
  ticket.subject=detail.subjects[variant]!;
  ticket.description=detail.descriptions[variant]!;
  ticket.meta={source:detail.source,kind:detail.kind,impact:detail.impact,sub:detail.sub};
  const currentAt=ticket.history.at(-1)?.at||ticket.createdAt;
  const currentAction=ticket.status==='resolved'?'Talep çözüldü':ticket.status==='in_progress'?'İnceleme başlatıldı':ticket.status==='escalated'?'İlgili ekibe yönlendirildi':ticket.status==='reopened'?'Talep yeniden açıldı':'Kayıt durumu kontrol edildi';
  ticket.history=[
    {at:ticket.createdAt,state:'open',author:'Sistem',action:'Talep alındı'},
    {at:currentAt,state:ticket.status,author:ticket.assignee,action:currentAction,...(ticket.status==='resolved'?{solution:'Talep incelendi ve gerekli bilgilendirme yapıldı.'}:{})},
  ];
  if(ticket.status!=='open')ticket.replies=[{at:currentAt,author:ticket.assignee,text:'Talebinizi inceledik. '+ticket.description}];
  if(ticket.status==='resolved')ticket.rating=4+(index%2);
}
for (const user of users) {
  user.consents.sms = user.id % 3 !== 0;
  user.consentHistory?.push({channel:'sms',at:user.registeredAt,status:user.consents.sms?'granted':'denied'});
}
export const interactions:Interaction[]=Array.from({length:900},(_,i)=>({id:`INT${String(i+1).padStart(4,'0')}`,partner:pick(partners),type:pick(['Partner görüşmesi','İçerik planlama','Kampanya takibi','Etkinlik koordinasyonu']),channel:pick(CHANNELS),at:isoDateTime(integer(0,303),integer(9,18))}));
export const costs:CampaignCost[]=campaigns.map(c=>({campaignId:c.id,amount:c.budget,at:c.start,type:pick(['İçerik üretimi','Kampüs tanıtımı','Öne çıkarma'])}));
export const tasks:Task[]=[{id:'TSK-001',title:'Kampanya görseli onay kuyruğunu incele',role:'CommunityPartnershipManager',due:isoDate(0),status:'Açık'},{id:'TSK-002',title:'Yüksek öncelikli destek bildirimlerini gözden geçir',role:'SupportModerator',due:isoDate(-1),status:'Devam ediyor'},{id:'TSK-003',title:'Ekim pilot analitik özetini hazırla',role:'PlatformAdmin',due:isoDate(-2),status:'Açık'},{id:'TSK-004',title:'Partner doğrulama kayıtlarını tamamla',role:'CommunityPartnershipManager',due:isoDate(-3),status:'Tamamlandı'}];

export function getQualityChecks():{id:string;name:string;passed:boolean;detail:string}[]{
 const unique=(arr:Iterable<string|number>)=>{const xs=[...arr];return new Set(xs).size===xs.length;};
 const fk=engagements.every(e=>usersById.has(e.userId)&&listingsById.has(e.listingId));
 const active=new Set(engagements.filter(e=>e.status==='valid'&&MEANINGFUL_TYPES.has(e.type)&&e.at>='2026-10-02'&&e.at<'2026-11-01').map(e=>e.userId)).size;
 const checks=[
  {id:'pk',name:'Birincil anahtarlar benzersiz',passed:unique(engagements.map(e=>e.id))&&unique(tickets.map(t=>t.id))&&unique(users.map(u=>u.id)),detail:'Users, Engagements ve Tickets kimlikleri tekrar etmiyor.'},
  {id:'fk',name:'İlişkisel bağlantılar geçerli',passed:fk&&tickets.every(t=>usersById.has(t.userId)&&(!t.listingId||listingsById.has(t.listingId))),detail:'Her etkileşim ve ticket geçerli kullanıcı ve içeriğe bağlı.'},
  {id:'dates',name:'Olay tarihleri veri dönemi içinde',passed:engagements.every(e=>e.at>='2026-01-01'&&e.at<'2026-11-01'),detail:'01.01.2026–31.10.2026 aralığı kullanılıyor.'},
  {id:'signup',name:'Kayıttan önce etkileşim yok',passed:engagements.every(e=>e.at.slice(0,10)>=usersById.get(e.userId)!.registeredAt),detail:'Etkileşimler kayıt tarihinden önce başlamıyor.'},
  {id:'partner',name:'Partner dağılımı 1 + 24 + 33',passed:partners.filter(p=>p.type==='university').length===1&&partners.filter(p=>p.type==='business').length===24&&partners.filter(p=>p.type==='community').length===33,detail:'Toplam 58 senaryo paydaşı.'},
  {id:'active',name:'Gerçekçi aktif kullanıcı oranı',passed:active>=Math.round(users.length*.18)&&active<=Math.round(users.length*.45),detail:`30 günlük anlamlı etkileşim: ${active.toLocaleString('tr-TR')} kullanıcı (${Math.round(active/users.length*100)}%).`},
  {id:'tickets',name:'Ticket çözüm tarihleri tutarlı',passed:tickets.every(t=>!t.resolvedAt||t.resolvedAt>=t.createdAt),detail:'Çözüm zamanı açılıştan önce görünmüyor.'},
  {id:'required',name:'Zorunlu alanlar',passed:users.every(u=>u.label&&u.channel&&u.registeredAt)&&listings.every(l=>l.title&&l.ownerId)&&tickets.every(t=>t.category&&t.assignee),detail:'Öğrenci, ilan ve destek kayıtlarının temel alanları.'},
  {id:'campaign-pk',name:'Kampanya olay kimlikleri',passed:unique(campaignEvents.map(e=>e.id)),detail:'Kampanya olay kimlikleri benzersiz.'},
  {id:'campaign-window',name:'Kampanya ilişkisi ve zaman aralığı',passed:campaignEvents.every(e=>{const campaign=campaignById.get(e.campaignId),user=usersById.get(e.userId);return campaign!==undefined&&user!==undefined&&e.channel===campaign.channel&&e.at.slice(0,10)>=campaign.start&&e.at.slice(0,10)>=user.registeredAt&&e.at.slice(0,10)<='2026-10-31';}),detail:'Olay, kampanya başladıktan ve öğrenci kaydolduktan sonra gerçekleşir.'},
  {id:'attendance',name:'Katılım olayının içeriği',passed:engagements.filter(e=>e.type==='join_request'||e.type==='attendance_confirmed').every(e=>listingsById.get(e.listingId)?.category==='Etkinlik'),detail:'Başvuru ve doğrulanmış katılım mevcut etkinliğe bağlı.'},
  {id:'expenses',name:'Gider kayıtları',passed:costs.every(c=>Number.isInteger(c.amount)&&c.amount>=0&&campaignById.has(c.campaignId)),detail:'Gider tutarları kuruş cinsinden ve geçerli kampanyaya bağlı.'},
  {id:'history',name:'Destek durum geçmişi',passed:tickets.every(t=>t.history.at(-1)?.state===t.status&&t.history.every((h,i)=>i===0||t.history[i-1]!.at<=h.at)),detail:'Geçmiş kronolojik, son kayıt güncel durumla eşleşiyor.'},

  {
    id: 'student-contact', name: 'Öğrenci iletişim bilgileri',
    passed: users.every(({contact}) => Boolean(contact?.email?.trim() && contact?.phone?.trim())),
    detail: 'Her öğrenci kaydında hem telefon hem e-posta bulunmalı.'
  },
  {id:'consent',name:'Kanal izinleri',passed:users.every(u=>typeof u.consents.push==='boolean'&&typeof u.consents.email==='boolean'),detail:'Her sentetik profilde kanal tercihleri tanımlı.'},
 ];return checks;
}
