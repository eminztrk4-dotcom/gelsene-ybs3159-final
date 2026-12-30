import {useState,useEffect,useMemo,useRef,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {UserPlus,RotateCcw,Heart,Repeat,Clock,Gift,CalendarDays,Megaphone,TrendingUp,Percent,Ticket,ShoppingBag,Tags,ShoppingCart,Star,Utensils,CalendarCheck,Bookmark,Upload,ChevronRight,Check,X} from 'lucide-react';
import {request} from './shell';
import {campaignChannels,channelNames,type Channel,type Partner} from './models';
import {adminOnly,transitions,editable,audienceIndex,categories,goals,methods,types,days,list,validate,costs,trNow,type Fields,type Plan,type Source} from './campaign-plan';
import './campaign-studio.css';
const steps=['Kampanya bilgileri','Hedef kitle','Teklif ve koşullar','Yayın ve bütçe','Önizleme ve onay'];
const templates:[string,Fields][]=[
 ['İlk ziyaretine özel %20 indirim',{goal:goals[0],first:'1',rate:'20'}],
 ['1 alana 1 bedava',{type:types[2],buy:'Filtre kahve',gift:'Filtre kahve',category:'Kahve'}],
 ['Happy Hour',{goal:goals[4],from:'14:00',until:'17:00',rate:'25'}],
 ['Seni özledik',{mode:'rfm',segments:'recovery',goal:goals[1]}],
 ['Öğrencilere özel',{mode:'custom',verified:'Doğrulanmış'}],
 ['Doğum günü hediyesi',{type:types[3],gift:'Tatlı',conditions:'Doğum günü işletme tarafından doğrulanır.'}],
 ['Sadık müşterilere özel',{mode:'rfm',segments:'loyal',goal:goals[2]}],
 ['Hafta sonu fırsatı',{days:'Cmt|Paz'}],
 ['Yeni ürün lansmanı',{goal:goals[5],type:types[9]}]
];
const labels:Fields={approve:'Onayla',revise:'Revizyon iste',reject:'Reddet',pause:'Duraklat',resume:'Devam ettir',cancel:'İptal et',archive:'Arşivle'};
const audienceKeys=['mode','segments','exclude','permissionOnly','city','district','verified','favorite','used','noUse','follow','inactive','active'];
const money=(n:number|null)=>n===null||!Number.isFinite(n)?'Belirsiz':n.toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
const num=(n:number|null)=>n===null?'Bilinmiyor':n.toLocaleString('tr');
const toggle=(v:string,item:string)=>list(v).includes(item)?list(v).filter(i=>i!==item).join('|'):[...list(v),item].join('|');
const blank=(s:Source,partner:string):Fields=>({partner,mode:'all',type:types[0],rate:'20',per:'1',buyQty:'1',giftQty:'1',scope:'all',method:methods[0],quota:'100',budget:'0',channels:'organic',days:days.join('|'),when:'now',from:'00:00',until:'23:59',filterFrom:s.filters.from,filterTo:s.filters.to,filterChannel:s.filters.channel});
function benefit(f:Fields){
 switch(types.indexOf(f.type)){
 case 0:return '%'+f.rate+' indirim';
 case 1:case 5:return money(+f.amount)+' indirim';
 case 2:return f.buyQty+' '+(f.buy||'ürün')+' alana '+f.giftQty+' '+(f.gift||'ürün')+' hediye';
 case 3:return (f.gift||'Ürün')+' hediye';
 case 4:return 'İkinci ürüne %'+f.rate+' indirim';
 case 6:return f.points+' puan';
 default:return f.type;
 }
}
function terms(f:Fields){
 return [f.minimum&&money(+f.minimum)+' ve üzeri alışverişlerde',benefit(f)+'.',f.cap&&'Kullanım başına üst sınır '+money(+f.cap)+'.','Kişi başı '+f.per+' kullanım.',f.first&&'Yalnızca ilk alışverişte.',f.products&&'Geçerli ürünler: '+f.products+'.',f.except&&'Hariç: '+f.except+'.',f.combine?'Diğer kampanyalarla birleştirilebilir.':'Diğer kampanyalarla birleştirilemez.'].filter(Boolean).join(' ');
}
type Props={source:Source;partners:Partner[];marketing:boolean};
type Editor={plan:Plan;read:boolean};
const post=(payload:object)=>request<Plan>('plans',payload);
export function CampaignStudio({source,partners,marketing}:Props){
 const options=partners.filter(p=>p.type!=='university');
 const [editor,open]=useState<Editor|null>(null), [plans,set]=useState<Plan[]>([]),[error,fail]=useState(''),[busy,loading]=useState(false);
 const index=useMemo(()=>marketing?audienceIndex(source):null,[source,marketing]);
 const load=async()=>{loading(true);fail('');try{set(await request<Plan[]>('plans'))}catch(e){fail((e as Error).message)}finally{loading(false)}};
 function create(patch:Fields={}){
  const fields={...blank(source,options.length===1?options[0].id:''),...patch};
  open({read:false,plan:{id:crypto.randomUUID(),fields,version:0,note:'',status:'Taslak',target:null,updated:''}});
 }
 useEffect(()=>{if(marketing)void load()},[marketing]);
 useEffect(()=>{
   const start=(event:Event)=>{create((event as CustomEvent).detail);if(!marketing)void load()};
   window.addEventListener('campaign:start',start);
   return ()=>window.removeEventListener('campaign:start',start);
 });
 const upsert=(plan:Plan)=>set(prev=>[plan,...prev.filter(p=>p.id!==plan.id)]);
 async function action(p:Plan,key:string){
   if(busy)return;
   const end=key==='extend'?until:undefined;
   const note=['revise','reject'].includes(key)?prompt('Gerekçeyi yazın'): '';
   if(note===null)return;
   if(!['template','extend'].includes(key)&&!confirm(p.fields.name+' · '+labels[key]+'? Gerçek yayın yapılmaz.'))return;
   loading(true);fail('');
   try{upsert(await post(key==='template'?{id:crypto.randomUUID(),version:0,action:key,fields:p.fields}:{id:p.id,version:p.version,action:key,note,end}));choose(null)}
   catch(e){fail((e as Error).message)}finally{loading(false)}
 }
 const [archive,archived]=useState(false);
 const [extend,choose]=useState<Plan|null>(null),[until,setUntil]=useState('');
 const extension=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(extend)extension.current?.showModal();else extension.current?.close()},[extend]);
 useEffect(()=>{
   const jump=()=>document.querySelector('.studio-list')?.scrollIntoView({block:'start'});
   window.addEventListener('campaign:list',jump);
   return ()=>window.removeEventListener('campaign:list',jump);
 },[]);
 const rows=plans.filter(p=>!['Şablon','Kitle'].includes(p.status)&&(p.status==='Arşivlendi')===archive);
 return <>
 {marketing&&<dialog className="cs-extend" ref={extension} onCancel={()=>choose(null)} aria-label="Süreyi uzat">
 <h2>Süreyi uzat</h2><p>Yeni bitiş tarihi revizyon olarak kaydedilir. Tekrar onaya göndermeniz gerekir.</p>
 <label className="cs-field">Yeni bitiş · Türkiye saati<input type="datetime-local" min={extend?.fields.end} value={until} onChange={e=>setUntil(e.target.value)}/></label>
 {error&&<p role="alert">{error}</p>}<div className="cs-line"><button className="btn" onClick={()=>choose(null)}>Vazgeç</button><button className="btn btn-primary" disabled={busy||!extend||until<=extend.fields.end} onClick={()=>extend&&action(extend,'extend')}>Revizyona al</button></div></dialog>}
 {marketing&&<section className="panel studio-list">
 <div className="panel-heading"><div><h2>Kampanya yönetimi</h2><p>Planlama ve iç onay · Gerçek yayın, gönderim ve tahsilat kapalı.</p></div>
 <button className="btn" onClick={()=>archived(!archive)}>{archive?'Aktif kayıtlar':'Arşiv'}</button></div>
 {error&&<p role="alert">{error} <button className="btn" onClick={load}>Yenile</button></p>}
 {busy?<p role="status">Yükleniyor…</p>:rows.length?<div className="table-wrap"><table><thead><tr>{['Kampanya','Partner','Kategori','Bütçe','Durum','İşlemler'].map(h=><th key={h}>{h}</th>)}</tr></thead>
 <tbody>{rows.map(p=><tr key={p.id}><td>{p.fields.name||'İsimsiz taslak'}</td><td>{options.find(o=>o.id===p.fields.partner)?.name}</td><td>{p.fields.category||'—'}</td><td>{money(+p.fields.budget)}</td><td>{p.status}</td><td>
 <button className="btn" onClick={()=>open({plan:p,read:true})}>Detay ve performans</button>
 {editable(p.status)&&<button className="btn" onClick={()=>open({plan:p,read:false})}>Düzenle</button>}
 <select aria-label="Kampanya işlemleri" value="" onChange={e=>{
 const k=e.target.value;
 if(k==='copy')create({...p.fields,filterFrom:source.filters.from,filterTo:source.filters.to,filterChannel:source.filters.channel,step:'0',name:(p.fields.name||'')+' (kopya)'});
 else if(k==='extend'&&editable(p.status))open({plan:{...p,fields:{...p.fields,step:'3'}},read:false});
 else if(k==='extend'){setUntil(p.fields.end);choose(p)}
 else void action(p,k);
 }}><option value="" disabled>Diğer</option><option value="copy">Kopyala</option><option value="template">Şablon olarak kaydet</option>
 {(editable(p.status)||['Planlandı','Duraklatıldı','Onay bekliyor'].includes(p.status))&&<option value="extend">Süreyi uzat</option>}
 {Object.keys(transitions[p.status]||{}).filter(k=>k!=='submit'&&(source.admin||!adminOnly.includes(k))).map(k=><option key={k} value={k}>{labels[k]}</option>)}</select></td></tr>)}</tbody></table></div>:<p>Bu görünümde kampanya yok.</p>}
 {!archive&&index?.counts.filter(s=>['loyal','recovery'].includes(s.id)&&s.count).map(s=><div className="studio-tip" key={s.id}><span><b>{s.name} · {num(s.count)} kullanıcı</b> — {s.id==='loyal'?'Sadakat ödülü planlayın.':'Geri kazanım teklifi hazırlayın.'}</span><button className="btn" onClick={()=>create({mode:'rfm',segments:s.id,goal:goals[s.id==='loyal'?2:1],type:s.id==='loyal'?types[3]:types[0]})}>Kampanya oluştur</button></div>)}
 </section>}
 {editor&&createPortal(<Wizard key={editor.plan.id} {...editor} source={source} partners={options} plans={plans} upsert={upsert} close={()=>open(null)}/>,document.body)}
 </>;
}

type WizardProps=Omit<Props,'marketing'>&Editor&{plans:Plan[];upsert:(p:Plan)=>void;close:()=>void};
function Wizard({source,partners,plans,plan,read,upsert,close}:WizardProps){
 const dialog=useRef<HTMLDialogElement>(null),body=useRef<HTMLDivElement>(null);
 const [f,set]=useState(plan.fields),[step,go]=useState(read?4:Math.max(0,Math.min(4,Math.trunc(Number(plan.fields.step)||0))));
 const [attempt,show]=useState(false),[busy,lock]=useState(false),[msg,status]=useState(''),[error,fail]=useState('');
 const [variant,selectVariant]=useState(false);
 const [branch,newBranch]=useState('');
 const [query,search]=useState(''),[view,preview]=useState('Kart'),[savedName,nameAudience]=useState('');
 const version=useRef(plan.version),pending=useRef(false),saved=useRef(plan.fields);
 const dirty=!read&&saved.current!==f;
 function addBranch(){
   const value=branch.trim().replaceAll('|',' ');
   if(!value)return;
   patch({branchOptions:[...new Set([...list(f.branchOptions),value])].join('|'),branches:[...new Set([...list(f.branches),value])].join('|')});
   newBranch('');
 }
 const partner=partners.find(p=>p.id===f.partner);
 const index=useMemo(()=>audienceIndex({...source,filters:{from:f.filterFrom,to:f.filterTo,channel:f.filterChannel as Channel|'all'}}),[source,f.filterFrom,f.filterTo,f.filterChannel]);
 const a=useMemo(()=>index.measure(f),[index,f]);
 const cost=costs(f);
 const issues=steps.slice(0,4).map((_,i)=>validate(f,i));
 if(a.target===0&&a.matched>0&&list(f.channels).every(c=>['sms','email','push'].includes(c)))issues[3].channels='Seçili kanallar için izinli kişi yok.';
 else if(a.target===0)issues[1].mode='Uygun kişi yok. Kitleyi veya kanalı değiştirin.';
 const errors=attempt?issues[step]||{}:{};
 const patch=(v:Fields)=>{set(old=>({...old,...v}));fail('');status('')};
 const change=(k:string,v:string)=>patch({[k]:v});
 function leave(){
  if(pending.current)return;
  if(!dirty||confirm('Kaydedilmeyen değişiklikler silinsin mi? Kaydedilmiş taslak korunur.'))close();
 }
 useEffect(()=>{
   const d=dialog.current!;d.showModal();
   const before=(e:BeforeUnloadEvent)=>{if(saved.current!==latest.current){e.preventDefault();e.returnValue=true}};
   window.addEventListener('beforeunload',before);
   return ()=>{d.close();window.removeEventListener('beforeunload',before)};
 },[]);
 const latest=useRef(f);latest.current=f;
 async function save(action:string,exit=false){
   if(pending.current||read)return;
   if(!partner){fail('Kaydetmek için partner seçin.');return}
   if(action==='audience'&&!savedName.trim()){fail('Kitleye bir ad verin.');return}
   pending.current=true;lock(true);status('Kaydediliyor…');fail('');
   try{
     const audience=action==='audience';
     const fields=audience?{partner:f.partner,name:savedName,...Object.fromEntries(audienceKeys.map(k=>[k,f[k]||'']))}:f;
     const p=await post({fields,id:audience?crypto.randomUUID():plan.id,version:audience?0:version.current,action});
     upsert(p);
     if(!audience){version.current=p.version;saved.current=f}
     status(audience?'Hedef kitle kaydedildi':latest.current===f?'Kaydedildi':'Değişiklik var');
     if(exit&&latest.current===f){close();requestAnimationFrame(()=>window.dispatchEvent(new Event('campaign:list')))}
   }catch(e){fail((e as Error).message);status('')}
   finally{pending.current=false;lock(false)}
 }
 useEffect(()=>{
   if(!dirty||!partner||busy||error)return;
   const timer=setTimeout(()=>void save('save'),1400);
   return ()=>clearTimeout(timer);
 },[f,busy,dirty,error]);
 function move(next:number){
   if(next>step){
     const invalid=issues.findIndex((e,i)=>i<next&&Object.keys(e).length);
     if(invalid!==-1){
       go(invalid);show(true);
       requestAnimationFrame(()=>{const el=dialog.current?.querySelector<HTMLElement>('[aria-invalid=true]');el?.focus();el?.scrollIntoView({block:'center'})});
       return;
     }
   }
   if(next===5){void save('submit',true);return}
   go(next);change('step',String(next));show(false);
   body.current?.scrollTo(0,0);body.current?.querySelector('main')?.scrollTo(0,0);body.current?.focus();
 }
 const warn=(k:string)=>errors[k]&&<small role="alert">{errors[k]}</small>;
 const input=(k:string,label:string,type='text',max=120,hint='')=>{
   const props={value:f[k]||'',maxLength:max,placeholder:hint,'aria-invalid':!!errors[k],onChange:(e:{target:{value:string}})=>change(k,e.target.value)};
   return <label className="cs-field" key={k}><span>{label}{['title','description'].includes(k)||/Body|Title/.test(k)?<small>{props.value.length}/{max}</small>:null}</span>
    {type==='area'?<textarea {...props} rows={3}/>:<input {...props} type={type} min={type==='number'?0:undefined} step={type==='number'?'any':undefined}/>}{warn(k)}</label>;
 };
 const amount=(k:string,l:string)=>input(k,l,'number');
 const select=(k:string,label:string,choices:string[],ids=choices)=><label className="cs-field">{label}<select value={f[k]||''} aria-invalid={!!errors[k]} onChange={e=>patch({[k]:e.target.value,...(k==='city'?{district:''}:{})})}><option value="">Seçin</option>{choices.map((x,i)=><option key={ids[i]} value={ids[i]}>{x}</option>)}</select>{warn(k)}</label>;
 const check=(k:string,label:ReactNode,value?:string)=><label className="cs-check" key={value||k}><input type="checkbox" checked={value?list(f[k]).includes(value):!!f[k]} onChange={()=>patch({[k]:value?toggle(f[k],value):f[k]?'':'1',...(k==='channels'?{notify:''}:{})})}/>{label}</label>;
 const tiles=(k:string,choices:string[],icons:typeof Heart[])=><><div className="cs-tiles">{choices.map((x,i)=>{
   const Icon=icons[i];return <button key={x} aria-invalid={!!errors[k]} aria-pressed={f[k]===x} onClick={()=>patch({[k]:x,...(k==='type'?{minimum:'',cap:'',conditions:'',products:'',except:'',only:''}:{})})}><Icon size={17}/>{x}</button>
 })}</div>{warn(k)}</>;
 const segmentList=(k:string)=><><div className="cs-pair">{index.counts.map(s=>check(k,s.name+' · '+num(s.count),s.id))}</div>{warn(k)}</>;
 const channels=list(f.channels) as Channel[];
 const direct=channels.filter(c=>['push','sms','email'].includes(c));
 const upload=async(file?:File)=>{
   if(!file)return;
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024){fail('5 MB altında PNG, JPG veya WebP seçin.');return}
   try{
     const img=await createImageBitmap(file);
     const canvas=document.createElement('canvas'),ratio=Math.min(1,960/Math.max(img.width,img.height));
     canvas.width=Math.round(img.width*ratio);canvas.height=Math.round(img.height*ratio);
     canvas.getContext('2d')!.drawImage(img,0,0,canvas.width,canvas.height);img.close();
     const image=canvas.toDataURL('image/webp',.75);
     if(image.length>360000||image==='data:,')throw Error();
     change('image',image);
   }catch{fail('Görsel okunamadı veya çok büyük. Daha küçük bir görsel seçin.')}
 };
 const city=[...new Set(source.users.map(u=>u.location?.province||'').filter(Boolean))].sort();
 const towns=[...new Set(source.users.filter(u=>u.location?.province===f.city).map(u=>u.location?.district||'').filter(Boolean))];
 const communities=partners.filter(p=>p.type==='community');
 const t=types.indexOf(f.type);
 const card=()=> <div className="cs-card">
 {f.image&&<img src={f.image} alt="Kampanya görseli"/>}
 <div><div className="cs-line"><b>{partner?.name||'Partner'}</b><Bookmark size={17}/></div>
 <strong>{benefit(f)}</strong><h3>{(f.ab&&variant?f.variantTitle:f.title)||'Kampanya başlığı'}</h3><p>{f.description||'Avantajınız burada görünecek.'}</p>
 {view==='Detay'&&<p>{f.conditions||terms(f)} {f.method===methods[1]?f.code:''}</p>}
 <small>{f.end?f.end.replace('T',' ')+' tarihine kadar':'Bitiş belirlenmedi'} · {f.quota} kullanım</small>
 <button className="btn" onClick={()=>preview(view==='Kart'?'Detay':'Kart')}>{view==='Kart'?'Kampanyayı incele':'Karta dön'}</button></div></div>;

 const programs=plans.filter(p=>p.status==='Şablon'&&(!f.partner||p.fields.partner===f.partner));
 const savedGroups=plans.filter(p=>p.status==='Kitle'&&p.fields.partner===f.partner);
 const modeName=({all:'Tüm uygun kullanıcılar',rfm:'RFM segmentleri',custom:'Özel hedef kitle'} as Fields)[f.mode];
 const summary=[
 [f.name,partner?.name,f.category,f.goal,f.scope==='specific'?list(f.branches).join(', '):'Tüm şubeler',f.title,f.description,f.ab&&'B başlığı · '+f.variantTitle],
 [modeName,...index.counts.filter(s=>f.mode==='rfm'&&list(f.segments).includes(s.id)).map(s=>s.name),f.mode==='custom'&&[f.city,f.district,f.verified,f.favorite&&'Favoriler',f.used&&'Kullananlar',f.inactive&&f.inactive+' gündür pasif',f.active,f.follow].filter(Boolean).join(', '),f.permissionOnly&&'Yalnızca izinli kullanıcılar',f.noUse&&'Önceki kullanımlar hariç',...index.counts.filter(s=>list(f.exclude).includes(s.id)).map(s=>s.name+' hariç'),num(plan.target??a.target)+' uygun kişi'],
 [benefit(f),f.conditions||terms(f),f.method,f.method===methods[1]&&f.code,f.quota+' kullanım',f.daily&&f.daily+' günlük',f.wait&&f.wait+' saat ara',f.stop&&'Kotada durdur'],
 [channels.map(c=>channelNames[c]).join(', '),f.when==='now'?'Hemen':f.start?.replace('T',' '),f.end?.replace('T',' '),list(f.days).join(', '),f.from+' – '+f.until,f.repeat&&'Haftalık tekrar',f.dailyBudget&&'Günlük '+money(+f.dailyBudget),f.maximum&&'Bütçe sınırı '+money(+f.maximum),f.limit&&'İndirim limiti '+money(+f.limit),f.stopBudget&&'Bütçede durdur',direct.length>0&&f.notify,'Tanıtım '+money(+f.budget),'Azami toplam '+money(cost.total)]
 ];
 const stat=(label:string,value:ReactNode)=><div className="cs-line" key={label}><span>{label}</span><b>{value}</b></div>;
 const selected=direct.includes(view as Channel)?view:'';
 const personalize=(s='')=>s.replaceAll('{isletme_adi}',partner?.name||'İşletme').replaceAll('{ad}','Örnek kullanıcı').replaceAll('{indirim_orani}',[0,4].includes(t)?f.rate:'—').replaceAll('{kampanya_kodu}',f.code||'—').replaceAll('{bitis_tarihi}',f.end||'—');
 return <dialog ref={dialog} className="cs" aria-labelledby="cs-title" onCancel={e=>{e.preventDefault();leave()}}>
 <div className="cs-wrap">
 <header><div className="cs-line"><h2 id="cs-title">{read?'Kampanya detayı':version.current?'Kampanya düzenle':'Kampanya oluştur'}</h2>
 <span role="status">{msg||(dirty&&!partner?'Kayıt için partner seçin':dirty?'Değişiklik var':plan.status)}</span><button aria-label="Kapat" onClick={leave}><X size={20}/></button></div>
 {!read&&<nav aria-label="Kampanya adımları">{steps.map((s,i)=><button key={s} aria-current={i===step?'step':undefined} onClick={()=>move(i)}><b>{i<step?<Check size={15}/>:('0'+(i+1))}</b><span>{s}</span></button>)}</nav>}</header>
 <div className="cs-body" ref={body} tabIndex={-1}><main>
 {plan.note&&<p className="cs-note">İnceleme notu · {plan.note}</p>}
 <h3>{read?plan.status:steps[step]}</h3>
 {step===0&&<>
 <label className="cs-field">Şablon<select value="" onChange={e=>{
   const id=e.target.value;
   if(!id)return;
   if((f.name||f.title)&&!confirm('Mevcut alanlar şablonla değiştirilsin mi?'))return;
   const base=blank(source,f.partner),item=templates[Number(id)],custom=programs.find(p=>p.id===id);
   const next=custom?{...custom.fields,partner:custom.fields.partner,step:'0',filterFrom:base.filterFrom,filterTo:base.filterTo,filterChannel:base.filterChannel}:item?{...base,goal:goals[8],category:'Yiyecek',name:item[0],title:item[0],description:item[0]+' fırsatından kampanya süresince yararlan.',...item[1]}:base;
   if(f.mode==='rfm'&&f.segments&&id!=='blank'){next.mode='rfm';next.segments=f.segments}set(next);show(false);fail('');
 }}><option value="">Hazır şablon seçin (isteğe bağlı)</option><option value="blank">Sıfırdan başla</option>{templates.map(([n],i)=><option key={n} value={i}>{n}</option>)}{programs.map(p=><option key={p.id} value={p.id}>{p.fields.name}</option>)}</select></label>
 {input('name','Kampanya adı · yalnızca CRM','text',100,'Örn. Bahar dönemi / kahve')}
 {input('title','Kampanya başlığı','text',80,'İkinci kahven bizden')}
 {input('description','Açıklama','area',600,'Örn. Hafta içi filtre kahve alana ikinci kahve hediye.')}
 {check('ab','Başlık için A/B testi planla')}
 {f.ab&&<>{input('variantTitle','B başlığı','text',80)}<p>Planlanan dağılım %50 / %50. Deney servisi bağlı değil, kullanıcı ataması yapılmaz.</p></>}
 {source.admin&&<label className="cs-field">Partner ara<input type="search" placeholder="İşletme veya topluluk adı" value={query} onChange={e=>search(e.target.value)}/></label>}
 <div className="cs-pair"><label className="cs-field">İşletme / Partner<select aria-invalid={!!errors.partner} value={f.partner} onChange={e=>patch({partner:e.target.value,branches:'',branchOptions:''})}><option value="">Seçin</option>
 {['business','community'].map(type=><optgroup key={type} label={type==='business'?'İşletmeler':'Topluluklar'}>{partners.filter(p=>p.type===type&&(p.id===f.partner||p.name.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr')))).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}</select>{warn('partner')}</label>
 {select('category','Kategori',categories)}
 {select('scope','Şube kapsamı',['Tüm şubeler','Belirli şubeler'],['all','specific'])}
 </div>
 {f.scope==='specific'&&<><div className="cs-line"><input aria-label="Şube adı" aria-invalid={!!errors.branches} value={branch} maxLength={70} placeholder="Şube adı" onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addBranch()}}} onChange={e=>newBranch(e.target.value)}/><button className="btn" onClick={addBranch}>Şube ekle</button></div>
 <div className="cs-days">{list(f.branchOptions).map(b=>check('branches',b,b))}</div>{warn('branches')}<p>Şube dizini bağlı değil. Bu kampanya için şube adlarını ekleyip seçebilirsiniz.</p></>}
 <h4>Kampanya amacı</h4>{tiles('goal',goals,[UserPlus,RotateCcw,Heart,Repeat,Clock,Gift,CalendarDays,Megaphone,TrendingUp])}
 <label className="cs-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void upload(e.dataTransfer.files[0])}}><Upload size={18}/>{f.image?'Görseli değiştir':'Görsel seç veya buraya bırak'} · JPG, PNG, WebP · 5 MB<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>void upload(e.target.files?.[0])}/></label>
 {f.image&&<button className="btn" onClick={()=>change('image','')}>Görseli kaldır</button>}
 </>}
 {step===1&&<>
 <p>Analiz dönemi · {f.filterFrom} – {f.filterTo} · {f.filterChannel==='all'?'Tüm kanallar':channelNames[f.filterChannel as Channel]}</p>
 <label className="cs-field">Kayıtlı hedef kitleler<select value="" onChange={e=>{const group=savedGroups.find(p=>p.id===e.target.value);if(group)patch(Object.fromEntries(audienceKeys.map(k=>[k,group.fields[k]||''])))}}><option value="">{savedGroups.length?'Kitle seçin':'Bu partner için kayıt yok'}</option>{savedGroups.map(p=><option key={p.id} value={p.id}>{p.fields.name}</option>)}</select></label>
 {select('mode','Kitle seçimi',['Tüm uygun kullanıcılar','RFM segmentine göre','Özel hedef kitle'],['all','rfm','custom'])}
 {f.mode==='rfm'&&segmentList('segments')}
 {f.mode==='custom'&&<>
 <div className="cs-pair">{city.length>0&&<>{select('city','İl',city)}{select('district','İlçe',towns)}</>}
 {select('verified','Doğrulama durumu',['Doğrulanmış','Beklemede','Reddedildi'])}
 {input('active','Son aktivite · en erken','date')}{amount('inactive','En az kaç gündür pasif?')}
 {communities.length>0&&select('follow','Topluluğu takip edenler',communities.map(p=>p.name),communities.map(p=>p.id))}</div>
 {check('used','Daha önce kampanya kullananlar')}{check('favorite','Partner içeriğini kaydedenler')}
 <p>Aktivite son geçerli uygulama olayına göre hesaplanır. Fiziksel ziyaret ve satış bilgisi yok.</p>
 </>}
 <h4>Hariç tut</h4>{source.admin&&check('permissionOnly','Hiçbir iletişim izni olmayanlar')}{check('noUse','Daha önce herhangi bir kampanya kullananlar')}
 {segmentList('exclude')}
 <p>SMS, e-posta ve push için ilgili kanal izni zorunludur. Teslimat geçmişi olmadığı için son 7 gün kontrol edilemez.</p>
 <div className="cs-line"><input aria-label="Kitle adı" placeholder="Kitle adı" value={savedName} maxLength={80} onChange={e=>nameAudience(e.target.value)}/><button className="btn" disabled={busy} onClick={()=>save('audience')}>Kitleyi kaydet</button></div>
 </>}
 {step===2&&<>
 {tiles('type',types,[Percent,Ticket,ShoppingBag,Gift,Tags,ShoppingCart,Star,Utensils,CalendarCheck,Megaphone])}
 <div className="cs-pair">
 {[0,4].includes(t)&&amount('rate','İndirim oranı (%)')}
 {[1,5].includes(t)&&amount('amount','İndirim (TL)')}
 {t===2&&<>{input('buy','Satın alınacak ürün')}{amount('buyQty','Gerekli adet')}{amount('giftQty','Hediye adedi')}</>}
 {[2,3].includes(t)&&input('gift','Hediye ürün')}
 {t===6&&amount('points','Kazanılan puan')}
 {t!==9&&<>{amount('minimum','Minimum sepet (TL)')}{![1,5].includes(t)&&amount('cap','Kullanım başına azami maliyet (TL)')}{input('products','Ürünler / avantaj kapsamı')}{input('except','Hariç tutulan ürünler')}</>}
 </div>
 <h4>Kullanım sınırları</h4><div className="cs-pair">
 {amount('quota','Toplam kullanım kotası')}{amount('daily','Günlük kota')}{amount('per','Kişi başı hak')}{amount('wait','Bekleme süresi (saat)')}
 {check('first','İlk alışverişe özel')}{check('combine','Diğer tekliflerle birleşebilir')}{t!==9&&check('only','Sadece belirli ürünler')}{check('stop','Stok veya kota bitince durdur')}
 {select('method','Kullanım yöntemi',methods)}{f.method===methods[1]&&input('code','Kampanya kodu','text',30,'BAHAR20')}</div>
 <p>Kod ve QR doğrulama servisi bağlı değil. Kullanım yöntemi plan olarak saklanır.</p>
 <div className="cs-note">{terms(f)}</div><button className="btn" onClick={()=>change('conditions',terms(f))}>Özeti koşullara aktar</button>
 {input('conditions','Kampanya koşulları','area',1500,'Boşsa otomatik özet kullanılır.')}
 </>}
 {step===3&&<>
 <p>Kanallar yalnızca planlama için. Uygun kişi sayısı teslimat tahmini değildir. Ücret tarifesi yoksa kendi kanal giderinizi girin.</p>
 {campaignChannels.map(c=><div key={c} className="cs-channel">
 {check('channels',<span>{channelNames[c]}<small>{num(a.reach(c))} uygun · {c==='organic'?'Ücretsiz':'Tarife yok'} · Bağlı değil</small></span>,c)}
 {channels.includes(c)&&c!=='organic'&&<div>{amount('cost_'+c,'Gider (TL)')}<small>{f['cost_'+c]&&a.reach(c)?money(+f['cost_'+c]/a.reach(c)!)+' / kişi':'Birim belirsiz'}</small></div>}
 </div>)}{warn('channels')}
 {direct.map(c=><div key={c}><h4>{channelNames[c]}</h4>
 {c!=='sms'&&input(c+'Title','Bildirim başlığı','text',80)}
 {input(c+'Body','Bildirim metni','area',c==='sms'?160:600)}
 <div className="cs-tags">{['ad','isletme_adi','indirim_orani','kampanya_kodu','bitis_tarihi'].map(x=><button key={x} onClick={()=>{change(c+'Body',((f[c+'Body']||'')+'{'+x+'}').slice(0,c==='sms'?160:600));preview(c)}}>{'{'+x+'}'}</button>)}</div>
 {input(c+'Url','Yönlendirme bağlantısı','url',500,'https://…')}</div>)}
 <h4>Zamanlama · Türkiye saati</h4>
 <div className="cs-pair">{select('when','Başlangıç',['Hemen (onay sonrası)','İleri tarihli'],['now','later'])}
 {f.when!=='now'&&input('start','Başlangıç zamanı','datetime-local')}
 {input('end','Bitiş zamanı','datetime-local')}{direct.length>0&&input('notify','Bildirim zamanı','datetime-local')}</div>
 <div className="cs-days">{days.map(d=>check('days',d,d))}</div>{warn('days')}
 <div className="cs-pair">{input('from','Geçerli saat · başlangıç','time')}{input('until','Geçerli saat · bitiş','time')}</div>
 {check('repeat','Haftalık tekrarı planla (otomasyon bağlı değil)')}
 <h4>Bütçe · TL</h4><div className="cs-pair">
 {amount('budget','Tanıtım bütçesi')}{amount('dailyBudget','Günlük tanıtım bütçesi')}{amount('limit','İndirim maliyet limiti')}{amount('maximum','Maksimum toplam maliyet')}</div>
 {check('stopBudget','Bütçe bitince durdur')}
 </>}
 {step===4&&<>
 {summary.map((items,i)=><section key={i} className="cs-review"><div className="cs-line"><b>{steps[i]}</b>{!read&&<button className="btn" onClick={()=>move(i)}>Düzenle</button>}</div><p>{items.filter(Boolean).join(' · ')}</p></section>)}
 {direct.map(c=><section key={c} className="cs-review"><b>{channelNames[c]}</b><p>{f[c+'Title']} {f[c+'Body']} {f[c+'Url']}</p></section>)}
 {read&&<><h4>Performans</h4><p>Bu plana bağlı yayın veya kullanım olayı yok. Erişim, dönüşüm ve gerçekleşen maliyet ölçülmedi.</p></>}
 <p className="cs-note">İç onay kaydı oluşturulur. Kampanya yayınlanmaz, bildirim gönderilmez ve ödeme yapılmaz.</p>
 </>}
 </main><aside><h4>Canlı önizleme</h4>
 {f.ab&&<button className="btn" onClick={()=>selectVariant(!variant)}>{variant?'A':'B'} başlığını göster</button>}
 <select aria-label="Önizleme türü"  value={selected||(['Kart','Detay'].includes(view)?view:'Kart')} onChange={e=>preview(e.target.value)}><option>Kart</option><option>Detay</option>{direct.map(c=><option key={c} value={c}>{channelNames[c]}</option>)}</select>
 {selected?<div className="cs-note"><b>{personalize(f[selected+'Title'])}</b><p>{personalize(f[selected+'Body'])}</p>{f[selected+'Url']}</div>:card()}
 <h4>Hedef kitle</h4>
 {stat('Toplam kullanıcı',num(a.total))}{stat('Filtreye uygun',num(a.matched))}{stat('Hariç tutulan',num(a.excluded))}{stat('Uygun kitle',num(a.target))}
 {a.target===null&&<p>Kanal izni veya kanal seçimi doğrulanamadı.</p>}
 <h4>Bütçe özeti</h4>{stat('Tanıtım',money(+f.budget))}{stat('Kanal giderleri',channels.some(c=>c!=='organic'&&!f['cost_'+c])?'Eksik tarife':money(cost.promotion))}{stat('Kullanım kotası',f.quota)}{stat('Kullanım başına üst sınır',money(cost.unit))}{stat('Azami indirim maliyeti',money(cost.discount))}{stat('Azami toplam',money(cost.total))}
 <p>Kota tamamen kullanılırsa. Tarife ve satış verisi yok.</p>
 {!read&&<div className="cs-note">{issues.every(e=>!Object.keys(e).length)?'İç onaya hazır':issues.map((e,i)=>Object.keys(e).length?<button key={i} onClick={()=>move(i)}>{steps[i]} · {Object.keys(e).length} eksik veya hatalı</button>:null)}</div>}
 </aside></div>
 {error&&<p role="alert" className="cs-error">{error}</p>}
 <footer><button className="btn" disabled={busy} onClick={leave}>{read?'Kapat':'Vazgeç'}</button>
 {!read&&<><button className="btn" disabled={busy} onClick={()=>save('save',true)}>Taslak olarak kaydet</button><span/>
 {step>0&&<button className="btn" disabled={busy} onClick={()=>move(step-1)}>Geri</button>}
 <button className="btn btn-primary" disabled={busy} onClick={e=>{if(e.detail<2)move(step+1)}}>{step===4?'Onaya gönder':'Devam et'}<ChevronRight size={16}/></button></>}</footer>
 </div></dialog>
}
