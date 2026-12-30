import { useRef, useState, type FormEvent } from 'react';
import logo from './gelsene-app-icon.png';
import { request } from './shell';
import { interests, type IntakeKind } from './intake';

const fieldClass='min-h-11 w-full rounded border border-crm-line bg-white px-3 py-2 text-sm';
const submitClass='min-h-11 rounded bg-crm-orange px-4 font-semibold text-[#19191d] disabled:opacity-60';

export function VisitorIntake({kind}:{kind:IntakeKind}){
  const registration=kind==='registration';
  const requestId=useRef(crypto.randomUUID());
  const [busy,setBusy]=useState(false);
  const [receipt,setReceipt]=useState('');
  const [error,setError]=useState('');

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy)return;
    const form=new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try{
      const result=await request<{id:string}>(registration?'public/registrations':'public/contact',{
        requestId:requestId.current,
        name:form.get('name'),email:form.get('email'),topic:form.get('topic'),
        message:form.get('message'),website:form.get('website'),acknowledged:form.get('acknowledged')==='on',
      });
      setReceipt(result.id);
    }catch(error){setError((error as Error).message);}
    finally{setBusy(false);}
  }

  return <main className="min-h-dvh bg-crm-surface p-4 sm:p-8">
    <div className="mx-auto max-w-2xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-crm-line pb-4">
        <div className="flex items-center gap-3"><img src={logo} alt="" width={40} height={40}/><strong className="text-lg">gelsene.</strong></div>
        <nav className="flex flex-wrap items-center gap-3 text-sm font-semibold" aria-label="Ziyaretçi sayfaları">
          <a href="/on-kayit" aria-current={registration?'page':undefined}>Ön kayıt</a>
          <a href="/iletisim" aria-current={!registration?'page':undefined}>İletişim</a>
          <a href="/">CRM girişi</a>
        </nav>
      </header>
      <h1 className="font-display text-5xl font-bold">{registration?'Bandırma pilotuna ön kayıt':'GELSENE’ye ulaş'}</h1>
      <p className="mt-3 mb-6 max-w-prose text-sm text-crm-muted">
        {registration?'İlgilendiğin keşif alanını seç ve bir pilot ön kayıt numarası al.':'Pilotla ilgili bir soru veya geri bildirim bırak.'}
      </p>
      {receipt?<section className="rounded border border-crm-line bg-white p-6" role="status">
        <h2 className="font-display text-3xl font-bold">Kaydın alındı.</h2>
        <p className="mt-2 text-sm">Takip numaran <strong className="break-all">{receipt}</strong>.</p>
        <button className="btn mt-5" type="button" onClick={()=>{requestId.current=crypto.randomUUID();setReceipt('');}}>Yeni kayıt</button>
      </section>:<form className="grid gap-4 rounded border border-crm-line bg-white p-5 sm:p-6" onSubmit={submit}>
        <label className="grid gap-1 text-sm font-semibold">Test adı<input className={fieldClass} name="name" placeholder="Pilot Katılımcı 01" required maxLength={80} autoComplete="off"/></label>
        <label className="grid gap-1 text-sm font-semibold">Test e-postası<input className={fieldClass} name="email" type="email" placeholder="pilot@example.com" maxLength={254} required aria-describedby="test-email" autoComplete="off"/></label>
        <p className="-mt-2 text-xs text-crm-muted" id="test-email">Bu yerel pilotta example.com, example.org veya example.net adresi kullan.</p>
        {registration?<label className="grid gap-1 text-sm font-semibold">İlgi alanı<select name="topic" className={fieldClass} required defaultValue="">
          <option value="" disabled>Bir alan seç</option>{interests.map(interest=><option key={interest}>{interest}</option>)}
        </select></label>:<>
          <label className="grid gap-1 text-sm font-semibold">Konu<input name="topic" className={fieldClass} required maxLength={140}/></label>
          <label className="grid gap-1 text-sm font-semibold">Mesaj<textarea name="message" className={fieldClass} rows={4} required maxLength={1500}/></label>
        </>}
        <div hidden><input name="website" tabIndex={-1} autoComplete="off" aria-label="Boş bırakın"/></div>
        <label className="flex items-start gap-2 text-sm"><input name="acknowledged" type="checkbox" required className="mt-1"/> Test kaydının yerel CRM’de saklanacağını ve yetkili ekip tarafından görüleceğini anladım.</label>
        {error&&<p className="text-sm text-crm-accent" role="alert">{error}</p>}
        <button className={submitClass} disabled={busy}>{busy?'Kaydediliyor…':registration?'Ön kayıt oluştur':'Mesajı kaydet'}</button>
      </form>}
    </div>
  </main>;
}

const stamp=new Intl.DateTimeFormat('tr-TR',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Istanbul'});

const reviewStates=['Beklemede','Doğrulanmış','Reddedildi'];
const programs=['Bilgisayar Mühendisliği','İşletme','Yönetim Bilişim Sistemleri','Uluslararası Ticaret'];
type ReviewProps={admin:boolean;students:{id:number;label:string;verified:string}[];school:string;onReview:(id:number,status:string)=>void};
export function WebInbox({admin,students,school,onReview}:ReviewProps){
  const [documentSearch,setDocumentSearch]=useState('');
  const [filter,setFilter]=useState('');
  const [page,setPage]=useState(0);
  const [preview,setPreview]=useState<number|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const query=documentSearch.trim().toLocaleLowerCase('tr');
  const counts=reviewStates.map(state=>students.filter(s=>s.verified===state).length);
  const [pending,approved,rejected]=counts.map(n=>n.toLocaleString('tr-TR'));
  const matches=students.filter(student=>(!filter||student.verified===filter)&&(student.label.toLocaleLowerCase('tr').includes(query)||String(student.id).includes(query)));
  matches.sort((a,b)=>Number(b.verified==='Beklemede')-Number(a.verified==='Beklemede')||b.id-a.id);
  const pages=Math.max(1,Math.ceil(matches.length/10)),active=Math.min(page,pages-1);
  function reset(){setPage(0);setPreview(null)}
  async function decide(id:number,decision:string){
    if(busy||!admin)return;
    setBusy(true);setError('');
    try{
      const result=await request<{id:number;verified:string}>('document-reviews',{id,decision});
      setPreview(null);onReview(result.id,result.verified);
    }catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  if(!admin)return <p role="alert" className="panel">Bu sayfa yalnızca yönetici rolüne açıktır.</p>;
  return <div className="grid gap-4">
    <header className="page-heading">
      <div><h1>Belge İnceleme</h1><p>Öğrenci belgelerini inceleyin, onaylayın veya reddedin.</p></div>
      <div className="heading-actions flex-wrap">
        <a className="btn" href="/on-kayit">Ön kayıt formu</a>
      </div>
    </header>
      <div className="document-summary" aria-label="Belge doğrulama özeti"><span className="pending"><small>Beklemede</small><strong>{pending}</strong><i>İnceleme bekliyor</i></span><span className="approved"><small>Onaylandı</small><strong>{approved}</strong><i>Doğrulandı</i></span><span className="rejected"><small>Reddedildi</small><strong>{rejected}</strong><i>İşlem gerekli</i></span></div>
      <div className="review-tools"><label className="grid w-full max-w-xs gap-1 text-sm font-semibold">Öğrenci ara<input className={fieldClass} value={documentSearch} onChange={event=>{reset();setDocumentSearch(event.target.value)}} placeholder="Ad veya öğrenci numarası"/></label>
      <label className="grid gap-1 text-sm font-semibold">Belge durumu<select className={fieldClass} value={filter} onChange={event=>{reset();setFilter(event.target.value)}}>
        <option value="">Tüm durumlar</option>{reviewStates.map((state,i)=><option key={state} value={state}>{i===1?'Onaylandı':state}</option>)}
      </select></label>
      <span role="status">{matches.length.toLocaleString('tr-TR')} öğrenci</span>
      <div><button className="btn" disabled={!active} onClick={()=>{setPreview(null);setPage(active-1)}}>Önceki</button>
      <span>{active+1} / {pages}</span>
      <button className="btn" disabled={active+1>=pages} onClick={()=>{setPreview(null);setPage(active+1)}}>Sonraki</button></div></div>
      {error&&<p role="alert">{error}</p>}
      {matches.length===0?<p className="panel">Aramanızla eşleşen öğrenci bulunamadı.</p>:<div className="grid gap-3">{matches.slice(active*10,active*10+10).map(student=>{
        const status=student.verified==='Doğrulanmış'?'Onaylandı':student.verified;
        return <article key={student.id} className="panel student-document-card">
          <div><p className="text-xs text-crm-muted">Öğrenci no: {student.id} · Öğrenci belgesi</p><h2>{student.label}</h2><span className={'document-status '+(status==='Onaylandı'?'approved':status==='Reddedildi'?'rejected':'pending')}>{status}</span></div>
          <div className="student-document-actions"><button className="btn" type="button" aria-expanded={preview===student.id} onClick={()=>setPreview(preview===student.id?null:student.id)}>{preview===student.id?'Önizlemeyi kapat':'Belgeyi görüntüle'}</button>{status==='Beklemede'&&<><button className="btn btn-document-approve" type="button" disabled={busy} onClick={()=>decide(student.id,'Doğrulanmış')}>Onayla</button><button className="btn btn-document-reject" type="button" disabled={busy} onClick={()=>decide(student.id,'Reddedildi')}>Reddet</button></>}</div>
          {preview===student.id&&<section className="sample-document" aria-label={student.label+' öğrenci belgesi'}>
            <strong>ÖRNEK · RESMÎ GEÇERLİLİĞİ YOKTUR</strong>
            <h3>Öğrenci Belgesi</h3>
            <dl>
              <dt>Öğrenci</dt><dd>{student.label}</dd>
              <dt>Öğrenci numarası</dt><dd>{student.id}</dd>
              <dt>Üniversite</dt><dd>{school}</dd>
              <dt>Program</dt><dd>{programs[student.id%4]}</dd>
              <dt>Öğrenim düzeyi</dt><dd>Lisans · {1+Math.floor(student.id/4)%4}. sınıf</dd>
              <dt>Öğrencilik durumu</dt><dd>Aktif</dd>
            </dl>
            <p>Bu belge GELSENE CRM demosu için kurgusal verilerle oluşturulmuştur.</p>
          </section>}
        </article>;
      })}</div>}
  </div>;
}
