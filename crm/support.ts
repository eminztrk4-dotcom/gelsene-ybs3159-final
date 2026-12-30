import type {Ticket,TicketStatus,SupportFile} from './models.ts';
export const sources=['CRM üzerinden manuel kayıt','Mobil uygulama','Web sitesi','Telefon','E-posta','WhatsApp','Instagram','Yüz yüze','İşletme bildirimi','Sistem bildirimi','Diğer'];
export const kinds=['Teknik sorun','Bilgi talebi','Şikâyet','Öneri','Geri bildirim','Güvenlik bildirimi','Moderasyon talebi'];
export const groups:Record<string,string[]>={
 'Hesap ve üyelik':['Hesaba erişemiyorum','Şifre sıfırlama','Telefon doğrulama','E-posta doğrulama','Öğrenci doğrulama','Profil güncelleme','Hesap kapatma','Askıya alınmış hesap'],
 'Kampanyalar':['Kampanya kullanılamıyor','QR kod çalışmıyor','İndirim uygulanmadı','Kampanya koşulları hatalı','Kampanya süresi','Hatalı kampanya bilgisi','İşletme kampanyayı kabul etmiyor'],
 'Etkinlikler':['Etkinliğe katılım sorunu','Etkinlik iptali','Yanlış etkinlik bilgisi','Kontenjan problemi','Katılım doğrulama','Etkinlik organizatörü bildirimi'],
 'İşletme ve partner':['İşletme şikâyeti','Yanlış işletme bilgileri','Konum hatası','Çalışma saatleri hatası','İşletme başvurusu','İşletme paneli sorunu','Partner hesabı erişimi'],
 'Topluluklar':['Topluluğa katılım','Üyelik problemi','Topluluk yöneticisi bildirimi','Topluluk oluşturma','Yetkilendirme problemi'],
 'Teknik sorunlar':['Uygulama açılmıyor','Uygulama kapanıyor','Yavaş çalışma','Bildirim gelmiyor','Konum problemi','Görsel yüklenmiyor','Beklenmeyen hata'],
 'Güvenlik ve moderasyon':['Sahte hesap','Uygunsuz içerik','Spam','Taciz bildirimi','Hesap güvenliği','Kişisel veri talebi','Şüpheli işlem'],
 'Diğer':['Özellik önerisi','Genel geri bildirim','Memnuniyet bildirimi','Diğer']
};
export const categories=Object.keys(groups);
export const legacy:Record<string,string>={'İçerik bildirimi':categories[6],'Hesap erişimi':categories[0],'Etkinlik bilgisi':categories[2],'Güvenlik bildirimi':categories[6],'Kampanya düzeltme':categories[1]};
export const teams=['Müşteri destek','Teknik ekip','İşletme operasyonları','Kampanya yönetimi','Etkinlik yönetimi','Moderasyon','Güvenlik','Platform yönetimi'];
export function routing(category:string,kind:string){
 return teams[[0,3,4,2,5,1,kind===kinds[5]?6:5,0][categories.indexOf(category)]??0];
}
export const priorities=['Düşük','Normal','Yüksek','Kritik'];
export const impacts=['Tek kullanıcı','Birden fazla kullanıcı','Tek işletme','Birden fazla işletme','Platform geneli'];
export const tags=['Tekrarlayan sorun','Kullanıcı deneyimi','Doğrulama gerekli','Yazılım hatası','Takip gerekli','Ödeme sorunu','Kampanya sorunu','Güvenlik riski'];
export const states:Record<TicketStatus,string>={open:'Açık',in_progress:'Devam ediyor',waiting_user:'Kullanıcı yanıtı bekleniyor',waiting_partner:'İşletme yanıtı bekleniyor',technical:'Teknik incelemede',escalated:'Yükseltildi',resolved:'Çözüldü',reopened:'Yeniden açıldı',closed:'Kapatıldı'};
export const finished=(s:string)=>s==='resolved'||s==='closed';
export type Fields=Record<string,string>;
export type Draft={id:string;fields:Fields;files:SupportFile[]};
export type Config={targets:number[][];work:boolean;start:number;end:number;holidays:string};
export const defaults:Config={targets:[[1440,4320],[480,2880],[120,720],[15,240]],work:false,start:9,end:18,holidays:''};
export function validConfig(c:Config){
 return c&&typeof c.work==='boolean'&&Number.isInteger(c.start)&&Number.isInteger(c.end)&&c.start>=0&&c.start<c.end&&c.end<=24&&
 typeof c.holidays==='string'&&c.holidays.length<=1600&&c.holidays.split(',').every(d=>!d.trim()||/^\d{4}-\d\d-\d\d$/.test(d.trim())&&Number.isFinite(Date.parse(d.trim()))&&new Date(d.trim()).toISOString().startsWith(d.trim()))&&
 Array.isArray(c.targets)&&c.targets.length===4&&c.targets.every(r=>Array.isArray(r)&&r.length===2&&r[0]<=r[1]&&r.every(n=>Number.isInteger(n)&&n>0&&n<=43200));
}
export function deadlines(at:string,priority:string,c:Config){
 const local=10800000;
 return c.targets[priorities.indexOf(priority)]?.map(minutes=>{
  if(!c.work)return new Date(Date.parse(at)+minutes*60000).toISOString();
  const t=new Date(Date.parse(at)+local),off=c.holidays.split(',').map(v=>v.trim());
  let left=minutes*60000;
  while(left>0){
   if(t.getUTCHours()<c.start)t.setUTCHours(c.start,0,0,0);
   if(![0,6].includes(t.getUTCDay())&&!off.includes(t.toISOString().slice(0,10))){
    const stop=new Date(t).setUTCHours(c.end,0,0,0);
    const use=Math.min(left,Math.max(0,stop-t.getTime()));
    t.setTime(+t+use);left-=use;
   }
   if(left)t.setUTCHours(24+c.start,0,0,0);
  }
  return new Date(+t-local).toISOString();
 })||[];
}
export function validate(f:Fields,edit=false){
 const e:Fields={};
 const need=(key:string,max=150)=>{if(!f[key]?.trim()||f[key].length>max)e[key]='1–'+max+' karakter girin.'};
 if(!edit){
  if(!Number.isInteger(+f.userId)||+f.userId<=0)e.userId='Kullanıcı seçin.';
  need('subject',120);need('description',1500);
  if(!sources.includes(f.source))e.source='Kaynak seçin.';
  if(!kinds.includes(f.kind))e.kind='Talep türü seçin.';
  if(!categories.includes(f.category))e.category='Kategori seçin.';
  else if(!groups[f.category].includes(f.sub))e.sub='Alt kategori seçin.';
  if(!impacts.includes(f.impact))e.impact='Etki alanı seçin.';
  if(f.date&&(!/^\d{4}-\d\d-\d\d$/.test(f.date)||!Number.isFinite(Date.parse(f.date))||new Date(f.date).toISOString().slice(0,10)!==f.date))e.date='Geçerli tarih girin.';
 }
 if(!teams.includes(f.team))e.team='Ekip seçin.';
 if(!priorities.includes(f.priority))e.priority='Öncelik seçin.';
 if(f.priority==='Kritik')need('reason',300);
 if(f.status&&finished(f.status))need('solution',1500);
 if(f.rating&&(!finished(f.status)||!['1','2','3','4','5'].includes(f.rating)))e.rating='Yalnızca çözülen taleplere puan ekleyin.';
 return e;
}
export function sameIssue(t:Ticket,f:Fields){
 return t.userId===+f.userId&&!finished(t.status)&&(legacy[t.category]||t.category)===f.category&&
 (!f.campaign||!t.meta?.campaign||f.campaign===t.meta.campaign)&&(!f.listing||!t.listingId||t.listingId===f.listing);
}
export const empty=(userId?:number):Draft=>({id:crypto.randomUUID(),files:[],fields:{source:sources[0],kind:kinds[1],priority:'Normal',impact:impacts[0],team:teams[0],assignee:'',userId:userId?String(userId):''}});
export function chooseStaff(staff:string[],tickets:Ticket[],team:string){
 if(!teams.includes(team))return '';
 const count=(s:string)=>tickets.filter(t=>t.assignee===s&&!finished(t.status)).length;
 return [...staff].sort((a,b)=>count(a)-count(b)||a.localeCompare(b))[0]||'';
}
