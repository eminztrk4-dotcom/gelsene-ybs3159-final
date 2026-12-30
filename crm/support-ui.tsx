import {useState,useEffect,useRef,useMemo,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {Phone,Mail,Globe,Smartphone,MessageCircle,Camera,Users,Store,Bell,PenLine,Ellipsis,Bug,Info,Flag,Lightbulb,MessageSquare,Shield,ShieldAlert,ArrowDown,Minus,ArrowUp,AlertTriangle,Lock,UploadCloud,Maximize2,Minimize2,X,Clock3,Search,Headphones,Copy,FileText,History,UserRound,Tag,CalendarDays,Send} from 'lucide-react';
import {request} from './shell';
import {categories,groups,defaults,validate,states,sources,teams,impacts,priorities,kinds,routing,finished,chooseStaff,empty,deadlines,sameIssue,tags,validConfig,type Draft,type Config,type Fields} from './support';
import type {Ticket,User,Listing,Campaign,CampaignEvent,Engagement,Partner,SupportFile,TicketStatus} from './models';
import './support.css';

type Props={username:string;users:User[];tickets:Ticket[];campaigns:Campaign[];partners:Partner[];listings:Listing[];events:CampaignEvent[];actions:Engagement[];status:(u:User)=>string;update:(t:Ticket)=>void};
type InfoData={staff:string[];config:Config;drafts:Draft[]};
type Open={userId?:number;ticket?:string;settings?:boolean};
const date=(v?:string|null)=>v?new Date(v).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'}):'—';
const lower=(v:string)=>v.toLocaleLowerCase('tr').trim();
const mask=(u:User)=>[u.contact?.phone?'••• ••• '+u.contact.phone.slice(-4):'',u.contact?.email?u.contact.email.slice(0,1)+'•••@'+u.contact.email.split('@').at(-1):''].filter(Boolean).join(' · ')||'İletişim bilgisi yok';
const fileURL=(f:SupportFile)=>'/api/support/files/'+f.id;
const templates:Fields={'Teknik sorun':'Karşılaşılan sorun|Ekran|Tekrarlama adımları|Beklenen sonuç|Gerçekleşen sonuç','Şikâyet':'Olayın açıklaması|İşletme veya kişi|Olay tarihi|Kullanıcının beklentisi','Kampanya sorunu':'Kampanya adı|İşletme|Kullanım zamanı|Karşılaşılan hata|Kullanıcıya verilen yanıt'};
const relation:Fields={campaign:'Kampanya',partner:'Partner',branch:'Şube',date:'Olay tarihi',redeem:'Kullanım',listing:'İçerik',attendance:'Katılım',device:'Cihaz',os:'İşletim sistemi',app:'Sürüm',screen:'Ekran',frequency:'Sıklık',reported:'Bildirilen kullanıcı',report:'Bildirim nedeni'};
const labels:Fields={source:'Kaynak',kind:'Tür',impact:'Etki',sub:'Alt kategori',...relation};
function picker(text:string){return /qr|indirim|kampanya/.test(text)?1:/etkinlik|kontenjan/.test(text)?2:/işletme|partner/.test(text)?3:/topluluk/.test(text)?4:/uygulama|yavaş|hata/.test(text)?5:/spam|taciz|güvenlik|sahte/.test(text)?6:/şifre|hesap|doğrulama/.test(text)?0:-1}
function AccountSearch({p,onSelect,error}:{p:Props;onSelect:(u:User)=>void;error?:string}){
 const [q,type]=useState(''),[page,setPage]=useState(0),[loading,wait]=useState(false);
 const matches=useMemo(()=>{const s=lower(q).replace(/^#/,'');return p.users.filter(u=>!s||lower(u.label+' '+(u.contact?.email||'')).includes(s)||String(u.id)===s||!!s.replace(/\D/g,'')&&u.contact?.phone.replace(/\D/g,'').includes(s.replace(/\D/g,'')))},[p.users,q]);
 useEffect(()=>{const timer=setTimeout(()=>wait(false),130);return ()=>clearTimeout(timer)},[q]);
 return <div className="sd-search"><label><Search size={15}/> Kullanıcı ara<input type="search" placeholder="Ad, kullanıcı ID, e-posta veya telefon" value={q} aria-invalid={!!error} onChange={e=>{if(q!==e.target.value){type(e.target.value);setPage(0);wait(true)}}}/></label>
 {error&&<small role="alert">{error}</small>}
 {loading?<p role="status">Aranıyor…</p>:!matches.length?<p>Sonuç bulunamadı.</p>:<>
 {matches.slice(page*4,page*4+4).map(u=><button key={u.id} className="sd-person" onClick={()=>onSelect(u)}><i>{u.label.split(' ').map(x=>x[0]).slice(0,2).join('')}</i><span>{u.label} · #{u.id}<small>{mask(u)}</small></span><small>{p.status(u)}</small></button>)}
 <div className="sd-line"><button disabled={!page} onClick={()=>setPage(page-1)}>Önceki</button><small>{matches.length} kişi · {page+1}/{Math.ceil(matches.length/4)}</small><button disabled={(page+1)*4>=matches.length} onClick={()=>setPage(page+1)}>Sonraki</button></div></>}</div>
}
function Sla({ticket,priority,policy}:{ticket?:Ticket;priority:string;policy:Config}){
 const [now,time]=useState(Date.now());
 useEffect(()=>{const id=setInterval(()=>time(Date.now()),30000);return ()=>clearInterval(id)},[]);
 const [first,end]=ticket?.firstDue&&ticket.priority===priority?[ticket.firstDue,ticket.solutionDue!]:deadlines(ticket?.createdAt||new Date(now).toISOString(),priority,policy);
 const reply=ticket?.replies?.[0]?.at;
 const closed=ticket?.resolvedAt;
 const limit=Date.parse(reply||closed?end:first);
 const mins=Math.ceil((limit-now)/60000);
 const late=!!reply&&reply>first||!!closed&&closed>end||!closed&&mins<0;
 const label=ticket?.status.startsWith('waiting')?'Beklemede':late?'Süre aşıldı':!closed&&mins<=60?'Süre yaklaşıyor':'Zamanında';
 return <section><h3><Clock3 size={16}/> SLA hedefleri</h3><b>{label}</b><p>İlk yanıt · {date(first)}<br/>Çözüm · {date(end)}</p>
 <small>{!closed&&mins>=0?Math.floor(mins/60)+' sa '+mins%60+' dk kaldı · ':''}Türkiye saati · Hedef süreler tahminidir.</small></section>
}
function Policy({config,done}:{config:Config;done:()=>void}){
 const [c,set]=useState(config),[error,fail]=useState(''),[pending,lock]=useState(false);
 const number=(label:string,n:number,change:(n:number)=>void)=><label>{label}<input type="number" value={n} onChange={e=>change(+e.target.value)}/></label>;
 return <div className="sd-fields"><p>Hedefler dakika cinsindendir. Değişiklikler yeni kayıtlarda ve öncelik değiştiğinde uygulanır.</p>
 {priorities.map((priority,i)=><div key={priority}><h3>{priority}</h3><div className="sd-two">{['İlk yanıt','Çözüm'].map((l,j)=><div key={l}>{number(l,c.targets[i][j],n=>set({...c,targets:c.targets.map((r,k)=>k!==i?r:r.map((v,x)=>x===j?n:v))}))}</div>)}</div></div>)}
 <label><input type="checkbox" checked={c.work} onChange={e=>set({...c,work:e.target.checked})}/> Yalnızca hafta içi mesai saatlerini say</label>
 {c.work&&<><div className="sd-two">{number('Başlangıç saati',c.start,n=>set({...c,start:n}))}{number('Bitiş saati',c.end,n=>set({...c,end:n}))}</div>
 <label>Tatil günleri (YYYY-AA-GG, virgülle ayırın)<input value={c.holidays} onChange={e=>set({...c,holidays:e.target.value})}/></label></>}
 {error&&<p role="alert">{error}</p>}
 <button className="btn btn-primary" disabled={pending} onClick={async()=>{if(!validConfig(c)){fail('İlk yanıt çözümden uzun olamaz. Süre, mesai ve tatilleri kontrol edin.');return}lock(true);try{await request('support/policy',c);done()}catch(e){fail((e as Error).message);lock(false)}}}>Hedefleri kaydet</button></div>
}
export function Support(p:Props){
 const [open,show]=useState<Open|null>(null);
 useEffect(()=>{const launch=(e:Event)=>show((e as CustomEvent).detail);window.addEventListener('support:open',launch);return ()=>window.removeEventListener('support:open',launch)},[]);
 return open?createPortal(<Desk p={p} initial={open} close={()=>show(null)}/>,document.body):null;
}

const steps=['Kullanıcı ve kaynak','Konu ve kategori','Talep ayrıntıları','Atama ve ekler'];
const stepFields=[['userId','source','impact'],['kind','subject','category','sub'],['description','date'],['priority','reason','team']];
function Desk({p,initial,close}:{p:Props;initial:Open;close:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),form=useRef<HTMLFieldSetElement>(null);
 const [info,config]=useState<InfoData|null>(null),[draft,set]=useState(()=>empty(initial.userId)),[full,expand]=useState(false),[localOnly,setLocalOnly]=useState(false);
 const [detail,inspect]=useState(initial.ticket||''),[success,created]=useState<Ticket|null>(null),[previous,back]=useState<Draft|null>(null);
 const [ticketTab,setTicketTab]=useState<'request'|'history'>('request');
 const [message,say]=useState(''),[error,fail]=useState(''),[busy,lock]=useState(false),[progress,percent]=useState(-1),[attempt,check]=useState(false);
 const [ignored,ignore]=useState(''),[all,more]=useState(false),[tag,filter]=useState(''),[finding,find]=useState(!initial.userId);
 const [profileOpen,profileToggle]=useState(!matchMedia('(max-width:760px)').matches);
 useEffect(()=>{
   const media=matchMedia('(max-width:760px)');
   const sync=()=>profileToggle(!media.matches);
   media.addEventListener('change',sync);
   return ()=>media.removeEventListener('change',sync);
 },[]);
 const [retry,again]=useState<File|null>(null);
 const saved=useRef(draft),current=useRef(draft),writing=useRef(false),queue=useRef(Promise.resolve());
 current.current=draft;
 const ticket=p.tickets.find(t=>t.id===detail);
 const edit=!!ticket;
 const f=draft.fields;
 const u=p.users.find(u=>u.id===+f.userId);
 const history=p.tickets.filter(t=>t.userId===u?.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 const similar=history.filter(t=>sameIssue(t,f));
 const duplicate=similar.map(t=>t.id).join(',');
 const wizard=!edit&&!success&&!initial.settings&&!!info;
 const step=steps[Number(f.step)]?Number(f.step):0;
 const errors=attempt?validate(f,edit):{};
 function move(next:number){
   if(writing.current||progress>=0)return;
   const invalid=validate(f);
   const blockedStep=stepFields.findIndex((keys,index)=>index<next&&keys.some(k=>invalid[k]));
   const duplicateBlocked=next>2&&duplicate&&ignored!==duplicate;
   const target=blockedStep>=0?blockedStep:duplicateBlocked?2:next;
   if(target===steps.length){void submit();return}
   if(target!==step)changeStep(target);
   check(blockedStep>=0);
   if(duplicateBlocked&&blockedStep<0)fail('Benzer kaydı inceleyin veya yeni kayıtla devam edin.');
   requestAnimationFrame(()=>{
     const panel=form.current;
     if(!panel)return;
     panel.scrollTop=0;
     dialog.current?.querySelector('.sd-body')?.scrollTo(0,0);
     const lead=panel.querySelector<HTMLElement>('[aria-invalid=true]')||
       (duplicateBlocked?panel.querySelector<HTMLElement>('.sd-duplicate button'):null)||
       panel.querySelector<HTMLElement>('input:not([type=file]),select,textarea,button');
     lead?.focus({preventScroll:true});
     if(blockedStep>=0||duplicateBlocked)lead?.scrollIntoView({block:'nearest'});
   });
 }
 function changeStep(n:number){
   patch({step:String(n)});
   if(matchMedia('(max-width:760px)').matches)profileToggle(false);
 }
 const cat=categories.indexOf(f.category);
 const activ=p.actions.filter(a=>a.userId===u?.id&&a.status==='valid').sort((a,b)=>b.at.localeCompare(a.at));
 const uses=p.events.filter(a=>a.userId===u?.id&&a.type==='redeem').sort((a,b)=>b.at.localeCompare(a.at));
 const staff=info?.staff||[];
 const suggestion=f.impact===impacts[4]?'Kritik':cat===6||f.impact!==impacts[0]?'Yüksek':f.kind===kinds[3]?'Düşük':'Normal';
 const suggested=picker(lower((f.subject||'')+' '+(f.description||'')));
 function reset(d:Draft,id=''){
  set(d);saved.current=d;current.current=d;inspect(id);check(false);say('');fail('');ignore('');find(!d.fields.userId);filter('');created(null);more(false);again(null);
  form.current?.scrollTo(0,0);
  requestAnimationFrame(()=>{
    dialog.current?.querySelector('.sd-body')?.scrollTo(0,0);
    dialog.current?.querySelector<HTMLElement>('header button')?.focus({preventScroll:true});
  });
 }
 function view(t:Ticket,preserve=false){
   if(preserve){if(progress>=0||busy)return;back(draft)}
   setTicketTab('request');
   const d=empty(t.userId);
   reset({...d,fields:{...d.fields,...t.meta,category:t.category,priority:t.priority,assignee:t.assignee,status:t.status,rating:t.rating?String(t.rating):'',solution:finished(t.status)?t.history.at(-1)?.solution||'':''}},t.id);
 }
 function patch(v:Fields){
   set(old=>({...old,fields:{...old.fields,...v}}));say('');fail('');
 }
 function selectCategory(category:string,kind=f.kind){
   patch({...Object.fromEntries(Object.keys(relation).map(k=>[k,''])),kind,category,sub:'',team:routing(category,kind)});
 }
 const dirty=()=>saved.current!==current.current;
 function leave(){
  if(writing.current||progress>=0)return;
  if(dirty()&&!confirm('Kaydedilmemiş değişikliklerden vazgeçilsin mi?'))return;
  if(previous){reset(previous);back(null)}else close();
 }
 async function load(){
   fail('');
   try{config(await request<InfoData>('support/info'));setLocalOnly(false)}catch(e){
    if(initial.ticket&&p.tickets.some(item=>item.id===initial.ticket)){
     config({staff:[...new Set(p.tickets.map(item=>item.assignee).filter(Boolean))],config:defaults,drafts:[]});
     setLocalOnly(true);say('Demo modu · değişiklikler bu oturumda tutulur.');
    }else fail((e as Error).message)
   }
 }
 useEffect(()=>{
   const d=dialog.current!;d.showModal();void load();
   if(ticket)view(ticket);
   const warn=(e:BeforeUnloadEvent)=>{if(dirty()){e.preventDefault();e.returnValue=true}};
   window.addEventListener('beforeunload',warn);
   return ()=>{d.close();window.removeEventListener('beforeunload',warn)};
 },[]);
 function save(d:Draft){
   queue.current=queue.current.then(async()=>{
    if(saved.current===d)return;
    say('Kaydediliyor…');
    try{
     await request('support/draft',d);
     config(old=>old&&({...old,drafts:[d,...old.drafts.filter(item=>item.id!==d.id)]}));
     if(current.current===d){saved.current=d;say('Taslak kaydedildi')}
    }catch(e){fail((e as Error).message);say('')}
   });
   return queue.current;
 }
 useEffect(()=>{
  if(edit||success||initial.settings||busy||!dirty()||!info)return;
  const id=setTimeout(()=>void save(draft),1100);
  return ()=>clearTimeout(id);
 },[draft,busy,edit,success,!!info]);
 async function submit(){
   if(writing.current||progress>=0||!info||success||initial.settings)return;
   check(true);fail('');
   if(Object.keys(validate(f,edit)).length){requestAnimationFrame(()=>dialog.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus());return}
   if(!edit&&duplicate&&ignored!==duplicate){fail('Benzer açık kayıtları inceleyin veya yeni kayıtla devam edin.');dialog.current?.querySelector('.sd-duplicate')?.scrollIntoView({block:'center'});return}
   writing.current=true;lock(true);say('Kaydediliyor…');
   try{
    await queue.current;
    if(localOnly&&ticket){
     const at=new Date().toISOString(),nextStatus=(f.status||ticket.status) as TicketStatus,changed=nextStatus!==ticket.status,reply=f.reply?.trim();
     const next:Ticket={...ticket,status:nextStatus,assignee:f.assignee||ticket.assignee,
      resolvedAt:finished(nextStatus)?ticket.resolvedAt||at:null,
      history:changed?[...ticket.history,{at,state:nextStatus,author:'Yönetici',action:states[nextStatus],...(finished(nextStatus)&&f.solution?.trim()?{solution:f.solution.trim()}:{})}]:ticket.history,
      replies:reply?[...(ticket.replies||[]),{at,author:'Yönetici',text:reply}]:ticket.replies,
      rating:f.rating?Number(f.rating):ticket.rating};
     saved.current=draft;p.update(next);view(next);say('Demo talebi bu oturum için güncellendi.');return;
    }
    const t=await request<Ticket>(edit?'tickets/'+ticket.id:'tickets',{...draft,version:ticket?.version||0});
    saved.current=draft;config(old=>old&&({...old,drafts:old.drafts.filter(x=>x.id!==draft.id)}));p.update(t);
    if(previous){reset(previous);back(null);say('Mevcut kayıt güncellendi')}
    else if(edit){view(t);say('Kayıt güncellendi');fail('')}
    else {created(t);say('');fail('')}
   }catch(e){fail((e as Error).message);say('')}
   finally{writing.current=false;lock(false)}
 }
 async function upload(files:File[]){
   if(!files.length||writing.current||progress>=0)return;
   if(files.length+draft.files.length+(ticket?.files?.length||0)>5){fail('En fazla 5 dosya eklenebilir.');return}
   fail('');again(null);percent(0);
   try{
    for(const file of files){
     if(file.size>5242880||!['image/jpeg','image/png','image/webp','application/pdf','video/mp4'].includes(file.type))throw Error('JPG, PNG, WebP, PDF veya MP4 seçin. Dosya başına sınır 5 MB.');
     const content=await new Promise<string>((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=()=>no(Error('Dosya okunamadı.'));r.readAsDataURL(file)});
     try{
      const item=await new Promise<SupportFile>((ok,no)=>{
       const x=new XMLHttpRequest();x.open('POST','/api/support/upload');x.setRequestHeader('Content-Type','application/json');x.responseType='json';
       x.upload.onprogress=e=>percent(Math.round(100*e.loaded/e.total));
       x.onload=()=>x.status===201?ok(x.response):no(Error(x.response?.error||'Yüklenemedi.'));
       x.onerror=()=>no(Error('Bağlantıyı kontrol edin.'));x.send(JSON.stringify({type:file.type,name:file.name,content}));
      });
      set(old=>({...old,files:[...old.files,item]}));
     }catch(e){again(file);throw e}
    }
   }catch(e){fail((e as Error).message)}finally{percent(-1)}
 }
 const warn=(key:string)=>errors[key]&&<small role="alert">{errors[key]}</small>;
 const field=(key:string,label:string,max=150,type='text')=>{
  const props={value:f[key]||'',maxLength:max,'aria-invalid':!!errors[key],onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>patch({[key]:e.target.value})};
  return <label key={key}><span>{label}{max>=120&&type!=='date'&&<small>{props.value.length}/{max}</small>}</span>{type==='area'?<textarea rows={3} {...props}/>:<input {...props} type={type}/>}{warn(key)}</label>
 };
 const area=(k:string,l:string)=>field(k,l,1500,'area');
 const select=(key:string,title:string,options:string[],ids=options,change=(v:string)=>patch({[key]:v}))=><label key={key}>{title}<select value={f[key]||''} aria-invalid={!!errors[key]} onChange={e=>change(e.target.value)}><option value="">Seçin</option>{options.map((v,i)=><option key={ids[i]} value={ids[i]}>{v}</option>)}</select>{warn(key)}</label>;
 const options=(key:string,title:string,items:{id:string;name?:string;title?:string}[],change?:(v:string)=>void)=>select(key,title,items.map(x=>x.name||x.title||x.id),items.map(x=>x.id),change);
 const line=(k:string,v:ReactNode)=><div key={k} className="sd-line"><span>{k}</span><b>{v||'—'}</b></div>;
 const record=(t:Ticket)=><div className="sd-record" key={t.id}><b>#{t.id} · {t.subject||t.category}</b><p>{states[t.status]} · {t.priority} · {date(t.createdAt)}</p>{!edit&&<button onClick={()=>view(t,true)}>Kaydı incele</button>}</div>;
 const files=(items:SupportFile[],remove=false)=>items.map(item=><div key={item.id} className="sd-line">{item.type.startsWith('image/')&&<img width="66" src={fileURL(item)} alt={item.name}/>}<a download={item.name} href={fileURL(item)}>{item.name} · {Math.ceil(item.size/1024)} KB</a>{remove&&<button onClick={()=>set({...draft,files:draft.files.filter(a=>a!==item)})}>Kaldır</button>}</div>);
 const suggestions=p.tickets.filter(t=>f.sub&&t.meta?.sub===f.sub&&t.id!==detail);
 const last=suggestions.find(t=>finished(t.status)&&t.history.at(-1)?.solution)?.history.at(-1)?.solution;
 const event=p.listings.find(l=>l.id===f.listing);
 const partner=p.partners.find(o=>o.id===f.partner);
 const choices=(key:string,arr:string[],icons:typeof Info[],change:(v:string)=>void)=><div className="sd-choices">{arr.map((v,i)=>{const Icon=icons[i];return <button key={v} aria-pressed={f[key]===v} data-priority={key==='priority'?i:undefined} onClick={()=>change(v)}><Icon size={15}/>{v}</button>})}</div>;


 const SourceIcon=[PenLine,Smartphone,Globe,Phone,Mail,MessageCircle,Camera,Users,Store,Bell,Ellipsis][sources.indexOf(f.source)]||Info;
 const profile=<>
 {wizard&&step>1&&<section className="sd-review"><small>{f.category} · {f.sub}</small><b>{f.subject}</b>{step===3&&<p>{f.description}</p>}</section>}
 {u?<><section><h3>{u.label} · #{u.id}</h3>
 {line('Hesap',p.status(u))}{line('Doğrulama',u.verified)}{line('Üyelik',u.registeredAt)}
 {line('Son aktivite',date([activ[0]?.at,...p.events.filter(e=>e.userId===u.id).map(e=>e.at)].filter(Boolean).sort().at(-1)))}
 {line('Şehir',u.location?.province)}<p>{mask(u)}</p></section>
 <section><h3>Destek özeti</h3>{line('Toplam',history.length.toString())}{line('Açık',String(history.filter(t=>!finished(t.status)).length))}{line('Çözülen',String(history.filter(t=>finished(t.status)).length))}{line('Yeniden açılan',String(history.filter(t=>t.history.some(h=>h.state==='reopened')).length))}
 {history.slice(0,all?undefined:3).map(record)}{history.length>3&&<button onClick={()=>more(!all)}>{all?'Son üç kayıt':'Tüm destek geçmişini görüntüle'}</button>}</section>
 {cat===1&&<section><h3>Son kampanya kullanımı</h3><p>{uses[0]?p.campaigns.find(c=>c.id===uses[0].campaignId)?.title+' · '+date(uses[0].at):'Kullanım kaydı yok.'}</p></section>}
 {cat===2&&<section><h3>Son doğrulanan katılım</h3><p>{date(activ.find(a=>a.type==='attendance_confirmed')?.at)}</p></section>}</>:<p>Kullanıcı seçtiğinizde hesap bilgileri ve destek geçmişi burada görüntülenecek.</p>}
 <Sla ticket={ticket} priority={f.priority} policy={info?.config||defaults}/>
 {suggestions.length>0&&<section><h3>Benzer sorunlar</h3><p>{suggestions.length} kayıt · {new Set(suggestions.map(t=>t.userId)).size} farklı kullanıcı</p>
 {new Set(suggestions.filter(t=>!finished(t.status)).map(t=>t.userId)).size>=3&&<b>Birden fazla kullanıcıda açık sorun var. Ortak nedeni inceleyin.</b>}
 {last&&<details><summary>Önceki çözümü incele</summary><p>{last}</p></details>}</section>}
 </>;
 const fields=<>
 {!ticket?<>
 {step===0&&<>
 {info?.drafts.length? <label>Taslaklar<select value="" onChange={e=>{const item=info.drafts.find(x=>x.id===e.target.value);if(item&&(!dirty()||confirm('Açık form yerine bu taslak yüklensin mi?')))reset(item)}}><option value="">Kaldığınız yerden devam edin</option>{info.drafts.map(t=><option key={t.id} value={t.id}>{t.fields.subject||t.fields.category||'Taslak'} · #{t.fields.userId||'—'}</option>)}</select></label>:null}
 {u&&!finding?<div className="sd-line"><b>{u.label} · #{u.id}</b><button onClick={()=>find(true)}>Kullanıcı değiştir</button></div>:<AccountSearch p={p} error={errors.userId} onSelect={v=>{patch({userId:String(v.id),redeem:'',attendance:''});find(false)}}/>}
 <div className="sd-two"><div className="sd-source"><SourceIcon size={15}/>{select('source','Talep kaynağı',sources)}</div>{select('impact','Etki alanı',impacts)}</div>
 </>}
 {step===1&&<>
 <h3>Talep türü</h3>{choices('kind',kinds,[Bug,Info,Flag,Lightbulb,MessageSquare,ShieldAlert,Shield],kind=>selectCategory(categories[[5,0,3,7,7,6,6][kinds.indexOf(kind)]],kind))}
 {field('subject','Konu *',120)}
 {suggested>=0&&suggested!==cat&&<button onClick={()=>selectCategory(categories[suggested])}>Kategori önerisi · {categories[suggested]}</button>}
 <div className="sd-two">{select('category','Kategori *',categories,categories,v=>selectCategory(v))}{select('sub','Alt kategori *',groups[f.category]||[])}</div>
 </>}
 {step===2&&<>
 {duplicate&&ignored!==duplicate&&<div className="sd-duplicate"><b>Benzer açık destek kaydı var</b>
 {similar.map(t=><div key={t.id}>{record(t)}<button onClick={()=>{view(t,true);requestAnimationFrame(()=>dialog.current?.querySelector<HTMLTextAreaElement>('.sd-private textarea')?.focus())}}>Mevcut kayda not ekle</button></div>)}
 <button className="btn" onClick={()=>ignore(duplicate)}>Yeni kayıtla devam et</button></div>}
 {cat===1&&<div className="sd-two">{options('campaign','İlgili kampanya',p.campaigns,v=>patch({campaign:v,partner:p.campaigns.find(c=>c.id===v)?.partner.id||'',redeem:''}))}
 {f.campaign?<p>İşletme · {partner?.name}</p>:options('partner','İlgili işletme',p.partners.filter(x=>x.type==='business'))}
 {field('branch','Şube',80)}{field('date','Kullanım tarihi',10,'date')}
 {options('redeem','Kullanım kaydı',uses.filter(x=>x.campaignId===f.campaign).map(e=>({id:e.id,name:date(e.at)+' · '+e.id})),v=>patch({redeem:v,date:uses.find(e=>e.id===v)?.at.slice(0,10)||''}))}</div>}
 {cat===2&&<div className="sd-two">{options('listing','İlgili etkinlik',p.listings.filter(l=>l.category==='Etkinlik'),v=>patch({listing:v,attendance:activ.some(a=>a.listingId===v&&a.type==='attendance_confirmed')?'Doğrulandı':activ.some(a=>a.listingId===v&&a.type==='join_request')?'Başvurdu':'Kayıt yok'}))}
 <p>Organizatör · {event?.owner||'—'}<br/>Katılım · {f.attendance||'—'}</p></div>}
 {(cat===3||cat===4)&&<div className="sd-two">{options('partner',cat===3?'İşletme':'Topluluk',p.partners.filter(x=>x.type===(cat===3?'business':'community')))}{cat===3&&<>{field('branch','Şube',80)}{field('date','Olay tarihi',10,'date')}</>}</div>}
 {cat===5&&<div className="sd-two">{['device','os','app','screen','frequency'].map(k=>field(k,relation[k],80))}</div>}
 {cat===6&&<div className="sd-two">{field('reported','Bildirilen kullanıcı ID',12)}{options('listing','İlgili içerik',p.listings)}{field('report','Bildirim nedeni')}{field('date','Olay tarihi',10,'date')}</div>}
 <label>Açıklama şablonu<select value="" onChange={e=>{const value=templates[e.target.value];if(value&&(!f.description||confirm('Mevcut açıklama şablonla değiştirilsin mi?')))patch({description:value.split('|').map(x=>'• '+x+': ').join('\n')})}}><option value="">Şablon seçin</option>{Object.keys(templates).map(x=><option key={x}>{x}</option>)}</select></label>
 {area('description','Talep açıklaması *')}
 </>}
 </>:<>
 <h3>{ticket.subject||ticket.category}</h3><p>{ticket.description||'Açıklama eklenmemiş.'}</p>
 {line('Kategori',ticket.category)}
 {Object.entries(ticket.meta||{}).filter(([k])=>labels[k]).map(([k,v])=>line(labels[k],k==='campaign'?p.campaigns.find(c=>c.id===v)?.title||v:k==='partner'?partner?.name||v:k==='listing'?event?.title||v:v))}
 {ticket.image&&<img src={ticket.image} alt="Destek görseli"/>}{files(ticket.files||[])}
 <h3>İşlem geçmişi</h3>
 {[...ticket.history.map(h=>({at:h.at,author:h.author,text:[h.action||states[h.state],h.note&&'🔒 Dahili not · '+h.note,h.solution&&'Çözüm · '+h.solution].filter(Boolean).join('\n')})),...ticket.replies||[]].sort((a,b)=>a.at.localeCompare(b.at)).map((h,i)=><div className="sd-record" key={i}><small>{date(h.at)} · {h.author||'Eski kayıt'}</small><p>{h.text}</p></div>)}
 {select('status','Durum',Object.values(states),Object.keys(states),v=>patch({status:v,rating:finished(v)?f.rating||'':''}))}
 {finished(f.status)&&<>{area('solution','Çözüm açıklaması *')}{select('rating','Kullanıcının bildirdiği memnuniyet (isteğe bağlı)',['1','2','3','4','5'])}</>}
 <button onClick={()=>{if(!f.reply||confirm('Yanıt taslağı değiştirilsin mi?'))patch({reply:'Merhaba, '+ticket.id+' numaralı talebinizi aldık. '+ticket.category+' konusunda inceleme yapıyoruz.'})}}>Hazır yanıt önerisini kullan</button>
 {area('reply','Yanıt kaydı · dışarıya gönderilmez')}
 </>}
 {(edit||step===3)&&<>
 <h3>Öncelik</h3>{choices('priority',priorities,[ArrowDown,Minus,ArrowUp,AlertTriangle],priority=>patch({priority}))}
 {suggestion!==f.priority&&<button onClick={()=>patch({priority:suggestion})}>Önerilen önceliği kullan · {suggestion}</button>}
 {f.priority==='Kritik'&&field('reason','Kritik öncelik gerekçesi *',300)}
 {f.team&&<small>Yalnızca destek yetkisi olan yönetici hesapları atanabilir. Otomatik seçim en az açık kaydı olan görevliyi kullanır.</small>}
 <div className="sd-two">{select('team','Atanacak ekip',teams)}
 <label>Görevli<select value={f.assignee||''} onChange={e=>patch({assignee:e.target.value,auto:''})}><option value="">Atanmamış</option>
 {[...new Set([...staff,...ticket&&ticket.assignee!=='Atanmamış'?[ticket.assignee]:[]])].map(s=><option key={s} value={s}>{s} · {staff.includes(s)?'Yönetici':'Eski görevli'} · {p.tickets.filter(t=>!finished(t.status)&&t.assignee===s).length} açık</option>)}</select></label></div>
 <div className="sd-choices"><button onClick={()=>patch({assignee:p.username,auto:''})}>Bana ata</button><button aria-pressed={!!f.auto} onClick={()=>{const a=chooseStaff(staff,p.tickets,f.team);if(!a)fail('Uygun görevli yok.');else patch({assignee:a,auto:'1'})}}>Otomatik ata</button><button onClick={()=>patch({assignee:'',auto:''})}>Atanmamış bırak</button></div>
 <details className="sd-extras" open={edit||!!f.note||!!f.tags||!!draft.files.length||progress>=0||!!retry}>
 <summary>Dahili not, etiket ve dosya ekle{!edit&&' · İsteğe bağlı'}</summary>
 <div className="sd-extra-fields">
 <div className="sd-private"><small><Lock size={13}/> Yalnızca yetkili ekip üyeleri görebilir.</small>{area('note','Dahili not')}</div>
 <label>Etiket ara<input type="search" value={tag} onChange={e=>filter(e.target.value)}/></label>
 <div className="sd-choices">{tags.filter(t=>lower(t).includes(lower(tag))).map(t=>{const chosen=(f.tags||'').split('|').filter(Boolean),on=chosen.includes(t);return <button key={t} aria-pressed={on} onClick={()=>patch({tags:(on?chosen.filter(k=>k!==t):[...chosen,t]).join('|')})}>{t}</button>})}</div>
 <label className="sd-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void upload(Array.from(e.dataTransfer.files))}}><UploadCloud/>Dosya seç, sürükle veya ekran görüntüsünü yapıştır<small>JPG, PNG, WebP, PDF, MP4 · Her biri en fazla 5 MB</small><input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4" onChange={e=>{void upload(Array.from(e.target.files||[]));e.target.value=''}}/></label>
 <small>Parola, doğrulama kodu ve hassas bilgi paylaşmayın.</small>
 {progress>=0&&<progress value={progress} max={100}/>}
 {retry&&<button onClick={()=>upload([retry])}>Yeniden yükle</button>}{files(draft.files,true)}
 </div></details>
 </>}
 </>;


 const blocked=busy||progress>=0;
 return <dialog ref={dialog} className={'sd'+(full?' sd-full':'')} aria-labelledby="sd-title" onCancel={e=>{e.preventDefault();leave()}}
 onPaste={e=>{if(e.clipboardData.files.length&&!success&&!initial.settings&&(edit||step===3)){e.preventDefault();void upload(Array.from(e.clipboardData.files))}}}
 onKeyDown={e=>{if(e.ctrlKey&&e.key==='Enter'&&!e.repeat&&!e.nativeEvent.isComposing&&!edit&&!success&&!initial.settings&&!blocked){e.preventDefault();if(step<steps.length-1)move(step+1);else if(confirm('Destek kaydı oluşturulsun mu?'))move(steps.length)}}}>
 <header>{edit&&ticket&&<span className="sd-detail-mark" aria-hidden="true"><Headphones/></span>}<div>{edit&&ticket?<><p className="sd-detail-kicker">Destek Talebi Detayı</p><h2 id="sd-title">#{ticket.id}</h2></>:<><h2 id="sd-title">{initial.settings?'SLA ayarları':success?'Destek kaydı':'Yeni destek kaydı'}</h2><p>{initial.settings?'Türkiye saati · Yönetici ayarları':'Kullanıcı talebini kaydedin ve ilgili ekibe yönlendirin.'}</p></>}</div>
 {edit&&ticket&&<button aria-label="Talep numarasını kopyala" title="Talep numarasını kopyala" onClick={async()=>{try{await navigator.clipboard.writeText(ticket.id);say('Talep numarası kopyalandı')}catch{fail('Kopyalama yapılamadı.')}}}><Copy/></button>}
 <button aria-label="Tam ekran" aria-pressed={full} onClick={()=>expand(!full)}>{full?<Minimize2/>:<Maximize2/>}</button><button aria-label="Kapat" disabled={blocked} onClick={leave}><X/></button></header>
 {wizard&&<nav className="sd-steps" aria-label="Destek kaydı adımları">{steps.map((title,i)=>
 <button key={title} disabled={blocked||i>step} aria-label={String(i+1)+'. '+title} aria-current={step===i?'step':undefined} onClick={()=>move(i)}>
 <b>{i<step?'✓':i+1}</b><span>{title}</span></button>)}</nav>}
 {edit&&ticket?<div className="sd-ticket-detail">
  <aside className="sd-ticket-side"><section className="sd-detail-user"><span className="sd-detail-avatar"><UserRound/></span><div><b>{u?.label||'Kullanıcı '+ticket.userId}</b><small>#{ticket.userId} · {u?mask(u):'İletişim bilgisi yok'}</small></div></section>
   <section className="sd-detail-facts"><div><Tag/><span>Kategori</span><b>{ticket.category}</b></div><div><CalendarDays/><span>Açılış tarihi</span><b>{date(ticket.createdAt)}</b></div><div><Flag/><span>Öncelik</span><b>{ticket.priority}</b></div></section>
   <label className="sd-detail-status">Durum<select value={f.status||ticket.status} disabled={blocked||!info} onChange={e=>patch({status:e.target.value,rating:finished(e.target.value)?f.rating||'':''})}>{Object.entries(states).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
   {finished(f.status)&&area('solution','Çözüm açıklaması *')}
   {finished(f.status)&&select('rating','Memnuniyet puanı (isteğe bağlı)',['1','2','3','4','5'])}
   <button className="btn btn-primary sd-update-status" disabled={blocked||!info} onClick={()=>void submit()}><span>✓</span>{busy?'Kaydediliyor…':localOnly?'Demo kaydını güncelle':info?'Durumu güncelle':'Servis bağlantısı bekleniyor'}</button>
  </aside>
  <main className="sd-ticket-main"><nav className="sd-ticket-tabs" role="tablist" aria-label="Destek talebi bölümleri" onKeyDown={e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();const next=ticketTab==='request'?'history':'request',tabs=e.currentTarget;setTicketTab(next);requestAnimationFrame(()=>tabs.querySelector<HTMLButtonElement>(`[data-ticket-tab="${next}"]`)?.focus())}}>
   <button role="tab" id="support-tab-request" aria-controls="support-ticket-request" data-ticket-tab="request" tabIndex={ticketTab==='request'?0:-1} aria-selected={ticketTab==='request'} onClick={()=>setTicketTab('request')}><FileText/>Talep</button>
   <button role="tab" id="support-tab-history" aria-controls="support-ticket-history" data-ticket-tab="history" tabIndex={ticketTab==='history'?0:-1} aria-selected={ticketTab==='history'} onClick={()=>setTicketTab('history')}><History/>İşlem Geçmişi</button>
  </nav>
  {ticketTab==='request'?<div className="sd-ticket-request" id="support-ticket-request" role="tabpanel" aria-labelledby="support-tab-request">
   <section className="sd-request-card"><span className="sd-detail-category">{ticket.category}</span><h3>{ticket.subject||ticket.category}</h3><p>{ticket.description||'Açıklama eklenmemiş.'}</p></section>
   {ticket.meta&&Object.entries(ticket.meta).filter(([key,value])=>labels[key]&&value).length>0&&<section className="sd-request-meta"><h3>Talep bilgileri</h3>{Object.entries(ticket.meta).filter(([key,value])=>labels[key]&&value).map(([key,value])=>line(labels[key],key==='campaign'?p.campaigns.find(c=>c.id===value)?.title||value:key==='partner'?p.partners.find(item=>item.id===value)?.name||value:key==='listing'?p.listings.find(item=>item.id===value)?.title||value:value))}</section>}
   {(ticket.image||ticket.files?.length)&&<section className="sd-request-meta"><h3>Ekler</h3>{ticket.image&&<img src={ticket.image} alt="Destek talebine eklenen görsel"/>}{files(ticket.files||[])}</section>}
   <section className="sd-ticket-reply"><h3>Yanıt</h3><fieldset disabled={blocked||!info} className="sd-detail-reply">{area('reply','Kullanıcıya verilecek yanıtı kaydedin')}</fieldset><small>{localOnly?'Demo modunda yanıt yalnızca bu oturumda saklanır; kullanıcıya gönderilmez.':info?'Yanıt talep geçmişine kaydedilir; harici bildirim gönderilmez.':'Yanıt kaydetme, destek servisi erişilebilir olduğunda açılır.'}</small><div className="sd-reply-actions"><button disabled={blocked||!info} onClick={()=>{if(!f.reply||confirm('Yanıt taslağı değiştirilsin mi?'))patch({reply:'Merhaba, '+ticket.id+' numaralı talebinizi aldık. '+ticket.category+' konusunda inceleme yapıyoruz.'})}}>Hazır yanıt önerisi</button><button className="btn btn-primary" disabled={blocked||!info||!f.reply?.trim()} onClick={()=>void submit()}><Send/>{busy?'Kaydediliyor…':'Yanıtı kaydet'}</button></div></section>
  </div>:<div className="sd-ticket-history" id="support-ticket-history" role="tabpanel" aria-labelledby="support-tab-history">{[...ticket.history.map(item=>({at:item.at,author:item.author,text:[item.action||states[item.state],item.note&&'Dahili not · '+item.note,item.solution&&'Çözüm · '+item.solution].filter(Boolean).join(' · ')})),...ticket.replies||[]].sort((a,b)=>a.at.localeCompare(b.at)).map((item,index)=><article className="sd-history-item" key={index}><span className="sd-history-dot" aria-hidden="true"/><div><small>{date(item.at)} · {item.author||'Sistem'}</small><p>{item.text}</p></div></article>)}</div>}
  </main>
 </div>:!info&&edit&&ticket?<div className="sd-readonly-ticket"><p>{error?'Talep bilgileri görüntüleniyor. Süreç ayarları yüklenemedi.':'Talep bilgileri yükleniyor…'}</p>{error&&<button onClick={load}>Yeniden dene</button>}</div>:!info?<div className="sd-fields">{error?<button onClick={load}>Yeniden dene</button>:<p>Yükleniyor…</p>}</div>:initial.settings?<Policy config={info.config} done={close}/>:success?<div className="sd-fields" role="status"><h3>Destek kaydı başarıyla oluşturuldu.</h3>
  <b>#{success.id}</b>{line('Öncelik',success.priority)}{line('Atanan',success.assignee)}{line('Durum',states[success.status])}
  <div className="sd-choices"><button onClick={()=>view(success)}>Kaydı görüntüle</button><button onClick={()=>{back(null);reset(empty())}}>Yeni kayıt oluştur</button>
  <button onClick={async()=>{try{await navigator.clipboard.writeText(success.id);say('Kopyalandı')}catch{fail('Kopyalanamadı. Numarayı seçerek kopyalayın.')}}}>Kayıt numarasını kopyala</button><button onClick={close}>Listeye dön</button></div></div>:
  <div className="sd-body"><fieldset disabled={blocked} ref={form} className="sd-fields">{fields}</fieldset>
  <aside><details open={profileOpen} onToggle={e=>profileToggle(e.currentTarget.open)}><summary>Kullanıcı bilgileri ve destek geçmişi</summary>{profile}</details></aside></div>}
 {error&&<p className="sd-error" role="alert">{error}</p>}
 <footer className={wizard?"sd-wizard-footer":undefined}><button className="btn" onClick={leave} disabled={blocked}>{edit?'Detayı kapat':previous?'Forma dön':'Vazgeç'}</button><small role="status">{message}</small>
 {!success&&!initial.settings&&!edit&&info&&<><button className="btn" disabled={blocked} onClick={()=>{if(!dirty())say('Kaydedilecek değişiklik yok');else void save(draft)}}>Taslak olarak kaydet</button>
 {wizard&&step>0&&<button className="btn" disabled={blocked} onClick={()=>move(step-1)}>Geri</button>}
 {wizard&&step<steps.length-1?<button className="btn btn-primary" disabled={blocked} onClick={e=>{if(e.detail<2)move(step+1)}}>İleri</button>:
 <button className="btn btn-primary" disabled={blocked} title="Ctrl + Enter" onClick={e=>{if(e.detail<2)move(steps.length)}}>{busy?'Kaydediliyor…':'Destek kaydı oluştur'}</button>}</>}</footer></dialog>
}
