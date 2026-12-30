import { campaignChannels, channelNames } from './models';
import {useState, type FormEvent, type ReactNode} from 'react';
import {Store,Ticket,ScanLine,Users,Star,Headset,Settings,ChartColumn} from 'lucide-react';
import type {Campaign,CampaignEvent,FilterState} from './models';
import './cafe.css';

export const sections = {'İşletmem':Store,'Kampanyalarım':Ticket,'Kod Doğrulama':ScanLine,'Personeller':Users,'Müşteri Analizi':ChartColumn,'Değerlendirmeler':Star,'Destek':Headset,'Ayarlar':Settings};
type Offer=Campaign & {end?:string;limit?:number;personal?:number};
type RecordMap=Record<string,string>;
type Shop={
 profile:RecordMap;photos:string[];offers:Record<string,Offer>;uses:CampaignEvent[];
 team:RecordMap[];log:string[];responses:RecordMap;reports:RecordMap;tickets:RecordMap[];prefs:RecordMap;
};
export const day='2026-10-31';
const key=(id:string)=>'gelsene-cafe-v1:'+id;
function read(id:string):Shop {
 const empty:Shop={profile:{},photos:[],offers:{},uses:[],team:[],log:[],responses:{},reports:{},tickets:[],prefs:{}};
 try{return JSON.parse(localStorage.getItem(key(id))||'null')||empty}catch{return empty}
}
export function cafeData(id:string,campaigns:Campaign[],events:CampaignEvent[]){
 const shop=read(id);
 const offers=new Map(campaigns.map(c=>[c.id,c]));
 for(const offer of Object.values(shop.offers))if(offer.partner.id===id)offers.set(offer.id,offer);
 return {shop,campaigns:[...offers.values()] as Offer[],events:[...events,...shop.uses.filter(e=>offers.has(e.campaignId))]};
}
const reviews=[[5,'Kahve çok güzeldi, öğrenci indirimi sorunsuz çalıştı.'],[4,'Çalışmak için sakin bir yer. Priz sayısı artabilir.'],[3,'Öğle arasında siparişim biraz gecikti.']] as const;
function counts(items:string[]){
 const result=new Map<string,number>();
 for(const item of items)result.set(item,(result.get(item)||0)+1);
 return [...result].sort((a,b)=>b[1]-a[1]);
}
function Bars({items}:{items:string[]}){
 const rows=counts(items);
 return rows.length?<>{rows.map(([label,n])=><div className="cf-bar" key={label}><span>{label}</span><meter max={rows[0]![1]} value={n}/><b>{n}</b></div>)}</>:<p>Bu dönemde kullanım yok.</p>;
}
function Box({title,children}:{title:string;children:ReactNode}){return <section className="panel cf-box"><h2>{title}</h2>{children}</section>}
function field(label:string,name:string,value='',type='text',min=1){
 return <label>{label}<input name={name} type={type} defaultValue={value} required max={type==='number'?5000:undefined} min={type==='number'?min:undefined} maxLength={150} pattern={type==='text'?'.*\\S.*':type==='tel'?'[+]?[0-9 ]{10,18}':undefined}/></label>
}
const submit=(fn:(data:RecordMap)=>void)=>(e:FormEvent<HTMLFormElement>)=>{
 e.preventDefault();const data:RecordMap={};
 new FormData(e.currentTarget).forEach((v,k)=>data[k]=String(v).trim());fn(data);
};
type Props=ReturnType<typeof cafeData>&{id:string;name:string;tab:string;filter:FilterState;go:(tab:string)=>void;refresh:()=>void;detail:(id:string)=>void;notify:(s:string)=>void};
export function Cafe({shop,id,name,tab,campaigns,events,filter,go,refresh,detail,notify}:Props){
 const [actor,asStaff]=useState<RecordMap>();
 const [preview,view]=useState('Kod Doğrulama');
 // TODO: Gerçek işlemlerde rol ve işletme yetkisini sunucuda doğrula.
 const staffMode=tab==='Personeller'&&actor;
 const section=staffMode?preview:tab;
 const [edit,setEdit]=useState<string>();
 const [selected,select]=useState('');
 const [period,setPeriod]=useState('Gün');
 const [photos,setPhotos]=useState(shop.photos);
 const [busy,setBusy]=useState(false);
 const [error,fail]=useState('');
 const [revision,bump]=useState(0);
 const profile=shop.profile;
 const save=(patch:Partial<Shop>,message:string)=>{
  try{
   const latest=read(id);
   if(JSON.stringify(latest)!==JSON.stringify(shop)){refresh();fail('Kayıtlar değişti. Bilgileri kontrol edip yeniden deneyin.');return}
   localStorage.setItem(key(id),JSON.stringify({...shop,...patch,log:[new Date().toLocaleString('tr-TR')+' · '+(staffMode?actor.name+' ('+actor.role+')':'İşletme sahibi')+' · '+message,...shop.log].slice(0,100)}));
  }catch{fail('Tarayıcıda yer kalmadı. Görselleri küçültüp yeniden deneyin.');return}
  fail('');setEdit(undefined);bump(n=>n+1);refresh();notify(message);
 };
 const all=events.filter(e=>e.type==='redeem');
 const uses=all.filter(e=>e.at.slice(0,10)>=filter.from&&e.at.slice(0,10)<=filter.to&&(filter.channel==='all'||e.channel===filter.channel));
 const visits=counts(uses.map(e=>String(e.userId)));
 const returning=visits.filter(([uid,n])=>n>1||all.some(e=>String(e.userId)===uid&&e.at.slice(0,10)<filter.from)).length;
 const hours=uses.map(e=>e.at.slice(11,13)+':00');
 const titles=uses.map(e=>campaigns.find(c=>c.id===e.campaignId)?.title||'Diğer');
 const used=(c:Offer)=>all.filter(e=>e.campaignId===c.id);
 const remaining=(c:Offer)=>Math.max(0,(c.limit??100)-used(c).length);
 const active=(c:Offer)=>c.status==='Yayında'&&c.start<=day&&(!c.end||c.end>=day)&&remaining(c)>0;
 const cards=(pairs:[string,string|number][])=> <div className="cf-stats">{pairs.map(([k,v])=><div key={k}><span>{k}</span><strong>{v}</strong></div>)}</div>;
 const current=campaigns.find(c=>c.id===edit);
 const chosen=campaigns.find(c=>c.id===selected)||campaigns.find(active)||campaigns[0];
 const change=(c:Offer)=>save({offers:{...shop.offers,[c.id]:c}},c.title+' · '+c.status);
 const code=(c:Offer,i:number)=>c.id.toUpperCase()+'-'+String(i).padStart(3,'0');
 const redeemed=new Set(all.map(e=>e.id));
 const perUser=new Map(counts(chosen?used(chosen).map(e=>String(e.userId)):[]));
 const codes=chosen?Array.from({length:Math.max(100,Math.min(10000,(chosen.limit??100)*2))},(_,i)=>code(chosen,i+1)):[];
 const next=codes.find((k,i)=>!redeemed.has(k)&&(!chosen||(perUser.get(String(-Math.ceil((i+1)/2)))||0)<(chosen.personal??1)));
 const verify=(raw:string)=>{
  const value=raw.trim().toUpperCase();
  if(!chosen||!codes.includes(value))return fail('Kod bu kampanyaya ait değil.');
  if(all.some(e=>e.id===value))return fail('Bu kod daha önce kullanıldı.');
  if(!active(chosen))return fail('Kampanya açık değil veya kullanım hakkı kalmadı.');
  const userId=-Math.ceil((codes.indexOf(value)+1)/2);
  if(used(chosen).filter(e=>e.userId===userId).length>=(chosen.personal??1))return fail('Kişi başına kullanım sınırına ulaşıldı.');
  save({uses:[...shop.uses,{id:value,userId,type:'redeem',campaignId:chosen.id,channel:chosen.channel,at:day+'T'+new Date().toTimeString().slice(0,8)}]},'Kod doğrulandı · '+value);
 };
 const actions=<div className="cf-actions">{['Kod Doğrulama','Kampanyalarım','İşletmem','Müşteri Analizi'].map(t=><button className="btn" key={t} onClick={()=>go(t)}>{t}</button>)}</div>;
 let body:ReactNode;
 switch(section){
 case 'İşletmem':
 body=<Box title="İşletme bilgileri"><form onSubmit={submit(data=>save({profile:data,photos},'İşletme bilgileri kaydedildi'))}>
 <div className="cf-fields">{field('İşletme adı','name',profile.name||name)}{field('Kategori','category',profile.category||'Kafe')}{field('Telefon','phone',profile.phone,'tel')}{field('E-posta','email',profile.email,'email')}{field('İl','city',profile.city||'Balıkesir')}{field('İlçe','district',profile.district||'Bandırma')}{field('Mahalle','area',profile.area)}{field('Açık adres','address',profile.address)}{field('Açılış','open',profile.open||'08:00','time')}{field('Kapanış','close',profile.close||'22:00','time')}
 <label>Çalışma günleri<input name="days" defaultValue={profile.days||'Her gün'} required/></label><label>Instagram<input name="instagram" defaultValue={profile.instagram}/></label><label>İnternet sitesi<input type="url" name="url" defaultValue={profile.url}/></label></div>
 <label>Açıklama<textarea name="about" maxLength={500} defaultValue={profile.about}/></label>
 <label>Logo ve fotoğraflar · İlk görsel logodur. En fazla 4 görsel, her biri 400 KB<input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={async e=>{
 const files=Array.from(e.target.files||[]);e.target.value='';
 if(files.length+photos.length>4||files.some(f=>f.size>400000||!['image/jpeg','image/png','image/webp'].includes(f.type)))return fail('Görsel sayısını, boyutunu ve türünü kontrol edin.');
 setBusy(true);try{const images=await Promise.all(files.map(f=>new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(f)})));setPhotos([...photos,...images]);fail('')}catch{fail('Görsel okunamadı.')}finally{setBusy(false)}
 }}/></label><div className="cf-actions">{photos.map((src,i)=><button key={i} type="button" onClick={()=>setPhotos(photos.filter((_,j)=>i!==j))}><img width="90" src={src} alt={i?'İşletme':'Logo'}/>Kaldır</button>)}</div><button disabled={busy} className="btn btn-primary">Bilgileri kaydet</button></form></Box>;break;
 case 'Kampanyalarım':
 body=edit?<Box title={current?'Kampanyayı düzenle':'Yeni kampanya'}><form onSubmit={submit(d=>{
 if(d.end<d.start||+d.personal>+d.limit||+d.limit<(current?used(current).length:0))return fail('Tarihleri ve kullanım sınırlarını kontrol edin.');
 change({id:current?.id||'K'+crypto.randomUUID().slice(0,8),title:d.title,start:d.start,end:d.end,limit:+d.limit,personal:+d.personal,partner:current?.partner||{id,type:'business',name},budget:current?.budget||0,status:current?.status||'Taslak',channel:d.channel as Offer['channel']})
 })}><div className="cf-fields">{field('Kampanya adı','title',current?.title)}<label>Tanıtım kanalı<select name="channel" defaultValue={current?.channel}>{campaignChannels.map(s=><option key={s} value={s}>{channelNames[s]}</option>)}</select></label>{field('Başlangıç','start',current?.start||day,'date')}{field('Bitiş','end',current?.end||'2026-12-31','date')}{field('Toplam kullanım','limit',String(current?.limit??100),'number')}{field('Kişi başına','personal',String(current?.personal??1),'number')}</div><div className="cf-actions"><button className="btn btn-primary">Kaydet</button><button type="button" className="btn" onClick={()=>{setEdit(undefined);fail('')}}>Vazgeç</button></div></form></Box>:
 <Box title="Kampanya yönetimi"><button className="btn btn-primary" onClick={()=>setEdit('new')}>Kampanya oluştur</button>
 {!campaigns.length&&<p>İlk kampanyanızı oluşturun.</p>}{campaigns.map(c=><article key={c.id}><h3>{c.title}</h3><p>{c.status==='Yayında'&&!active(c)?(c.start>day?'Planlandı':remaining(c)===0?'Limit doldu':'Süresi doldu'):c.status} · {c.start} – {c.end||'Süresiz'} · {channelNames[c.channel]}</p><p>{used(c).length} kullanım · {remaining(c)} hak kaldı · Kişi başına {c.personal??1} hak</p><div className="cf-actions"><button className="btn" onClick={()=>detail(c.id)}>Performans</button><button className="btn" onClick={()=>setEdit(c.id)}>Düzenle</button><button className="btn" onClick={()=>change({...c,status:c.status==='Yayında'?'Durduruldu':'Yayında'})}>{c.status==='Yayında'?'Durdur':'Yayınla'}</button></div></article>)}</Box>;break;
 case 'Kod Doğrulama':
 body=<><Box title="Kasada kullanım">{chosen?<form key={revision+chosen.id} onSubmit={submit(d=>verify(d.code))}><label>Kampanya<select value={chosen.id} onChange={e=>{select(e.target.value);fail('')}}>{campaigns.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
 <p>{active(chosen)?remaining(chosen)+' kullanım hakkı kaldı':'Kullanıma kapalı'} · Örnek kod {next||'kalmadı'}</p>
 {field('Kampanya kodu','code')}<div className="cf-actions"><button className="btn btn-primary">Doğrula ve kullan</button><button type="button" className="btn" disabled={!next} onClick={()=>verify(next!)}>QR okut ve kullan (demo)</button></div></form>:<button className="btn" onClick={()=>go('Kampanyalarım')}>Önce kampanya oluştur</button>}</Box>
 <Box title="Doğrulama geçmişi">{!shop.uses.length&&<p>Henüz kod doğrulanmadı.</p>}{shop.uses.slice().reverse().map(e=><article key={e.id}>{e.id} · {e.at.replace('T',' ')} · {campaigns.find(c=>c.id===e.campaignId)?.title}</article>)}</Box></>;break;
 case 'Müşteri Analizi':
 body=<>{cards([['Tekil müşteri',visits.length],['İlk kez kullanan',visits.length-returning],['Tekrar kullanan',returning],['Tekrar oranı',visits.length?'%'+Math.round(100*returning/visits.length):'—']])}
 <Box title="Kampanya kullanımları"><p>Ziyaretler kampanya kullanımlarından hesaplanır. Birden fazla kullanımı olan müşteriler tekrar gelen sayılır.</p><div className="cf-actions">{['Gün','Hafta','Ay'].map(s=><button key={s} className={'btn '+(period===s?'btn-primary':'')} onClick={()=>setPeriod(s)}>{s}</button>)}</div>
 <Bars items={uses.map(e=>{const d=new Date(e.at.slice(0,10));d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return period==='Gün'?e.at.slice(0,10):period==='Ay'?e.at.slice(0,7):d.toISOString().slice(0,10)+' haftası'})}/></Box>
 <div className="cf-fields"><Box title="Yoğun saatler"><Bars items={hours}/></Box><Box title="Tercih edilen kampanyalar"><Bars items={titles}/></Box></div>
 <Box title="Anonim dağılım"><p>Pilot kapsamı tek üniversite. Bölge bilgisi işletmeyle paylaşılmıyor.</p><Bars items={visits.map(()=> 'Bandırma pilotu')}/></Box></>;break;
 case 'Personeller':
 body=<><Box title="Ekip ve yetkiler"><p>İşletme sahibi tüm işlemleri yönetir. Müdür kampanya ve kasadan, kasiyer kod doğrulamadan sorumludur. Roller yalnızca tarayıcıda önizlenir. Sunucuda yetki vermez.</p>
 <form key={revision} onSubmit={submit(d=>{if(shop.team.some(p=>p.name.toLocaleLowerCase('tr')===d.name.toLocaleLowerCase('tr')))return fail('Bu isim zaten kayıtlı.');save({team:[...shop.team,d]},d.name+' eklendi · '+d.role)})}><div className="cf-fields">{field('Ad soyad','name')}<label>Görev<select name="role"><option>Kasiyer</option><option>Müdür</option></select></label></div><button className="btn btn-primary">Personel ekle</button></form>
 {shop.team.map((p,i)=><article className="cf-actions" key={p.name}><b>{p.name} · {p.role}</b><button className="btn" onClick={()=>{asStaff(p);view('Kod Doğrulama');fail('')}}>Yetkileri dene</button><button className="btn" onClick={()=>save({team:shop.team.map((v,j)=>j===i?{...v,role:p.role==='Müdür'?'Kasiyer':'Müdür'}:v)},p.name+' görevi değişti')}>Görevi değiştir</button><button className="btn" onClick={()=>save({team:shop.team.filter((_,j)=>i!==j)},p.name+' ekipten çıkarıldı')}>Kaldır</button></article>)}</Box>
 <Box title="İşlem geçmişi">{shop.log.length?shop.log.map((l,i)=><article key={i}>{l}</article>):'Henüz işlem yok.'}</Box></>;break;
 case 'Değerlendirmeler':
 body=<><Box title="4,0 / 5 · 3 örnek yorum">{[5,4,3,2,1].map(n=><div className="cf-bar" key={n}>{n} yıldız<meter max={reviews.length} value={reviews.filter(r=>r[0]===n).length}/>{reviews.filter(r=>r[0]===n).length}</div>)}</Box>
 {reviews.map(([score,text],i)=><Box key={i} title={'Öğrenci '+(i+1)+' · '+score+'/5'}><p>{text}</p><form onSubmit={submit(d=>save({responses:{...shop.responses,[i]:d.reply}},'Yanıt kaydedildi'))}>{field('Yanıtınız','reply',shop.responses[i])}<div className="cf-actions"><button className="btn btn-primary">{shop.responses[i]?'Yanıtı güncelle':'Yanıtla'}</button><button className="btn" type="button" disabled={!!shop.reports[i]} onClick={()=>save({reports:{...shop.reports,[i]:'1'}},'Yorum incelemeye alındı')}>{shop.reports[i]?'Bildirildi':'Yorumu bildir'}</button></div></form></Box>)}</>;break;
 case 'Destek':
 body=<><Box title="Destek talebi oluştur"><form key={revision} onSubmit={submit(d=>{if(!d.text)return fail('Açıklama girin.');save({tickets:[{...d,date:new Date().toLocaleString('tr-TR')},...shop.tickets]},'Demo talebi açıldı')})}>
 <label>Konu<select name="topic">{['Kampanya','Kod doğrulama','İşletme bilgileri','Diğer'].map(t=><option key={t}>{t}</option>)}</select></label><label>Açıklama<textarea name="text" required maxLength={1000}/></label><button className="btn btn-primary">Talep oluştur</button></form></Box><Box title="Talep geçmişi">{shop.tickets.map((t,i)=><article key={i}><b>{t.topic} · {t.date} · Açık</b><p>{t.text}</p><p>Otomatik demo yanıtı · Talebiniz kaydedildi.</p></article>)}{!shop.tickets.length&&'Talep bulunmuyor.'}</Box></>;break;
 case 'Ayarlar':
 body=<Box title="Hesap ve bildirimler"><form onSubmit={submit(prefs=>save({prefs},'Tercihler kaydedildi'))}>{field('Hesap sorumlusu','owner',shop.prefs.owner||'İşletme sahibi')}{['Kampanya limitleri','Yeni değerlendirme','Destek yanıtları'].map(t=><label className="cf-check" key={t}><input type="checkbox" name={t} defaultChecked={!!shop.prefs[t]}/>{t}</label>)}<button className="btn btn-primary">Tercihleri kaydet</button></form></Box>;break;
 default:
 body=<>{actions}{cards([['Bugünkü kullanım',all.filter(e=>e.at.startsWith(day)).length],['Tekil müşteri',visits.length],['Tekrar oranı',visits.length?'%'+Math.round(100*returning/visits.length):'—'],['Yoğun saat',counts(hours)[0]?.[0]||'—']])}<p>En çok kullanılan kampanya · {counts(titles)[0]?.[0]||'Kayıt yok'}　 Yoğun gün · {counts(uses.map(e=>new Date(e.at.slice(0,10)+'T12:00').toLocaleDateString('tr-TR',{weekday:'long'})))[0]?.[0]||'—'}</p></>;
 }
 return <div className="cf"><header className="page-heading"><div>{shop.photos[0]&&<img src={shop.photos[0]} alt="" width="48"/>}<h1>{tab||profile.name||name}</h1><p>{tab?(profile.name||name)+' · ':''}Demo günü 31 Ekim 2026 · Panel değişiklikleri bu tarayıcıda saklanır.</p></div></header>{staffMode&&<Box title={actor.name+' · '+actor.role+' önizlemesi'}><p>Bu önizleme yalnızca tarayıcıda çalışır. İşlemler demo geçmişine kaydedilir. Yan menü işletme sahibine aittir.</p><div className="cf-actions"><button className="btn" onClick={()=>{view('Kod Doğrulama');fail('')}}>Kasa</button>{actor.role==='Müdür'&&<button className="btn" onClick={()=>{view('Kampanyalarım');fail('')}}>Kampanyalar</button>}<button className="btn" onClick={()=>{asStaff(undefined);setEdit(undefined);fail('')}}>Ekibe dön</button></div></Box>}{body}{error&&<p role="alert">{error}</p>}</div>
}
