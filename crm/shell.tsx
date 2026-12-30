import { campaignChannels, channelNames } from './models';
import {sections} from './cafe';
import { useEffect, useState } from 'react';
import { Login } from './sign-in-page';
import { Moon, Sun, LayoutDashboard, Inbox, Users, Store, BadgePercent, Megaphone, Headset, ChartNoAxesCombined, ListChecks, ShieldCheck, SlidersHorizontal, PanelLeft, ChevronDown, CalendarDays, RotateCcw, type LucideIcon } from 'lucide-react';
import logo from './gelsene-app-icon.png';
import { pageNames, roleLabels, type Account, type Page } from './access';

export async function request<T>(path:string,payload?:object):Promise<T>{
  const response=await fetch('/api/'+path, payload===undefined?{}:{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
  });
  const result=await response.json();
  if(!response.ok){
    if(response.status===401&&path!=='login')window.dispatchEvent(new Event('crm:signed-out'));
    throw new Error(result.error||'İşlem tamamlanamadı.');
  }
  return result as T;
}
const channels = [['all','Tüm kanallar'],...campaignChannels.map(key=>[key,channelNames[key]])];
const periods = [['pilot','Son 30 pilot günü'],['all','Tüm pilot'],['custom','Özel aralık']];
const navigationGroups: { label: string; items: Page[] }[] = [
  { label: 'GENEL', items: ['overview', 'appActivity', 'analytics'] },
  { label: 'KULLANICI YÖNETİMİ', items: ['customers', 'directory', 'inbox'] },
  { label: 'PAZARLAMA', items: ['marketing','ads'] },
  { label: 'SİSTEM YÖNETİMİ', items: ['service', 'tasks', 'quality'] },
];
const navigationIcons: Record<Page, LucideIcon> = {
  appActivity: Inbox, ads: BadgePercent, directory: Store, overview: LayoutDashboard, inbox: Inbox, customers: Users, events: CalendarDays,
  followers: Users, calendar: CalendarDays, announcements: Megaphone, marketing: Megaphone, service: Headset, analytics: ChartNoAxesCombined, tasks: ListChecks, quality: ShieldCheck,
};
function NavigationIcon({page}: {page: Page}) {
  const Icon = navigationIcons[page];
  return <Icon size={18} strokeWidth={1.8}/>;
}

function FilterSelect({id,label,options}:{id:string;label:string;options:string[][]}){
  return <label className="filter-control select-control"><span>{label}</span><select id={id} defaultValue={options[0]![0]}>
    {options.map(([value,text])=><option key={value} value={value}>{text}</option>)}
  </select><ChevronDown className="filter-icon" size={16} aria-hidden="true"/></label>;
}

function ThemeSwitch(){
 const [dark,setDark]=useState(document.documentElement.dataset.theme==='dark');
 const label=dark?'Açık tema':'Koyu tema';
 return <button type="button" className="btn theme-switch" aria-label={label} title={label} onClick={()=>{
   const next=dark?'light':'dark';
   document.documentElement.dataset.theme=next;
   try{localStorage.setItem('crm-theme',next);}catch{/* Tema bu oturumda geçerli. */}
   setDark(!dark);
 }}>{dark?<Sun size={17}/>:<Moon size={17}/>}<span>{label}</span></button>;
}
try{document.documentElement.dataset.theme=localStorage.getItem('crm-theme')==='dark'?'dark':'light';}
catch{document.documentElement.dataset.theme='light';}

function Workspace({account,pages,signOut}:{account:Account;pages:Page[];signOut:()=>Promise<void>}){
  return <>
    <div className="app-shell min-h-dvh">
      <aside className="sidebar" id="sidebar">
        <div className="brand"><img className="brand-mark" src={logo} width={36} height={36} alt=""/><div><strong>gelsene.</strong><small>OPERASYON MERKEZİ</small></div>
          <button className="icon-btn close-menu" id="closeMenu" aria-label="Menüyü kapat">×</button>
        </div>
        <nav id="navigation" aria-label="Ana menü">
          {account.role==='cafe'&&<div className="nav-group"><div className="workspace-label">İŞLETME</div>
<button className="nav-item" data-page="overview" aria-label="Genel Bakış"><span className="nav-icon"><NavigationIcon page="overview"/></span><span>Genel Bakış</span></button>
{Object.entries(sections).map(([label,Icon])=><button className="nav-item" key={label} data-cafe={label} aria-label={label} title={label}><span className="nav-icon"><Icon size={18}/></span><span>{label}</span></button>)}</div>}
          {(account.role==='community'?[{label:'GENEL',items:['overview','analytics'] as Page[]},{label:'TOPLULUK YÖNETİMİ',items:['events','followers','calendar','announcements'] as Page[]},{label:'PAZARLAMA',items:['marketing'] as Page[]}]:navigationGroups).map(({label, items}) => {
            const visible = items.filter(page => pages.includes(page)&&(account.role!=="cafe"||page!=="overview"));
            if (!visible.length) return null;
            return <div key={label} className="nav-group" role="group" aria-label={label}>
              <div className="workspace-label" aria-hidden="true">{label}</div>
              {visible.map(page => <button key={page} className="nav-item" data-page={page} aria-label={pageNames[page]} title={pageNames[page]}>
                <span className="nav-icon" aria-hidden="true"><NavigationIcon page={page}/></span>
                <span>{pageNames[page]}</span>
              </button>)}
            </div>;
          })}
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-note"><div className="note-dot"></div><small>Sentetik demo verisi</small></div></div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button className="icon-btn menu-toggle" id="menuToggle" aria-label="Menüyü aç veya daralt"><PanelLeft size={18}/></button>
          <div className="breadcrumbs"><span>{account.role==='cafe'?'İşletme':account.role==='community'?'Topluluk':'Yönetici'}</span><b>/</b><strong id="breadcrumb">{pageNames[pages[0]!]}</strong></div>
          <div className="topbar-right"><ThemeSwitch/>{account.partnerId?.startsWith('DEMO-') ? <span>{account.role==='cafe'?'İşletme':'Topluluk'} · {account.username}</span> : <label className="account-role"><span>Test rolü</span><select aria-label="Test rolünü değiştir. Yeniden giriş gerekir." value={account.role} onChange={event=>{sessionStorage.setItem('gelsene-demo-role',event.currentTarget.value);void signOut();}}>{Object.entries(roleLabels).map(([role,label])=><option key={role} value={role}>{label}</option>)}</select></label>}<button className="btn" onClick={()=>void signOut()}>Çıkış yap</button></div>
        </header>
        <div id="globalFilters" className="filterbar">
          <div className="filter-intro"><SlidersHorizontal size={16} aria-hidden="true"/><strong>Görünümü filtrele</strong></div>
          <label className="filter-control"><span>Başlangıç</span><input id="dateFrom" min="2026-01-01" max="2026-10-31" required type="date" defaultValue="2026-10-02"/><CalendarDays className="filter-icon" size={16} aria-hidden="true"/></label>
          <label className="filter-control"><span>Bitiş</span><input id="dateTo" min="2026-01-01" max="2026-10-31" required type="date" defaultValue="2026-10-31"/><CalendarDays className="filter-icon" size={16} aria-hidden="true"/></label>
          <FilterSelect id="channelFilter" label="Kanal" options={channels}/>
          <FilterSelect id="periodFilter" label="Dönem" options={periods}/>
          <button id="resetFilters" className="reset-btn"><RotateCcw size={15} aria-hidden="true"/>Sıfırla</button>
        </div>
        <section className="page-content" id="pageContent" aria-busy="true"><div id="pageReact"><p role="status">Pilot verileri yükleniyor…</p></div></section>
        <footer className="footer"><span>© 2026 GELSENE · Bandırma pilotu</span><span>Sentetik veriler</span></footer>
      </main>
    </div>
    <div className="toast" id="toast" role="status"></div>
    <div className="modal-backdrop" id="modalBackdrop"><section className="modal" id="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"></section></div>
    <div className="mobile-scrim" id="mobileScrim"></div>
  </>;
}
export function Shell({account,pages,onLogin,onLogout,ready}:{account:Account|null;pages:Page[];onLogin:()=>Promise<void>;onLogout:()=>Promise<void>;ready:()=>void}){
  useEffect(()=>{if(account)ready();},[account,ready]);
  return account?<Workspace account={account} pages={pages} signOut={onLogout}/>:<Login authenticate={async (username,password)=>{
    await request('login',{username,password});
    sessionStorage.removeItem('gelsene-demo-role');
    await onLogin();
  }}/>;
}
