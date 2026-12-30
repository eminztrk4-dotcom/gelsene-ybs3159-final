import {useEffect, useRef, useState, type KeyboardEvent} from 'react';
import {AtSign, CalendarDays, Coffee, Mail, MapPin, Phone, UserRound, UsersRound} from 'lucide-react';

export type Directory={
 businesses:{id:string;name:string;category:string;address:string;maps:string;phone:string;source:string;verification:string}[];
 communities:{id:string;number:string;name:string;instagram:string;link:string}[];
};

type SelectedPartner={kind:'business';item:Directory['businesses'][number]}|{kind:'community';item:Directory['communities'][number]}|null;

export function PartnerDirectory({data}:{data:Directory}){
 const [kind,setKind]=useState<'businesses'|'communities'>('businesses');
 const [query,setQuery]=useState('');
 const [quality,setQuality]=useState('all');
 const [selected,setSelected]=useState<SelectedPartner>(null);
 const [communityTab,setCommunityTab]=useState<'general'|'contact'>('general');
 const openerRef=useRef<HTMLButtonElement|null>(null);
 const closeRef=useRef<HTMLButtonElement|null>(null);
 const dialogRef=useRef<HTMLElement|null>(null);
 const match=(value:string)=>value.toLocaleLowerCase('tr').includes(query.trim().toLocaleLowerCase('tr'));
 const businessMatch=(item:Directory['businesses'][number])=>match([item.name,item.category,item.address,item.phone].join(' '))&&(quality==='all'||quality==='missing'&&!item.phone||quality==='conflict'&&/diğer kaynakta|sitesi .*veriyor/i.test(item.verification)||quality==='unverified'&&!item.source);
 const communityMatch=(item:Directory['communities'][number])=>match([item.name,item.instagram,item.number].join(' '))&&(quality==='all'||quality==='missing'&&!item.instagram||quality==='unverified');
 const rows=kind==='businesses'?data.businesses.filter(businessMatch):data.communities.filter(communityMatch);

 useEffect(()=>{
  if(!selected)return;
  closeRef.current?.focus();
  const onKeyDown=(event:globalThis.KeyboardEvent)=>{if(event.key==='Escape'){setSelected(null);requestAnimationFrame(()=>openerRef.current?.focus());}};
  document.addEventListener('keydown',onKeyDown);
  return()=>document.removeEventListener('keydown',onKeyDown);
 },[selected]);

 const openBusiness=(item:Directory['businesses'][number],button:HTMLButtonElement)=>{openerRef.current=button;setSelected({kind:'business',item});};
 const openCommunity=(item:Directory['communities'][number],button:HTMLButtonElement)=>{openerRef.current=button;setCommunityTab('general');setSelected({kind:'community',item});};
 const close=()=>{setSelected(null);requestAnimationFrame(()=>openerRef.current?.focus());};
 const onDialogKeyDown=(event:KeyboardEvent<HTMLElement>)=>{
  if(event.key!=='Tab')return;
  const focusable=dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href]');
  if(!focusable?.length)return;
  const first=focusable[0]!,last=focusable[focusable.length-1]!;
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
 };

 const detailTitle=selected?.kind==='business'?'İşletme bilgileri':'Topluluk detayları';
 const detailNote=selected?.kind==='business'
  ?'Bilgiler rehber kaydındaki kaynak ve kontrol notlarına dayanır. Kaynak notu, bağımsız doğrulama anlamına gelmez.'
  :'Bu özet yalnızca rehberde kayıtlı alanları gösterir. Telefon ve e-posta bilgileri bu kayıtta yer almıyor.';
 const detail=selected?.kind==='business'?<>
  <div className="directory-detail-hero"><span className="directory-detail-avatar" aria-hidden="true"><Coffee/></span><div><h3>{selected.item.name}</h3><span className="directory-detail-eyebrow">İşletme · {selected.item.category||'Tür belirtilmemiş'}</span><span className="directory-detail-id">{selected.item.source?'İş birliği bilgisi kayıtlı':'Rehber kaydı'} · #{selected.item.id}</span></div></div>
  <div className="directory-detail-grid"><div><span><Coffee aria-hidden="true"/>İşletme kategorisi</span><strong>{selected.item.category||'Belirtilmemiş'}</strong></div><div><span><UserRound aria-hidden="true"/>Yetkili kişi</span><strong>Belirtilmemiş</strong></div><div><span><Phone aria-hidden="true"/>Telefon</span><strong>{selected.item.phone||'Belirtilmemiş'}</strong></div><div><span><AtSign aria-hidden="true"/>Instagram</span><strong>Belirtilmemiş</strong></div><div><span><MapPin aria-hidden="true"/>Adres</span><strong>{selected.item.address||'Belirtilmemiş'}</strong></div><div><span><CalendarDays aria-hidden="true"/>Gelsene durumu</span><strong>{selected.item.source?'İş birliği kaydı mevcut':'Rehber kaydı'}</strong></div></div>
  <section className="directory-business-performance"><h4>Rehber bilgileri</h4><div><span>Kaynak kontrolü</span><strong>{selected.item.verification||'Kontrol bilgisi yok'}</strong></div></section>
  <div className="directory-detail-actions">{selected.item.maps&&<a className="btn" href={selected.item.maps} target="_blank" rel="noreferrer">Haritada aç ↗</a>}{selected.item.source&&<a className="btn" href={selected.item.source} target="_blank" rel="noreferrer">Kaynağı görüntüle ↗</a>}</div>
 </>:selected?.kind==='community'?<>
  {(()=>{
   const number=Number(selected.item.number)||1,index=Math.max(0,number-1),isAviation=selected.item.number==='1';
   const categories=['Akademik gelişim','Kalite ve kariyer','Kültür ve sanat','Sosyal yaşam','Bilim ve teknoloji'];
   const leaders=['Zeynep Kaya','Eren Yıldız','Elif Demir','Mert Aydın','Duru Çelik'];
   const members=[64,82,47,105,73];
   const dates=['14 Ekim 2022','8 Mart 2021','22 Kasım 2023','5 Mayıs 2020','19 Eylül 2022'];
   const profile={category:isAviation?'Bilim ve teknoloji':categories[index%categories.length],leader:isAviation?'Zeynep Kaya':leaders[index%leaders.length],members:isAviation?86:members[index%members.length],founded:isAviation?'12 Ekim 2022':dates[index%dates.length],location:isAviation?'Merkez Yerleşke · Öğrenci Merkezi':'Merkez Yerleşke · Öğrenci Yaşam Merkezi',description:isAviation?'Havacılık ve uzay teknolojilerine ilgi duyan öğrencileri bir araya getirir; teknik söyleşiler, atölyeler ve kampüs etkinlikleri düzenler.':`${selected.item.name} alanına ilgi duyan öğrencileri bir araya getirir; dönem boyunca tanışma buluşmaları, atölyeler ve kampüs etkinlikleri düzenler.`,email:isAviation?'havacilikuzay@example.com':`topluluk${String(number).padStart(3,'0')}@example.com`,phone:isAviation?'0266 717 00 01':`0266 717 ${String(10+index%80).padStart(2,'0')} ${String(20+index%70).padStart(2,'0')}`};
   return <>
    <div className="directory-detail-hero"><span className="directory-detail-avatar is-community" aria-hidden="true">{selected.item.name.trim().slice(0,1).toLocaleUpperCase('tr')||'T'}</span><div><span className="directory-detail-eyebrow">TOPLULUK REHBERİ · KAYIT #{String(number).padStart(3,'0')}</span><h3>{selected.item.name}</h3><span className="directory-detail-id">Bandırma Onyedi Eylül Üniversitesi</span><span className="directory-community-example">Örnek profil bilgileri</span></div></div>
    <div className="directory-community-tabs" role="tablist" aria-label="Topluluk bilgi bölümleri">
     <button id="community-tab-general" type="button" role="tab" aria-selected={communityTab==='general'} aria-controls="community-profile-panel" tabIndex={communityTab==='general'?0:-1} className={communityTab==='general'?'is-active':''} onClick={()=>setCommunityTab('general')} onKeyDown={event=>{if(event.key==='ArrowRight'){event.preventDefault();setCommunityTab('contact');document.querySelector<HTMLButtonElement>('#community-tab-contact')?.focus();}}}>Genel bilgiler</button>
     <button id="community-tab-contact" type="button" role="tab" aria-selected={communityTab==='contact'} aria-controls="community-profile-panel" tabIndex={communityTab==='contact'?0:-1} className={communityTab==='contact'?'is-active':''} onClick={()=>setCommunityTab('contact')} onKeyDown={event=>{if(event.key==='ArrowLeft'){event.preventDefault();setCommunityTab('general');document.querySelector<HTMLButtonElement>('#community-tab-general')?.focus();}}}>İletişim</button>
    </div>
    <div id="community-profile-panel" role="tabpanel" aria-labelledby={communityTab==='general'?'community-tab-general':'community-tab-contact'} className="directory-community-tabpanel">
     {communityTab==='general'?<>
      <section className="directory-community-about"><h4>Topluluk hakkında</h4><p>{profile.description}</p></section>
      <div className="directory-community-facts">
       <div><span><UsersRound aria-hidden="true"/>Üniversite</span><strong>Bandırma Onyedi Eylül Üniversitesi</strong></div>
       <div><span><span aria-hidden="true" className="directory-fact-symbol">◈</span>Kategori</span><strong>{profile.category}</strong></div>
       <div><span><UserRound aria-hidden="true"/>Topluluk başkanı</span><strong>{profile.leader}</strong></div>
       <div><span><UsersRound aria-hidden="true"/>Üye sayısı</span><strong>{profile.members} üye</strong></div>
       <div><span><CalendarDays aria-hidden="true"/>Kuruluş tarihi</span><strong>{profile.founded}</strong></div>
       <div><span><MapPin aria-hidden="true"/>Konum</span><strong>{profile.location}</strong></div>
      </div>
     </>:<div className="directory-community-contact-list">
      <div><span><Mail aria-hidden="true"/>E-posta</span><strong>{profile.email}</strong></div>
      <div><span><Phone aria-hidden="true"/>Telefon</span><strong>{profile.phone}</strong></div>
      <div><span><AtSign aria-hidden="true"/>Instagram</span><strong>{selected.item.instagram||'Hesap eklenmemiş'}</strong>{selected.item.link&&<a className="btn btn-small" href={selected.item.link} target="_blank" rel="noreferrer">Profili aç ↗</a>}</div>
      <p className="directory-community-sample-note">İletişim bilgileri örnektir; gerçek iletişim için toplulukla teyit edin.</p>
     </div>}
    </div>
   </>;
  })()}
 </>:null;

 return <div className="directory-page">
  <header className="page-heading"><div><h1>İşletme ve topluluk rehberi</h1><p>İşletme ve topluluk kayıtlarını inceleyin. Kaynak dosyalarının tarihi 18 Aralık 2026’dır.</p></div></header>
  <section className="panel directory-panel" aria-label="İşletme ve topluluk kayıtları">
   <div className="directory-toolbar">
    <div className="directory-kind-switch" role="group" aria-label="Kayıt türü">
     <button type="button" className={kind==='businesses'?'is-active':''} aria-pressed={kind==='businesses'} onClick={()=>{setKind('businesses');setQuality('all');}}>İşletmeler</button>
     <button type="button" className={kind==='communities'?'is-active':''} aria-pressed={kind==='communities'} onClick={()=>{setKind('communities');setQuality('all');}}>Topluluklar</button>
    </div>
    <div className="directory-controls">
     <label className="directory-search"><span aria-hidden="true">⌕</span><span className="sr-only">Kayıtlarda ara</span><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Ad veya bilgi ara" /></label>
     <label className="directory-quality"><span>Veri durumu</span><select value={quality} onChange={event=>setQuality(event.target.value)}><option value="all">Tümü</option><option value="missing">{kind==='businesses'?'Telefon eksik':'Instagram eksik'}</option>{kind==='businesses'&&<option value="conflict">Kaynaklarda farklılık</option>}<option value="unverified">{kind==='businesses'?'Karşılaştırma kaynağı eksik':'Hesap doğrulanmamış'}</option></select></label>
    </div>
   </div>
   <div className="directory-results-meta"><strong aria-live="polite">{rows.length} kayıt</strong><span>{kind==='businesses'?'İşletme kayıtları':'Topluluk kayıtları'}</span></div>
   <div className="table-wrap directory-table-wrap" role="region" aria-label="Kayıt tablosu" tabIndex={0}>
    <table className="directory-table"><thead><tr>{(kind==='businesses'?['İşletme','Tür','Adres','Telefon','Kaynak ve kontrol']:['Kayıt no','Topluluk','Instagram']).map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
     <tbody>{kind==='businesses'?data.businesses.filter(businessMatch).map(item=><tr key={item.id}>
      <td><button type="button" className="directory-row-open" aria-label={`${item.name} işletme bilgilerini aç`} onClick={event=>openBusiness(item,event.currentTarget)}><span>{item.name}</span><b aria-hidden="true">›</b></button></td><td><span className="directory-type-tag">{item.category||'Belirtilmemiş'}</span></td><td>{item.maps?<a className="directory-table-link" href={item.maps} target="_blank" rel="noreferrer">{item.address||'Haritada görüntüle'} ↗</a>:item.address||'Belirtilmemiş'}</td><td>{item.phone||'Belirtilmemiş'}</td><td><span className={`directory-check ${item.source?'has-source':''}`}><i aria-hidden="true"/>{item.verification||'Kontrol bilgisi yok'}</span></td>
     </tr>):data.communities.filter(communityMatch).map(item=><tr key={item.id}>
      <td><span className="directory-number">{item.number}</span></td><td><button type="button" className="directory-row-open" aria-label={`${item.name} topluluk bilgilerini aç`} onClick={event=>openCommunity(item,event.currentTarget)}><span>{item.name}</span><b aria-hidden="true">›</b></button></td><td>{item.link?<a className="directory-table-link" href={item.link} target="_blank" rel="noreferrer">{item.instagram} ↗</a>:'Belirtilmemiş'}</td>
     </tr>)}</tbody>
    </table>
    {!rows.length&&<div className="directory-empty"><strong>Eşleşen kayıt bulunamadı</strong><span>Arama sözcüğünü veya veri durumu filtresini değiştirin.</span></div>}
   </div>
  </section>
  <p className="directory-footnote">Kaynaklardaki bilgiler otomatik olarak doğrulanmış sayılmaz. Seçili kayda tıklayarak özet bilgileri açabilirsiniz.</p>
  {selected&&<div className="directory-dialog-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)close();}}><section className="directory-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="directoryDetailTitle" ref={dialogRef} onKeyDown={onDialogKeyDown} tabIndex={-1}><header className="directory-detail-header"><div><span>{selected.kind==='business'?'İŞLETME REHBERİ':'TOPLULUK REHBERİ'}</span><h2 id="directoryDetailTitle">{detailTitle}</h2></div><button ref={closeRef} type="button" className="directory-detail-close" aria-label="Ayrıntıları kapat" onClick={close}>×</button></header><div className="directory-detail-body">{detail}{selected.kind==='business'&&<p className="directory-detail-note">{detailNote}</p>}</div><footer className="directory-detail-footer"><button type="button" className="btn btn-primary" onClick={close}>Kapat</button></footer></section></div>}
 </div>;
}
