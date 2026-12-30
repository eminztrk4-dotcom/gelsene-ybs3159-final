import { campaignChannels, type Channel, type User, type Engagement, type CampaignEvent, type Listing, type FilterState } from './models.ts';
import { calculateRfm,RFM_SEGMENTS } from './rfm-analytics.ts';

export type Fields=Record<string,string>;
export interface Plan {id:string; version:number; status:string; fields:Fields; updated:string; note:string; target:number|null}
export const categories=['Kahve','Yiyecek','İçecek','Tatlı','Etkinlik','Eğitim','Eğlence','Alışveriş','Hizmet','Diğer'];
export const goals=['Yeni müşteri kazanımı','Müşteriyi geri kazanma','Sadakati artırma','Ziyaret sıklığını artırma','Sakin saatleri canlandırma','Yeni ürün tanıtımı','Etkinlik katılımı','Marka bilinirliği','Satışı artırma'];
export const types=['Yüzdesel indirim','Sabit tutarlı indirim','1 alana 1 bedava','Ücretsiz ürün','İkinci ürüne indirim','Sepet indirimi','Puan / ödül','Özel menü veya paket','Etkinlik avantajı','Bilgilendirme ve duyuru'];
export const methods=['QR kod','Kampanya kodu','Kişiye özel tek kullanımlık kod','Uygulama üzerinden','İşletme doğrulaması'];
export const days=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
export const list=(s:string)=>s?s.split('|'):[];
export const trNow=()=>new Date(Date.now()+10800000).toISOString().slice(0,16);
export function costs(f:Fields){
 const unit=[types[1],types[5]].includes(f.type)?+f.amount:f.type===types[9]?0:f.cap?+f.cap:null;
 const raw=unit===null?null:unit*(+f.quota||0);
 const discount=f.limit?Math.min(+f.limit,raw??Infinity):raw;
 const promotion=list(f.channels).reduce((sum,c)=>sum+Number(f['cost_'+c]||0),0);
 return {unit,discount,promotion,total:discount===null?null:discount+Number(f.budget||0)};
}
export function validate(f:Fields,step:number,now=trNow()){
 const errors:Fields={};
 const need=(k:string)=>{if(!f[k]?.trim())errors[k]='Bu alanı doldurun.'};
 const positive=(k:string,max=1e9,min=0,integer=false)=>{
   if(!f[k]||!Number.isFinite(+f[k])||+f[k]<min||+f[k]>max||!(integer?/^\d+$/:/^\d+(\.\d{1,2})?$/).test(f[k]))errors[k]='Geçerli bir değer girin ('+min+'–'+max+').';
 };
 if(step===0){
   ['name','title','description','partner','category','goal'].forEach(need);
   if(!categories.includes(f.category))errors.category='Kategori seçin.';
   if(!goals.includes(f.goal))errors.goal='Amaç seçin.';
   if(f.title?.length>80||f.description?.length>600||f.name?.length>100)errors.title='Karakter sınırı aşıldı.';
   if(f.ab&&(!f.variantTitle?.trim()||f.variantTitle.trim()===f.title?.trim()||f.variantTitle.length>80))errors.variantTitle='Farklı bir B başlığı girin.';
   if(f.scope==='specific')need('branches');
 }
 if(step===1){
   if(!['all','rfm','custom'].includes(f.mode))errors.mode='Hedef kitle seçin.';
   if(f.mode==='rfm'&&!list(f.segments).some(id=>RFM_SEGMENTS.some(s=>s.id===id)&&!list(f.exclude).includes(id)))errors.segments='Hariç tutulmayan bir segment seçin.';
   if(f.mode==='custom'&&f.inactive)positive('inactive',3650,1,true);
 }
 if(step===2){
   const t=types.indexOf(f.type);
   if(t<0)errors.type='Teklif seçin.';
   if([0,4].includes(t))positive('rate',100,0.01);
   if([1,5].includes(t))positive('amount',1e9,0.01);
   if(t===5){positive('minimum',1e9,0.01);if(+f.amount>+f.minimum)errors.amount='İndirim sepetten büyük olamaz.'}
   if(t===2){need('buy');positive('buyQty',999,1,true);positive('giftQty',999,1,true)}
   if([2,3].includes(t))need('gift');
   if([6,7,8].includes(t)||f.only)need('products');
   if(t===6)positive('points',1e6,1,true);
   for(const k of ['cap','minimum','wait'])if(f[k])positive(k);
   positive('quota',1e7,1,true);
   positive('per',+f.quota,1,true);
   if(f.daily)positive('daily',+f.quota,1,true);
   if(!methods.includes(f.method))errors.method='Yöntem seçin.';
   if(f.method===methods[1]&&!/^[A-Z0-9_-]{3,30}$/.test(f.code||''))errors.code='3–30 büyük harf, rakam, - veya _ kullanın.';
 }
 if(step===3){
   const channels=list(f.channels);
   if(!channels.length||channels.some(c=>!campaignChannels.includes(c as Channel)))errors.channels='Kanal seçin.';
   for(const c of channels){
     if(f['cost_'+c])positive('cost_'+c);
     if(['push','email','sms'].includes(c)){
       if(c!=='sms')need(c+'Title');
       if(f[c+'Title']?.length>80||f[c+'Body']?.length>(c==='sms'?160:600))errors[c+'Body']='Karakter sınırı aşıldı.';
       need(c+'Body');
       if(f[c+'Url']&&!/^https:\/\/[^\s]+$/.test(f[c+'Url']))errors[c+'Url']='https:// ile başlayan bağlantı girin.';
     }
   }
   const valid=(v:string)=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v)&&Number.isFinite(Date.parse(v+'Z'))&&new Date(v+'Z').toISOString().slice(0,16)===v;
   if(!['now','later'].includes(f.when))errors.when='Başlangıç seçin.';
   const start=f.when==='now'?now:f.start;
   if(!valid(start)||start<now)errors.start='Gelecekte bir başlangıç seçin.';
   if(!valid(f.end)||f.end<=start)errors.end='Bitiş başlangıçtan sonra olmalı.';
   if(channels.some(c=>['push','email','sms'].includes(c))&&f.notify&&(!valid(f.notify)||f.notify<now||f.notify>f.end))errors.notify='Geçerli bir gönderim zamanı seçin.';
   if(!list(f.days).some(d=>days.includes(d)))errors.days='En az bir gün seçin.';
   if(![f.from,f.until].every(v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v))||f.from>=f.until)errors.until='Saat aralığını kontrol edin.';
   if(!errors.start&&!errors.end&&!errors.days&&!errors.until){
     const date=new Date(start.slice(0,10)+'T00:00Z');
     let overlap=false;
     for(let i=0;i<8;i++,date.setUTCDate(date.getUTCDate()+1)){
       const day=date.toISOString().slice(0,11);
       if(list(f.days).includes(days[(date.getUTCDay()+6)%7])&&day+f.from<f.end&&day+f.until>start)overlap=true;
     }
     if(!overlap)errors.days='Seçilen gün ve saatler tarih aralığında yok.';
   }
   positive('budget');
   for(const k of ['dailyBudget','maximum','limit'])if(f[k])positive(k);
   const cost=costs(f);
   if(cost.promotion>+f.budget)errors.budget='Kanal giderleri bütçeyi aşıyor.';
   if(+f.dailyBudget>+f.budget)errors.dailyBudget='Toplam bütçeyi aşıyor.';
   if(f.maximum&&(cost.total===null||cost.total>+f.maximum))errors.maximum='Maliyet sınırını ve indirim üst tutarını kontrol edin.';
 }
 return errors;
}

export interface Source {users:User[]; engagements:Engagement[];campaignEvents:CampaignEvent[];listings:Listing[];filters:FilterState;admin:boolean}
export function audienceIndex(s:Source){
 const rows=calculateRfm(s.users,s.engagements,s.campaignEvents,s.filters);
 const segments=new Map(rows.map(r=>[r.user.id,r.segmentId]));
 const counts=RFM_SEGMENTS.map(seg=>({...seg,count:rows.filter(r=>r.segmentId===seg.id).length}));
 const redeemed=new Set(s.campaignEvents.filter(e=>e.type==='redeem'&&e.at.slice(0,10)<=s.filters.to).map(e=>e.userId));
 const owners=new Map(s.listings.map(l=>[l.id,l.ownerId]));
 const saved=new Set<string>(),follow=new Set<string>(),last=new Map<number,string>();
 for(const e of [...s.engagements,...s.campaignEvents]){
   if(e.at.slice(0,10)>s.filters.to||('status' in e&&e.status!=='valid'))continue;
   if((last.get(e.userId)||'')<e.at)last.set(e.userId,e.at);
   if('listingId' in e&&['save','follow'].includes(e.type))(e.type==='save'?saved:follow).add(owners.get(e.listingId)+'/'+e.userId);
 }
 return {counts,measure(f:Fields){
   const matched=s.users.filter(u=>{
     if(f.mode==='rfm')return list(f.segments).includes(segments.get(u.id)||'');
     if(f.mode!=='custom')return true;
     const at=last.get(u.id)?.slice(0,10);
     return (!f.city||u.location?.province===f.city)&&(!f.district||u.location?.district===f.district)
       &&(!f.verified||f.verified===u.verified)&&(!f.used||redeemed.has(u.id))
       &&(!f.favorite||saved.has(f.partner+'/'+u.id))&&(!f.follow||follow.has(f.follow+'/'+u.id))
       &&(!f.active||!!at&&at>=f.active)&&(!f.inactive||!!at&&Date.parse(s.filters.to)-Date.parse(at)>=+f.inactive*86400000);
   });
   const filtered=matched.filter(u=>(!f.permissionOnly||Object.values(u.consents).some(Boolean))&&!(f.noUse&&redeemed.has(u.id))&&!list(f.exclude).includes(segments.get(u.id)||''));
   const channels=list(f.channels);
   const reach=(c:string)=>['sms','push','email'].includes(c)?s.admin?filtered.filter(u=>u.consents[c as 'push'|'sms'|'email']).length:null:filtered.length;
   const direct=channels.every(c=>['sms','push','email'].includes(c));
   const target=!channels.length||direct&&!s.admin?null:direct?filtered.filter(u=>channels.some(c=>u.consents[c as 'push'|'sms'|'email'])).length:filtered.length;
   return {total:s.users.length,matched:matched.length,excluded:matched.length-(target??filtered.length),target,reach};
 }};
}

export const transitions:Record<string,Record<string,string>>={
 'Taslak':{submit:'Onay bekliyor',archive:'Arşivlendi',cancel:'İptal edildi'},
 'Revizyon bekliyor':{submit:'Onay bekliyor',archive:'Arşivlendi',cancel:'İptal edildi'},
 'Onay bekliyor':{approve:'Planlandı',reject:'Reddedildi',revise:'Revizyon bekliyor',cancel:'İptal edildi'},
 'Planlandı':{pause:'Duraklatıldı',cancel:'İptal edildi',revise:'Revizyon bekliyor'},
 'Yayında':{pause:'Duraklatıldı',cancel:'İptal edildi'},
 'Duraklatıldı':{resume:'Planlandı',archive:'Arşivlendi',revise:'Revizyon bekliyor'},
 'Reddedildi':{archive:'Arşivlendi'},'İptal edildi':{archive:'Arşivlendi'},'Tamamlandı':{archive:'Arşivlendi'},'Kota doldu':{archive:'Arşivlendi'}
};
export const adminOnly=['approve','reject','revise','pause','resume'];
export function editable(status:string){return ['Taslak','Revizyon bekliyor'].includes(status)}
