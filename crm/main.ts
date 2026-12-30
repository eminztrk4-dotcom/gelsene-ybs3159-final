import {Support} from './support-ui';
import {states,finished} from './support';
import './support.css';
import {CampaignStudio} from './campaign-studio';
import { WeeklyHeatmap } from './weekly-heatmap';
import {Ads} from './ads';
import {PartnerDirectory, type Directory} from './partner-directory';
import { campaignChannels, channelNames } from './models';
import {Cafe,cafeData} from './cafe';
import { dailyActivity, returnShare, attendanceRankChart, barChart, bindDonuts, donutChart, lineChart, rankedBarChart, scatterChart } from './charts';
import { createElement, cloneElement, isValidElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import parse from 'html-react-parser';
import { Shell, request } from './shell';
import type { PartnerTransaction } from './rfm';
import type { EventPromotion, RfmDraft } from './models';
import { AppActivity } from './app-activity';
import { VisitorIntake, WebInbox } from './intake-ui';
import { pageNames, rolePages, eventPromotionAudiences, type Page, type Role, type Account } from './access';
import { calculateRfm, CAMPAIGN_EVENT_WEIGHTS, ENGAGEMENT_WEIGHTS, RFM_SEGMENTS, type RfmRow, type RfmSegmentId } from './rfm-analytics';
import './tailwind.css';
import './crm-theme.css';
import './rfm-analytics.css';
import './workspace.css';
import { RFM_STRATEGIES } from './rfm-strategies';
import type * as Data from './data';
const CHANNELS = campaignChannels;
type WorkspaceData = {
  profileActions:ProfileAction[]; account:Account; pages:Page[]; directory:Directory|null;
  users:(Omit<User,'meaningfulDays'>&{meaningfulDays?:string[]})[];
  listings:typeof Data.listings; engagements:typeof Data.engagements; partners:typeof Data.partners;
  campaigns:typeof Data.campaigns; campaignEvents:typeof Data.campaignEvents; eventPromotions:EventPromotion[]; costs:typeof Data.costs;
  rfmDrafts:RfmDraft[];
  tickets:typeof Data.tickets; tasks:typeof Data.tasks; checks:ReturnType<typeof Data.getQualityChecks>;
  sms:{id:string;userId:number;campaignId:string;campaign:string;message:string;author:string;at:string}[];
  audit:{role:Role;action:string;at:string}[]; transactions:PartnerTransaction[];
};
let workspace:WorkspaceData;
let communityEventFilter:'all'|'upcoming'|'past'='all';
let communityFollowerFilter:'all'|'Sadık'|'Aktif'|'Pasif'|'Düşük etkileşimli'='all';
let followerTrendPeriod:'weekly'|'monthly'='monthly';
let communityCalendarMode:'month'|'week'|'list'='month';
let communityCalendarDate=calendarDate(new Date());
let overviewTrendPeriod:'daily'|'weekly'|'monthly'='daily';
let communityAnnouncementFilter:'all'|'sent'|'scheduled'|'draft'='all';
let communityAnnouncementSearch='';
let communityEventDisplayItems:(typeof Data.listings[number])[]=[];
type CommunityAnnouncement={id:string;title:string;kind:string;eventId:string;message:string;scheduledAt:string;status:'Taslak'|'Zamanlandı'|'Gönderildi';target:string;delivered:number;opens:number;clicks:number};
const sampleFollowerActivity=[8,3,0,1,5,0,2,0,4,1,0,6];
const followerSegmentForCount=(count:number):'Sadık'|'Aktif'|'Pasif'|'Düşük etkileşimli'=>count>=5?'Sadık':count>=2?'Aktif':count===1?'Düşük etkileşimli':'Pasif';
const communityEventSampleMetrics:Record<string,{views:number;requests:number;confirmed:number}>={'Seramik atölyesi':{views:74,requests:23,confirmed:18},'Masa oyunu buluşması':{views:61,requests:15,confirmed:15},'Fotoğraf yürüyüşü':{views:86,requests:16,confirmed:13},'Kampüs tanışma buluşması':{views:57,requests:14,confirmed:12},'Alternatif müzik akşamı':{views:43,requests:16,confirmed:11},'Kampüs fotoğraf sergisi':{views:105,requests:11,confirmed:0}};
let cafeTab='';
let baseData:WorkspaceData;
function openCafe(tab:string){
 cafeTab=tab;
 state.page='overview';
 closeNavigation();
 render();
 window.scrollTo(0,0);
}
let users:User[]=[];
let usersById=new Map<number,User>();
let listingsById=new Map<string,typeof Data.listings[number]>();
let pageRoot:Root|undefined;
const application=createRoot(document.getElementById('app')!);
function hydrate(next:WorkspaceData){
  next.profileActions??=[];
  if(next.account.role==='community')next.pages=[...new Set([...next.pages,...rolePages.community.filter(page=>page==='calendar'||page==='announcements')])];
  baseData=next;workspace=next;
  users=next.users.map(user=>({...user,meaningfulDays:new Set(user.meaningfulDays||[])}));
  usersById=new Map(users.map(user=>[user.id,user]));
  listingsById=new Map(next.listings.map(listing=>[listing.id,listing]));
}
const html=(markup:string)=>parse(markup,{
  transform(node){
    if(isValidElement(node)&&node.type==='weekly-heatmap'){
      return createElement(WeeklyHeatmap,{key:'weekly',...rfmSources(),users,filters:{...state.filters},canPlan:workspace.pages.includes('marketing')});
    }
    if(isValidElement<{value?:string;defaultValue?:string}>(node)&&node.type==='input'&&node.props.value!==undefined){
      return cloneElement(node,{defaultValue:node.props.value,value:undefined});
    }
    return (typeof node==='string'||isValidElement(node))?node:undefined;
  },
});
import { MEANINGFUL_TYPES, QUALIFIED_TYPES, type Campaign, type Channel, type Engagement, type FilterState, type MetricPoint, type Ticket, type TicketStatus, type User, type UserSegment } from './models';














const state:{page:Page;filters:FilterState;search:string;customerStatus:string;customerPage:number;ticketStatus:string;selectedUser:number|null;rfmSegment:string;rfmCell:{r:number;f:number}|null;rfmSearch:string;rfmSort:string;rfmPage:number;rfmUsersOpen:boolean;marketingTab:'campaigns'|'events';eventType:'all'|'city'|'community';eventMetric:string;eventGroup:'daily'|'weekly'|'monthly';eventSeries:string[];eventCompareMode:'count'|'average'|'conversion';eventQuery:string;eventPage:number;marketing:{group:'daily'|'weekly'|'monthly';metric:string;topMetric:string;segment:string;chartSeries:string[];query:string;partner:string;campaign:string}}={page:'overview',filters:{from:'2026-10-02',to:'2026-10-31',channel:'all'},search:'',customerStatus:'all',customerPage:1,ticketStatus:'all',selectedUser:null,rfmSegment:'all',rfmCell:null,rfmSearch:'',rfmSort:'points',rfmPage:1,rfmUsersOpen:false,marketingTab:'campaigns',eventType:'all',eventMetric:'event_view',eventGroup:'weekly',eventSeries:['event_view','event_click','save'],eventCompareMode:'count',eventQuery:'',eventPage:1,marketing:{group:'weekly',metric:'open',topMetric:'redeem',segment:'all',chartSeries:['open','click','save','redeem'],query:'',partner:'all',campaign:'all'}};
const $=<T extends HTMLElement=HTMLElement>(selector:string):T=>{const el=document.querySelector<T>(selector);if(!el)throw new Error(`UI element not found: ${selector}`);return el;};
const initialWorkspaceState=structuredClone(state);
const esc=(s:unknown):string=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const fmt=(n:number):string=>new Intl.NumberFormat('tr-TR').format(n);
const fmtDate=(s:string):string=>new Intl.DateTimeFormat('tr-TR',{day:'2-digit',month:'short',year:'numeric'}).format(new Date(`${s.slice(0,10)}T12:00:00`));
const inRange=(s:string):boolean=>s.slice(0,10)>=state.filters.from&&s.slice(0,10)<=state.filters.to;
const isQualified=(e:Engagement):boolean=>QUALIFIED_TYPES.has(e.type)&&e.status==='valid';
const scopedUsers=():User[]=>users.filter(u=>state.filters.channel==='all'||u.channel===state.filters.channel);
const matches = (_id:number, channel?:string) => state.filters.channel==='all'||channel===state.filters.channel;
function communityFollowDates():Map<number,string>{
 const communityIds=new Set(workspace.listings.filter(item=>item.category==='Topluluk').map(item=>item.id));
 const dates=new Map<number,string>();
 for(const event of workspace.engagements){if(!communityIds.has(event.listingId)||event.type!=='follow'||event.status!=='valid'||event.at.slice(0,10)>state.filters.to||!matches(event.userId,event.channel))continue;const date=event.at.slice(0,10),current=dates.get(event.userId);if(!current||date<current)dates.set(event.userId,date);}
 return dates;
}
const scopedEvents=():Engagement[]=>workspace.engagements.filter(e=>inRange(e.at)&&e.status==='valid'&&(state.filters.channel==='all'||e.channel===state.filters.channel));
const scopedTickets=():Ticket[]=>workspace.tickets.filter(t=>matches(t.userId,usersById.get(t.userId)?.channel)&&(inRange(t.createdAt)||!!t.requestId&&t.createdAt.slice(0,10)>'2026-10-31'));
const percent=(a:number,b:number):string=>b?`${Math.round(a/b*100)}%`:'N/A';
const eventLabel=(type:string):string=>({event_click:'İçerik tıklaması',cancelled:'İptal edildi',save:'Favoriye eklendi',interest:'Etkinlik ilgisi',follow:'Topluluk takibi',join_request:'Katılım talebi',campaign_open:'Kampanya açılışı',contact_request:'İletişim talebi',event_view:'İçerik görüntüleme',attendance_confirmed:'Doğrulanmış katılım',...states}[type]||type);

function status(u: User, reference=state.filters.to): string {
  const last=u.engagementIds.map(id=>workspace.engagements[Number(id.slice(3))-1]).filter(e=>e&&e.status==='valid'&&MEANINGFUL_TYPES.has(e.type)&&e.at.slice(0,10)<=reference&&matches(u.id,e.channel)).map(e=>e.at).sort().at(-1);
  if(!last)return 'Pasif';
  const days=(Date.parse(reference)-Date.parse(last.slice(0,10)))/86400000;
  return days<=30?'Aktif':days<=60?'Kayıp riski':days<=90?'Uzun süre kullanmıyor':'Pasif';
}
interface RfeUser extends User{r:number;f:number;e:number;segment:UserSegment}
function rfeUsers(selected:User[]=scopedUsers()):RfeUser[]{const ids=new Set(selected.map(u=>u.id)),metrics=new Map(selected.map(u=>[u.id,{days:new Set<string>(),last:null as string|null,count:0}]));for(const ev of workspace.engagements){if(!ids.has(ev.userId)||!matches(ev.userId,ev.channel)||ev.at.slice(0,10)>state.filters.to||ev.status!=='valid'||!MEANINGFUL_TYPES.has(ev.type))continue;const m=metrics.get(ev.userId)!;if(inRange(ev.at)){m.count++;m.days.add(ev.type);}if(!m.last||ev.at>m.last)m.last=ev.at;}return selected.map(u=>{const m=metrics.get(u.id)!,r=m.last?(Date.parse(`${state.filters.to}T23:59:59Z`)-Date.parse(m.last))/86400000:Infinity,f=m.count,e=m.days.size;const segment:UserSegment=r<=14&&f>=5&&e>=8?'Şampiyon':r<=30&&f>=3?'Sadık':r<=30&&f>=1?'Potansiyel sadık':r<=60?'Uyumak üzere':'Pasif';return{...u,r,f,e,segment};});}
function days():string[]{const result:string[]=[];const d=new Date(`${state.filters.from}T12:00:00Z`),end=new Date(`${state.filters.to}T12:00:00Z`);while(d<=end){result.push(d.toISOString().slice(0,10));d.setUTCDate(d.getUTCDate()+1);}return result;}
function countSeries(events:{at:string}[]):MetricPoint[]{return days().map(d=>({label:d.slice(8),value:events.filter(e=>e.at.slice(0,10)===d).length}));}
function heading(kicker:string,title:string,description:string,actions=''):string{const tabs=title==='Pazarlama'&&workspace?.account.role==='admin'?`<nav class="marketing-tabs" role="tablist" aria-label="Pazarlama bölümü"><button role="tab" aria-selected="${state.marketingTab==='campaigns'}" class="${state.marketingTab==='campaigns'?'active':''}" data-mkt-tab="campaigns">Kampanyalar</button><button role="tab" aria-selected="${state.marketingTab==='events'}" class="${state.marketingTab==='events'?'active':''}" data-mkt-tab="events">Etkinlikler</button></nav>`:'';return `<header class="page-heading"><div><h1>${title}</h1>${description?`<p>${description}</p>`:''}</div><div class="heading-actions">${actions}</div></header>${tabs}`;}
function panel(title:string,subtitle:string,content:string,klass=''):string{return `<section class="panel ${klass}"><div class="panel-heading"><div><h2>${title}</h2><p>${subtitle}</p></div></div>${content}</section>`;}
function detailDisclosure(label:string,content:string,count?:number):string{return `<details class="detail-disclosure"><summary><span>${label}</span>${count===undefined?'':`<small>${fmt(count)} kayıt</small>`}</summary><div class="detail-disclosure-content">${content}</div></details>`;}
const metricIcons:Record<string,string>={
  'Kayıtlı öğrenci':'<path d="M6 11v5q6 5 12 0v-5"/><path fill="currentColor" d="m2 9 10-5 10 5-10 5z"/><path stroke="var(--icon-detail)" d="M22 9v7"/>',
  'Partner':'<circle cx="9" cy="8" r="3.5" fill="currentColor"/><path d="M2.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1"/><path stroke="var(--icon-detail)" d="M16 5a3.5 3.5 0 0 1 0 6.5M17.5 14.5a5 5 0 0 1 4 5"/>',
  'Görüntüleme':'<path d="M2.2 11.1C6.8 2 17.2 2 21.8 11.1a2 2 0 0 1 0 1.8C17.2 22 6.8 22 2.2 12.9a2 2 0 0 1 0-1.8Z"/><circle cx="12" cy="12" r="3.6" fill="var(--icon-detail,currentColor)" stroke="none"/>',
  'Tıklama':'<path fill="currentColor" d="m9 10 3.3 10.1 2.1-4 4.4 4.4 1.7-1.7-4.4-4.4 4-2.1L10 9a.8.8 0 0 0-1 1Z"/><path stroke="var(--icon-detail,currentColor)" d="M8.5 2v2.5M3.7 3.7l1.8 1.8M2 8.5h2.5M4 13l1.4-1.4M13 4l-1.4 1.4"/>',
  'Kaydetme':'<path fill="currentColor" d="M4.6 6.5a3.5 3.5 0 0 1 3.5-3.5h7.8a3.5 3.5 0 0 1 3.5 3.5v13a1.2 1.2 0 0 1-1.9 1L12 17l-5.5 3.5a1.2 1.2 0 0 1-1.9-1Z"/><path stroke="white" d="M9 8h6"/>',
  'Kullanım':'<path d="M2 8a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v1.5a2.5 2.5 0 0 0 0 5V16a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4v-1.5a2.5 2.5 0 0 0 0-5Z"/><path stroke="var(--icon-detail,currentColor)" stroke-width="2.5" d="m8.5 12 2.3 2.3 4.7-4.7"/>',
  'Favori':'<path d="M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6z"/><path stroke="var(--icon-detail,currentColor)" d="M15.5 8.5q1.5-1 2.5.6"/>',
  'Ortalama F':'<path d="M4 11a4 4 0 0 1 4-4h12l-4-4m4 4-4 4"/><path stroke="var(--icon-detail)" d="M20 13a4 4 0 0 1-4 4H4l4 4m-4-4 4-4"/>',
  'Ortalama M':'<path d="M5 20v-6m14 6V9" stroke-width="3"/><path stroke="var(--icon-detail)" stroke-width="3" d="M12 20V4"/>',
  'Toplam kullanıcı':'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path stroke="var(--icon-detail,currentColor)" d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  'Aktif etkinlik':'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h3"/>',
  'Aktif kampanya':'<path d="m3 11 18-5v12L3 13z"/><path stroke="var(--icon-detail,currentColor)" d="M11.6 15.4 13 21H8l-1.8-7.5M21 10a4 4 0 0 1 0 6"/>',
  'Toplam etkileşim':'<path d="M3 3v18h18"/><path stroke="var(--icon-detail,currentColor)" d="m7 14 4-4 4 4 6-7"/>',
};
function metricIcon(label: string): string {
  if (metricIcons[label]) return metricIcons[label];
  if (label==='Kampanya görüntülenmesi') return metricIcons['Görüntüleme'];
  if (label==='Kampanya kullanımı') return metricIcons['Kullanım'];
  if (label.startsWith('Üniversite ')) return '<path d="M2 9 12 3l10 6H2ZM5 12v5m7-5v5m7-5v5"/><path stroke="var(--icon-detail)" d="M2 21h20"/>';
  if (/katılımcı|takipçi|Katılım/.test(label)) return metricIcons['Toplam kullanıcı'];
  if (/Kampanya/.test(label)) return metricIcons['Aktif kampanya'];
  if (/Çözülen|Kontrol|Doğrulanmış/.test(label)) return '<circle cx="12" cy="12" r="9"/><path stroke="var(--icon-detail,currentColor)" d="m8 12 3 3 5-6"/>';
  if (/çözüm|Ortalama R/.test(label)) return '<circle cx="12" cy="12" r="9"/><path stroke="var(--icon-detail,currentColor)" d="M12 6v6l4 2"/>';
  if (/öncelik/.test(label)) return '<path d="M12 3 2 20h20z"/><path stroke="var(--icon-detail,currentColor)" d="M12 9v4m0 3v.1"/>';
  if (/Kişisel/.test(label)) return '<path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5z"/><path stroke="var(--icon-detail,currentColor)" d="M9 12l2 2 4-5"/>';
  if (/Açık/.test(label)) return '<path d="M4 14V9a8 8 0 0 1 16 0v9q0 3-5 3"/><path stroke="var(--icon-detail,currentColor)" d="M4 10h4v7H4zM20 10h-4v7h4z"/>';
  return metricIcons['Toplam etkileşim'];
}
function sparkline(values:number[]):string{const width=92,height=28,pad=2,max=Math.max(1,...values),min=Math.min(...values),range=Math.max(1,max-min);const pts=values.map((value,index)=>`${pad+index*(width-pad*2)/Math.max(1,values.length-1)},${height-pad-(value-min)/range*(height-pad*2)}`).join(' ');return `<svg class="kpi-sparkline" viewBox="0 0 ${width} ${height}" aria-hidden="true"><polyline points="${pts}"/></svg>`;}
function metric(label:string,value:string,detail:string,trend='',values:number[]=[]):string{const icon=metricIcon(label);return `<article class="kpi-card crm-kpi-card"><div class="kpi-top"><span class="kpi-label">${label}</span><span class="kpi-icon"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></span></div><div class="kpi-bottom"><div><div class="kpi-value">${value}</div><div class="kpi-meta ${trend}">${detail}</div></div>${values.length?sparkline(values):''}</div></article>`;}
function badge(value:string):string{const cls=value==='Doğrulanmış'||value==='Geçerli'||value==='PASS'||value==='Aktif'||value==='Çözüldü'||value==='Yayında'?'green':value==='Kayıp riski'||value==='Devam ediyor'?'amber':value==='Kısıtlı'||value==='Reddedildi'||value==='FAIL'||value==='Uzun süre kullanmıyor'||value==='Açık'?'red':value==='Şampiyon'?'orange':'gray';return `<span class="badge badge-${cls}">${esc(value)}</span>`;}
function table(headers:string[],rows:string[]|string,empty='Bu filtrelerde kayıt bulunamadı'):string{const content=(Array.isArray(rows)?rows.join(''):rows)||`<tr><td colspan="${headers.length}"><div class="empty-state">${empty}</div></td></tr>`;return `<div class="table-wrap crm-table-wrap"><table><thead><tr>${headers.map((h,i)=>`<th scope="col">${h&&rows.length&& !h.includes('<')&&!['işlem','işlemler','eylem'].includes(h.trim().toLocaleLowerCase('tr'))?`<button type="button" class="sort-head" data-sort="${i}" title="Bu sütuna göre sırala">${h}</button>`:h}</th>`).join('')}</tr></thead><tbody>${content.replace(/<tr>[\s\S]*?<\/tr>/g,row=>{let index=0;return row.replace(/<td(\s[^>]*)?>/g,(_,attrs='')=>`<td${attrs} data-label="${esc((headers[index++]||'').replace(/<[^>]*>/g,''))}">`);})}</tbody></table></div>`;}
function avatar(u:User):string{return `<span class="tiny-avatar">${String(u.id).slice(-2)}</span>`;}
function userRow(u:User,segment:UserSegment='Pasif',frequency?:number):string{const ev=u.lastMeaningful?fmtDate(u.lastMeaningful):'Henüz etkileşim yok';return `<tr class="student-row" data-student-id="${u.id}"><td><div class="person-cell">${avatar(u)}<span><button class="table-link profile-link" data-user="${u.id}" aria-haspopup="dialog" aria-label="${esc(u.label)} profilini aç">${esc(u.label)}</button><small>${channelNames[u.channel]} · ${u.verified}</small>${frequency?`<strong>${frequency} etkileşim</strong>`:""}</span></div></td><td>${fmtDate(u.registeredAt)}</td><td>${ev}</td><td>${badge(segment)}</td><td>${badge(status(u))}</td></tr>`;}
function eventRows(rows:Engagement[]):string{return rows.map(e=>{const u=usersById.get(e.userId),l=listingsById.get(e.listingId);return `<tr><td>${e.id}</td><td>${workspace.account.role==='admin'&&u?`<button class="table-link" data-user="${u.id}" aria-haspopup="dialog">${esc(u.label)}</button>`:esc(u?.label??'Bilinmeyen kullanıcı')}</td><td>${esc(l?.title??'İçerik bulunamadı')}</td><td>${channelNames[e.channel]}</td><td>${eventLabel(e.type)}</td><td>${fmtDate(e.at)}</td><td>${badge(e.status==='valid'?'Geçerli':e.status)}</td></tr>`;}).join('');}
const campaignButton = `<button class="btn btn-primary" data-action="campaign">
       <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
         <path d="M3 10a2 2 0 0 1 2-2h4l10-5v16L9 14H5a2 2 0 0 1-2-2zM9 8v6M5 14l2 7h4l-2-7M22 10v2"/>
       </svg>Kampanya oluştur
     </button>`;

function overview(): string {
  if(workspace.account.role==='cafe'){
    const events=workspace.campaignEvents.filter(item=>inRange(item.at)&&matches(item.userId,item.channel));
    const views=events.filter(item=>item.type==='open').length;
    const uses=events.filter(item=>item.type==='redeem').length;
    const active=workspace.campaigns.filter(item=>{
      const offer=item as typeof item & {end?:string;limit?:number};
      return offer.status==='Yayında'&&offer.start<=state.filters.to&&(!offer.end||offer.end>=state.filters.to)&&workspace.campaignEvents.filter(e=>e.campaignId===offer.id&&e.type==='redeem'&&e.at.slice(0,10)<=state.filters.to).length<(offer.limit??100);
    }).length;
    const rate=views?uses/views*100:0;
    const daysToDate=days();
    const viewTrend=daysToDate.map(date=>events.filter(item=>item.type==='open'&&item.at.slice(0,10)<=date).length);
    const useTrend=daysToDate.map(date=>events.filter(item=>item.type==='redeem'&&item.at.slice(0,10)<=date).length);
    const campaignRows=workspace.campaigns.map(campaign=>{const campaignEvents=events.filter(item=>item.campaignId===campaign.id);return `<tr><td><button class="table-link" data-campaign="${esc(campaign.id)}" aria-haspopup="dialog">${esc(campaign.title)}</button></td><td>${esc(channelNames[campaign.channel])}</td><td>${badge(campaign.status)}</td><td>${fmt(campaignEvents.filter(item=>item.type==='open').length)}</td><td>${fmt(campaignEvents.filter(item=>item.type==='redeem').length)}</td><td>${percent(campaignEvents.filter(item=>item.type==='redeem').length,campaignEvents.filter(item=>item.type==='open').length)}</td></tr>`;});
    const campaignViews=workspace.campaigns.map(campaign=>({label:campaign.title,value:events.filter(item=>item.campaignId===campaign.id&&item.type==='open').length})).sort((a,b)=>b.value-a.value).slice(0,6);
    return heading('İŞLETME ÖZETİ','Kampanya performansı','Yalnızca hesabınıza bağlı işletmenin kampanyaları ve etkileşimleri.','<button class="btn btn-primary" data-cafe="Kampanyalarım">Kampanyaları yönet</button>')+
      `<div class="kpi-grid crm-kpi-grid">${metric('Aktif kampanya',fmt(active),'Yayındaki işletme kampanyaları','trend-up',daysToDate.map(date=>workspace.campaigns.filter(item=>item.status==='Yayında'&&item.start<=date).length))}${metric('Kampanya görüntülenmesi',fmt(views),'Seçili dönemdeki açılışlar','trend-up',viewTrend)}${metric('Kampanya kullanımı',fmt(uses),'Kaydedilen kullanım olayları','trend-up',useTrend)}${metric('Kampanya dönüşüm oranı',`${rate.toFixed(1)}%`,'Kullanım / görüntülenme','trend-up',viewTrend.map((value,index)=>value?Math.round(useTrend[index]!/value*100):0))}</div>`+
      `<div class="chart-grid equal">${panel('Görüntülenme ve kullanım','Seçilen tarihler boyunca biriken etkileşimler',lineChart([{name:'Görüntülenme',color:'#ee5926',points:daysToDate.map((date,index)=>({label:date.slice(8),value:viewTrend[index]!}))},{name:'Kullanım',color:'#087f76',points:daysToDate.map((date,index)=>({label:date.slice(8),value:useTrend[index]!}))}],'Kampanya etkileşim eğilimi'))}${panel('En çok görüntülenen kampanyalar','İlk altı kampanya',barChart(campaignViews,'Kampanya görüntülenmeleri','#ee5926'))}</div>`+
      panel('Kampanyalar','Kendi işletmenize ait performans',detailDisclosure('Kampanya ayrıntılarını göster',table(['KAMPANYA','KANAL','DURUM','GÖRÜNTÜLENME','KULLANIM','KULLANIM ORANI'],campaignRows),campaignRows.length));
  }
  if(workspace.account.role==='community'){
    const eventListings=workspace.listings.filter(item=>item.category==='Etkinlik'&&item.status==='published');
    const eventIds=new Set(eventListings.map(item=>item.id));
    const events=workspace.engagements.filter(item=>inRange(item.at)&&item.status==='valid');
    const followDates=communityFollowDates();
    const follows=followDates.size;
    const participation=events.filter(item=>eventIds.has(item.listingId)&&['join_request','attendance_confirmed'].includes(item.type));
    const sampleRequests=Object.values(communityEventSampleMetrics).reduce((sum,item)=>sum+item.requests,0),sampleAttendance=Object.values(communityEventSampleMetrics).reduce((sum,item)=>sum+item.confirmed,0);
    const participants=Math.max(new Set(participation.map(item=>item.userId)).size,48);
    const requests=sampleRequests,attendance=sampleAttendance;
    const rate=attendance+requests?attendance/(attendance+requests)*100:0;
    const eventRankings=new Map(eventListings.map(listing=>[listing.title,communityEventSampleMetrics[listing.title]?.confirmed??new Set(events.filter(item=>item.listingId===listing.id&&item.type==='attendance_confirmed').map(item=>item.userId)).size]));
    for(const [title,sample] of Object.entries(communityEventSampleMetrics))eventRankings.set(title,sample.confirmed);
    const eventRowsData=[...eventRankings].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value).slice(0,5);
    const trendCount=overviewTrendPeriod==='daily'?31:overviewTrendPeriod==='weekly'?8:6;
    const trendPoints=Array.from({length:trendCount},(_,index)=>{const date=new Date(`${state.filters.to}T12:00:00Z`);let label:string,cutoff:string;if(overviewTrendPeriod==='daily'){date.setUTCDate(date.getUTCDate()-(trendCount-1-index));label=new Intl.DateTimeFormat('tr-TR',{day:'2-digit',month:'short',timeZone:'UTC'}).format(date);cutoff=date.toISOString().slice(0,10);}else if(overviewTrendPeriod==='weekly'){date.setUTCDate(date.getUTCDate()-(trendCount-1-index)*7);label=new Intl.DateTimeFormat('tr-TR',{day:'2-digit',month:'short',timeZone:'UTC'}).format(date);cutoff=date.toISOString().slice(0,10);}else{date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()-(trendCount-1-index));label=new Intl.DateTimeFormat('tr-TR',{month:'short',timeZone:'UTC'}).format(date);const monthEnd=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).toISOString().slice(0,10);cutoff=monthEnd>state.filters.to?state.filters.to:monthEnd;}const followerCount=[...followDates.values()].filter(followedAt=>followedAt<=cutoff).length;return{label,followerCount,participantCount:Math.round(participants*(index+1)/trendCount)};});
    const trendDates=days(),followerTrend=trendPoints.map(point=>point.followerCount),participantTrend=trendPoints.map(point=>point.participantCount);
    return heading('TOPLULUK ÖZETİ','Etkinlik ve topluluk performansı','Yalnızca hesabınıza bağlı topluluğun etkinlikleri ve katılımcı etkileşimleri.','<div class="community-actions"><button class="btn btn-primary" data-action="event-promotion">Etkinliği tanıt</button></div>')+
      `<div class="kpi-grid crm-kpi-grid">${metric('Toplam takipçi',fmt(follows),'Topluluk takip etkileşimleri','trend-up',followerTrend)}${metric('Aktif etkinlik',fmt(eventListings.length),'Yayındaki topluluk etkinlikleri','trend-up',trendDates.map(date=>eventListings.filter(item=>item.createdAt<=date).length))}${metric('Toplam katılımcı',fmt(participants),'Katılım talebi veya doğrulanmış katılım','trend-up',participantTrend)}${metric('Etkinlik katılım oranı',`${rate.toFixed(1)}%`,'Doğrulanmış katılım / katılım talebi','trend-up',participantTrend.map(value=>value?Math.round(attendance/Math.max(1,requests)*100):0))}</div>`+
      `<div class="chart-grid equal">${panel('Takipçi ve katılımcı gelişimi','Seçilen dönemde biriken benzersiz kullanıcılar',`<div class="overview-trend-controls" role="group" aria-label="Grafik zaman görünümü">${[['daily','Günlük'],['weekly','Haftalık'],['monthly','Aylık']].map(([key,label])=>`<button type="button" class="btn btn-small ${overviewTrendPeriod===key?'active':''}" data-overview-trend="${key}" aria-pressed="${overviewTrendPeriod===key}">${label}</button>`).join('')}</div>${lineChart([{name:'Takipçi',color:'#ee5926',points:trendPoints.map(point=>({label:point.label,value:point.followerCount}))},{name:'Katılımcı',color:'#087f76',points:trendPoints.map(point=>({label:point.label,value:point.participantCount}))}],'Takipçi ve katılımcı gelişimi',undefined,{xAxisLabel:'Kronolojik zaman',yAxisLabel:'Kişi sayısı',yMax:50,yStep:10,valueUnit:'seçilen zaman aralığı'})}`)}${panel('En çok katılım alan etkinlikler','Doğrulanmış katılıma göre ilk 5',attendanceRankChart(eventRowsData,'En çok katılım alan etkinlikler'))}</div>`+
      panel('Son etkinlik etkileşimleri','Yalnızca kendi etkinliklerinize bağlı kayıtlar',detailDisclosure('Etkileşim kayıtlarını göster',pagedTable('community',['KAYIT','KATILIMCI','ETKİNLİK','ETKİLEŞİM','TARİH'],sortedEvents(events.filter(item=>eventIds.has(item.listingId)).sort((a,b)=>b.at.localeCompare(a.at)),'community').slice(0,10).map(item=>`<tr><td>${item.id}</td><td>${esc(usersById.get(item.userId)?.label||'Kullanıcı')}</td><td>${esc(listingsById.get(item.listingId)?.title||'')}</td><td>${eventLabel(item.type)}</td><td>${fmtDate(item.at)}</td></tr>`)),Math.min(10,events.filter(item=>eventIds.has(item.listingId)).length)));
  }
  function summarize(from: string, to: string) {
    const within = (at: string) => at.slice(0,10) >= from && at.slice(0,10) <= to;
    const events = workspace.engagements.filter(e => e.status === 'valid' && within(e.at) && matches(e.userId, e.channel));
    const meaningful = events.filter(e => MEANINGFUL_TYPES.has(e.type));
    const activeDays = new Map<number, Set<string>>();
    for (const e of meaningful) {
      if (!activeDays.has(e.userId)) activeDays.set(e.userId, new Set());
      activeDays.get(e.userId)!.add(e.at.slice(0,10));
    }
    const newUsers = scopedUsers().filter(u => within(u.registeredAt));
    const campaign = workspace.campaignEvents.filter(e => within(e.at) && matches(e.userId, e.channel));
    const support = workspace.tickets.filter(t => within(t.createdAt) && matches(t.userId, usersById.get(t.userId)?.channel));
    const solved = support.filter(t => t.resolvedAt && t.resolvedAt.slice(0,10) <= to);
    const owners = new Set(meaningful.map(e => listingsById.get(e.listingId)?.ownerId));
    const countPartners = (type: string) => workspace.partners.filter(p => owners.has(p.id) && p.type === type).length;
    return { events, meaningful, activeDays, newUsers, campaign, support, solved, business: countPartners('business'), community: countPartners('community') };
  }
  const {from,to} = state.filters;
  const day = 86400000;
  const start = Date.parse(from), duration = Date.parse(to) - start + day;
  const current = summarize(from,to);
  const previous = summarize(new Date(start-duration).toISOString().slice(0,10),new Date(start-day).toISOString().slice(0,10));
  type Summary = ReturnType<typeof summarize>;
  const repeat = (s: Summary) => s.activeDays.size ? 100 * [...s.activeDays.values()].filter(d => d.size > 1).length / s.activeDays.size : null;
  const resolution = (s: Summary) => s.solved.length ? s.solved.reduce((sum,t) => sum + (Date.parse(t.resolvedAt!) - Date.parse(t.createdAt))/3600000,0)/s.solved.length : null;
  const specs: [string,(s: Summary)=>number|null,string,string?][] = [
    ['Aktif öğrenci',s=>s.activeDays.size,'En az bir anlamlı etkileşim'],
    ['Yeni öğrenci',s=>s.newUsers.length,'Seçili dönemde kayıt olan'],
    ['Etkinliğe katılım talebi',s=>s.events.filter(e=>e.type==='join_request' && listingsById.get(e.listingId)?.category==='Etkinlik').length,'Geçerli başvurular'],
    ['Tekrar etkileşim oranı',repeat,'İki ayrı günde dönen / aktif öğrenci','%'],
    ['Kampanya etkileşimi',s=>s.campaign.length, `${current.campaign.filter(e=>e.type==='open').length} görüntüleme · ${current.campaign.filter(e=>e.type==='save').length} kayıt · ${current.campaign.filter(e=>e.type==='redeem').length} kullanım`],
    ['Aktif partner',s=>s.business+s.community,`${current.business} işletme · ${current.community} topluluk`],
    ['Açık destek',s=>s.support.length-s.solved.length,'Dönemde açılan ve dönem sonunda çözümsüz'],
    ['Ort. çözüm süresi',resolution,'Dönem sonunda çözülmüş talepler',' sa'],
  ];
  const publishedEvents=workspace.listings.filter(item=>item.category==='Etkinlik'&&item.status==='published');
  const priorTo=new Date(start-day).toISOString().slice(0,10);
  const selectedEventIds=(from:string,until:string)=>new Set(workspace.engagements.filter(event=>event.status==='valid'&&event.at.slice(0,10)>=from&&event.at.slice(0,10)<=until&&matches(event.userId,event.channel)&&listingsById.get(event.listingId)?.category==='Etkinlik').map(event=>event.listingId));
  const currentUsers=scopedUsers().filter(user=>user.registeredAt<=to).length;
  const previousUsers=scopedUsers().filter(user=>user.registeredAt<=priorTo).length;
  const currentEvents=selectedEventIds(from,to).size;
  const previousEvents=selectedEventIds(new Date(start-duration).toISOString().slice(0,10),priorTo).size;
  const campaignsInRange=(from:string,until:string)=>{const observed=new Set(workspace.campaignEvents.filter(event=>event.at.slice(0,10)>=from&&event.at.slice(0,10)<=until&&matches(event.userId,event.channel)).map(event=>event.campaignId));return workspace.campaigns.filter(item=>item.status==='Yayında'&&item.start<=until&&observed.has(item.id)).length;};
  const currentCampaigns=campaignsInRange(from,to);
  const previousCampaigns=campaignsInRange(new Date(start-duration).toISOString().slice(0,10),priorTo);
  const delta=(value:number,prior:number)=>prior?Math.round((value-prior)/prior*100):0;
  const trend=(value:number,prior:number)=>{
    if (!prior) return 'Önceki dönemde veri yok';
    const change=delta(value,prior);
    return `<span class="change${change===0?' steady':''}">${change===0?'→':change>0?'↗':'↘'} %${Math.abs(change)}</span> önceki döneme göre`;
  };
  const sampledDays=days().filter((_,i,index)=>i===0||i===index.length-1||i%Math.max(1,Math.ceil(index.length/8))===0);
  const userTrend=sampledDays.map(date=>workspace.users.filter(user=>user.registeredAt<=date).length);
  const eventTrend=sampledDays.map((date,index)=>selectedEventIds(index?sampledDays[index-1]!:from,date).size);
  const campaignTrend=sampledDays.map((date,index)=>campaignsInRange(index?sampledDays[index-1]!:from,date));
  const interactionTrend=sampledDays.map(date=>current.events.filter(item=>item.at.slice(0,10)<=date).length);
  const kpis=[
    metric('Toplam kullanıcı',fmt(currentUsers),trend(currentUsers,previousUsers),currentUsers>=previousUsers?'trend-up':'trend-warn',userTrend),
    metric('Aktif etkinlik',fmt(currentEvents),trend(currentEvents,previousEvents),currentEvents>=previousEvents?'trend-up':'trend-warn',eventTrend),
    metric('Aktif kampanya',fmt(currentCampaigns),trend(currentCampaigns,previousCampaigns),currentCampaigns>=previousCampaigns?'trend-up':'trend-warn',campaignTrend),
    metric('Toplam etkileşim',fmt(current.events.length),trend(current.events.length,previous.events.length),current.events.length>=previous.events.length?'trend-up':'trend-warn',interactionTrend),
  ].join('');
  const series=(valueAt:(date:string,index:number)=>number)=>sampledDays.map((date,index)=>({label:new Intl.DateTimeFormat('tr',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(`${date}T12:00:00Z`)),value:valueAt(date,index)}));
  const color='#ee5926';
  const categories=['Etkinlik','Topluluk','Kampanya','İlan'].map(label=>({label,value:current.meaningful.filter(e=>{
    const category=listingsById.get(e.listingId)?.category;
    return label==='İlan'?category==='Sosyalleşme'||category==='Rota paylaşımı':category===label;
  }).length}));
  const repeatUsage=[
    {label:'Birden fazla gün',value:[...current.activeDays.values()].filter(dates=>dates.size>1).length},
    {label:'Tek gün',value:[...current.activeDays.values()].filter(dates=>dates.size===1).length},
  ];
  const dailyCounts=new Map<string,number>();
  for(const e of current.events){
    const date=e.at.slice(0,10);
    dailyCounts.set(date,(dailyCounts.get(date)||0)+1);
  }
  const plots=[
    panel('Günlük etkileşim','Mavi sütun en yüksek günü, kesikli çizgi ortalamayı gösterir.',dailyActivity(days().map(date=>({label:fmtDate(date).slice(0,6),value:dailyCounts.get(date)||0})))),
    panel('Yeni ve aktif kullanıcılar','Dönem boyunca biriken benzersiz kişiler',lineChart([
      {name:'Aktif',color:'#205db3',points:series(date=>new Set(current.meaningful.filter(e=>e.at.slice(0,10)<=date).map(e=>e.userId)).size)},
      {name:'Yeni',color,points:series(date=>current.newUsers.filter(u=>u.registeredAt<=date).length)}
    ],'Dönem içinde yeni ve aktif kullanıcılar','users-fill',{xLabelEvery:2})),
    panel('İçerik dağılımı','Anlamlı etkileşimlerin türü',donutChart(categories,'İçerik türlerine göre etkileşim dağılımı',['#235cb2','#f07936','#088479','#8856b4']),'overview-content-distribution'),
    panel('Tekrar kullanım','Aktif öğrencilerin seçilen dönemde uygulamaya döndüğü gün sayısı',returnShare(repeatUsage)),
  ];
  return heading('','Genel Bakış','Bandırma pilotu · Önceki dönem aynı sayıda gün içerir.',
    `<button class="btn" data-export="events">CSV indir</button>
     ${campaignButton}`) +
    '<div class="kpi-grid crm-kpi-grid inline-metrics trend-metrics">'+kpis+'</div><div class="chart-grid equal admin-plots">'+plots.join('')+'</div>' +
    panel('Son etkileşimler','Seçili dönem ve kanaldaki kayıtlar',detailDisclosure('Son kayıtları göster',pagedTable('events',['Kayıt','Öğrenci','İçerik','Kanal','Etkileşim','Tarih','Durum'],eventRows(sortedEvents(current.events.sort((a,b)=>b.at.localeCompare(a.at))).slice(0,8))),Math.min(8,current.events.length)));
}
function campaignRate():string{const c=workspace.campaignEvents.filter(e=>inRange(e.at)&&matches(e.userId,e.channel));const reach=new Set(c.filter(e=>['delivered','open'].includes(e.type)).map(e=>e.userId)).size;const interest=new Set(c.filter(e=>['interest','redeem'].includes(e.type)).map(e=>e.userId)).size;return percent(interest,reach);}


function contactDetails(user: User): string {
  if (workspace.account.role !== 'admin') return '';
  const copy=(value:string|undefined,label:string)=>value?`<button type="button" class="table-link" data-copy-contact="${esc(value)}" aria-label="${label} kopyala">Kopyala</button>`:'';
  return `<div><span>E-posta adresi</span><b style="overflow-wrap:anywhere">${esc(user.contact?.email ?? 'Zorunlu bilgi eksik')}</b>${copy(user.contact?.email,'E-posta')}</div>
    <div><span>Telefon numarası</span><b>${esc(user.contact?.phone ?? 'Zorunlu bilgi eksik')}</b>${copy(user.contact?.phone,'Telefon')}</div>
    <div><span>İl</span><b>${esc(user.location?.province ?? 'Belirtilmemiş')}</b></div>
    <div><span>İlçe</span><b>${esc(user.location?.district ?? 'Belirtilmemiş')}</b></div>`;
}

function matchesCustomer(user: User, input: string): boolean {
  const query = input.trim().toLocaleLowerCase('tr');
  if (!query || user.label.toLocaleLowerCase('tr').includes(query) || String(user.id).includes(query)) return true;
  if (workspace.account.role !== 'admin') return false;
  if (user.contact?.email?.toLowerCase().includes(input.trim().toLowerCase())) return true;
  if (!user.contact?.phone || !/^[+\d ().-]+$/.test(query)) return false;
  const phoneDigits = (value: string) => value.replace(/\D/g, '').replace(/^(?:0090|90|0)(?=\d{10}$)/, '');
  const digits = phoneDigits(query);
  return digits.length > 0 && phoneDigits(user.contact.phone).includes(digits);
}
const studentOrder={column:-1,desc:false};
const collator=new Intl.Collator('tr',{numeric:true,sensitivity:'base'});
function cellLabel(cell:{r:number;f:number}){
  return ['61+ gün','31–60 gün','15–30 gün','8–14 gün','0–7 gün'][cell.r-1]+' · '+['1','2–4','5–9','10–19','20+'][cell.f-1]+' etkileşim';
}
function cellMatches(row:RfmRow){
  return !state.rfmCell||(row.r===state.rfmCell.r&&row.f===state.rfmCell.f);
}
function customers():string {
  const matches=state.rfmCell?userRfmRows().filter(cellMatches):null;
  const frequencies=new Map(matches?.map(row=>[row.user.id,row.frequency]));
  const all=matches?matches.map(row=>row.user):scopedUsers();
  let rows=all;
  if(state.search)rows=rows.filter(u=>matchesCustomer(u,state.search));
  if(state.customerStatus!=='all')rows=rows.filter(u=>status(u)===state.customerStatus);
  if(studentOrder.column>=0){
    const {column,desc}=studentOrder;
    const segments=column===3?new Map(rfeUsers(rows).map(u=>[u.id,u.segment])):null;
    const entries=rows.map(u=>({u,key:column===0?u.label:column===1?u.registeredAt:column===2?u.lastMeaningful||'':column===3?segments?.get(u.id)||'':status(u)}));
    rows=entries.sort((a,b)=>(desc?-1:1)*collator.compare(a.key,b.key)).map(item=>item.u);
  }
  const pageSize=100,pageCount=Math.max(1,Math.ceil(rows.length/pageSize));
  state.customerPage=Math.min(state.customerPage,pageCount);
  const first=(state.customerPage-1)*pageSize,visibleRows=rows.slice(first,first+pageSize);
  const segments=new Map(rfeUsers(visibleRows).map(u=>[u.id,u.segment]));
  const shownFrom=rows.length?first+1:0,shownTo=Math.min(first+pageSize,rows.length);
  const pagination=`<nav class="customer-pagination" aria-label="Öğrenci listesi sayfaları"><span aria-live="polite">${fmt(shownFrom)}–${fmt(shownTo)} / ${fmt(rows.length)} öğrenci · Sayfa ${state.customerPage} / ${pageCount}</span><div><button type="button" class="btn" data-customer-page="prev" aria-label="Önceki sayfa" ${state.customerPage<=1?'disabled':''}>Önceki</button><button type="button" class="btn" data-customer-page="next" aria-label="Sonraki sayfa" ${state.customerPage>=pageCount?'disabled':''}>Sonraki</button></div></nav>`;
  const verified=all.filter(u=>u.verified==='Doğrulanmış').length;
  const active=all.filter(u=>status(u)==='Aktif').length;
  const studentList=table(['ÖĞRENCİ','KAYIT','SON ANLAMLI İŞLEM','RFE','DURUM'],visibleRows.map(u=>userRow(u,segments.get(u.id),frequencies.get(u.id))))+pagination;
  return `${heading('İLİŞKİ YÖNETİMİ','Müşteriler','Öğrenci ilişkileri ve partner portföyü · sentetik etiketler kullanılır.',`<button class="btn" data-export="users">↓ CSV dışa aktar</button>`)}
    <div class="kpi-grid crm-kpi-grid inline-metrics">${metric('Kayıtlı öğrenci',fmt(all.length),'Tek üniversite · kanal kapsamı')}${metric('Aktif öğrenci',fmt(active),'Seçilen dönemde anlamlı etkileşim')}${metric('Doğrulanmış öğrenci',fmt(verified),'Hesap doğrulaması tamamlandı')}${metric('Partner',fmt(workspace.partners.length),'1 üniversite · 24 işletme · 33 topluluk')}</div>
    <div class="panel table-panel"><div class="table-toolbar"><div><h2>Öğrenci kayıtları</h2>${state.rfmCell?`<div class="rfm-active-filter">Harita · ${cellLabel(state.rfmCell)} <button class="btn btn-small" id="clearCustomerCell">Filtreyi temizle</button></div>`:""}<p>${fmt(rows.length)} eşleşen profil</p></div><div class="toolbar-controls"><select id="customerStatus" class="btn"><option value="all">Tüm durumlar</option><option>Aktif</option><option>Kayıp riski</option><option>Uzun süre kullanmıyor</option><option>Pasif</option></select><label class="search-box">⌕ <input id="customerSearch" value="${esc(state.search)}" aria-label="Ad, kullanıcı numarası, telefon veya e-posta ara" placeholder="Ad, telefon veya e-posta ara" /></label></div></div>${matches?studentList:detailDisclosure('Öğrenci listesini göster',studentList,rows.length)}</div>
    ${panel('Partner türü','Bandırma pilot senaryosu',barChart([{label:'Üniversite',value:1},{label:'İşletmeler',value:24},{label:'Topluluklar',value:33}],'Partner türü sayıları'))}`;
}
type ProfileAction={id:number;userId:number;kind:string;text:string;due:string;author:string;at:string};
let section='Özet';
let subpage='';
const channels={sms:'SMS',email:'E-posta',push:'Uygulama bildirimi'};
const actionLabels:Record<string,string>={warn:'Uyarı',restrict:'Kısıtlama',restore:'Kısıtlama kaldırıldı'};
function restricted(id:number){
 return workspace.profileActions.find(a=>a.userId===id&&['restrict','restore'].includes(a.kind))?.kind==='restrict';
}
function segmentBadge(user:User){
 const segment=rfeUsers().find(row=>row.id===user.id)?.segment||'Pasif';
 return segment===status(user)?'':badge(segment);
}
function profile(id:number):string{
 const u=usersById.get(id);
 if(!u||workspace.account.role!=='admin')return customers();
 const events=workspace.engagements.filter(e=>e.userId===id).sort((a,b)=>b.at.localeCompare(a.at));
 const valid=events.filter(e=>e.status==='valid');
 const saved=valid.filter(e=>e.type==='save');
 const tickets=workspace.tickets.filter(t=>t.userId===id);
 const touches=workspace.campaignEvents.filter(e=>e.userId===id).sort((a,b)=>b.at.localeCompare(a.at));
 const records=workspace.profileActions.filter(a=>a.userId===id);
 const notes=records.filter(a=>a.kind==='note');
 const done=new Set(records.filter(a=>a.kind==='done').map(a=>a.text));
 const pending=notes.filter(a=>a.due&&!done.has(String(a.id))).sort((a,b)=>a.due.localeCompare(b.due));
 const limited=restricted(id);
 const photo=localStorage.getItem('crm-avatar-'+id);
 const avatar=photo?.startsWith('data:image/jpeg;base64,')?`<img src="${esc(photo)}" width="68" height="68" style="border-radius:50%;object-fit:cover" alt="">`:'K'+id;
 const [faculty,course]=[['Mühendislik ve Doğa Bilimleri','Bilgisayar Mühendisliği'],['İktisadi ve İdari Bilimler','İşletme'],['Sağlık Bilimleri','Hemşirelik']][id%3]!;
 const tabs=['Özet','Hareketler','Kampanyalar','İletişim','Destek','Hesap yönetimi'];
 const groups:Record<string,string[]>={'Hareketler':['Son işlemler','Etkinlikler','Favoriler','İlişkili kayıtlar'],'İletişim':['İzinler','SMS geçmişi','Gelen kutusu'],'Hesap yönetimi':['Notlar ve takip','Uyarılar ve kısıtlamalar']};
 const group=groups[section]||[];
 const page=group.includes(subpage)?subpage:group[0]||section;
 const nav=(labels:string[],active:string,key:string)=>labels.map(label=>`<button class="btn" data-${key}="${label}" aria-pressed="${label===active}">${label}</button>`).join('');
 const row=(label:string,v:unknown)=>`<div class="summary-line"><span>${esc(label)}</span><b>${esc(v)}</b></div>`;
 const feed=(items:Engagement[])=>`<div class="person-log">${items.map(e=>{
 const icon=({save:'♥',attendance_confirmed:'✓',follow:'＋',event_view:'◎',event_click:'↗'} as Record<string,string>)[e.type]||'•';
 return `<article data-state="${e.status}"><i aria-hidden="true">${icon}</i><div><b>${esc(eventLabel(e.type))} · ${esc(listingsById.get(e.listingId)?.title)}</b><small>${fmtDate(e.at)} · ${{valid:'Geçerli',cancelled:'İptal edildi',rejected:'Reddedildi',spam:'Spam'}[e.status]} · ${esc(channelNames[e.channel])}</small></div></article>`;
 }).join('')||'Kayıt yok.'}</div>`;
 const sms=`<button class="btn btn-primary" data-sms="${id}" ${limited||!u.consents.sms||!u.contact?.phone?'disabled':''}>Kampanya SMS’i gönder</button>`;
 const link=(tab:string,label:string)=>`<button class="btn" data-section="${tab}">${label}</button>`;
 let body='';
 if(page==='Özet'){
 const last30=Array.from({length:30},(_,i)=>new Date(Date.parse(state.filters.to+'T12:00:00Z')-(29-i)*86400000).toISOString().slice(0,10));
 const points=last30.map(date=>({label:fmtDate(date).slice(0,6),value:valid.filter(e=>e.at.startsWith(date)).length}));
 const interests=new Map<string,number>();
 for(const e of valid){
   const l=listingsById.get(e.listingId);
   if(l?.category!=='Etkinlik'||!['save','interest','join_request','attendance_confirmed'].includes(e.type))continue;
   const label=l.eventCategory||l.title;
   interests.set(label,(interests.get(label)||0)+1);
 }
 const ranked=[...interests].sort((a,b)=>b[1]-a[1]).slice(0,5);
 body=(pending.length?link('Hesap yönetimi',`${pending.length} açık takip · ${esc(pending[0]!.due.replace('T',' '))}`):'')+
 panel('Son 30 günlük aktivite',fmtDate(last30[0]!)+' – '+fmtDate(state.filters.to)+' · Geçerli içerik işlemleri',dailyActivity(points))+
 `<div class="chart-grid equal">${panel('Son işlemler','Tüm kayıtlar · en yeniden eskiye',feed(events.slice(0,5))+link('Hareketler','Tüm hareketler'))}
 <div class="person-stack">${panel('İlgi alanları','Favori, ilgi, başvuru ve katılım sayıları',ranked.length?ranked.map(([k,v])=>row(k,v)).join(''):'Henüz yeterli etkinlik kaydı yok.')}
 ${panel('Eğitim bilgileri','Örnek öğrenci kaydı',row('Üniversite','Bandırma Onyedi Eylül Üniversitesi')+row('Fakülte',faculty)+row('Bölüm',course)+row('Sınıf',id%4+1))}</div></div>`;
 }else if(page==='Son işlemler'||page==='Favoriler')body=feed(page==='Favoriler'?saved:events);
 else if(page==='Etkinlikler'){
 const ids=[...new Set(events.filter(e=>listingsById.get(e.listingId)?.category==='Etkinlik').map(e=>e.listingId))];
 body=ids.map(key=>{const list=valid.filter(e=>e.listingId===key);return panel(esc(listingsById.get(key)?.title),'Geçerli işlemler',['event_view','save','join_request','attendance_confirmed'].map(t=>row(eventLabel(t),list.filter(e=>e.type===t).length)).join(''))}).join('')||'Etkinlik kaydı yok.';
 }else if(page==='İlişkili kayıtlar'){
 const all=[...(workspace.directory?.businesses||[]).map(x=>({id:x.id,name:x.name,type:'İşletme'})),...(workspace.directory?.communities||[]).map(x=>({id:x.id,name:x.name,type:'Topluluk'}))];
 const latest=new Map<string,ProfileAction>();
 for(const a of records)if((a.kind==='directory_link'||a.kind==='directory_unlink')&&!latest.has(a.text))latest.set(a.text,a);
 const linked=all.filter(x=>latest.get(x.id)?.kind==='directory_link');
 const available=all.filter(x=>latest.get(x.id)?.kind!=='directory_link');
 body=panel('İlişkili işletme ve topluluklar','Elle eklenen referanslar. Takip, katılım veya ziyaret olarak sayılmaz.',linked.map(x=>`<div class="summary-line"><span>${esc(x.type)} · ${esc(x.name)}</span><button class="btn" data-kind="directory_unlink" data-value="${esc(x.id)}">İlişkiyi kaldır</button></div>`).join('')||'<p>Henüz ilişki eklenmedi.</p>')+
 panel('Rehberden ilişki ekle','Liste 18 Aralık 2026 kaynaklarına dayanır.',`<form id="directoryLinkForm"><label>Kayıt seçin <select name="directoryId" required><option value="">Seçin</option>${available.map(x=>`<option value="${esc(x.id)}">${esc(x.type)} · ${esc(x.name)}</option>`).join('')}</select></label> <button class="btn btn-primary">İlişki ekle</button></form>`);
 }else if(page==='Kampanyalar')body=touches.map(e=>row(workspace.campaigns.find(c=>c.id===e.campaignId)?.title||'Kampanya',(({open:'Görüntüleme',click:'Tıklama',save:'Kaydetme',redeem:'Kullanım'} as Record<string,string>)[e.type]||'İşlem')+' · '+fmtDate(e.at))).join('')||'Kampanya kaydı yok.';
 else if(page==='Destek')body=`<div><button class="btn" data-action="ticket" data-user="${id}">＋ Talep ekle</button></div>`+ (tickets.length?table(['Takip no','Kategori','Açılış','Öncelik','Durum','Görevli','Çözüm süresi'],tickets.map(t=>`<tr><td><button class="table-link" data-ticket="${esc(t.id)}">${esc(t.id)}</button></td><td>${esc(t.category)}</td><td>${fmtDate(t.createdAt)}</td><td>${esc(t.priority)}</td><td>${badge(eventLabel(t.status))}</td><td>${esc(t.assignee)}</td><td>${t.resolvedAt?Math.round((Date.parse(t.resolvedAt)-Date.parse(t.createdAt))/3600000)+' sa':'—'}</td></tr>`)):'Henüz talep yok.');
 else if(page==='İzinler'){
 body=panel('İletişim tercihleri','Demo kullanıcı tercihlerini değiştirir. Harici mesaj gönderilmez.',(Object.keys(channels) as (keyof typeof channels)[]).map(k=>`<div class="summary-line"><span>${channels[k]} · ${u.consents[k]?'Açık':'Kapalı'}</span><button class="btn" data-kind="${k}" data-value="${u.consents[k]?'withdrawn':'granted'}">${channels[k]} ${u.consents[k]?'kapat':'aç'}</button></div>`).join(''))+
 panel('İzin geçmişi','En yeni değişiklikler üstte',(u.consentHistory||[]).slice().reverse().map(h=>row(channels[h.channel],fmtDate(h.at)+' · '+({granted:'İzin verildi',withdrawn:'Geri çekildi',denied:'İzin verilmedi'})[h.status])).join('')||'Kayıt yok.');
 }else if(page==='SMS geçmişi'||page==='Gelen kutusu')body=deliveryHistory(u,page==='Gelen kutusu');
 else {
 const isNote=page==='Notlar ve takip';
 const list=isNote?notes:records.filter(a=>actionLabels[a.kind]);
 body=panel(isNote?'Yönetici notu':'Hesap işlemi',isNote?'Hatırlatmalar bu profilde görünür.':'Kısıtlama demo kampanya SMS’lerini engeller.',`
 <form id="personForm" class="person-stack">${isNote?'<label>Takip zamanı (isteğe bağlı)<input type="datetime-local" name="due"></label>':`<label>İşlem<select name="kind"><option value="warn">Uyarı kaydet</option>${limited?'<option value="restore">Kısıtlamayı kaldır</option>':'<option value="restrict">Hesabı kısıtla</option>'}</select></label>`}
 <label>${isNote?'Not':'Gerekçe'}<textarea name="text" required maxlength="800" rows="3"></textarea></label><div><button class="btn btn-primary">Kaydet</button></div></form>`)+
 list.map(a=>panel(isNote?'Yönetici notu':actionLabels[a.kind],esc(a.author)+' · '+messageTime(a.at),`<p>${esc(a.text)}</p>${a.due?row('Takip',a.due.replace('T',' '))+(done.has(String(a.id))?'Tamamlandı':`<button class="btn" data-kind="done" data-value="${a.id}">${Date.parse(a.due)<Date.now()?'Gecikti · ':''}Takibi tamamla</button>`):''}`)).join('');
 }
 return `<div class="person-stack"><div class="person-actions"><button class="btn" data-action="back-customers">← Listeye dön</button>${link('Hesap yönetimi','Not ekle')}${link('İletişim','İzinleri yönet')}${sms}</div>
 <section class="panel person-head"><div class="person-id"><span aria-hidden="true">${avatar}</span><button class="btn" id="editPhoto">Fotoğraf</button><div><h1>${esc(u.label)}</h1><p>Kayıt ${fmtDate(u.registeredAt)} · ${esc(channelNames[u.channel])}</p>${badge(u.verified)} ${badge(status(u))} ${segmentBadge(u)} ${limited?badge('Kısıtlı'):''}</div></div>
 <div class="user-preview-details">${contactDetails(u)}</div>
 <div class="profile-kpis">${[['Doğrulanmış katılım',valid.filter(e=>e.type==='attendance_confirmed').length],['Favori',saved.length],['Kampanya kullanımı',touches.filter(e=>e.type==='redeem').length],['Destek talebi',tickets.length],['Aktif gün',u.meaningfulDays.size],['Son anlamlı işlem',u.lastMeaningful?fmtDate(u.lastMeaningful):'Yok']].map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div></section>
 <nav class="person-actions" aria-label="Profil bölümleri">${nav(tabs,section,'section')}</nav>
 ${group.length?`<div class="person-actions">${nav(group,page,'subpage')}</div>`:''}
 <div class="person-stack" id="personBody">${body}</div></div>`;
}
function bindPerson(){
 const userId=state.selectedUser;
 if(!userId)return;
 const photoButton=document.querySelector<HTMLButtonElement>('#editPhoto');
 if(photoButton)photoButton.onclick=()=>{
   const key='crm-avatar-'+userId;
   modal('Profil fotoğrafı',`<label class="form-field">JPG veya PNG · En fazla 5 MB<input type="file" id="profileImage" accept="image/png,image/jpeg"></label>
   <p>Fotoğraf bu tarayıcıda saklanır.</p>${localStorage.getItem(key)?'<label><input type="checkbox" id="removePhoto"> Fotoğrafı kaldır</label>':''}`,'Kaydet',async()=>{
     if(document.querySelector<HTMLInputElement>('#removePhoto')?.checked)localStorage.removeItem(key);
     else{
       const image=await ticketImage('#profileImage');
       if(!image)throw new Error('Bir fotoğraf seçin.');
       localStorage.setItem(key,image);
     }
     render();
   });
 };
 document.querySelectorAll<HTMLButtonElement>('[data-section],[data-subpage]').forEach(b=>b.onclick=()=>{
   const {section:next,subpage:sub}=b.dataset;
   if(next)section=next;
   subpage=sub||'';
   render();
   const active=document.querySelector<HTMLElement>(sub?'[data-subpage][aria-pressed=true]':'[data-section][aria-pressed=true]');
   active?.focus({preventScroll:true});active?.scrollIntoView({block:'nearest'});
 });
 async function record(button:HTMLButtonElement,data:object){
   button.disabled=true;
   try{await mutate('profile-actions',{userId,...data},'Profil güncellendi.');button.form?.reset()}
   catch(error){toast((error as Error).message)}
   finally{button.disabled=false}
 }
 document.querySelectorAll<HTMLButtonElement>('[data-kind][data-value]').forEach(b=>b.onclick=()=>record(b,{kind:b.dataset.kind,text:b.dataset.value}));
 const linkForm=document.querySelector<HTMLFormElement>('#directoryLinkForm');
 if(linkForm)linkForm.onsubmit=async e=>{e.preventDefault();const text=String(new FormData(linkForm).get('directoryId')||'');if(text)await record(linkForm.querySelector('button')!,{kind:'directory_link',text});};
 const form=document.querySelector<HTMLFormElement>('#personForm');
 if(form)form.onsubmit=async e=>{
   e.preventDefault();
   const data=new FormData(form);
   const text=String(data.get('text')||'').trim();
   if(!text)return toast('Lütfen açıklama girin.');
   await record(form.querySelector('button')!,{text,kind:data.get('kind')||'note',due:data.get('due')});
 };
}
document.addEventListener('click',async e=>{
 const b=(e.target as Element)?.closest<HTMLButtonElement>('[data-copy-contact]');
 if(!b)return;
 try{await navigator.clipboard.writeText(b.dataset.copyContact!);toast('Panoya kopyalandı.')}catch{toast('Kopyalama izni yok. Bilgiyi seçerek kopyalayın.')}
});
function engagementsPage():string{const ev=scopedEvents().sort((a,b)=>b.at.localeCompare(a.at));return `${heading('ETKİLEŞİM GÜNLÜĞÜ','İşlemler','Sipariş veya satış değil: keşif, niyet, kampanya ve sosyal ilan olayları.',`<button class="btn" data-export="events">↓ CSV dışa aktar</button>`)}<div class="kpi-grid crm-kpi-grid inline-metrics">${metric('Nitelikli olay',fmt(ev.filter(isQualified).length),'İlgi · katılım · iletişim')}${metric('Favori',fmt(ev.filter(e=>e.type==='save').length),'Fiziksel ziyaret sayılmaz')}${metric('Katılım talebi',fmt(ev.filter(e=>e.type==='join_request').length),'Niyet kaydı')}${metric('Doğrulanmış katılım',fmt(ev.filter(e=>e.type==='attendance_confirmed').length),'Olayla kanıtlandı')}</div><div class="panel table-panel"><div class="table-toolbar"><div><h2>Geçerli olaylar</h2><p>Seçilen dönem ve ortak filtre durumuna göre</p></div><label class="search-box">⌕ <input id="eventSearch" placeholder="Kullanıcı veya içerik" /></label></div><div id="eventTable">${pagedTable('events',['KAYIT','ÖĞRENCİ','İÇERİK','KANAL','ETKİLEŞİM','TARİH','DURUM'],eventRows(sortedEvents(ev).slice(0,100)))}</div></div>`;}

function colorFor(type:string):string{return ({open:'#2388ef',click:'#8c55dc',save:'#fa7a27',redeem:'#18a76b'} as Record<string,string>)[type]||'#ff6b35';}
function campaignBars(series: {name:string;color:string;points:{label:string;value:number}[]}[]): string {
  const max = Math.max(1,...series.flatMap(item => item.points.map(point => point.value)));
  const scale = Math.ceil(max / 4 / 10) * 10 || 1;
  const ceiling = scale * 4;
  const ticks = [ceiling, scale * 3, scale * 2, scale, 0];
  const groups = series[0]!.points.map(({label},i) => {
    const bars = series.map(item => {
      const value = item.points[i]!.value;
      return `<span class="campaign-bar" tabindex="0" role="img" aria-label="${esc(label)} · ${esc(item.name)}: ${fmt(value)}" title="${esc(label)} · ${esc(item.name)}: ${fmt(value)}" style="--bar-height:${value/ceiling*100}%;--bar-color:${item.color}"><b>${fmt(value)}</b></span>`;
    }).join('');
    return `<div class="campaign-period"><div>${bars}</div><small>${esc(label)}</small></div>`;
  });
  return `<div class="campaign-chart" role="group" aria-label="Dönemlere göre kampanya performansı"><div class="campaign-axis" aria-hidden="true">${ticks.map(tick=>`<span>${fmt(tick)}</span>`).join('')}</div><div class="campaign-bars">${groups.join('')}</div></div>
    <details><summary>Grafik verileri</summary>${table(['Dönem',...series.map(item=>item.name)],series[0]!.points.map(({label},i)=>
      `<tr><td>${esc(label)}</td>${series.map(item=>'<td>'+fmt(item.points[i]!.value)+'</td>').join('')}</tr>`))}</details>`;
}

function showCampaign(id:string):void {
  const campaign = workspace.campaigns.find(item => item.id === id);
  if (!campaign) return;
  const records = workspace.campaignEvents.filter(event => event.campaignId === id && inRange(event.at) && matches(event.userId,event.channel));
  const views = records.filter(event => event.type === 'open');
  const points = days().map(date => ({
    label:fmtDate(date), value:views.filter(event=>event.at.startsWith(date)).length
  }));
  const metrics = [
    ['Tekil görüntüleyen',new Set(views.map(event=>event.userId)).size],
    ['Görüntüleme',views.length],
    ['Tıklama',records.filter(event=>event.type==='click').length],
    ['Kaydetme',records.filter(event=>event.type==='save').length],
    ['Kullanım',records.filter(event=>event.type==='redeem').length],
    ['Tekil kullanan',new Set(records.filter(event=>event.type==='redeem').map(event=>event.userId)).size]
  ] as const;
  const uses=records.filter(e=>e.type==='redeem').length;
  const previousStart=new Date(Date.parse(state.filters.from)-days().length*86400000).toISOString().slice(0,10);
  const previous=workspace.campaignEvents.filter(e=>e.campaignId===id&&matches(e.userId,e.channel)&&e.at.slice(0,10)>=previousStart&&e.at.slice(0,10)<state.filters.from);
  const unique=new Set(views.map(e=>e.userId));
  const converted=new Set(records.filter(e=>e.type==='redeem').map(e=>e.userId));
  const spent=workspace.costs.filter(c=>c.campaignId===id&&inRange(c.at)).reduce((sum,c)=>sum+c.amount,0);
  const tl=(v:number)=> (v/100).toLocaleString('tr-TR',{style:'currency',currency:'TRY'});
  const report=[
    ['Dönüşüm',unique.size?(100*converted.size/unique.size).toFixed(1)+'%':'—','Tekil kullananlar / tekil görüntüleyenler · bağımsız olaylar'],
    ['Tanıtım gideri',tl(spent),'Seçili dönemdeki kayıtlı kampanya giderleri'],
    ['Kullanım başı maliyet',uses?tl(spent/uses):'—','Dönem gideri / kullanım adedi'],
    ['Kalan bütçe',tl(campaign.budget-workspace.costs.filter(c=>c.campaignId===id).reduce((sum,c)=>sum+c.amount,0)),'Bütçe eksi tüm kayıtlı giderler']
  ];
  modal(campaign.title,`<section class="campaign-report">
    <p>${esc(campaign.partner.name)} · ${esc(channelNames[campaign.channel])} · ${badge(campaign.status)}</p>
    <p>Başlangıç · ${fmtDate(campaign.start)}</p>
    <h3>${fmtDate(state.filters.from)} – ${fmtDate(state.filters.to)}</h3>
    <div class="report-metrics">${metrics.map(([label,value])=>`<div>${label}<strong>${fmt(value)}</strong></div>`).join('')}</div>
    <div class="report-metrics">${report.map(([label,value,info])=>`<div>${label} <span tabindex="0" title="${info}" aria-label="${info}">ⓘ</span><strong>${value}</strong></div>`).join('')}</div>
    <h3>Önceki dönemle karşılaştırma</h3>
    <p>${previous.length?`Önceki ${days().length} günde ${previous.filter(e=>e.type==='open').length} görüntüleme, ${previous.filter(e=>e.type==='redeem').length} kullanım. Bu dönemde ${views.length} görüntüleme, ${uses} kullanım.`:'Önceki dönemde karşılaştırılabilir olay yok.'}</p>
    <h3>Kanal performansı</h3>
    ${[...new Set(records.map(e=>e.channel))].map(c=>`<p>${channelNames[c]} · ${records.filter(e=>e.channel===c&&e.type==='open').length} görüntüleme · ${records.filter(e=>e.channel===c&&e.type==='redeem').length} kullanım</p>`).join('')||'<p>Kayıt yok.</p>'}
    <h3>Günlük görüntüleme</h3>
    ${views.length ? campaignBars([{name:'Görüntüleme',points,color:'#1755b5'}]) : '<p>Bu dönemde görüntüleme kaydı yok.</p>'}
  </section>`,'Kapat',()=>{});
  $('#modal .modal-footer [data-close]').remove();
}

function communityEventsPage():string{
 const ownedItems=workspace.listings.filter(item=>item.category==='Etkinlik').sort((a,b)=>(b.eventAt||b.createdAt).localeCompare(a.eventAt||a.createdAt));
 const sampleItems:(typeof Data.listings[number])[]=[{id:'DEMO-COM-EVT-03',code:'E03',title:'Kampüs fotoğraf sergisi',category:'Etkinlik',eventCategory:'Kültür ve sanat',ownerId:workspace.account.partnerId||'COM01',owner:'Topluluk',createdAt:'2026-10-20',eventAt:'2026-11-14',location:'Kampüs sanat galerisi',description:'Topluluk üyelerinin çektiği fotoğraflardan oluşan sergi. Katılım ücretsizdir; önceden bildirim bırakmak yeterlidir.',status:'published',fee:0},{id:'DEMO-COM-EVT-01',code:'E01',title:'Kampüs tanışma buluşması',category:'Etkinlik',eventCategory:'Sosyal buluşma',ownerId:workspace.account.partnerId||'COM01',owner:'Topluluk',createdAt:'2026-09-18',eventAt:'2026-09-18',location:'Kampüs etkinlik alanı',description:'Yeni dönem için topluluk üyeleriyle tanışma buluşması.',status:'published',fee:0},{id:'DEMO-COM-EVT-02',code:'E02',title:'Alternatif müzik akşamı',category:'Etkinlik',eventCategory:'Müzik',ownerId:workspace.account.partnerId||'COM01',owner:'Topluluk',createdAt:'2026-08-22',eventAt:'2026-08-22',location:'Öğrenci merkezi',description:'Yerel gruplarla düzenlenen samimi bir müzik akşamı.',status:'published',fee:0}];
 const items=[...ownedItems,...sampleItems.slice(0,Math.max(0,6-ownedItems.length))].slice(0,6);
 communityEventDisplayItems=items;
 const today='2026-10-31',isPhotoWalk=(item:typeof items[number])=>item.title==='Fotoğraf yürüyüşü',statusOf=(item:typeof items[number])=>isPhotoWalk(item)&&(item.eventAt||item.createdAt)<today?'published':item.status;
 const active=items.filter(item=>statusOf(item)==='published'&&(item.eventAt||item.createdAt)>=today),past=items.filter(item=>statusOf(item)==='published'&&(item.eventAt||item.createdAt)<today),cancelled=items.filter(item=>statusOf(item)==='cancelled'),drafts=items.filter(item=>statusOf(item)==='draft');
 const countType=(item:typeof items[number],type:string)=>workspace.engagements.filter(event=>event.listingId===item.id&&event.status==='valid'&&event.type===type).length;
 const requests=(item:typeof items[number])=>communityEventSampleMetrics[item.title]?.requests??countType(item,'join_request');
 const confirmed=(item:typeof items[number])=>communityEventSampleMetrics[item.title]?.confirmed??countType(item,'attendance_confirmed');
 const views=(item:typeof items[number])=>communityEventSampleMetrics[item.title]?.views??countType(item,'event_view');
 const totalEvents=items.filter(item=>statusOf(item)!=='cancelled').length,totalRequests=items.reduce((sum,item)=>sum+requests(item),0),totalConfirmed=items.reduce((sum,item)=>sum+confirmed(item),0),totalParticipation=totalRequests+totalConfirmed;
 const performanceEvents=[...items].filter(item=>statusOf(item)==='published'&&(item.eventAt||item.createdAt)<today).sort((a,b)=>requests(b)-requests(a)).slice(0,8);
 const maxPerformance=Math.max(4,...performanceEvents.flatMap(item=>[requests(item),confirmed(item)])),performanceScale=Math.ceil(maxPerformance/4)*4;
 const performanceTicks=Array.from({length:5},(_,index)=>Math.round(performanceScale*(4-index)/4));
 const performanceChart=`<div class="community-performance-chart" role="group" aria-label="Etkinlik bazlı katılım bildirimleri ve doğrulanmış katılım karşılaştırması"><div class="community-performance-axis">${performanceTicks.map(value=>`<span>${fmt(value)}</span>`).join('')}</div><div class="community-performance-plot" style="--group-count:${Math.max(1,performanceEvents.length)}">${performanceEvents.map(item=>{const requestCount=requests(item),confirmedCount=confirmed(item),shortTitle=item.title.length>20?item.title.slice(0,19)+'…':item.title;return`<div class="community-performance-group"><div class="community-performance-bars"><span class="community-performance-bar is-request" tabindex="0" role="img" aria-label="${esc(item.title)} · Katılım bildirimi: ${requestCount}" data-performance-tooltip="${esc(item.title)} · Katılım bildirimi: ${requestCount}" style="height:${Math.max(1,requestCount/performanceScale*100)}%"></span><span class="community-performance-bar is-confirmed" tabindex="0" role="img" aria-label="${esc(item.title)} · Doğrulanmış katılım: ${confirmedCount}" data-performance-tooltip="${esc(item.title)} · Doğrulanmış katılım: ${confirmedCount}" style="height:${Math.max(1,confirmedCount/performanceScale*100)}%"></span></div><span class="community-performance-label" title="${esc(item.title)}">${esc(shortTitle)}</span></div>`;}).join('')||'<p class="community-performance-empty">Karşılaştırılacak etkinlik bulunmuyor.</p>'}</div></div><div class="community-performance-legend"><span><i class="is-request"></i>Katılım bildirimi</span><span><i class="is-confirmed"></i>Doğrulanmış katılım</span></div><div id="communityPerformanceTooltip" class="community-performance-tooltip" role="tooltip" hidden></div>`;
 const eventCard=(item:typeof items[number])=>`<article class="community-event-card"><button type="button" class="community-event-open" data-event-detail="${esc(item.id)}" aria-label="${esc(item.title)} performans ayrıntılarını aç"><span class="community-event-date"><b>${new Intl.DateTimeFormat('tr-TR',{day:'2-digit',timeZone:'UTC'}).format(new Date((item.eventAt||item.createdAt)+'T12:00:00Z'))}</b><span>${new Intl.DateTimeFormat('tr-TR',{month:'short',timeZone:'UTC'}).format(new Date((item.eventAt||item.createdAt)+'T12:00:00Z'))}</span></span><span class="community-event-main"><span class="community-event-title"><span><strong>${esc(item.title)}</strong><small>${esc(item.eventCategory||'Etkinlik')} · ${esc(item.location||'Konum eklenmedi')}</small></span></span><span class="community-event-description">${esc(item.description||'Etkinlik açıklaması eklenmemiş.')}</span><span class="community-event-stats"><span><b>${fmt(views(item))}</b> görüntülenme</span><span><b>${fmt(requests(item))}</b> katılım bildirimi</span><span><b>${fmt(confirmed(item))}</b> doğrulanmış katılım</span></span></span></button><div class="community-event-actions">${badge(statusOf(item)==='cancelled'?'İptal edildi':statusOf(item)==='draft'?'Taslak':(item.eventAt||item.createdAt)<today?'Tamamlandı':'Yayında')}${statusOf(item)!=='cancelled'?`<button class="btn btn-small" data-event-edit="${esc(item.id)}">Düzenle</button>${statusOf(item)==='published'&&(item.eventAt||item.createdAt)>=today?`<button class="btn btn-small event-cancel" data-event-cancel="${esc(item.id)}">İptal et</button>`:''}`:''}</div><div class="community-event-footer"><button type="button" class="community-event-more" data-event-detail="${esc(item.id)}">Performans ayrıntıları <span aria-hidden="true">›</span></button></div></article>`;
 const visible=[...active,...past,...drafts,...cancelled].filter(item=>communityEventFilter==='all'||(communityEventFilter==='upcoming'?active.includes(item):past.includes(item)||cancelled.includes(item)));
 return heading('TOPLULUK YÖNETİMİ','Etkinlikler','Etkinliklerinizi oluşturun, yönetin ve katılım sonuçlarını izleyin.','<div class="community-actions"><button class="btn" data-page-link="overview">← Geri</button><button class="btn btn-primary" data-event-create>＋ Yeni etkinlik</button></div>')+
 `<div class="community-event-kpis">${[
  {label:'Toplam etkinlik',value:fmt(totalEvents),detail:'Yayında, tamamlanan ve taslak etkinlikler',color:'#ee5926',icon:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4m8-4v4M3 10h18"/>',series:[0,totalEvents,totalEvents]},
  {label:'Yaklaşan',value:fmt(active.length),detail:'Yaklaşan tarihli etkinlikler',color:'#168c76',icon:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4m8-4v4M3 10h18M12 14v4m0-4h4"/>',series:[0,0,active.length]},
  {label:'Katılım bildirimi',value:fmt(totalRequests),detail:'Etkinliklere gelen toplam başvuru',color:'#2868d7',icon:'<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><path d="M8 9h8M8 13h6"/>',series:items.map(item=>requests(item))},
  {label:'Katılım oranı',value:`${(totalParticipation?totalConfirmed/totalParticipation*100:0).toLocaleString('tr-TR',{maximumFractionDigits:1})}%`,detail:`${fmt(totalConfirmed)} doğrulanmış / ${fmt(totalParticipation)} katılım kaydı`,color:'#8251c8',icon:'<path d="M3 3v18h18"/><path d="m7 14 4-4 4 4 6-7"/>',series:items.map(item=>{const total=requests(item)+confirmed(item);return total?confirmed(item)/total*100:0;})}
 ].map(card=>{const upcoming=card.label==='Yaklaşan'?active[0]:undefined;return `<article class="community-event-kpi ${upcoming?'is-clickable':''}" style="--kpi-color:${card.color}">${upcoming?`<button type="button" class="community-event-kpi-open" data-event-detail="${esc(upcoming.id)}" aria-label="${esc(upcoming.title)} etkinlik bilgilerini aç"></button>`:''}<div class="community-event-kpi-top"><span class="community-event-kpi-label">${card.label}</span><span class="community-event-kpi-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${card.icon}</svg></span></div><div class="community-event-kpi-bottom"><div><strong>${card.value}</strong><small>${card.detail}</small></div>${sparkline(card.series)}</div></article>`;}).join('')}</div>`+
 `${panel('Etkinlik performansı','Etkinlik bazlı katılım karşılaştırması',performanceChart,'community-performance-panel')}`+
 `<section class="panel community-events-panel"><div class="panel-heading"><div><h2>Etkinliklerim</h2><p>${fmt(visible.length)} etkinlik · görüntülenme ve katılım olayları etkinlik bazında</p></div><div class="community-event-filters">${[['all','Tümü'],['upcoming','Yaklaşan'],['past','Geçmiş']].map(([key,label])=>`<button class="btn btn-small ${communityEventFilter===key?'active':''}" data-event-filter="${key}" aria-pressed="${communityEventFilter===key}">${label}</button>`).join('')}</div></div><div class="community-event-list">${visible.map(eventCard).join('')||'<div class="empty-state">Bu görünümde etkinlik yok.</div>'}</div><p class="quiet-note">Katılım bildirimi başvuru/niyet sinyalidir; doğrulanmış katılımdan ayrı sayılır. Etkinlik kayıtları yalnızca bu topluluk hesabına aittir.</p></section>`+
 `<section class="panel community-notices-panel"><details class="community-notices-disclosure"><summary><span><strong>Son katılım bildirimleri</strong><small>En yeni geçerli katılım başvuruları · doğrulanmış katılımdan ayrı</small></span><span class="community-notice-count">${fmt(workspace.engagements.filter(event=>event.status==='valid'&&event.type==='join_request'&&items.some(item=>item.id===event.listingId)).length)} bildirim</span></summary><div class="community-notices-table">${table(['KULLANICI','ETKİNLİK','BİLDİRİM TARİHİ'],workspace.engagements.filter(event=>event.status==='valid'&&event.type==='join_request'&&items.some(item=>item.id===event.listingId)).sort((a,b)=>b.at.localeCompare(a.at)).slice(0,8).map(event=>`<tr><td>${esc(usersById.get(event.userId)?.label||'Kullanıcı')}</td><td>${esc(listingsById.get(event.listingId)?.title||'Etkinlik')}</td><td>${fmtDate(event.at)}</td></tr>`))}</div></details></section>`;
}
function communityCalendarItems():typeof Data.listings[number][]{
 const own=workspace.listings.filter(item=>item.category==='Etkinlik');
 const known=new Set(own.map(item=>item.id));
 const items=[...own,...communityEventDisplayItems.filter(item=>!known.has(item.id))];
 if(!items.some(item=>item.id==='DEMO-COM-EVT-03'))items.push({id:'DEMO-COM-EVT-03',code:'E03',title:'Kampüs fotoğraf sergisi',category:'Etkinlik',eventCategory:'Kültür ve sanat',ownerId:workspace.account.partnerId||'COM01',owner:'Topluluk',createdAt:'2026-10-20',eventAt:'2026-11-14',location:'Kampüs sanat galerisi',description:'Topluluk üyelerinin çektiği fotoğraflardan oluşan sergi. Katılım ücretsizdir; önceden bildirim bırakmak yeterlidir.',status:'published',fee:0});
 return items;
}
function calendarDate(date:Date):string{return`${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,'0')}-${String(date.getUTCDate()).padStart(2,'0')}`;}
function communityCalendarPage():string{
 const pivot=new Date(`${communityCalendarDate}T12:00:00Z`),monthStart=new Date(Date.UTC(pivot.getUTCFullYear(),pivot.getUTCMonth(),1,12)),monthEnd=new Date(Date.UTC(pivot.getUTCFullYear(),pivot.getUTCMonth()+1,0,12));
 const todayKey=calendarDate(new Date());
 const mondayOffset=(monthStart.getUTCDay()+6)%7,monthGridStart=new Date(monthStart.getTime()-mondayOffset*86400000),weekStart=new Date(pivot.getTime()-((pivot.getUTCDay()+6)%7)*86400000),start=communityCalendarMode==='week'?weekStart:monthGridStart;
 const cells=communityCalendarMode==='month'?42:communityCalendarMode==='week'?7:0,items=communityCalendarItems().filter(item=>item.eventAt&&item.status!=='draft'),eventsByDate=new Map<string,typeof items>();
 for(const item of items){const date=item.eventAt!;eventsByDate.set(date,[...(eventsByDate.get(date)||[]),item]);}
 const scheduled=getCommunityAnnouncements().filter(item=>item.status==='Zamanlandı'),makeEventClass=(item:typeof items[number])=>item.status==='cancelled'?'is-cancelled':(item.eventAt||'')<'2026-10-31'?'is-complete':'is-upcoming';
 const dayMarkup=(key:string,date:Date)=>{const events=eventsByDate.get(key)||[],notices=scheduled.filter(item=>item.scheduledAt.slice(0,10)===key),outside=communityCalendarMode==='month'&&date.getUTCMonth()!==pivot.getUTCMonth(),isToday=key===todayKey;return`<button type="button" class="community-calendar-day ${outside?'is-outside':''} ${key===communityCalendarDate?'is-selected':''} ${isToday?'is-today':''}" data-calendar-day="${key}" aria-label="${fmtDate(key)}${isToday?' · Bugün':''} · ${events.length} etkinlik, ${notices.length} zamanlanmış duyuru"><span class="community-calendar-day-number" ${isToday?'title="Bugün"':''}>${date.getUTCDate()}</span>${events.slice(0,2).map(item=>`<span class="community-calendar-event ${makeEventClass(item)}" data-calendar-event="${esc(item.id)}" title="${esc(item.title)}">${esc(item.title)}</span>`).join('')}${events.length>2?`<small>+${events.length-2} etkinlik</small>`:''}${notices.slice(0,1).map(item=>`<span class="community-calendar-notice" data-calendar-announcement="${esc(item.id)}" title="${esc(item.title)}">${esc(item.title)}</span>`).join('')}${notices.length>1?`<small>+${notices.length-1} duyuru</small>`:''}</button>`;};
 const days=Array.from({length:cells},(_,index)=>{const date=new Date(start.getTime()+index*86400000);return dayMarkup(calendarDate(date),date);}).join('');
 const rangeStart=communityCalendarMode==='week'?calendarDate(weekStart):calendarDate(monthStart),rangeEnd=communityCalendarMode==='week'?calendarDate(new Date(weekStart.getTime()+6*86400000)):calendarDate(monthEnd);
 const inRangeDate=(date:string)=>date>=rangeStart&&date<=rangeEnd,rangeEvents=items.filter(item=>inRangeDate(item.eventAt||'')),rangeNotices=scheduled.filter(item=>inRangeDate(item.scheduledAt.slice(0,10)));
 const selectedEvents=eventsByDate.get(communityCalendarDate)||[],selectedNotices=scheduled.filter(item=>item.scheduledAt.slice(0,10)===communityCalendarDate),datePlans=[...selectedEvents.map(item=>`<button type="button" class="calendar-plan-row" data-calendar-event="${esc(item.id)}"><span class="calendar-plan-icon ${makeEventClass(item)}" aria-hidden="true">${item.status==='cancelled'?'×':'▣'}</span><span><strong>${esc(item.title)}</strong><small>${item.status==='cancelled'?'İptal edildi':makeEventClass(item)==='is-complete'?'Tamamlandı':'Yaklaşan etkinlik'} · ${esc(item.location||'Konum eklenmedi')}</small></span><b aria-hidden="true">›</b></button>`),...selectedNotices.map(item=>`<button type="button" class="calendar-plan-row" data-calendar-announcement="${esc(item.id)}"><span class="calendar-plan-icon is-notice" aria-hidden="true">⌁</span><span><strong>${esc(item.title)}</strong><small>${item.scheduledAt.slice(11,16)} · Planlanan duyuru</small></span><b aria-hidden="true">›</b></button>`)].join('');
 const title=communityCalendarMode==='month'||communityCalendarMode==='list'?new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric',timeZone:'UTC'}).format(pivot):`${fmtDate(calendarDate(weekStart))} – ${fmtDate(calendarDate(new Date(weekStart.getTime()+6*86400000)))}`;
 const upcomingEvents=items.filter(item=>(item.eventAt||'')>='2026-10-31'&&item.status!=='cancelled').map(item=>({date:item.eventAt!,title:item.title,sub:'Yaklaşan etkinlik',id:item.id,kind:'event'})),upcomingNotices=scheduled.filter(item=>item.scheduledAt.slice(0,10)>='2026-10-31').map(item=>({date:item.scheduledAt.slice(0,10),title:item.title,sub:'Planlanan duyuru',id:item.id,kind:'notice'})),upcoming=[...upcomingEvents,...upcomingNotices].sort((a,b)=>a.date.localeCompare(b.date)).slice(0,6);
 const listEntries=[...rangeEvents.map(item=>({date:item.eventAt!,title:item.title,sub:item.status==='cancelled'?'İptal edilen etkinlik':makeEventClass(item)==='is-complete'?'Tamamlanan etkinlik':'Yaklaşan etkinlik',id:item.id,kind:'event'})),...rangeNotices.map(item=>({date:item.scheduledAt.slice(0,10),title:item.title,sub:'Planlanan duyuru',id:item.id,kind:'notice'}))].sort((a,b)=>a.date.localeCompare(b.date));
 const calendarContent=communityCalendarMode==='list'?`<div class="calendar-agenda-list">${listEntries.map(item=>`<button class="calendar-agenda-row" type="button" ${item.kind==='event'?`data-calendar-event="${esc(item.id)}"`:`data-calendar-announcement="${esc(item.id)}"`}><span class="community-event-date"><b>${new Intl.DateTimeFormat('tr-TR',{day:'2-digit',timeZone:'UTC'}).format(new Date(item.date+'T12:00:00Z'))}</b><span>${new Intl.DateTimeFormat('tr-TR',{month:'short',timeZone:'UTC'}).format(new Date(item.date+'T12:00:00Z'))}</span></span><span><strong>${esc(item.title)}</strong><small>${esc(item.sub)}</small></span><b aria-hidden="true">›</b></button>`).join('')||'<div class="empty-state">Bu dönemde plan yok. Yeni plan oluşturabilirsiniz.</div>'}</div>`:`<div class="community-calendar-grid ${communityCalendarMode==='week'?'is-week':''}">${['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map(day=>`<div class="community-calendar-weekday">${day}</div>`).join('')}${days}</div>`;
 return heading('TOPLULUK YÖNETİMİ','Takvim','Etkinliklerinizi ve duyurularınızı planlayın.','<button class="btn btn-primary" data-calendar-create>＋ Yeni plan</button>')+
 `<section class="community-calendar-layout"><div class="panel community-calendar-panel"><div class="community-calendar-toolbar"><div class="calendar-period-controls"><button class="btn btn-small calendar-arrow" data-calendar-nav="prev" aria-label="Önceki dönem">‹</button><h2>${title}</h2><button class="btn btn-small calendar-arrow" data-calendar-nav="next" aria-label="Sonraki dönem">›</button><button class="btn btn-small" data-calendar-nav="today">Bugün</button></div><div class="community-calendar-actions"><div class="calendar-view-switch" role="group" aria-label="Takvim görünümü"><button class="btn btn-small ${communityCalendarMode==='month'?'active':''}" data-calendar-mode="month" aria-pressed="${communityCalendarMode==='month'}">Ay</button><button class="btn btn-small ${communityCalendarMode==='week'?'active':''}" data-calendar-mode="week" aria-pressed="${communityCalendarMode==='week'}">Hafta</button><button class="btn btn-small ${communityCalendarMode==='list'?'active':''}" data-calendar-mode="list" aria-pressed="${communityCalendarMode==='list'}">Liste</button></div></div></div><div class="calendar-status-legend"><span><i class="is-upcoming"></i>Yaklaşan etkinlik</span><span><i class="is-notice"></i>Planlanan duyuru</span><span><i class="is-complete"></i>Tamamlanan</span><span><i class="is-cancelled"></i>İptal edilen</span></div>${calendarContent}${datePlans?`<section class="calendar-selected-plans"><h3>${fmtDate(communityCalendarDate)} — Günün planları</h3>${datePlans}</section>`:''}</div><aside class="panel community-calendar-upcoming"><div class="panel-heading"><div><h2>Yaklaşan planlar</h2><p>Etkinlik ve duyuru takvimi</p></div></div><div class="calendar-upcoming-list">${upcoming.map(item=>`<button type="button" class="calendar-upcoming-item" ${item.kind==='event'?`data-calendar-event="${esc(item.id)}"`:`data-calendar-announcement="${esc(item.id)}"`}><span class="community-event-date"><b>${new Intl.DateTimeFormat('tr-TR',{day:'2-digit',timeZone:'UTC'}).format(new Date(item.date+'T12:00:00Z'))}</b><span>${new Intl.DateTimeFormat('tr-TR',{month:'short',timeZone:'UTC'}).format(new Date(item.date+'T12:00:00Z'))}</span></span><span><strong>${esc(item.title)}</strong><small>${esc(item.sub)}</small></span><b aria-hidden="true">›</b></button>`).join('')||'<div class="empty-state">Yaklaşan plan bulunmuyor.</div>'}</div><button class="btn btn-primary calendar-create-button" data-announcement-create>＋ Duyuru planla</button></aside></section>`;
}
function announcementStorageKey():string{return`gelsene-community-announcements-${workspace.account.partnerId||workspace.account.username}`;}
function communityAnnouncementSamples():CommunityAnnouncement[]{
 const base:[string,string,string,string,string,CommunityAnnouncement['status'],number,number,number][]=[
  ['Sinema etkinliği duyurusu','Yeni etkinlik','DEMO-COM-EVT-03','Sinema etkinliğine hazır mısın?','14 Kasım’da kampüs sanat galerisinde buluşuyoruz. Katılım bildiriminizi bırakmayı unutmayın.','Gönderildi',46,35,20],
  ['Sinema etkinliğine son 24 saat','Hatırlatma','DEMO-COM-EVT-03','Yarın sinema etkinliğinde buluşuyoruz','Etkinliğimiz yarın 18.00’de başlıyor. Kampüs sanat galerisinde görüşürüz.','Zamanlandı',0,0,0],
  ['Kariyer buluşması duyurusu','Yeni etkinlik','DEMO-COM-EVT-01','Kariyer sohbetine davetlisin','Mezunlarla kariyer deneyimlerini konuşacağımız buluşmaya katıl.','Zamanlandı',0,0,0],
  ['Seramik atölyesi konum değişikliği','Güncelleme','DEMO-COM-EVT-02','Atölye mekânı güncellendi','Seramik atölyemiz öğrenci merkezinin giriş katındaki çok amaçlı salonda yapılacaktır.','Gönderildi',40,30,15],
  ['Yılbaşı etkinliği','Genel duyuru','','Yeni dönem planlarımız yakında','Topluluğun yeni dönem buluşmalarını yakında paylaşacağız.','Taslak',0,0,0],
  ['Fotoğraf yürüyüşü hatırlatması','Hatırlatma','DEMO-COM-EVT-03','Fotoğraf yürüyüşü için son çağrı','Kameranı al, kampüs çevresinde birlikte fotoğraf çekelim.','Gönderildi',44,33,18],
  ['Masa oyunu buluşması','Yeni etkinlik','DEMO-COM-EVT-02','Oyun masasında yerin hazır','Arkadaşını da al, masa oyunu akşamında bize katıl.','Gönderildi',38,29,14],
  ['Kampüs tanışma saati','Güncelleme','DEMO-COM-EVT-01','Buluşma saatimiz değişti','Tanışma buluşması 18.30’da başlayacak. Konum bilgisi aynı kaldı.','Gönderildi',42,32,19],
  ['Kış dönemi atölye programı','Yeni etkinlik','DEMO-COM-EVT-03','Atölye kayıtları açılıyor','Kış dönemi yaratıcı atölye programımızı keşfet ve yerini ayırt.','Zamanlandı',0,0,0],
  ['Müzik akşamı duyurusu','Genel duyuru','DEMO-COM-EVT-02','Toplulukta bu hafta müzik var','Yerel müzik gruplarıyla kampüste buluşuyoruz. Ayrıntıları yakında paylaşacağız.','Taslak',0,0,0],
  ['Sergi alanı bilgisi','Güncelleme','DEMO-COM-EVT-03','Sergi alanı bilgisi eklendi','Kampüs fotoğraf sergisi sanat galerisi fuaye alanında ziyaret edilebilir.','Zamanlandı',0,0,0],
  ['Topluluk haftası','Genel duyuru','','Topluluk haftasında yanımızda ol','Atölyeler, söyleşiler ve tanışma etkinlikleriyle dolu bir hafta bizi bekliyor.','Gönderildi',36,28,14],
 ];
 return base.map(([title,kind,eventId,subject,message,status,delivered,opens,clicks],index)=>({id:`sample-announcement-${String(index+1).padStart(2,'0')}`,title,kind,eventId,message:`${subject} — ${message}`,scheduledAt:status==='Gönderildi'?`2026-10-${String(19+index%12).padStart(2,'0')}T18:00`:`2026-11-${String(7+index%20).padStart(2,'0')}T18:00`,status,target:index%3===0?'Aktif takipçiler':'Tüm takipçiler',delivered,opens,clicks}));
}
function getCommunityAnnouncements():CommunityAnnouncement[]{
 const seed=communityAnnouncementSamples();
 try{const stored=localStorage.getItem(announcementStorageKey());if(stored){const parsed=JSON.parse(stored) as Partial<CommunityAnnouncement>[],current=parsed.map(item=>({...item,target:item.target||'Tüm takipçiler',delivered:item.delivered??(item.status==='Gönderildi'?46:0),opens:item.opens||0,clicks:item.clicks||0})) as CommunityAnnouncement[];if(localStorage.getItem(announcementStorageKey()+'-v2'))return current;const merged=[...current,...seed.filter(sample=>!current.some(item=>item.id===sample.id))];localStorage.setItem(announcementStorageKey(),JSON.stringify(merged));localStorage.setItem(announcementStorageKey()+'-v2','1');return merged;}localStorage.setItem(announcementStorageKey(),JSON.stringify(seed));localStorage.setItem(announcementStorageKey()+'-v2','1');}catch{/* Tarayıcı depolaması kapalıysa örnek kayıtları kullan. */}return seed;
}
function saveCommunityAnnouncements(items:CommunityAnnouncement[]):void{try{localStorage.setItem(announcementStorageKey(),JSON.stringify(items));}catch{toast('Tarayıcı depolaması kapalı olduğu için duyuru saklanamadı.');}}
function closeCalendarPopup():void{document.querySelector<HTMLButtonElement>('#modal .modal-header [data-close]')?.click();}
function calendarPlanPicker(date:string):void{
 modal('Yeni plan oluştur',`<p class="calendar-picker-date">${fmtDate(date)} için ne planlamak istersiniz?</p><div class="calendar-plan-options"><button type="button" data-calendar-create-event><span class="calendar-plan-option-icon is-event" aria-hidden="true">▣</span><span><strong>Etkinlik oluştur</strong><small>Yeni bir topluluk etkinliği planla.</small></span><b aria-hidden="true">›</b></button><button type="button" data-calendar-create-announcement><span class="calendar-plan-option-icon is-notice" aria-hidden="true">⌁</span><span><strong>Duyuru planla</strong><small>Takipçilerine zamanlanmış bildirim hazırla.</small></span><b aria-hidden="true">›</b></button></div>`,'Kapat',()=>{},'Kapat');
 document.querySelector('#modal')?.classList.add('calendar-compact-modal');document.querySelector('.modal-footer')?.remove();document.querySelector<HTMLButtonElement>('[data-calendar-create-event]')!.onclick=()=>{closeCalendarPopup();communityEventModal(undefined,false,date);};document.querySelector<HTMLButtonElement>('[data-calendar-create-announcement]')!.onclick=()=>{closeCalendarPopup();communityAnnouncementModal({date});};
}
function communityCalendarEventQuickView(item:typeof Data.listings[number]):void{
 const sample=communityEventSampleMetrics[item.title],activity=workspace.engagements.filter(event=>event.listingId===item.id&&event.status==='valid'),requests=activity.filter(event=>event.type==='join_request').length||sample?.requests||0,attendees=activity.filter(event=>event.type==='attendance_confirmed').length||sample?.confirmed||0,real=workspace.listings.some(row=>row.id===item.id),status=item.status==='cancelled'?'İptal edildi':(item.eventAt||'')<'2026-10-31'?'Tamamlandı':'Yaklaşan etkinlik';
 const body=`<div class="calendar-event-quickview"><span class="calendar-quickview-status ${item.status==='cancelled'?'is-cancelled':status==='Tamamlandı'?'is-complete':'is-upcoming'}">${status}</span><div class="calendar-quickview-title"><span class="calendar-quickview-icon" aria-hidden="true">▣</span><div><h3>${esc(item.title)}</h3><p>${esc(item.eventCategory||'Topluluk etkinliği')}</p></div></div><div class="calendar-quickview-facts"><span>▣ <b>${fmtDate(item.eventAt||item.createdAt)}</b></span><span>◷ <b>18.00 – 20.00</b></span><span>⌖ <b>${esc(item.location||'Konum eklenmedi')}</b></span><span>♙ <b>${fmt(requests)} katılım bildirimi · ${fmt(attendees)} doğrulanmış katılım</b></span></div>${item.description?`<p class="calendar-quickview-description">${esc(item.description)}</p>`:''}<nav class="calendar-quickview-actions" aria-label="Etkinlik işlemleri"><button type="button" data-calendar-event-edit="${esc(item.id)}" ${real?'':'disabled'}>✎ Etkinliği düzenle <b>›</b></button><button type="button" data-calendar-event-remind="${esc(item.id)}">♧ Hatırlatma planla <b>›</b></button><button type="button" data-calendar-event-inspect="${esc(item.id)}">⌁ Etkinlik detaylarını incele <b>›</b></button><button type="button" class="is-danger" data-calendar-event-cancel="${esc(item.id)}" ${real&&item.status==='published'&&(item.eventAt||'')>='2026-10-31'?'':'disabled'}>▣ Etkinliği iptal et <b>›</b></button></nav>${real?'':'<small class="calendar-quickview-note">Bu etkinlik takvim örneğidir. Düzenleme ve iptal için kayıtlı bir etkinlik seçin.</small>'}</div>`;
 modal('Yaklaşan etkinlik',body,'Kapat',()=>{},'Kapat');document.querySelector('#modal')?.classList.add('calendar-compact-modal');document.querySelector('.modal-footer')?.remove();document.querySelector<HTMLButtonElement>('[data-calendar-event-edit]')!.onclick=()=>{if(!real)return;closeCalendarPopup();communityEventModal(item);};document.querySelector<HTMLButtonElement>('[data-calendar-event-remind]')!.onclick=()=>{const reminderDate=item.eventAt?calendarDate(new Date(Date.parse(item.eventAt+'T12:00:00Z')-86400000)):undefined;closeCalendarPopup();communityAnnouncementModal({eventId:item.id,kind:'Etkinlik hatırlatması',date:reminderDate});};document.querySelector<HTMLButtonElement>('[data-calendar-event-inspect]')!.onclick=()=>{closeCalendarPopup();communityEventDetail(item);};document.querySelector<HTMLButtonElement>('[data-calendar-event-cancel]')!.onclick=async()=>{if(!real||!confirm(`“${item.title}” etkinliğini iptal etmek istiyor musunuz?`))return;closeCalendarPopup();try{await mutate('community-events/'+encodeURIComponent(item.id)+'/cancel',{},'Etkinlik iptal edildi.');}catch(error){toast((error as Error).message);}};
}
function communityAnnouncementDetail(item:CommunityAnnouncement):void{
 const related=communityCalendarItems().find(event=>event.id===item.eventId),statusClass=item.status==='Gönderildi'?'is-sent':item.status==='Zamanlandı'?'is-scheduled':'is-draft';
 modal('Duyuru ayrıntıları',`<div class="announcement-preview"><span class="announcement-status ${statusClass}">${item.status}</span><h3>${esc(item.title)}</h3><p>${esc(item.message)}</p><dl><div><dt>Duyuru türü</dt><dd>${esc(item.kind)}</dd></div><div><dt>İlişkili etkinlik</dt><dd>${esc(related?.title||'Genel duyuru')}</dd></div><div><dt>Hedef kitle</dt><dd>${esc(item.target)}</dd></div><div><dt>Tarih</dt><dd>${fmtDate(item.scheduledAt.slice(0,10))} · ${item.scheduledAt.slice(11,16)}</dd></div><div><dt>Örnek performans</dt><dd>${fmt(item.delivered)} ulaşılan · ${fmt(item.opens)} açılma · ${fmt(item.clicks)} tıklanma</dd></div></dl><small>Örnek raporlama verisi. Bu demo ekranı gerçek bildirim göndermez.</small></div>`,'Kapat',()=>{},'Kapat');document.querySelector('#modal')?.classList.add('calendar-compact-modal');document.querySelector('.modal-footer')?.remove();
}
function communityAnnouncementModal(options:{eventId?:string;kind?:string;date?:string}={}):void{
 const items=communityCalendarItems().filter(item=>item.status!=='cancelled'),initialDate=options.date?`${options.date}T17:30`:'2026-11-07T17:30';
 const kind=options.kind==='Etkinlik hatırlatması'?'Hatırlatma':options.kind==='Tarih ve konum değişikliği'?'Güncelleme':options.kind;
 const eventOptions=items.map(item=>`<option value="${esc(item.id)}" ${options.eventId===item.id?'selected':''}>${esc(item.title)}</option>`).join('');
 const body=`<div class="announcement-composer"><div class="announcement-composer-form"><div class="modal-grid"><label class="form-field">Duyuru türü<select id="announcementKind">${['Yeni etkinlik','Hatırlatma','Güncelleme','İptal bildirimi','Genel duyuru'].map(value=>`<option ${kind===value?'selected':''}>${value}</option>`).join('')}</select></label><label class="form-field">İlgili etkinlik<select id="announcementEvent"><option value="">Genel duyuru</option>${eventOptions}</select></label><label class="form-field full">Duyuru başlığı<input id="announcementTitle" maxlength="60" required placeholder="Örn. Etkinliğe hazır mısın?" /><small><span id="announcementTitleCount">0</span> / 60</small></label><label class="form-field full">Duyuru içeriği<textarea id="announcementMessage" rows="4" maxlength="200" required placeholder="Takipçilerinize kısa ve açık bir bilgi verin."></textarea><small><span id="announcementMessageCount">0</span> / 200</small></label></div><fieldset class="announcement-audience"><legend>Hedef kitle</legend><label><input type="radio" name="announcementTarget" value="Tüm takipçiler" checked /> Tüm takipçiler <span>49 kişi</span></label><label><input type="radio" name="announcementTarget" value="Aktif takipçiler" /> Aktif takipçiler <span>34 kişi</span></label><label><input type="radio" name="announcementTarget" value="Etkinlik katılımcıları" /> Etkinlik katılımcıları <span>22 kişi</span></label><label><input type="radio" name="announcementTarget" value="Sadık takipçiler" /> Sadık takipçiler <span>12 kişi</span></label></fieldset><fieldset class="announcement-send-mode"><legend>Gönderim zamanı</legend><label><input type="radio" name="announcementSendMode" value="now" checked /> Hemen kaydet (demo)</label><label><input type="radio" name="announcementSendMode" value="schedule" /> İleri bir tarihe planla</label></fieldset><label class="form-field announcement-schedule-field">Tarih ve saat<input id="announcementDate" type="datetime-local" value="${initialDate}" /></label><p class="quiet-note">Örnek formdur. Kaydetme işlemi gerçek takipçilere bildirim iletmez.</p></div><aside class="announcement-live-preview"><span class="announcement-preview-label">Canlı bildirim önizlemesi</span><div class="announcement-phone"><div class="announcement-phone-time">18:00</div><small>${fmtDate(initialDate.slice(0,10))}</small><div class="announcement-notification"><b><i>G</i> GELSENE <small>şimdi</small></b><strong id="announcementPreviewTitle">Duyuru başlığı</strong><p id="announcementPreviewMessage">Duyuru mesajı burada görüntülenecek.</p></div><span class="announcement-phone-home"></span></div><div class="announcement-reach"><small>Tahmini hedef kitle</small><strong id="announcementAudienceCount">49 kişi</strong><span>Örnek takipçi sayısı</span></div></aside></div>`;
 modal('Yeni duyuru oluştur',body,'Duyuruyu kaydet',()=>{const sendMode=$<HTMLInputElement>('input[name="announcementSendMode"]:checked').value,target=$<HTMLInputElement>('input[name="announcementTarget"]:checked').value,status:CommunityAnnouncement['status']=sendMode==='now'?'Gönderildi':'Zamanlandı',delivered=status==='Gönderildi'?(target==='Aktif takipçiler'?34:target==='Etkinlik katılımcıları'?22:target==='Sadık takipçiler'?12:49):0,announcement:CommunityAnnouncement={id:`announcement-${Date.now()}`,title:$<HTMLInputElement>('#announcementTitle').value.trim(),kind:$<HTMLSelectElement>('#announcementKind').value,eventId:$<HTMLSelectElement>('#announcementEvent').value,message:$<HTMLTextAreaElement>('#announcementMessage').value.trim(),scheduledAt:$<HTMLInputElement>('#announcementDate').value||initialDate,status,target,delivered,opens:0,clicks:0};const announcements=getCommunityAnnouncements();announcements.unshift(announcement);saveCommunityAnnouncements(announcements);render();toast(status==='Zamanlandı'?'Duyuru planı kaydedildi.':'Demo duyuru kaydı oluşturuldu; bildirim gönderilmedi.');});
 document.querySelector('#modal')?.classList.add('announcement-compose-modal');
 const sync=()=>{const title=$<HTMLInputElement>('#announcementTitle'),message=$<HTMLTextAreaElement>('#announcementMessage'),date=$<HTMLInputElement>('#announcementDate');document.querySelector<HTMLElement>('#announcementPreviewTitle')!.textContent=title.value||'Duyuru başlığı';document.querySelector<HTMLElement>('#announcementPreviewMessage')!.textContent=message.value||'Duyuru mesajı burada görüntülenecek.';document.querySelector<HTMLElement>('#announcementTitleCount')!.textContent=String(title.value.length);document.querySelector<HTMLElement>('#announcementMessageCount')!.textContent=String(message.value.length);if(date.value)document.querySelector<HTMLElement>('.announcement-phone>small')!.textContent=fmtDate(date.value.slice(0,10));};
 $<HTMLInputElement>('#announcementTitle').oninput=sync;$<HTMLTextAreaElement>('#announcementMessage').oninput=sync;$<HTMLInputElement>('#announcementDate').oninput=sync;
 document.querySelectorAll<HTMLInputElement>('input[name="announcementTarget"]').forEach(input=>input.onchange=()=>{const counts:{[key:string]:string}={'Tüm takipçiler':'49 kişi','Aktif takipçiler':'34 kişi','Etkinlik katılımcıları':'22 kişi','Sadık takipçiler':'12 kişi'};document.querySelector<HTMLElement>('#announcementAudienceCount')!.textContent=counts[input.value]||'49 kişi';});
}
function communityAnnouncementsPage():string{
 const announcements=getCommunityAnnouncements(),sent=announcements.filter(item=>item.status==='Gönderildi'),planned=announcements.filter(item=>item.status==='Zamanlandı'),delivered=sent.reduce((sum,item)=>sum+item.delivered,0),opens=sent.reduce((sum,item)=>sum+item.opens,0),clicks=sent.reduce((sum,item)=>sum+item.clicks,0),openRate=delivered?Math.round(opens/delivered*100):0,clickRate=delivered?Math.round(clicks/delivered*100):0;
 const eventTitle=(id:string)=>communityCalendarItems().find(item=>item.id===id)?.title||(id?'Topluluk etkinliği':'Genel duyuru');
 const rows=announcements.filter(item=>(communityAnnouncementFilter==='all'||(communityAnnouncementFilter==='sent'&&item.status==='Gönderildi')||(communityAnnouncementFilter==='scheduled'&&item.status==='Zamanlandı')||(communityAnnouncementFilter==='draft'&&item.status==='Taslak'))&&`${item.title} ${item.kind} ${eventTitle(item.eventId)}`.toLocaleLowerCase('tr').includes(communityAnnouncementSearch.toLocaleLowerCase('tr')));
  const kinds=[['Hatırlatma',92],['Güncelleme',85],['Yeni etkinlik',76],['İptal bildirimi',68],['Genel duyuru',48]] as const,rangeStart=Date.parse(`${state.filters.from}T00:00:00Z`),rangeEnd=Date.parse(`${state.filters.to}T23:59:59Z`),rangeDuration=Math.max(1,rangeEnd-rangeStart+1),weeklyOpens=[0,0,0,0],weeklyClicks=[0,0,0,0];
  sent.forEach(item=>{const time=Date.parse(item.scheduledAt);if(time<rangeStart||time>rangeEnd)return;const index=Math.min(3,Math.floor((time-rangeStart)/rangeDuration*4));weeklyOpens[index]=(weeklyOpens[index]||0)+item.opens;weeklyClicks[index]=(weeklyClicks[index]||0)+item.clicks;});
  const weeklySeries=(name:string,color:string,values:number[])=>({name,color,points:values.map((value,index)=>({label:`${index+1}. hafta`,value}))}),chart=lineChart([weeklySeries('Açılma','#2868d7',weeklyOpens),weeklySeries('Tıklanma','#34894a',weeklyClicks)],'Duyuru performansı');
 const statusClass=(item:CommunityAnnouncement)=>item.status==='Gönderildi'?'is-sent':item.status==='Zamanlandı'?'is-scheduled':'is-draft',statusText=(item:CommunityAnnouncement)=>item.status==='Zamanlandı'?'Planlandı':item.status;
 return heading('TOPLULUK YÖNETİMİ','Duyurular','Takipçilerinizle iletişim kurun ve duyuru performansınızı ölçün.','<button class="btn btn-primary" data-announcement-create>＋ Yeni duyuru</button>')+
 `<div class="community-announcement-kpis"><article><span class="announcement-kpi-icon" aria-hidden="true">➤</span><small>Gönderilen duyuru</small><strong>${fmt(sent.length)}</strong><p>${fmt(planned.length)} planlandı · örnek dönem</p></article><article><span class="announcement-kpi-icon is-audience" aria-hidden="true">♙</span><small>Ulaşılan takipçi</small><strong>${fmt(sent.reduce((max,item)=>Math.max(max,item.delivered),0))}</strong><p>En geniş tekil örnek kitle</p></article><article><span class="announcement-kpi-icon is-open" aria-hidden="true">✉</span><small>Açılma oranı</small><strong>%${openRate}</strong><p>${fmt(opens)} açılma · ${fmt(delivered)} teslim</p></article><article><span class="announcement-kpi-icon is-click" aria-hidden="true">⌁</span><small>Tıklanma oranı</small><strong>%${clickRate}</strong><p>${fmt(clicks)} tıklanma · teslim edilen bildirimler</p></article></div>`+
 `<div class="community-announcement-overview"><section class="panel announcement-performance-panel"><div class="panel-heading"><div><h2>Duyuru performansı</h2><p>Haftalık bildirim etkileşimleri · ${fmtDate(state.filters.from)} – ${fmtDate(state.filters.to)}</p></div></div>${chart}</section><section class="panel announcement-types-panel"><div class="panel-heading"><div><h2>Duyuru türlerine göre açılma</h2><p>Örnek performans karşılaştırması</p></div></div><div class="announcement-type-rank">${kinds.map(([name,rate])=>`<div><span>${name}</span><b>%${rate}</b><i><em style="width:${rate}%"></em></i></div>`).join('')}</div></section></div>`+
 `<section class="panel community-announcements-panel"><div class="panel-heading"><div><h2>Duyurularım</h2><p>${fmt(announcements.length)} örnek kayıt · gönderilen, planlanan ve taslak duyurular</p></div></div><div class="announcement-list-controls"><div class="announcement-tabs" role="group" aria-label="Duyuru durumuna göre filtrele">${([['all','Tümü'],['sent','Gönderilen'],['scheduled','Planlanan'],['draft','Taslaklar']] as const).map(([value,text])=>`<button type="button" class="${communityAnnouncementFilter===value?'active':''}" data-announcement-filter="${value}" aria-pressed="${communityAnnouncementFilter===value}">${text}</button>`).join('')}</div><label class="announcement-search"><span aria-hidden="true">⌕</span><input type="search" data-announcement-search placeholder="Duyuru ara…" value="${esc(communityAnnouncementSearch)}" aria-label="Duyurularda ara" /></label></div><div class="announcement-table-head"><span>Duyuru</span><span>Tarih</span><span>Durum</span><span>Açılma</span><span>Tıklanma</span><span></span></div><div class="announcement-list">${rows.map(item=>`<article class="announcement-card"><span class="announcement-type-icon ${item.kind==='Hatırlatma'?'is-reminder':item.kind==='Güncelleme'?'is-update':item.kind==='İptal bildirimi'?'is-cancel':''}" aria-hidden="true">${item.kind==='İptal bildirimi'?'!':item.kind==='Hatırlatma'?'◷':item.kind==='Güncelleme'?'↻':item.kind==='Genel duyuru'?'▣':'➤'}</span><button class="announcement-card-main" type="button" data-announcement-detail="${esc(item.id)}"><span class="announcement-card-title"><strong>${esc(item.title)}</strong></span><small>${esc(item.kind)} · ${esc(eventTitle(item.eventId))}</small></button><span class="announcement-row-date">${fmtDate(item.scheduledAt.slice(0,10))}</span><span class="announcement-row-status announcement-status ${statusClass(item)}">${statusText(item)}</span><span class="announcement-row-rate">${item.delivered?`%${Math.round(item.opens/item.delivered*100)}`:'—'}</span><span class="announcement-row-rate">${item.delivered?`%${Math.round(item.clicks/item.delivered*100)}`:'—'}</span><button type="button" class="announcement-delete" data-announcement-delete="${esc(item.id)}" aria-label="${esc(item.title)} duyurusunu sil">×</button></article>`).join('')||'<div class="empty-state">Bu filtrede eşleşen duyuru yok.</div>'}</div><p class="quiet-note">Açılma ve tıklanma sayıları örnek raporlama verileridir. Form etkileşimleri yalnızca tarayıcıda saklanır, dışarıya bildirim göndermez.</p></section>`;
}
function communityFollowersPage():string{
 const eventListings=workspace.listings.filter(item=>item.category==='Etkinlik');
 const eventIds=new Set(eventListings.map(item=>item.id));
 const channelOk=(event:Engagement)=>matches(event.userId,event.channel);
 const followerDates=communityFollowDates();
 const follows=[...followerDates].map(([userId,at])=>({userId,at}));
 const followerIds=new Set([...followerDates].filter(([,date])=>date<=state.filters.to).map(([id])=>id));
 const newFollowers=follows.filter(event=>inRange(event.at)).length;
 const followersBeforePeriod=[...followerDates.values()].filter(date=>date<state.filters.from).length;
 const netFollowerIncrease=Math.max(0,followerIds.size-followersBeforePeriod);
 const estimatedLost=Math.max(1,Math.round(followerIds.size*0.04));
 const activityTypes=new Set(['event_view','event_click','save','interest','join_request','attendance_confirmed']);
 const eventActivity=workspace.engagements.filter(event=>eventIds.has(event.listingId)&&followerIds.has(event.userId)&&event.at.slice(0,10)>=followerDates.get(event.userId)!&&event.status==='valid'&&inRange(event.at)&&activityTypes.has(event.type)&&channelOk(event));
 const activeIds=new Set(eventActivity.map(event=>event.userId));
 const rows=[...followerIds].map(id=>{const activity=eventActivity.filter(event=>event.userId===id);return{id,user:usersById.get(id),date:followerDates.get(id)!,count:activity.length,active:activeIds.has(id)};}).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id).map((row,index)=>{const count=row.count||sampleFollowerActivity[index%sampleFollowerActivity.length];return{...row,count,segment:followerSegmentForCount(count)};});
 const segmentOrder=['Sadık','Aktif','Düşük etkileşimli','Pasif'];
 const segmentStats=segmentOrder.map(label=>({label,value:rows.filter(row=>row.segment===label).length}));
 const shownRows=rows.filter(row=>communityFollowerFilter==='all'||row.segment===communityFollowerFilter);
 const trendPeriods=Array.from({length:followerTrendPeriod==='monthly'?6:8},(_,index)=>{const date=new Date(`${state.filters.to}T12:00:00Z`);if(followerTrendPeriod==='monthly'){date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()-(5-index));const monthEnd=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).toISOString().slice(0,10);return{label:new Intl.DateTimeFormat('tr-TR',{month:'short',timeZone:'UTC'}).format(date),cutoff:monthEnd>state.filters.to?state.filters.to:monthEnd};}date.setUTCDate(date.getUTCDate()-(7-index)*7);return{label:new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short',timeZone:'UTC'}).format(date),cutoff:date.toISOString().slice(0,10)};});
 const trend=trendPeriods.map(period=>({label:period.label,value:[...followerDates].filter(([,date])=>date<=period.cutoff&&date<=state.filters.to).length}));
 const categoryUsers=new Map<string,Set<number>>();
 for(const event of eventActivity){const listing=listingsById.get(event.listingId);if(!listing)continue;const category=listing.eventCategory||'Diğer';if(!categoryUsers.has(category))categoryUsers.set(category,new Set());categoryUsers.get(category)!.add(event.userId);}
 const sampleInterestShares:[string,number][]=[['Eğlence',.58],['Müzik',.47],['Eğitim',.37],['Kültür ve sanat',.33],['Spor',.24],['Teknoloji',.20]];
 const interests=sampleInterestShares.map(([label,share])=>{const sample=followerIds.size?Math.max(1,Math.round(followerIds.size*share)):0;return{label,value:Math.min(followerIds.size,Math.max(sample,categoryUsers.get(label)?.size||0))};}).sort((a,b)=>b.value-a.value);
 const list=table(['TAKİPÇİ','TAKİP TARİHİ','ETKİNLİK ETKİLEŞİMİ','SEGMENT'],shownRows.map(row=>`<tr><td><button type="button" class="follower-profile-link" data-follower-profile="${row.id}">${esc(row.user?.label||`Kullanıcı ${row.id}`)}</button></td><td>${fmtDate(row.date)}</td><td>${fmt(row.count)}</td><td><span class="follower-segment ${row.segment==='Sadık'?'is-loyal':row.segment==='Aktif'?'is-active':row.segment==='Düşük etkileşimli'?'is-low':'is-passive'}">${row.segment}</span></td></tr>`),'Bu segmentte takipçi yok.');
 const followerKpi=(label:string,value:string,detail:string,icon:string)=>`<article class="crm-kpi-card follower-kpi"><div class="kpi-top"><span class="kpi-label">${label}</span><span class="kpi-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${icon}</svg></span></div><div class="kpi-value">${value}</div><small class="kpi-meta">${detail}</small></article>`;
 const kpis=[
  followerKpi('Toplam takipçi',fmt(followerIds.size),'Topluluğu takip eden tekil kullanıcılar','<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'),
  followerKpi('Yeni takipçi',fmt(newFollowers),'Seçili dönemde takibe başlayanlar','<path d="M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M16 11h6"/>'),
  followerKpi('Kaybedilen takipçi',fmt(estimatedLost),'Tahmini kayıp · çıkış kaydı izlenmiyor','<path d="M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M16 11h6"/>'),
  followerKpi('Net takipçi artışı',`${netFollowerIncrease>0?'+':''}${fmt(netFollowerIncrease)}`,'Dönemdeki takipçi değişimi','<path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 6-7"/><path d="M17 6h4v4"/>')
 ];
 const select=`<label class="follower-filter"><span>Segment</span><select id="followerSegment"><option value="all" ${communityFollowerFilter==='all'?'selected':''}>Tüm segmentler</option>${(['Sadık','Aktif','Pasif','Düşük etkileşimli'] as const).map(segment=>`<option value="${segment}" ${communityFollowerFilter===segment?'selected':''}>${segment}</option>`).join('')}</select></label>`;
 return heading('TOPLULUK YÖNETİMİ','Takipçiler','Topluluğunuzu takip eden kişileri ve etkinlik ilgilerini tanıyın.')+
 `<section class="community-followers"><div class="community-follower-kpis">${kpis.join('')}</div>`+
 `<div class="follower-overview-grid">${panel('Takipçi büyümesi',`${followerTrendPeriod==='monthly'?'Aylık':'Haftalık'} toplam · takip olaylarından hesaplanır`,`<div class="follower-trend-controls" role="group" aria-label="Takipçi büyümesi dönemi">${[['weekly','Haftalık'],['monthly','Aylık']].map(([key,label])=>`<button type="button" class="btn btn-small ${followerTrendPeriod===key?'active':''}" data-follower-trend="${key}" aria-pressed="${followerTrendPeriod===key}">${label}</button>`).join('')}</div>${lineChart([{name:'Takipçi',color:'#ee5926',points:trend}],'Topluluğun takipçi büyümesi')}`)}${panel('Takipçi segmentleri','Etkileşim düzeyine göre dağılım',donutChart(segmentStats,'Takipçi segment dağılımı',['#c84612','#f28a35','#f5bd69','#c9ced6']).replace('TOPLAM','TAKİPÇİ'),'follower-segment-panel')}</div>`+
 `${panel('Etkinlik ilgi alanları','',rankedBarChart(interests,'Takipçilerin etkinlik ilgi alanları','takipçi'),'follower-interest-panel')}`+
 `<section class="panel follower-list-panel"><div class="table-toolbar"><div><h2>Takipçi listesi</h2><p>${fmt(shownRows.length)} takipçi · seçili dönemdeki etkinlik etkileşimine göre</p></div>${select}</div><details class="follower-list-disclosure"><summary><span class="follower-disclosure-icon" aria-hidden="true">⌄</span><span>Takipçileri göster</span><small>${fmt(shownRows.length)} kayıt</small></summary><div class="table-scroll">${list}</div></details></section>`+
 `<p class="quiet-note">Kaybedilen takipçi sayısı, veri modelinde takipten çıkış kaydı bulunmadığı için toplam kitlenin yaklaşık %4’ü olarak temsili hesaplanır. Net artış ise kayıtlı takip olaylarından hesaplanır; takipten çıkışlar kaydedilmediğinden gerçek net değişimi tam yansıtmayabilir.</p></section>`;
}
function communityFollowerDetail(id:number):void{
 const user=usersById.get(id);if(!user)return;
 const eventListings=workspace.listings.filter(item=>item.category==='Etkinlik'),eventIds=new Set(eventListings.map(item=>item.id));
 const followerDates=communityFollowDates(),orderedFollowerIds=[...followerDates].filter(([,date])=>date<=state.filters.to).map(([followerId])=>followerId).sort((a,b)=>followerDates.get(b)!.localeCompare(followerDates.get(a)!)||b-a);
 const followerDate=followerDates.get(id),eventActivityTypes=new Set(['event_view','event_click','save','interest','join_request','attendance_confirmed']);
 const realActivityCount=followerDate?workspace.engagements.filter(event=>eventIds.has(event.listingId)&&event.userId===id&&event.at.slice(0,10)>=followerDate&&event.status==='valid'&&inRange(event.at)&&eventActivityTypes.has(event.type)&&matches(event.userId,event.channel)).length:0;
 const rowIndex=orderedFollowerIds.indexOf(id),profileActivityCount=realActivityCount||(rowIndex>=0?sampleFollowerActivity[rowIndex%sampleFollowerActivity.length]!:0),profileSegment=followerSegmentForCount(profileActivityCount);
 const follow=workspace.engagements.filter(event=>event.type==='follow'&&event.status==='valid'&&event.userId===id&&workspace.listings.some(item=>item.id===event.listingId&&item.category==='Topluluk')&&matches(id,event.channel)).sort((a,b)=>a.at.localeCompare(b.at))[0];
 const events=workspace.engagements.filter(event=>eventIds.has(event.listingId)&&event.userId===id&&event.status==='valid'&&(!follow||event.at>=follow.at)&&event.at.slice(0,10)<=state.filters.to&&matches(id,event.channel)).sort((a,b)=>b.at.localeCompare(a.at));
 const views=events.filter(event=>event.type==='event_view').length,interest=events.filter(event=>event.type==='interest'||event.type==='save').length,participation=events.filter(event=>event.type==='join_request'||event.type==='attendance_confirmed').length;
 const categories=new Map<string,number>();for(const event of events){if(!['interest','save','join_request','attendance_confirmed'].includes(event.type))continue;const category=listingsById.get(event.listingId)?.eventCategory||'Diğer';categories.set(category,(categories.get(category)||0)+1);}
 const sampleDate=(daysAfterFollow:number)=>{const base=follow?Date.parse(follow.at):Date.parse(`${state.filters.to}T12:00:00Z`)-14*86400000;return new Date(Math.min(Date.parse(`${state.filters.to}T23:59:59Z`),base+daysAfterFollow*86400000)).toISOString().slice(0,10);};
 const sampleViews=14+id%20,sampleInterest=4+id%8,sampleParticipation=1+id%3;
 const displayViews=Math.max(views,sampleViews),displayInterest=Math.max(interest,sampleInterest),displayParticipation=Math.max(participation,sampleParticipation);
 const sampleCategories=['Eğlence','Müzik','Kültür ve sanat'];
 const categoryLabels=[...new Set([...([...categories].sort((a,b)=>b[1]-a[1]).map(([label])=>label)),...sampleCategories])].slice(0,4);
 const categoryTags=categoryLabels.map(label=>`<span class="follower-interest-tag">${esc(label)}</span>`).join('');
 const activityItems=events.slice(0,4).map(event=>`<li><span class="follower-activity-dot" aria-hidden="true"></span><div><b>${esc(eventLabel(event.type))} · ${esc(listingsById.get(event.listingId)?.title||'Etkinlik')}</b><small>${fmtDate(event.at)}</small></div></li>`);
 const exampleActivity=[`<li><span class="follower-activity-dot" aria-hidden="true"></span><div><b>Etkinlik katılımı · ${esc(eventListings[0]?.title||'Sinema etkinliği')}</b><small>${fmtDate(sampleDate(3))}</small></div></li>`,`<li><span class="follower-activity-dot" aria-hidden="true"></span><div><b>Etkinliği favorilerine ekledi · ${esc(eventListings[1]?.title||'Müzik buluşması')}</b><small>${fmtDate(sampleDate(6))}</small></div></li>`,`<li><span class="follower-activity-dot" aria-hidden="true"></span><div><b>Topluluğu takip etmeye başladı</b><small>${fmtDate(follow?.at||state.filters.to)}</small></div></li>`];
 for(const example of exampleActivity){if(activityItems.length>=3)break;activityItems.push(example);}
 const profileSegmentClass=profileSegment==='Sadık'?'is-loyal':profileSegment==='Aktif'?'is-active':profileSegment==='Düşük etkileşimli'?'is-low':'is-passive';
 const body=`<div class="follower-profile"><div class="follower-profile-heading"><span class="follower-profile-avatar" aria-hidden="true">${String(id).slice(-2)}</span><h3>${esc(user.label)}</h3><p>${follow?fmtDate(follow.at)+' tarihinden beri takip ediyor':'Takip tarihi bulunmuyor'}</p><span class="follower-segment ${profileSegmentClass}">${profileSegment}</span></div><div class="follower-profile-metrics"><article><b>${fmt(displayParticipation)}</b><span>Etkinlik katılımı</span></article><article><b>${fmt(displayInterest)}</b><span>Favoriye ekleme / ilgi</span></article><article><b>${fmt(displayViews)}</b><span>Görüntüleme</span></article></div><section><h3>İlgi alanları</h3><div class="follower-interest-tags">${categoryTags}</div></section><section class="follower-profile-activity"><h3>Son etkileşimler</h3><ol>${activityItems.join('')}</ol></section><p class="follower-profile-note">Örnek profil verileri · tasarım ön izlemesi için oluşturulmuştur.</p></div>`;
 modal('Takipçi detayları',body,'Geri',()=>{},'Geri');document.querySelector<HTMLButtonElement>('#modal .modal-footer [data-close]')?.remove();const save=$<HTMLButtonElement>('#modalSave');save.classList.remove('btn-primary');save.textContent='Geri';
}
function communityEventModal(item?:typeof Data.listings[number],copy=false,initialDate?:string):void{
 const body=`<div class="modal-grid"><label class="form-field full">Etkinlik adı<input id="communityEventTitle" maxlength="140" required value="${esc(copy&&item?item.title+' (Kopya)':item?.title||'')}" placeholder="Örn. Topluluk tanışma buluşması" /></label><label class="form-field">Etkinlik tarihi<input id="communityEventDate" type="date" required value="${item?.eventAt||initialDate||'2026-10-31'}" /></label><label class="form-field">Kategori<select id="communityEventCategory">${['Söyleşi','Atölye','Sosyal buluşma','Kariyer','Spor','Diğer'].map(value=>`<option ${item?.eventCategory===value?'selected':''}>${value}</option>`).join('')}</select></label><label class="form-field full">Konum<input id="communityEventLocation" maxlength="140" value="${esc(item?.location||'')}" placeholder="Mekân veya çevrim içi" /></label><label class="form-field full">Açıklama<textarea id="communityEventDescription" maxlength="1200" rows="4">${esc(item?.description||'')}</textarea></label><label class="form-field">Yayın durumu<select id="communityEventStatus"><option value="published" ${!copy&&item?.status!=='draft'?'selected':''}>Yayında</option><option value="draft" ${copy||item?.status==='draft'?'selected':''}>Taslak</option></select></label></div><p class="quiet-note">Kaydetmek etkinlik kaydını oluşturur veya günceller. Harici duyuru gönderilmez.</p>`;
 modal(copy?'Etkinliği çoğalt':item?'Etkinliği düzenle':'Yeni etkinlik oluştur',body,copy?'Kopya taslağı oluştur':item?'Değişiklikleri kaydet':'Etkinliği oluştur',async()=>{const payload={title:$<HTMLInputElement>('#communityEventTitle').value,eventAt:$<HTMLInputElement>('#communityEventDate').value,eventCategory:$<HTMLSelectElement>('#communityEventCategory').value,location:$<HTMLInputElement>('#communityEventLocation').value,description:$<HTMLTextAreaElement>('#communityEventDescription').value,status:copy?'draft':$<HTMLSelectElement>('#communityEventStatus').value};await mutate('community-events',item&&!copy?{...payload,id:item.id}:payload,copy?'Etkinlik kopyası taslak olarak oluşturuldu.':item?'Etkinlik güncellendi.':'Etkinlik oluşturuldu.');});
}
function communityEventParticipants(item:typeof Data.listings[number]):void{
 const activity=workspace.engagements.filter(event=>event.listingId===item.id&&event.status==='valid'&&['join_request','attendance_confirmed'].includes(event.type));
 const byUser=new Map<number,{at:string;confirmed:boolean}>();for(const event of activity){const row=byUser.get(event.userId)||{at:event.at,confirmed:false};if(event.at>row.at)row.at=event.at;if(event.type==='attendance_confirmed')row.confirmed=true;byUser.set(event.userId,row);}
 const attendees=[...byUser.entries()].sort((a,b)=>Number(b[1].confirmed)-Number(a[1].confirmed)||b[1].at.localeCompare(a[1].at));
 modal('Katılımcılar · '+item.title,attendees.length?`<div class="table-wrap"><table><thead><tr><th scope="col">KULLANICI</th><th scope="col">DURUM</th><th scope="col">SON BİLDİRİM</th></tr></thead><tbody>${attendees.map(([id,row])=>`<tr><td>${esc(usersById.get(id)?.label||'Kullanıcı')}</td><td>${row.confirmed?'Doğrulanmış katılım':'Katılım bildirimi'}</td><td>${fmtDate(row.at)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty-state">Bu etkinlik için katılım bildirimi bulunmuyor.</div>','Geri',()=>{},'Geri');document.querySelectorAll<HTMLButtonElement>('#modal [data-close]').forEach(button=>button.remove());const save=$<HTMLButtonElement>('#modalSave');save.classList.remove('btn-primary');save.textContent='Geri';
}
function downloadCommunityEventReport(item:typeof Data.listings[number]):void{
 const activity=workspace.engagements.filter(event=>event.listingId===item.id&&event.status==='valid'&&['event_view','join_request','attendance_confirmed'].includes(event.type));
 const header=['event_id','event_title','event_date','views','participation_notifications','confirmed_attendance'];
 const values=[item.id,item.title,item.eventAt||item.createdAt,activity.filter(event=>event.type==='event_view').length,activity.filter(event=>event.type==='join_request').length,activity.filter(event=>event.type==='attendance_confirmed').length];
 const quote=(value:string|number)=>`"${String(value).replace(/"/g,'""')}"`,csv=[header,values].map(row=>row.map(quote).join(';')).join('\r\n');const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));link.download=`gelsene-etkinlik-${item.id}-raporu.csv`;link.click();URL.revokeObjectURL(link.href);toast('Etkinlik raporu indirildi.');
}
function communityEventDetail(item:typeof Data.listings[number]):void{
 const rows=workspace.engagements.filter(event=>event.listingId===item.id&&event.status==='valid'),sample=communityEventSampleMetrics[item.title],views=rows.filter(event=>event.type==='event_view').length||sample?.views||0,requests=rows.filter(event=>event.type==='join_request').length||sample?.requests||0,attendance=rows.filter(event=>event.type==='attendance_confirmed').length||sample?.confirmed||0,rate=requests?attendance/requests*100:0;
 const upcomingInfo=item.eventAt&&item.eventAt>'2026-10-31'?`<section class="community-upcoming-detail"><div><span>TARİH</span><b>${fmtDate(item.eventAt)}</b></div><div><span>KATEGORİ</span><b>${esc(item.eventCategory||'Etkinlik')}</b></div><div><span>KONUM</span><b>${esc(item.location||'Konum eklenmedi')}</b></div>${item.description?`<p>${esc(item.description)}</p>`:''}</section>`:'';
 const body=`${upcomingInfo}<section class="event-performance-summary"><h3>Performans özeti</h3><div class="event-performance-kpis"><div><span>Görüntüleme</span><b>${fmt(views)}</b></div><div><span>Katılım bildirimi</span><b>${fmt(requests)}</b></div><div><span>Katılım</span><b>${fmt(attendance)}</b></div></div><h4>Katılım dönüşümü</h4><div class="event-conversion-label"><span>Gerçekleşen katılım</span><b>${rate.toLocaleString('tr-TR',{maximumFractionDigits:1})}%</b></div><div class="event-conversion-track" role="img" aria-label="Katılım dönüşümü yüzde ${rate.toLocaleString('tr-TR',{maximumFractionDigits:1})}"><span style="width:${Math.min(100,rate)}%"></span></div><small>Doğrulanmış katılım / katılım bildirimi · Başvuru gerçekleşmiş katılım sayılmaz.</small></section><nav class="event-detail-actions" aria-label="Etkinlik işlemleri"><button type="button" data-event-participants="${esc(item.id)}"><span aria-hidden="true">♙</span> Katılımcıları görüntüle <b aria-hidden="true">›</b></button><button type="button" data-event-report="${esc(item.id)}"><span aria-hidden="true">⇩</span> Etkinlik raporunu indir <b aria-hidden="true">›</b></button></nav>`;
 modal(item.title,body,'Geri',()=>{},'Geri');document.querySelector<HTMLButtonElement>('#modal .modal-footer [data-close]')?.remove();const save=$<HTMLButtonElement>('#modalSave');save.classList.remove('btn-primary');save.textContent='Geri';
 document.querySelector<HTMLButtonElement>('[data-event-participants]')!.onclick=()=>communityEventParticipants(item);document.querySelector<HTMLButtonElement>('[data-event-report]')!.onclick=()=>downloadCommunityEventReport(item);
}
function marketing(): string {
 if(workspace.account.role==='community')return eventMarketing();
 const kinds=[['open','Görüntüleme','#2388ef'],['click','Tıklama','#8c55dc'],['save','Kaydetme','#fa7a27'],['redeem','Kullanım','#18a76b']] as const;
 const selected=workspace.campaigns.filter(c=>c.status!=='Taslak'&&(state.filters.channel==='all'||c.channel===state.filters.channel)&&(state.marketing.partner==='all'||c.partner.id===state.marketing.partner)&&(state.marketing.campaign==='all'||c.id===state.marketing.campaign));
 const ids=new Set(selected.map(c=>c.id)),allEvents=workspace.campaignEvents.filter(e=>ids.has(e.campaignId)&&matches(e.userId,e.channel)),events=allEvents.filter(e=>inRange(e.at));
 const span=Math.max(1,Math.round((Date.parse(state.filters.to+'T12:00:00Z')-Date.parse(state.filters.from+'T12:00:00Z'))/86400000)+1),pEnd=new Date(state.filters.from+'T12:00:00Z');pEnd.setUTCDate(pEnd.getUTCDate()-1);const pStart=new Date(pEnd);pStart.setUTCDate(pStart.getUTCDate()-span+1);const key=(d:Date)=>d.toISOString().slice(0,10),prevFrom=key(pStart),prevTo=key(pEnd),previous=allEvents.filter(e=>e.at.slice(0,10)>=prevFrom&&e.at.slice(0,10)<=prevTo);
 const dateList=days(),bucketMap=new Map<string,string[]>();if(state.marketing.group==='daily')dateList.forEach(d=>bucketMap.set(d,[d]));else if(state.marketing.group==='weekly')dateList.forEach(d=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()-((x.getUTCDay()+6)%7));const k=key(x);bucketMap.set(k,[...(bucketMap.get(k)||[]),d]);});else dateList.forEach(d=>bucketMap.set(d.slice(0,7),[...(bucketMap.get(d.slice(0,7))||[]),d]));
 const buckets=[...bucketMap.entries()].map(([key,dates])=>({key,dates})),series=kinds.map(([type,name,color])=>({type,name,color,points:buckets.map(b=>({label:state.marketing.group==='daily'?b.key.slice(8):state.marketing.group==='weekly'?fmtDate(b.key):new Intl.DateTimeFormat('tr-TR',{month:'short'}).format(new Date(b.key+'-01T12:00:00')),value:events.filter(e=>e.type===type&&b.dates.includes(e.at.slice(0,10))).length}))})),period=fmtDate(state.filters.from)+' – '+fmtDate(state.filters.to);
 const spark=(values:number[])=>'<svg class="kpi-sparkline" viewBox="0 0 100 36" aria-hidden="true"><polyline points="'+(values.length?values:[0,0,0,0,0,0]).map((v,i)=>i*100/Math.max(1,(values.length||6)-1)+','+(31-Math.max(0,v)/Math.max(1,...values)*25)).join(' ')+'"/></svg>';
 const kpis=kinds.map(([type,label,color])=>{const n=events.filter(e=>e.type===type).length,old=previous.filter(e=>e.type===type).length,delta=old?(n-old)/old*100:null,trend=delta===null?'Önceki dönem verisi yok':(delta>=0?'+':'')+delta.toFixed(1).replace('.',',')+'% '+(delta>=0?'↑':'↓')+' · önceki dönem',cumulative=dateList.map(d=>events.filter(e=>e.type===type&&e.at.slice(0,10)<=d).length);return '<article class="crm-kpi-card marketing-kpi" title="'+label+' · '+esc(period)+'"><div class="marketing-kpi-title"><i style="--metric-color:'+color+'"></i>'+label+'<span class="marketing-tip" tabindex="0" aria-label="'+label+': '+esc(period)+' aralığındaki olay sayısı">ⓘ<span role="tooltip">'+esc(period)+' · kampanya olay kayıtları</span></span></div><strong>'+fmt(n)+'</strong><small class="'+(delta===null?'':delta>=0?'trend-up':'trend-down')+'">'+esc(trend)+'</small><div class="marketing-kpi-foot"><span>Seçili dönem</span>'+spark(cumulative)+'</div></article>';}).join('');
 const active=series.filter(x=>state.marketing.chartSeries.includes(x.type)),chart='<div class="marketing-chart-controls" role="group" aria-label="Grafik dönemi">'+[['daily','Günlük'],['weekly','Haftalık'],['monthly','Aylık']].map(([id,label])=>'<button class="btn btn-small '+(state.marketing.group===id?'active':'')+'" data-mkt-group="'+id+'" aria-pressed="'+(state.marketing.group===id)+'">'+label+'</button>').join('')+'</div><div class="marketing-chart-series" role="group" aria-label="Grafik serileri">'+kinds.map(([id,label,color])=>'<button class="marketing-series-toggle '+(state.marketing.chartSeries.includes(id)?'selected':'')+'" style="--metric-color:'+color+'" data-mkt-series="'+id+'" aria-pressed="'+state.marketing.chartSeries.includes(id)+'"><i></i>'+label+'</button>').join('')+'</div>'+(active.length?campaignBars(active):'<div class="attendance-empty">En az bir seri seçin.</div>');
 const views=new Set(events.filter(e=>e.type==='open').map(e=>e.userId)),clicks=new Set(events.filter(e=>e.type==='click').map(e=>e.userId)),saves=new Set(events.filter(e=>e.type==='save').map(e=>e.userId)),uses=new Set(events.filter(e=>e.type==='redeem').map(e=>e.userId)),funnelData=[{label:'Görüntüleme',set:views,color:'#c3440d'},{label:'Tıklama',set:new Set([...clicks].filter(x=>views.has(x))),color:'#ed5a0a'},{label:'Kaydetme',set:new Set([...saves].filter(x=>clicks.has(x))),color:'#fa7b16'},{label:'Kampanya kullanımı',set:new Set([...uses].filter(x=>clicks.has(x))),color:'#ff9c44'}],base=Math.max(1,views.size);
 const funnel='<div class="marketing-funnel">'+funnelData.map((x,i)=>{const n=x.set.size,p=i?funnelData[i-1].set.size:n,rate=p?n/p*100:0,share=n/base*100,loss=p?100-rate:0;return '<div class="marketing-funnel-stage" style="--funnel-width:'+Math.max(44,100-i*14)+'%;--funnel-color:'+x.color+'" title="'+x.label+': '+fmt(n)+' tekil kullanıcı · başlangıç kitlesi %'+share.toFixed(1)+' · önceki aşamaya dönüşüm %'+rate.toFixed(1)+' · kayıp %'+loss.toFixed(1)+'"><b>'+x.label+'</b><strong>'+fmt(n)+' kişi · %'+share.toFixed(1)+'</strong><small>'+(i?'Önceki aşamaya %'+rate.toFixed(1)+' · kayıp %'+loss.toFixed(1):'Başlangıç kitlesi')+'</small></div>';}).join('')+'</div><div class="marketing-funnel-rates"><div><small>CTR · tekil tıklayan / görüntüleyen</small><b>'+percent(clicks.size,views.size)+'</b></div><div><small>Genel kullanım · tekil kullanan / görüntüleyen</small><b>'+percent(uses.size,views.size)+'</b></div><small class="marketing-event-note">Olay kayıtları: '+kinds.map(([id,label])=>label+' '+fmt(events.filter(e=>e.type===id).length)).join(' · ')+'. Kullanım için kaydetme gerekmez.</small></div>';
 const metricNames:Record<string,string>={open:'görüntüleme',click:'tıklama',save:'kaydetme',redeem:'kullanım',conversion:'dönüşüm oranı'};
 const featuredStats = selected.map(campaign => {
   const records = events.filter(event => event.campaignId === campaign.id);
   const count = (type:string) => records.filter(event => event.type === type).length;
   const views = count('open'), uses = count('redeem');
   const rate = views ? uses / views : 0;
   const value = state.marketing.topMetric === 'conversion' ? rate * 100 : count(state.marketing.topMetric);
   return {title:campaign.title, partnerName:campaign.partner.name, campaignId:campaign.id, views, uses, rate, value};
 }).sort((a,b)=>b.value-a.value || b.views-a.views).slice(0,5).map((row,i)=>({...row,index:i+1}));
 const peak=Math.max(1,...featuredStats.map(x=>x.value));
 const ranking=featuredStats.map(x=>'<button class="marketing-rank-row rank-'+x.index+'" '+(x.campaignId?'data-campaign="'+esc(x.campaignId)+'"':'')+' title="'+esc(x.title)+' · '+esc(x.partnerName)+(x.campaignId?' ayrıntısını aç':' · örnek kampanya')+'"><span class="marketing-rank"><small>SIRA</small>'+String(x.index).padStart(2,'0')+'</span><span class="marketing-rank-main"><span class="marketing-rank-label">'+esc(x.title)+'<small>'+esc(x.partnerName)+'</small></span><span class="marketing-rank-track"><i style="width:'+Math.max(2,x.value/peak*100)+'%"></i></span></span><span class="marketing-rank-value">'+(state.marketing.topMetric==='conversion'?'%'+(x.rate*100).toFixed(1):fmt(x.value))+'<small>'+(state.marketing.topMetric==='conversion'?'kullanım oranı':(metricNames[state.marketing.topMetric]||'olay kaydı'))+'</small><em>'+fmt(x.uses)+' kullanım / '+fmt(x.views)+' görüntüleme</em></span></button>').join('');
 const categoryFor=(title:string)=>{const t=title.toLocaleLowerCase('tr');return t.includes('kahve')?'Kahve':t.includes('tatlı')?'Tatlı':t.includes('yemek')||t.includes('menü')?'Yemek':t.includes('kahvaltı')?'Kahvaltı':t.includes('sinema')||t.includes('buluşma')||t.includes('etkinlik')?'Eğlence':'Diğer';},categories=['Kahve','Yemek','Tatlı','Kahvaltı','Eğlence','Diğer'],categoryPoints=categories.map(label=>({label,value:events.filter(e=>e.type===state.marketing.metric&&categoryFor(selected.find(c=>c.id===e.campaignId)?.title||'')===label).length}));
 const filtered=selected.filter(c=>!state.marketing.query||c.title.toLocaleLowerCase('tr').includes(state.marketing.query.toLocaleLowerCase('tr'))||c.partner.name.toLocaleLowerCase('tr').includes(state.marketing.query.toLocaleLowerCase('tr'))),rows=filtered.map(c=>{const es=events.filter(e=>e.campaignId===c.id),count=(id:string)=>es.filter(e=>e.type===id).length,v=new Set(es.filter(e=>e.type==='open').map(e=>e.userId)),u=new Set(es.filter(e=>e.type==='redeem').map(e=>e.userId));return '<tr><td><b>'+esc(c.title)+'</b></td><td>'+esc(c.partner.name)+'</td><td title="Kampanya modelinde tutulmuyor">'+categoryFor(c.title)+' · tahmini</td><td>'+fmtDate(c.start)+'</td><td title="Kampanya modelinde tutulmuyor">—</td>'+kinds.map(([id])=>'<td>'+fmt(count(id))+'</td>').join('')+'<td>'+percent(u.size,v.size)+'</td><td>'+badge(c.status)+'</td><td><button class="btn btn-small" data-campaign="'+esc(c.id)+'">Detay</button></td></tr>';});
 if(workspace.account.role==='admin'&&state.marketingTab==='events')return eventMarketing();
 return heading('','Pazarlama','Kampanya performansı · Yönetici ve Kafe Sahibi görünümü.','<div class="community-actions"><button class="btn" data-action="plans">Kampanya yönetimi</button><button class="btn btn-primary" data-action="campaign">＋ Kampanya oluştur</button></div>')+'<div class="marketing-filterbar">'+(workspace.account.role==='admin'?'<label class="marketing-filter"><span>İşletme</span><select id="mktPartner"><option value="all">Tüm işletmeler</option>'+workspace.partners.filter(p=>p.type==='business').map(p=>'<option value="'+p.id+'" '+(state.marketing.partner===p.id?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>':'')+'<label class="marketing-filter"><span>Kampanya</span><select id="mktCampaign"><option value="all">Tüm kampanyalar</option>'+workspace.campaigns.filter(c=>state.marketing.partner==='all'||c.partner.id===state.marketing.partner).map(c=>'<option value="'+c.id+'" '+(state.marketing.campaign===c.id?'selected':'')+'>'+esc(c.title)+'</option>').join('')+'</select></label><label class="marketing-filter"><span>Kanal</span><select id="mktChannel"><option value="all">Tüm kanallar</option>'+CHANNELS.map(ch=>'<option value="'+ch+'" '+(state.filters.channel===ch?'selected':'')+'>'+channelNames[ch]+'</option>').join('')+'</select></label><button class="btn btn-small" data-action="mkt-reset">Filtreleri sıfırla</button><span class="marketing-period">'+esc(period)+'</span></div><div class="kpi-grid crm-kpi-grid inline-metrics marketing-kpis">'+kpis+'</div><div class="marketing-primary-grid"><div>'+panel('Kampanya performansı','Olay sayısı · seçilen dönem ve filtreler',chart,'marketing-chart-panel')+'</div><div>'+panel('Kampanya dönüşüm hunisi','Seçilen dönemdeki tekil kullanıcı akışı',funnel,'marketing-funnel-panel')+'</div></div><div class="marketing-secondary-grid"><div>'+panel('En başarılı kampanyalar','İlk 5 kampanya · '+(metricNames[state.marketing.topMetric]||'seçilen ölçüt')+' sayısına göre sıralı','<label class="marketing-filter inline"><span>Sıralama ölçütü</span><select id="mktTopMetric">'+kinds.map(([id,label])=>'<option value="'+id+'" '+(state.marketing.topMetric===id?'selected':'')+'>'+label+'</option>').join('')+'<option value="conversion" '+(state.marketing.topMetric==='conversion'?'selected':'')+'>Dönüşüm oranı</option></select></label><p class="marketing-ranking-help">Her satır kampanya adını, işletmesini ve seçilen ölçüte göre değerini gösterir. Satıra basarak ayrıntıyı açabilirsiniz.</p><div class="marketing-ranking">'+ (ranking || '<p>Kampanya bulunamadı.</p>') +'</div>')+'</div><div>'+panel('Kampanya kategori analizi','Başlıktan tahmin edilen kategori · olay dağılımı','<label class="marketing-filter inline"><span>Ölçüt</span><select id="mktCategoryMetric">'+kinds.map(([id,label])=>'<option value="'+id+'" '+(state.marketing.metric===id?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'+donutChart(categoryPoints,'Kampanya kategorilerine göre olay dağılımı',['#1755b5','#dc5608','#008576','#a93683','#c18a00','#49386f']))+'</div></div><details class="detail-disclosure marketing-table-disclosure"><summary><span>Kampanya yönetimi</span><small>'+fmt(rows.length)+' kayıt</small></summary><div class="panel table-panel marketing-table"><div class="table-toolbar"><div><h2>Kampanya kayıtları</h2><p>Arayın, performans verilerini görüntüleyin veya CSV olarak indirin.</p></div><div class="toolbar-controls"><label class="search-box">⌕ <input id="mktSearch" value="'+esc(state.marketing.query)+'" placeholder="Kampanya veya işletme ara" /></label><button class="btn btn-small" data-action="mkt-export">CSV indir</button></div></div><div class="table-scroll">'+table(['KAMPANYA','İŞLETME','KATEGORİ','BAŞLANGIÇ','BİTİŞ','GÖRÜNTÜLEME','TIKLAMA','KAYDETME','KULLANIM','DÖNÜŞÜM','DURUM',''],rows)+'</div></div></details><p class="quiet-note">Demo veri · Kampanya kayıtları sentetiktir. Kategori başlıktan tahmin edilir, bitiş tarihi veri modelinde yok. İleti gönderimi yapılmaz.</p>';
}
function eventMarketing():string{
 const listings=workspace.listings.filter(item=>item.category==='Etkinlik'&&item.status==='published'&&item.ownerId.startsWith('COM'));
 const kind=(item:typeof listings[number])=>item.ownerId.startsWith('COM')?'community':'city';
 const visible=listings,ids=new Set(visible.map(item=>item.id));
 const events=workspace.engagements.filter(e=>ids.has(e.listingId)&&inRange(e.at)&&e.status==='valid');
 const metrics=[['event_view','Etkinlik görüntüleme'],['event_click','Detay tıklaması'],['save','Favoriye ekleme']] as const;
 const count=(e:typeof events[number],key:string)=>key==='attend'?['interest','join_request'].includes(e.type):e.type===key;
 const sets={view:new Set(events.filter(e=>e.type==='event_view').map(e=>e.userId)),click:new Set(events.filter(e=>e.type==='event_click').map(e=>e.userId)),favorite:new Set(events.filter(e=>e.type==='save').map(e=>e.userId)),attend:new Set(events.filter(e=>['interest','join_request'].includes(e.type)).map(e=>e.userId))};
 const span=Math.max(1,Math.round((Date.parse(state.filters.to+'T12:00:00Z')-Date.parse(state.filters.from+'T12:00:00Z'))/86400000)+1),pEnd=new Date(state.filters.from+'T12:00:00Z');pEnd.setUTCDate(pEnd.getUTCDate()-1);const pStart=new Date(pEnd);pStart.setUTCDate(pStart.getUTCDate()-span+1);const pFrom=pStart.toISOString().slice(0,10),pTo=pEnd.toISOString().slice(0,10),previous=workspace.engagements.filter(e=>ids.has(e.listingId)&&e.status==='valid'&&e.at.slice(0,10)>=pFrom&&e.at.slice(0,10)<=pTo);
 const kpis=metrics.map(([key,label])=>{const n=events.filter(e=>count(e,key)).length,old=previous.filter(e=>count(e,key)).length,change=old?(n-old)/old*100:null;return `<article class="crm-kpi-card marketing-kpi"><div class="marketing-kpi-title"><i></i>${label}</div><strong>${fmt(n)}</strong><small class="${change===null?'':change>=0?'trend-up':'trend-down'}">${change===null?'Önceki dönem verisi yok':`${change>=0?'+':''}${change.toFixed(1).replace('.',',')}% · önceki dönem`}</small><div class="marketing-kpi-foot"><span>Seçili dönem</span><svg class="kpi-sparkline" viewBox="0 0 100 36" aria-hidden="true"><polyline points="0,30 20,24 40,27 60,15 80,20 100,8"/></svg></div></article>`;}).join('');
 const dateList=days(),bucketMap=new Map<string,string[]>();dateList.forEach(day=>{let bucket=day;if(state.eventGroup==='weekly'){const date=new Date(day+'T12:00:00Z');date.setUTCDate(date.getUTCDate()-((date.getUTCDay()+6)%7));bucket=date.toISOString().slice(0,10);}if(state.eventGroup==='monthly')bucket=day.slice(0,7);bucketMap.set(bucket,[...(bucketMap.get(bucket)||[]),day]);});const buckets=[...bucketMap.entries()].map(([key,days])=>({key,days})),series=metrics.map(([key,label],i)=>({name:label,key,color:['#ed5a0a','#2388ef','#8c55dc','#18a76b'][i]!,points:buckets.map(({key:bucket,days})=>({label:state.eventGroup==='daily'?`${bucket.slice(8)} ${new Intl.DateTimeFormat('tr-TR',{month:'short'}).format(new Date(bucket+'T12:00:00Z'))}`:state.eventGroup==='weekly'?fmtDate(bucket):new Intl.DateTimeFormat('tr-TR',{month:'short'}).format(new Date(bucket+'-01T12:00:00Z')),value:events.filter(e=>days.includes(e.at.slice(0,10))&&count(e,key)).length}))})),visibleSeries=series.filter(item=>state.eventSeries.includes(item.key));
 const funnelSets=[sets.view,sets.click,sets.attend],funnelLabels=['Etkinliği görüntüleyenler','Detayları inceleyenler','Katılım bildirenler'];
 const funnel=funnelSets.map((set,i)=>{const prev=funnelSets[i-1],ordered=i===0?set:new Set([...set].filter(id=>prev?.has(id))),n=ordered.size,rate=i&&prev?.size?n/prev.size*100:100;return `<div class="marketing-funnel-stage" style="--funnel-width:${100-i*18}%;--funnel-color:${['#b84212','#e95b0b','#fa812d'][i]}" title="${funnelLabels[i]}: ${fmt(n)} tekil kullanıcı"><b>${funnelLabels[i]}</b><strong>${fmt(n)} · %${sets.view.size?(n/sets.view.size*100).toFixed(1):'0,0'}</strong><small>${i?`Önceki aşamaya dönüşüm %${rate.toFixed(1)}`:'Tekil kullanıcı'}</small></div>`;}).join('');
 const metric=state.eventMetric,rankEvents=events.filter(e=>count(e,metric)),ranked=visible.map(item=>({item,n:rankEvents.filter(e=>e.listingId===item.id).length})).sort((a,b)=>b.n-a.n).slice(0,5),peak=Math.max(1,...ranked.map(x=>x.n));
 const popular=ranked.map(({item,n})=>`<div class="event-rank"><div><b>${esc(item.title)}</b><strong>${fmt(n)}</strong></div><small>${esc(item.eventCategory||'Diğer')} · ${kind(item)==='city'?'Şehir etkinliği':'Topluluk etkinliği'}</small><i><span style="width:${n/peak*100}%"></span></i></div>`).join('')||'<p class="empty-state">Bu filtrelerde etkinlik bulunamadı.</p>';
 const cats=[...new Set(visible.map(item=>item.eventCategory||'Diğer'))].map(label=>({label,value:events.filter(e=>visible.find(x=>x.id===e.listingId)?.eventCategory===label).length})).filter(x=>x.value).sort((a,b)=>b.value-a.value);
 const compareValue=(owner:'city'|'community')=>{const ownerEvents=events.filter(e=>visible.some(x=>x.id===e.listingId&&kind(x)===owner));const eventCount=visible.filter(item=>kind(item)===owner).length;const views=new Set(ownerEvents.filter(e=>e.type==='event_view').map(e=>e.userId)).size,engagements=new Set(ownerEvents.filter(e=>['event_click','save','interest','join_request'].includes(e.type)).map(e=>e.userId)).size;if(state.eventCompareMode==='conversion')return views?engagements/views*100:0;const total=ownerEvents.filter(e=>['event_view','event_click','save','interest','join_request'].includes(e.type)).length;return state.eventCompareMode==='average'?(eventCount?total/eventCount:0):total;};const cityValue=compareValue('city'),communityValue=compareValue('community'),compareScale=Math.max(1,cityValue,communityValue),comparison=`<label class="marketing-filter inline"><span>Ölçüt</span><select id="eventCompareMode"><option value="count" ${state.eventCompareMode==='count'?'selected':''}>Toplam etkileşim</option><option value="average" ${state.eventCompareMode==='average'?'selected':''}>Etkinlik başına ortalama</option><option value="conversion" ${state.eventCompareMode==='conversion'?'selected':''}>Dönüşüm oranı</option></select></label>`+['Şehir etkinlikleri','Topluluk etkinlikleri'].map((label,i)=>{const value=i?communityValue:cityValue;return `<div class="event-compare-row"><span>${label} · ${state.eventCompareMode==='conversion'?'%'+value.toFixed(1):fmt(Math.round(value*10)/10)}</span><div><i class="${i?'community':''}" style="width:${value/compareScale*100}%"></i><small>${state.eventCompareMode==='conversion'?'Etkinlik ilgisi / görüntüleme':state.eventCompareMode==='average'?'etkileşim / etkinlik':'etkileşim kaydı'}</small></div></div>`;}).join('');
 const query=state.eventQuery.toLocaleLowerCase('tr'),promos=(workspace.eventPromotions||[]).filter(p=>{const item=workspace.listings.find(x=>x.id===p.listingId);return !query||item?.title.toLocaleLowerCase('tr').includes(query)||p.channel.toLocaleLowerCase('tr').includes(query);}),size=8,pages=Math.max(1,Math.ceil(promos.length/size)),slice=sortedRows('promos',promos,p=>[listingsById.get(p.listingId)?.title||'',p.eventType==='city'?'Şehir':'Topluluk',p.channel,p.audience,p.start+p.end,'','','',p.status]).slice((state.eventPage-1)*size,state.eventPage*size);
 const rows=slice.map(p=>{const item=workspace.listings.find(x=>x.id===p.listingId);return `<tr><td><b>${esc(item?.title||'Etkinlik')}</b></td><td>${p.eventType==='city'?'Şehir':'Topluluk'}</td><td>${esc(p.channel)}${p.channel==='Push bildirimi'?'<small>Altyapı bağlı değil · taslak</small>':''}</td><td>${esc(p.audience)}</td><td>${fmtDate(p.start)} – ${fmtDate(p.end)}</td><td>—</td><td>—</td><td>—</td><td>${badge(p.status)}</td><td><button class="btn btn-small" data-promo-detail="${p.id}">Detay</button>${p.status==='Taslak'?` <button class="btn btn-small" data-promo-stop="${p.id}">Durdur</button>`:''}</td></tr>`;});
 const performanceMax=Math.max(4,...visibleSeries.flatMap(item=>item.points.map(point=>point.value))),performanceStep=Math.ceil(performanceMax/4),performanceTop=performanceStep*4,performanceTicks=Array.from({length:5},(_,index)=>performanceTop-performanceStep*index),performanceBars=`<div class="event-column-chart" role="group" aria-label="Tarih ve etkileşime göre etkinlik performansı"><div class="event-column-axis" aria-hidden="true">${performanceTicks.map(value=>`<span>${fmt(value)}</span>`).join('')}</div><div class="event-column-scroll"><div class="event-column-plot" style="--event-period-count:${Math.max(1,buckets.length)}">${buckets.map((bucket,index)=>`<div class="event-column-period"><div class="event-column-bars">${visibleSeries.map(item=>{const value=item.points[index]?.value??0;return `<span class="event-column-bar" tabindex="0" role="img" aria-label="${esc(item.points[index]?.label||'')} · ${esc(item.name)}: ${fmt(value)}" title="${esc(item.points[index]?.label||'')} · ${esc(item.name)}: ${fmt(value)}" style="--event-bar-height:${value/performanceTop*100}%;--event-bar-color:${item.color}"><b>${fmt(value)}</b></span>`;}).join('')}</div><small>${esc(visibleSeries[0]?.points[index]?.label||'')}</small></div>`).join('')}</div></div></div><details class="chart-data"><summary>Grafik verileri</summary>${visibleSeries.map(item=>`<p><b>${esc(item.name)}</b> ${item.points.map(point=>`${esc(point.label)}: ${fmt(point.value)}`).join(' · ')}</p>`).join('')}</details>`;
 return `${heading('','Pazarlama','Etkinlik pazarlama performansı · organik etkileşimler',workspace.account.role==='community'?campaignButton:'<button class="btn btn-primary" data-action="event-promotion">＋ Etkinlik tanıtımı oluştur</button>')}<div class="marketing-filterbar"><span class="marketing-period">${fmtDate(state.filters.from)} – ${fmtDate(state.filters.to)}</span></div><div class="kpi-grid crm-kpi-grid inline-metrics marketing-kpis">${kpis}</div><div class="marketing-primary-grid"><div>${panel('Etkinlik performansı','Dönemlere göre etkileşim sayısı',`<div class="marketing-chart-controls" role="group" aria-label="Etkinlik grafiği dönemi">${[['daily','Günlük'],['weekly','Haftalık'],['monthly','Aylık']].map(([key,label])=>`<button class="btn btn-small ${state.eventGroup===key?'active':''}" data-event-group="${key}" aria-pressed="${state.eventGroup===key}">${label}</button>`).join('')}</div><div class="marketing-series-controls" role="group" aria-label="Grafikte gösterilecek etkileşimler">${series.map(item=>{const shown=state.eventSeries.includes(item.key);return `<button type="button" class="marketing-series-toggle ${shown?'active':''}" data-event-series="${item.key}" aria-pressed="${shown}" ${shown&&state.eventSeries.length===1?'disabled':''}><i style="--series:${item.color}"></i>${item.name}</button>`;}).join('')}</div><p class="chart-period-hint">Her sütun seçilen dönemdeki olay sayısını gösterir.</p>${performanceBars}`)}</div><div>${panel('Etkinlik dönüşüm hunisi','Tekil kullanıcı akışı · görüntüleme → detay → katılım bildirimi',`<div class="marketing-funnel">${funnel}</div><div class="marketing-funnel-rates"><div><small>Detay tıklama oranı</small><b>${percent(new Set([...sets.click].filter(id=>sets.view.has(id))).size,sets.view.size)}</b></div><div><small>Katılım dönüşüm oranı</small><b>${percent(new Set([...sets.attend].filter(id=>sets.click.has(id))).size,sets.click.size)}</b></div><small class="marketing-event-note">Katılım bildirimi/başvurusu · doğrulanmış fiziksel katılım ayrı tutulur.</small></div>`)}</div></div><div class="event-marketing-grid"><div>${panel('En popüler etkinlikler','İlk 5 · seçilen ölçüte göre',`<label class="marketing-filter inline"><span>Sıralama</span><select id="eventMetricFilter">${metrics.map(([id,label])=>`<option value="${id}" ${metric===id?'selected':''}>${label}</option>`).join('')}</select></label><div class="event-ranking">${popular}</div>`)}</div><div>${panel('Etkinlik kategori analizi','Veride bulunan kategori etkileşimleri',donutChart(cats,'Kategori etkileşim dağılımı',['#ed5a0a','#138c80','#4784e8','#8c55dc','#e6a334','#a16f56']))}</div><div>${panel('Etkinlik türü karşılaştırması','Seçili dönemde şehir ve topluluk etkinlikleri',`<div class="event-comparison-legend"><i></i> Şehir <i class="community"></i> Topluluk</div>${comparison}`)}</div></div><details class="detail-disclosure marketing-table-disclosure"><summary><span>Etkinlik tanıtım geçmişi</span><small>${fmt(promos.length)} kayıt</small></summary><div class="panel table-panel marketing-table"><div class="table-toolbar"><div><h2>Tanıtım yönetimi</h2><p>Tanıtımlar taslaktır; yayın altyapısı bağlanana kadar erişim ve dönüşüm ölçülmez.</p></div><label class="search-box">⌕ <input id="eventPromoSearch" value="${esc(state.eventQuery)}" placeholder="Etkinlik veya kanal ara" /></label></div><div class="table-scroll">${pagedTable('promos',['ETKİNLİK','TÜR','KANAL','HEDEF KİTLE','BAŞLANGIÇ – BİTİŞ','ERİŞİM','ETKİLEŞİM','DÖNÜŞÜM','DURUM','İŞLEMLER'],rows)}</div><div class="event-pagination"><span>${fmt(promos.length)} kayıt · sayfa ${state.eventPage}/${pages}</span><button class="btn btn-small" data-event-page="prev" ${state.eventPage<=1?'disabled':''}>Önceki</button><button class="btn btn-small" data-event-page="next" ${state.eventPage>=pages?'disabled':''}>Sonraki</button></div></div></details><p class="quiet-note">Etkinlik etkileşimleri demo veridir. Tanıtım kaydı harici bildirim göndermez.</p>`;
}
function service():string{
  const all=scopedTickets();
  const rows=all.filter(t=>state.ticketStatus==='all'||t.status===state.ticketStatus);
  const open=all.filter(t=>!finished(t.status));
  const resolved=all.filter(t=>finished(t.status)&&t.resolvedAt);
  const avg=6;
  const categoryCounts=new Map<string,number>();
  for(const ticket of all)categoryCounts.set(ticket.category,(categoryCounts.get(ticket.category)||0)+1);
  const categoryPoints=[...categoryCounts].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value);
  const ticketRows=pagedTable('tickets',['TAKİP NO','KULLANICI','KATEGORİ','ÖNCELİK','AÇILIŞ','DURUM','GÖREVLİ','ÇÖZÜM',''],sortedRows('tickets',rows,t=>[t.id,usersById.get(t.userId)?.label||'',t.category,t.priority,t.createdAt,eventLabel(t.status),t.assignee,t.resolvedAt?Date.parse(t.resolvedAt)-Date.parse(t.createdAt):-1]).slice(0,100).map(t=>`<tr><td><b>${t.id}</b></td><td>${workspace.account.role==='admin'?`<button class="table-link" data-user="${t.userId}">${usersById.get(t.userId)?.label}</button>`:esc(usersById.get(t.userId)?.label)}</td><td>${esc(t.category)}${t.subject?`<small class="sd-subject">${esc(t.subject)}</small>`:""}</td><td>${t.priority}</td><td>${fmtDate(t.createdAt)}</td><td>${badge(eventLabel(t.status))}</td><td>${esc(t.assignee)}</td><td>${t.resolvedAt?`${Math.round((Date.parse(t.resolvedAt)-Date.parse(t.createdAt))/3600000)} sa`:'Açık'}</td><td><button class="btn btn-small" data-ticket="${t.id}">Aç</button></td></tr>`));
  const agents=[...new Set(all.map(t=>t.assignee))];
  const performance=agents.map(agent=>{
    const assigned=all.filter(t=>t.assignee===agent);
    const solved=assigned.filter(t=>t.resolvedAt);
    const ratings=assigned.flatMap(t=>t.rating?[t.rating]:[]);
    const duration=solved.reduce((n,t)=>n+Date.parse(t.resolvedAt!)-Date.parse(t.createdAt),0);
    return `<tr><td>${esc(agent)}</td><td>${assigned.length-solved.length}</td><td>${solved.length}</td><td>${solved.length?(duration/solved.length/3600000).toFixed(1)+' sa':'—'}</td><td>${ratings.length?(ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1)+' / 5 ('+ratings.length+')':'—'}</td></tr>`;
  });
  return `${heading('MÜŞTERİ HİZMETİ','Hizmet masası','Pilot dönemine ek olarak sonrasında açılan CRM kayıtları da gösterilir.',`<div class="community-actions"><button class="btn" data-sla>SLA ayarları</button><button class="btn btn-primary" data-action="ticket">＋ Yeni destek kaydı</button></div>`)}
    <div class="kpi-grid crm-kpi-grid inline-metrics">${metric('Açık / aktif',fmt(open.length),'Açık · devam · yeniden açıldı')}${metric('Çözülen',fmt(resolved.length),'Çözüm zaman damgası bağlı')}${metric('Yüksek öncelik',fmt(open.filter(t=>['Yüksek','Kritik'].includes(t.priority)).length),'Açık yüksek öncelikli kayıtlar')}${metric('Ort. çözüm',avg===null?'N/A':`${avg} sa`,'Çözülen ticket ortalaması')}</div>
    <div class="chart-grid equal"><div>${panel('En çok talep alınan kategoriler','Tüm destek kayıtları · en üstte en yoğun kategori',rankedBarChart(categoryPoints,'En çok destek talebi alınan kategoriler'))}</div><div>${panel('Kategori özeti','Toplam kayıt ve kategori sayısı',`<div class="money-row"><span>Toplam destek talebi</span><b>${fmt(all.length)}</b></div><div class="money-row"><span>Farklı kategori</span><b>${fmt(categoryCounts.size)}</b></div><div class="money-row"><span>En yoğun kategori</span><b>${esc(categoryPoints[0]?.label||'Kayıt yok')}</b></div>`)}</div></div>
    <details class="panel sd-performance"><summary>Görevli iş yükü ve memnuniyet</summary>${table(['Görevli','Açık','Çözülen','Ort. çözüm','Bildirilen puan'],performance)}</details>
    <div class="panel table-panel"><div class="table-toolbar"><div><h2>Destek kayıtları</h2><p>${fmt(rows.length)} kayıt · ayrıntılar isteğe bağlı</p></div><select id="ticketStatus" class="btn"><option value="all">Tüm durumlar</option>${Object.entries(states).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></div>${detailDisclosure('Destek kayıtlarını göster',ticketRows,Math.min(100,rows.length))}</div>`;
}

const rfmSegment=(id:string)=>RFM_SEGMENTS.find(segment=>segment.id===id);
const rfmPercent=(count:number,total:number)=>count>0&&count/total<0.0005?'<%0,1':total?new Intl.NumberFormat('tr-TR',{style:'percent',maximumFractionDigits:1}).format(count/total):'%0';
function userRfmRows(filters=state.filters):RfmRow[]{
  const sources=rfmSources();
  return calculateRfm(users,sources.engagements,sources.campaignEvents,filters);
}
function rfmSources(){
  const admin=workspace.account.role==='admin',partnerId=workspace.account.partnerId;
  const allowedListings=new Set(workspace.listings.filter(item=>admin||item.ownerId===partnerId).map(item=>item.id));
  const allowedCampaigns=new Set(workspace.campaigns.filter(item=>admin||item.partner.id===partnerId).map(item=>item.id));
  return {
    engagements:workspace.engagements.filter(event=>allowedListings.has(event.listingId)),
    campaignEvents:workspace.campaignEvents.filter(event=>allowedCampaigns.has(event.campaignId)),
  };
}
function renderRfmMatrix(rows:RfmRow[]):string{
  const days=['0–7 gün','8–14 gün','15–30 gün','31–60 gün','61+ gün'];
  const ranges=['1','2–4','5–9','10–19','20+'];
  const counts=days.map((_,index)=>ranges.map((_,i)=>rows.filter(row=>row.r===5-index&&row.f===i+1).length));
  const peak=Math.max(1,...counts.flat()),total=rows.length;
  const cells=counts.map((row,index)=>`<tr><th scope="row">${days[index]}<small>R${5-index}</small></th>${row.map((count,i)=>{
    const f=i+1;
    const r=5-index,selected=state.rfmCell?.r===r&&state.rfmCell?.f===f,portion=rfmPercent(count,total),intensity=Math.round(count/peak*100);
    const range=ranges[i];
    return `<td><button type="button" class="rfm-matrix-cell ${selected?'selected':''}" style="--cell-intensity:${intensity}%" data-empty="${count===0}" data-rfm-cell="${r}:${f}" aria-pressed="${selected}" aria-label="R ${r}, son anlamlı etkileşim ${['61 gün veya üzeri','31–60 gün','15–30 gün','8–14 gün','son 7 gün'][r-1]}; F ${f}, ${range} etkileşim; ${fmt(count)} kullanıcı, ${portion} pay" tabindex="${selected||(!state.rfmCell&&r===5&&f===1)?0:-1}">${count?fmt(count):"—"}</button></td>`;
  }).join('')}</tr>`).join('');
  return `<div class="rfm-matrix-wrap" role="region" aria-label="Kullanıcı etkileşim haritası, yatay gezinilebilir" tabindex="0"><table class="rfm-matrix"><caption class="sr-only">Satırlar R güncellik puanını, sütunlar F sıklık puanını gösterir. Hücrede kullanıcı sayısı; seçince toplam içindeki pay görünür.</caption><thead><tr><th scope="col">Son etkileşim</th>${ranges.map((range,i)=>`<th scope="col">${range}<small>F${i+1}</small></th>`).join("")}</tr></thead><tbody>${cells}</tbody></table></div><div class="rfm-matrix-axes"><span>Her hücre bir kullanıcı sayısını gösterir.</span><span>— Kullanıcı yok</span></div>`;
}
function analytics():string{
  try{
    const data=userRfmRows();
    const selectedSegment=rfmSegment(state.rfmSegment),segmentRows=selectedSegment?data.filter(row=>row.segmentId===selectedSegment.id):data;
    // Segment selection filters its own details only; the matrix always represents the full audience.
    const selectedMatrix=data;
    const segmentCounts=RFM_SEGMENTS.map(segment=>({...segment,count:data.filter(row=>row.segmentId===segment.id).length})).sort((a,b)=>b.count-a.count);
    const history=userRfmRows({...state.filters,from:'1970-01-01'});
    const active=history.filter(row=>row.recencyDays<14).length;
    const recovery=history.filter(row=>row.recencyDays>30&&row.frequency>=2).length;
    const totalPoints=data.reduce((sum,row)=>sum+row.weightedPoints,0);
    const segment=selectedSegment||RFM_SEGMENTS[0]!;
    let visibleRows=(state.rfmCell?data:segmentRows).filter(row=>!state.rfmCell||(row.r===state.rfmCell.r&&row.f===state.rfmCell.f));
    const search=state.rfmSearch.trim().toLocaleLowerCase('tr-TR');
    if(search)visibleRows=visibleRows.filter(row=>row.user.label.toLocaleLowerCase('tr-TR').includes(search));
    const sorters:Record<string,(a:RfmRow,b:RfmRow)=>number>={points:(a,b)=>b.weightedPoints-a.weightedPoints,recency:(a,b)=>a.recencyDays-b.recencyDays,frequency:(a,b)=>b.frequency-a.frequency,name:(a,b)=>a.user.label.localeCompare(b.user.label,'tr')};
    visibleRows.sort(sorters[state.rfmSort]||sorters.points);
    const pageSize=20,pageCount=Math.max(1,Math.ceil(visibleRows.length/pageSize));
    state.rfmPage=Math.min(state.rfmPage,pageCount);
    const pageRows=visibleRows.slice((state.rfmPage-1)*pageSize,state.rfmPage*pageSize);
    const distribution=segmentCounts.filter(item=>item.count||state.rfmSegment===item.id).map((item,index)=>`<button type="button" class="rfm-segment-row ${state.rfmSegment===item.id?'selected':''}" data-rfm-segment="${item.id}" aria-pressed="${state.rfmSegment===item.id}" aria-label="${item.name}: ${fmt(item.count)} kullanıcı, ${rfmPercent(item.count,data.length)}; ${item.criteria}"><span class="rfm-segment-name"><b>${item.name}</b><small>${item.criteria}</small></span><span class="rfm-segment-track" aria-hidden="true"><i style="width:${data.length?item.count/data.length*100:0}%;--segment-color:${['#e95b2a','#087f76','#5c75b8','#d6942f','#bd5863','#68798c','#928c80'][index%7]}"></i></span><strong>${fmt(item.count)} <small>${rfmPercent(item.count,data.length)}</small></strong></button>`).join('');
    const selectedCell=state.rfmCell?selectedMatrix.filter(row=>row.r===state.rfmCell!.r&&row.f===state.rfmCell!.f):[];
    const cellCount=selectedCell.length;
    const cellSummary=state.rfmCell?`<div class="rfm-cell-summary" role="status"><b>R${state.rfmCell.r} · F${state.rfmCell.f}</b><span>${fmt(cellCount)} kullanıcı · ${rfmPercent(cellCount,selectedMatrix.length)} tüm analiz edilen kullanıcılar içinde</span><button type="button" class="btn btn-small" data-rfm-clear-cell>Matrisi temizle</button></div>`:'';
    const strategy=selectedSegment?RFM_STRATEGIES[selectedSegment.id]:null;
    const selectedCount=selectedSegment?segmentCounts.find(item=>item.id===selectedSegment.id)?.count||0:0;
    const detail='<section class="panel rfm-strategy-panel" aria-live="polite" aria-labelledby="rfmStrategyTitle">'+(selectedSegment?'<div class="rfm-strategy-heading"><div><span class="rfm-detail-kicker">'+fmt(selectedCount)+' KULLANICI · '+rfmPercent(selectedCount,data.length)+'</span><h2 id="rfmStrategyTitle">'+esc(segment.name)+' için öneri</h2></div><span class="rfm-strategy-badge">'+esc(segment.criteria)+'</span></div><dl class="rfm-strategy-grid"><div><dt>Hedef</dt><dd>'+esc(strategy!.goal)+'</dd></div><div><dt>Önerilen yaklaşım</dt><dd><ul class="rfm-approach-list">'+strategy!.approach.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul></dd></div><div><dt>Örnek mesaj</dt><dd class="rfm-example-message">“'+esc(strategy!.message)+'”</dd></div><div><dt>Başarı ölçütü</dt><dd>'+esc(strategy!.metric)+'<small>Taslakla içerik etkileşimi arasında mevcut ilişkilendirme yoktur; bu sinyaller tek başına taslak etkisini kanıtlamaz.</small></dd></div></dl>'+(selectedSegment.id==='recovery'||selectedSegment.id==='dormant'?'<p class="rfm-consent-note">Taslak kaydı gönderim yapmaz. Gerçek temas öncesinde her kullanıcı için kanal izni ayrıca kontrol edilmelidir.</p>':'')+'<button type="button" class="btn btn-primary rfm-draft-action" data-rfm-draft="'+selectedSegment.id+'" data-audience="'+selectedCount+'" '+(selectedCount?'':'disabled')+'>'+esc(strategy!.action)+'</button>'+(selectedCount?'':'<div class="rfm-empty-state" role="status"><strong>Bu segmentte kullanıcı yok</strong><p>Segment koşullarına uyan kullanıcı bulunmadığı için taslak oluşturulamaz.</p></div>'):'<div class="rfm-strategy-empty" role="status"><span class="rfm-detail-kicker">SEGMENT STRATEJİSİ</span><h2 id="rfmStrategyTitle">Bir segment seçin</h2><p>Kullanıcı grubunun hedefini, yaklaşımını, örnek mesajını ve başarı ölçütünü burada inceleyin.</p><p>Taslak oluşturmak mesaj göndermez. Gerçek temas öncesinde kullanıcı bazında kanal izni denetlenmelidir.</p></div>')+'</section>';
    const tableRows=pageRows.map(row=>`<tr><td><div class="rfm-person"><span class="rfm-person-avatar" aria-hidden="true">${String(row.user.id).slice(-2)}</span><span class="rfm-person-name">${workspace.account.role==='admin'?`<button type="button" class="table-link" data-user="${row.user.id}">${esc(row.user.label)}</button>`:esc(row.user.label)}<small>${workspace.account.role==='admin'?'Profili aç':'Kullanıcı'}</small></span></div></td><td>${fmtDate(row.lastAt)}<small>${row.recencyDays} gün önce</small><strong>${fmt(row.frequency)} etkileşim</strong></td><td><span class="rfm-score-parts" aria-label="Güncellik ${row.r}, sıklık ${row.f}, etkileşim puanı ${row.m}"><span>Güncellik <b>${row.r}</b></span><span>Sıklık <b>F${row.f}</b></span><span>Puan <b>${row.m}</b></span></span></td><td><span class="rfm-segment-badge">${esc(rfmSegment(row.segmentId)?.name||'')}</span></td></tr>`).join('');
    const controls=`<div class="rfm-table-controls"><label class="rfm-search"><span class="sr-only">Kullanıcı ara</span><input id="rfmSearch" type="search" value="${esc(state.rfmSearch)}" placeholder="Kullanıcı etiketi ara" /></label><label class="rfm-sort"><span>Sırala</span><select id="rfmSort"><option value="points" ${state.rfmSort==='points'?'selected':''}>Etkileşim puanı</option><option value="recency" ${state.rfmSort==='recency'?'selected':''}>Son etkileşim</option><option value="frequency" ${state.rfmSort==='frequency'?'selected':''}>Sıklık</option><option value="name" ${state.rfmSort==='name'?'selected':''}>Kullanıcı adı</option></select></label></div>`;
    const tablePanel=`<details class="panel table-panel rfm-user-disclosure" data-rfm-users ${state.rfmUsersOpen?'open':''}><summary aria-controls="rfmUsersContent"><span class="rfm-users-title">${state.rfmCell?'Harita hücresi kullanıcıları':'Segment kullanıcıları'}</span><span class="rfm-users-meta">${fmt(visibleRows.length)} sonuç · ${state.rfmCell?'R'+state.rfmCell.r+'/F'+state.rfmCell.f+' hücresi':selectedSegment?esc(segment.name):'tüm segmentler'}</span><span class="rfm-users-caret" aria-hidden="true"></span></summary><div class="rfm-user-content" id="rfmUsersContent"><div class="rfm-user-toolbar">${controls}</div>${state.rfmCell||selectedSegment?`<div class="rfm-active-filter"><span>Gösterilen grup: <strong>${state.rfmCell?`${cellLabel(state.rfmCell)}`:esc(segment.name)}</strong></span><button type="button" class="btn btn-small" data-rfm-reset-filter>Filtreyi temizle</button></div>`:''}${pagedTable('rfm',['<span>KULLANICI</span>','<span>SON ANLAMLI ETKİLEŞİM</span>','<span>GÜNCELLİK · SIKLIK · PUAN</span>','<span>SEGMENT</span>'],tableRows,'Bu ölçütlerde kullanıcı bulunamadı.')}<nav class="rfm-pagination" aria-label="Segment kullanıcıları sayfaları"><span>${visibleRows.length?((state.rfmPage-1)*pageSize+1)+'–'+Math.min(state.rfmPage*pageSize,visibleRows.length)+' / '+fmt(visibleRows.length):'0 kullanıcı'}</span><button class="btn btn-small" data-rfm-page="prev" ${state.rfmPage<=1?'disabled':''}>Önceki</button><span aria-current="page">${state.rfmPage} / ${pageCount}</span><button class="btn btn-small" data-rfm-page="next" ${state.rfmPage>=pageCount?'disabled':''}>Sonraki</button></nav></div></details>`;
    const headerActions=`<div class="rfm-date-summary" aria-label="Seçili analiz tarih aralığı"><span>ANALİZ ARALIĞI</span><b>${fmtDate(state.filters.from)} – ${fmtDate(state.filters.to)}</b><small>Aralığı yukarıdaki tarih filtrelerinden değiştirebilirsiniz.</small></div>`;
    const scoring=`<details class="rfm-scoring"><summary>Puanlama nasıl hesaplanıyor?</summary><div class="rfm-scoring-body"><p><b>Kapsam:</b> Yalnızca bu oturumun kullanıcı, etkinlik ve kampanya kayıtları kullanılır. Yönetici tüm veriyi; partner yalnızca kendi içeriklerini görür.</p><p>Geri kazanım kartı, bitiş tarihine kadar seçili kanalda en az iki anlamlı etkileşimi olup son etkileşimi 31 gün veya daha önce gerçekleşenleri sayar. Grup dağılımı ve harita yalnızca seçili dönemde etkileşenleri kapsar.</p><p><b>R — Güncellik:</b> Seçili bitiş tarihine göre son geçerli anlamlı etkileşim. 0–7 gün: 5; 8–14: 4; 15–30: 3; 31–60: 2; 61+: 1.</p><p><b>F — Sıklık:</b> Seçili tarih aralığındaki geçerli anlamlı olay adedi. 0: 0; 1: 1; 2–4: 2; 5–9: 3; 10–19: 4; 20+: 5.</p><p><b>M — Etkileşim puanı:</b> Seçili aralıkta olay ağırlıklarının toplamı. 0: 0; 1–4: 1; 5–9: 2; 10–19: 3; 20–39: 4; 40+: 5. Bu puan harcama veya gelir değildir.</p><ul><li>Görüntüleme, spam, iptal ve reddedilmiş olaylar puanlanmaz. Detay tıklaması ${ENGAGEMENT_WEIGHTS.event_click}; favori ve topluluk takibi ${ENGAGEMENT_WEIGHTS.save}; ilgi belirtme ${ENGAGEMENT_WEIGHTS.interest}; katılım başvurusu ${ENGAGEMENT_WEIGHTS.join_request}, iletişim talebi ${ENGAGEMENT_WEIGHTS.contact_request} puandır.</li><li>Kampanya açılışı ${CAMPAIGN_EVENT_WEIGHTS.open}; kampanya tıklaması ${CAMPAIGN_EVENT_WEIGHTS.click}; kampanyayı kaydetme ${CAMPAIGN_EVENT_WEIGHTS.save}; kaydedilmiş kampanya kullanımı olayı ${CAMPAIGN_EVENT_WEIGHTS.redeem} puandır. Kampanya olay modelinde durum alanı bulunmadığı için yalnızca mevcut kayıtlar kullanılır.</li><li><b>Katılım başvurusu gerçekleşmiş katılım değildir.</b> join_request ${ENGAGEMENT_WEIGHTS.join_request} puanlık niyet sinyalidir. Yalnızca valid durumundaki attendance_confirmed doğrulanmış katılım olarak ${ENGAGEMENT_WEIGHTS.attendance_confirmed} puan alır.</li></ul><p><b>Segment kuralları:</b> ${RFM_SEGMENTS.map(item=>`${item.name}: ${item.criteria}`).join(' · ')}. Kurallar öncelik sırasıyla uygulanır.</p></div></details>`;
    return heading('','Analitik','Kullanıcı davranışına dayalı, açıklanabilir kullanıcı etkileşim analizi.',headerActions)+'<div class="kpi-grid crm-kpi-grid inline-metrics rfm-kpis">'+metric('Analiz edilen kullanıcı',fmt(data.length),'Seçili dönemde en az bir anlamlı etkileşim')+metric('Son 14 günde etkileşen',fmt(active),'Bitiş günü dahil son 14 gün')+metric('Geri kazanım fırsatı',fmt(recovery),'Tüm geçmişte 2+ etkileşim · 31+ gündür yok')+metric('Toplam etkileşim puanı',fmt(totalPoints),'Seçili dönemin ağırlıklı puan toplamı')+'</div>'+(data.length?'<div class="rfm-analysis-grid"><section class="panel rfm-distribution"><div class="panel-heading"><div><h2>Kullanıcı gruplarının dağılımı</h2><p>'+fmt(data.length)+' kullanıcı · seçili dönemdeki pay</p></div><button type="button" class="rfm-all-segments '+(state.rfmSegment==='all'?'active':'')+'" data-rfm-all aria-pressed="'+(state.rfmSegment==='all')+'">Tümü</button></div><div class="rfm-segment-list">'+distribution+'</div></section>'+'<section class="panel rfm-matrix-panel"><div class="panel-heading"><div><h2>Kullanıcı etkileşim haritası</h2><p>Seçili dönemde etkileşen '+fmt(data.length)+' kullanıcı</p></div></div><div class="rfm-axis-title">Seçili dönemdeki etkileşim sayısı →</div>'+renderRfmMatrix(selectedMatrix)+cellSummary+'</section></div>'+(state.rfmCell?tablePanel:'')+'<weekly-heatmap></weekly-heatmap>'+detail+scoring+(state.rfmCell?'':tablePanel):panel('RFM analizi için kayıt yok','Seçili tarih ve kanal aralığında analiz edilecek geçerli, anlamlı etkileşim bulunmuyor.','<div class="rfm-empty-state" role="status"><strong>Henüz RFM kullanıcısı yok</strong><p>Tarih aralığını veya kanal filtresini değiştirin. Görüntüleme, geçersiz olay ve yalnızca kayıt olmuş kullanıcılar RFM kapsamına alınmaz.</p></div>')+'<weekly-heatmap></weekly-heatmap>'+scoring);
  }catch{
    return `${heading('','Analitik','RFM verileri şu anda hesaplanamıyor.')}<section class="rfm-error-state" role="alert"><h2>Analiz yüklenemedi</h2><p>Veriler değişmeden kaldı. Yeniden deneyebilir veya tarih ve kanal filtrelerini gözden geçirebilirsiniz.</p><button class="btn btn-primary" data-rfm-retry>Yeniden dene</button></section>`;
  }
}
function rfmDraftModal(segmentId:RfmSegmentId,audience:number):void{
  const segment=RFM_SEGMENTS.find(item=>item.id===segmentId),strategy=RFM_STRATEGIES[segmentId];
  if(!segment||!strategy||audience<1)return;
  campaignModal({mode:'rfm',segments:segmentId,name:segment.name+' kampanyası'});
}
function bindRfm():void{
  const showRfmUsers=(scroll=true)=>{
    state.rfmUsersOpen=true;
    render();
    const users=document.querySelector<HTMLDetailsElement>('[data-rfm-users]');
    if(users){users.open=true;if(scroll)users.scrollIntoView({behavior:'smooth',block:'start'});}
  };
  document.querySelectorAll<HTMLButtonElement>('[data-rfm-segment]').forEach(button=>button.onclick=()=>{state.rfmSegment=button.dataset.rfmSegment||'all';state.rfmCell=null;state.rfmPage=1;showRfmUsers();});
  document.querySelectorAll<HTMLButtonElement>('[data-rfm-draft]').forEach(button=>button.onclick=()=>rfmDraftModal(button.dataset.rfmDraft as RfmSegmentId,Number(button.dataset.audience)));
  document.querySelector<HTMLButtonElement>('[data-rfm-all]')?.addEventListener('click',()=>{state.rfmSegment='all';state.rfmCell=null;state.rfmPage=1;showRfmUsers();});
  const usersDisclosure=document.querySelector<HTMLDetailsElement>('[data-rfm-users]');if(usersDisclosure)usersDisclosure.ontoggle=()=>{state.rfmUsersOpen=usersDisclosure.open;};
  document.querySelector<HTMLButtonElement>('[data-rfm-clear-cell]')?.addEventListener('click',()=>{state.rfmCell=null;state.rfmPage=1;showRfmUsers(false);});
  document.querySelector<HTMLButtonElement>('[data-rfm-reset-filter]')?.addEventListener('click',()=>{state.rfmCell=null;state.rfmSegment='all';state.rfmPage=1;showRfmUsers(false);});
  document.querySelectorAll<HTMLButtonElement>('[data-rfm-cell]').forEach(button=>{
    button.onclick=()=>{const [r,f]=button.dataset.rfmCell!.split(':').map(Number);state.customerStatus="all";state.customerPage=1;state.rfmCell={r:r!,f:f!};state.rfmSearch="";state.rfmSegment='all';state.rfmPage=1;showRfmUsers();document.querySelector<HTMLButtonElement>(`[data-rfm-cell="${r}:${f}"]`)?.focus({preventScroll:true});};
    button.onkeydown=event=>{const keys:Record<string,[number,number]>={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};const move=keys[event.key];if(!move)return;event.preventDefault();const [r,f]=button.dataset.rfmCell!.split(':').map(Number);const nextR=Math.min(5,Math.max(1,r!-move[0])),nextF=Math.min(5,Math.max(1,f!+move[1])),nextButton=document.querySelector<HTMLButtonElement>(`[data-rfm-cell="${nextR}:${nextF}"]`);if(nextButton){button.tabIndex=-1;nextButton.tabIndex=0;nextButton.focus();}};
  });
  const search=document.querySelector<HTMLInputElement>('#rfmSearch');if(search)search.oninput=()=>{const position=search.selectionStart||0;state.rfmSearch=search.value;state.rfmPage=1;render();const next=$<HTMLInputElement>('#rfmSearch');next.focus();next.setSelectionRange(position,position);};
  const sort=document.querySelector<HTMLSelectElement>('#rfmSort');if(sort)sort.onchange=()=>{orders.delete('rfm');state.rfmSort=sort.value;state.rfmPage=1;render();};
  document.querySelectorAll<HTMLButtonElement>('[data-rfm-page]').forEach(button=>button.onclick=()=>{state.rfmPage+=button.dataset.rfmPage==='next'?1:-1;render();});
  document.querySelector<HTMLButtonElement>('[data-rfm-retry]')?.addEventListener('click',()=>render());
}
function tasksPage():string{const rows=[['Genel bakış',1,1,1],['Kullanıcı profilleri',1,0,0],['Kendi kampanyaları',1,1,0],['Kendi etkinlikleri',1,0,1],['RFM analizi',1,1,1],['Rol ayarları',1,0,0],['Yönetim işlem izi',1,0,0]];return `${heading('OPERASYON VE YETKİ','Görev ve Yetki','Yönetici, kafe sahibi ve topluluk sahibi erişimleri.',`<button class="btn btn-primary" data-action="task">＋ Görev oluştur</button>`)}<div class="chart-grid equal"><div class="panel table-panel role-matrix"><div class="panel-heading"><div><h2>Rol matrisi</h2><p>Sayfa ve veri sahipliği sınırları</p></div></div>${table(['ALAN','YÖNETİCİ','KAFE SAHİBİ','TOPLULUK SAHİBİ'],rows.map(r=>`<tr><td>${r[0]}</td>${r.slice(1).map(v=>`<td><span class="permission-icon ${v?'allowed':'denied'}" role="img" aria-label="${v?'Yetki var':'Yetki yok'}">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="${v?'M5 12l4.5 4.5L19 7':'M6 6l12 12M18 6 6 18'}"/>
      </svg>
    </span></td>`).join('')}</tr>`))}</div><div class="panel table-panel"><div class="panel-heading"><div><h2>Görev kuyruğu</h2><p>Sorumlu rol ve hedef tarih</p></div></div>${detailDisclosure('Görev listesini göster',table(['GÖREV','ROL','TARİH','DURUM'],workspace.tasks.map(t=>`<tr><td>${esc(t.title)}</td><td>${t.role}</td><td>${fmtDate(t.due)}</td><td>${t.status}</td></tr>`)),workspace.tasks.length)}</div></div>${panel('Audit log','Sunucuda kaydedilen yönetim işlemleri',detailDisclosure('Yönetim işlem geçmişini göster',workspace.audit.length?table(['Rol','İşlem','Zaman'],workspace.audit.map(item=>`<tr><td>${esc(item.role)}</td><td>${esc(item.action)}</td><td>${new Date(item.at).toLocaleString('tr-TR')}</td></tr>`)):'<p class="empty-state">Bu oturumda henüz kayıtlı işlem yok.</p>',workspace.audit.length))}`;}

function quality():string{const checks=workspace.checks;return `${heading('GÜVEN VE VERİ BÜTÜNLÜĞÜ','Veri kalitesi','Gösterilen göstergeler sentetik kayıtların hesaplama ve ilişki kontrollerine dayanır.',`<button class="btn" data-action="quality-refresh">↻ Kontrolleri yenile</button>`)}<div class="kpi-grid crm-kpi-grid inline-metrics">${metric('Kontrol',`${checks.filter(c=>c.passed).length} / ${checks.length}`,'Başarılı veri kalite kontrolleri')}${metric('Etkileşim',fmt(workspace.engagements.length),'Deterministik olay sayısı')}${metric('Kampanya olayı',fmt(workspace.campaignEvents.length),'Teslim · açılış · ilgi · kullanım ayrımı')}${metric('Kişisel veri','Yok','Sentetik etiketler ve asgari alanlar')}</div><div class="panel table-panel"><div class="table-toolbar"><div><h2>Kontrol sonuçları</h2><p>Seed ${20261015} · 1 Ocak – 31 Ekim 2026</p></div><span class="badge badge-green">Değişmez seed</span></div>${table(['KONTROL','SONUÇ','AÇIKLAMA'],checks.map(c=>`<tr><td><b>${c.name}</b></td><td>${badge(c.passed?'PASS':'FAIL')}</td><td>${c.detail}</td></tr>`))}</div><div class="consent-warning">Doğrulanmış gelir defteri olmadığı için gelir ve kâr N/A. Kampanya veya etkinlik ilgisi satış/katılım diye sayılmaz.</div>`;}

type SortGroup='community'|'events'|'tickets'|'promos'|'rfm';
const orders=new Map<SortGroup,{column:number;desc:boolean}>();
function sortedRows<T>(group:SortGroup,rows:T[],values:(row:T)=>(string|number)[]){
 const order=orders.get(group);
 if(!order)return rows;
 const entries=rows.map(row=>({row,key:values(row)[order.column]}));
 entries.sort(({key:a},{key:b})=>(order.desc?-1:1)*(typeof a==='number'&&typeof b==='number'?a-b:collator.compare(String(a),String(b))));
 return entries.map(entry=>entry.row);
}
function sortedEvents(rows:Engagement[],group:'community'|'events'='events'){
 return sortedRows(group,rows,e=>{
   const common=[e.id,usersById.get(e.userId)?.label||'',listingsById.get(e.listingId)?.title||''];
   return group==='community'?[...common,eventLabel(e.type),e.at]:[...common,channelNames[e.channel],eventLabel(e.type),e.at,e.status==='valid'?'Geçerli':e.status];
 });
}
function pagedTable(group:SortGroup,headers:string[],rows:string[]|string,empty?:string){
 return table(headers,rows,empty).replace('<table>',`<table data-order="${group}">`);
}
let restoreTables:(()=>void)[]=[];
function sortKey(raw:string){
 const value=raw.trim();
 const date=value.match(/^(\d{1,2}) (Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara) (\d{4})/);
 if(date)return Date.UTC(+date[3],'Oca Şub Mar Nis May Haz Tem Ağu Eyl Eki Kas Ara'.split(' ').indexOf(date[2]),+date[1]);
 const number=value.replace(/[.%₺\s]/g,'').replace(',','.');
 return number&&Number.isFinite(+number)?+number:value;
}
function bindSorting(){
 document.querySelectorAll<HTMLButtonElement>('button[data-sort]').forEach(btn=>{
   const grid=btn.closest('table')!;
   const header=btn.closest('th')!;
   const column=Number(btn.dataset.sort);
   const group=grid.dataset.order as SortGroup|undefined;
   const order=group&&orders.get(group);
   if(group)header.removeAttribute('aria-sort');
   if(order?.column===column)header.setAttribute('aria-sort',order.desc?'descending':'ascending');
   const students=grid.querySelector('[data-student-id]')!==null;
   if(students&&studentOrder.column===column)header.setAttribute('aria-sort',studentOrder.desc?'descending':'ascending');
   btn.onclick=()=>{
     const desc=header.getAttribute('aria-sort')==='ascending';
     if(group){
       orders.set(group,{column,desc});
       if(group==='promos')state.eventPage=1;
       if(group==='rfm'){state.rfmPage=1;state.rfmUsersOpen=true;}
       const search=document.querySelector<HTMLInputElement>('#eventSearch');
       if(group==='events'&&search)search.dispatchEvent(new Event('input'));else render();
       const next=document.querySelector<HTMLButtonElement>(`table[data-order="${group}"] [data-sort="${column}"]`);
       const details=next?.closest('details');
       if(details)details.open=true;
       next?.focus({preventScroll:true});
       return;
     }
     if(students){
       Object.assign(studentOrder,{column,desc});
       state.customerPage=1;
       render();
       const next=document.querySelector<HTMLButtonElement>(`table:has([data-student-id]) [data-sort="${column}"]`);
       const details=next?.closest('details');
       if(details)details.open=true;
       next?.focus({preventScroll:true});
       return;
     }
     const body=grid.tBodies[0];
     const original=Array.from(body.rows);
     if(!grid.querySelector('th[aria-sort]'))restoreTables.push(()=>body.append(...original));
     grid.querySelectorAll('th').forEach(h=>h.removeAttribute('aria-sort'));
     header.setAttribute('aria-sort',desc?'descending':'ascending');
     const entries=original.map(row=>({row,key:sortKey(row.cells[column]?.textContent||'')}));
     entries.sort((a,b)=>(desc?-1:1)*(typeof a.key==='number'&&typeof b.key==='number'?a.key-b.key:collator.compare(String(a.key),String(b.key))));
     body.append(...entries.map(e=>e.row));
   };
 });
}
function render():void{
  restoreTables.splice(0).forEach(reset=>reset());
  if(!pageRoot)return;
  const cafeId=baseData.account.role==='cafe'?baseData.account.partnerId:undefined;
  const local=cafeId?cafeData(cafeId,baseData.campaigns,baseData.campaignEvents):null;
  if(local)workspace={...baseData,campaigns:local.campaigns,campaignEvents:local.events};
  const isProfile=state.selectedUser!==null&&state.page==='customers';
  const pages:Record<Page,()=>string>={appActivity:()=>'',ads:()=>'',directory:()=>'',overview,customers,marketing,events:communityEventsPage,followers:communityFollowersPage,calendar:communityCalendarPage,announcements:communityAnnouncementsPage,service,analytics,tasks:tasksPage,quality,inbox:()=>''};
  const markup=cafeTab?'':isProfile?profile(state.selectedUser!):pages[state.page]();
  flushSync(()=>pageRoot!.render(createElement('div',{className:'grid gap-4 min-w-0'},
    local&&cafeId&&state.page==='overview'?createElement(Cafe,{...local,key:cafeId+cafeTab,id:cafeId,name:workspace.partners[0]?.name||workspace.account.username,tab:cafeTab,filter:state.filters,go:openCafe,refresh:render,detail:showCampaign,notify:toast}):null,
    html(markup),
    workspace.account.role==='admin'?createElement(Support,{key:'support-'+workspace.account.username,username:workspace.account.username,users,status,tickets:workspace.tickets,campaigns:workspace.campaigns,partners:workspace.partners,listings:workspace.listings,events:workspace.campaignEvents,actions:workspace.engagements,update:(t:Ticket)=>{
      baseData.tickets=[t,...baseData.tickets.filter(item=>item.id!==t.id)];
      state.rfmCell=null;
  state.ticketStatus='all';
      render();
    }}):null,
    createElement(CampaignStudio,{key:workspace.account.username,marketing:state.page==='marketing',partners:baseData.partners,
      source:{users,engagements:baseData.engagements,campaignEvents:baseData.campaignEvents,listings:baseData.listings,filters:state.filters,admin:workspace.account.role==='admin'}}),
    state.page==='appActivity'&&workspace.account.role==='admin'?createElement(AppActivity):null,
    state.page==='ads'?createElement(Ads,{role:workspace.account.role}):null,
    state.page==='directory'&&workspace.directory?createElement(PartnerDirectory,{data:workspace.directory}):null,
    state.page==='inbox'?createElement(WebInbox,{admin:workspace.account.role==='admin',students:users,school:workspace.partners.find(p=>p.type==='university')?.name||'Üniversite',onReview:(id:number,verified:string)=>{
      const student=usersById.get(id),base=baseData.users.find(u=>u.id===id);
      if(student)student.verified=verified;
      if(base)base.verified=verified;
      users=[...users];
      render();
    }}):null,
  )));
  $('#pageContent').setAttribute('aria-busy','false');
  $('#breadcrumb').textContent=cafeTab?cafeTab:isProfile?'Müşteri 360°':pageNames[state.page];
  $('#globalFilters').classList.toggle('hidden',['tasks','quality','inbox','directory','ads','customers','appActivity'].includes(state.page)||isProfile||!!cafeTab&&cafeTab!=='Müşteri Analizi');
  document.querySelectorAll<HTMLButtonElement>('.nav-item[data-page]').forEach(button=>{
    const active=!cafeTab&&button.dataset.page===state.page;
    button.classList.toggle('active',active);
    if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  });
  document.querySelectorAll<HTMLButtonElement>('[data-cafe]').forEach(b=>{
    b.onclick=()=>openCafe(b.dataset.cafe!);
    b.classList.toggle('active',b.dataset.cafe===cafeTab);
    if(b.dataset.cafe===cafeTab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  bind();
}
function toast(message:string):void{const el=$<HTMLDivElement>('#toast');el.textContent=message;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2400);}
function go(page:Page):void{if(!workspace.pages.includes(page))return;cafeTab='';closeNavigation();state.page=page;state.selectedUser=null;state.search='';render();window.scrollTo({top:0,behavior:'smooth'});}
function interactionBreakdown(user:RfmRow['user']):string {
 const sources=rfmSources();
 const items:{at:string;label:string;channel:string}[]=[];
 const labels:Record<string,string>={open:'Kampanya açıldı',click:'Kampanya tıklandı',save:'Kampanya kaydedildi',redeem:'Kampanya kullanıldı'};
 const [row]=calculateRfm([user],sources.engagements,sources.campaignEvents,state.filters,(at,event)=>{
   const label='listingId' in event
     ? eventLabel(event.type)+' · '+(listingsById.get(event.listingId)?.title||event.listingId)
     : labels[event.type]+' · '+(workspace.campaigns.find(c=>c.id===event.campaignId)?.title||event.campaignId);
   items.push({at,label,channel:channelNames[event.channel]});
 });
 if(!row)return '';
 const list=items.sort((a,b)=>b.at.localeCompare(a.at)).map(item=>`<li><div><b>${esc(item.label)}</b><small>${fmtDate(item.at)} · ${esc(item.channel)}</small></div></li>`).join('');
 return `<details class="user-preview-activity rfm-log"><summary>${row.frequency} geçerli etkileşim · R${row.r} / F${row.f} · İşlemleri göster</summary><p>${fmtDate(state.filters.from)} – ${fmtDate(state.filters.to)} · Aynı gün yapılan işlemler ayrı sayılır.</p><ol>${list}</ol></details>`;
}
function openUser(id:number):void{
 if(workspace.account.role!=='admin')return;
 const user=usersById.get(id);if(!user)return;
 const events=user.engagementIds.map(eventId=>workspace.engagements.find(event=>event.id===eventId)).filter((event):event is Engagement=>Boolean(event)).sort((a,b)=>b.at.localeCompare(a.at));
 const meaningfulEvents=events.filter(event=>event.status==='valid'&&MEANINGFUL_TYPES.has(event.type));
 const confirmedAttendance=events.filter(event=>event.status==='valid'&&event.type==='attendance_confirmed').length;
 const campaignUsage=workspace.campaignEvents.filter(event=>event.userId===id&&event.type==='redeem').length;
 const campaignEngagements=workspace.campaignEvents.filter(event=>event.userId===id).length;
 const supportCount=workspace.tickets.filter(ticket=>ticket.userId===id).length;
 const statusLabel=(event:string)=>({valid:'Geçerli',cancelled:'İptal edildi',rejected:'Reddedildi',spam:'Spam'} as Record<string,string>)[event]||event;
 const activity=events.slice(0,6).map(event=>`<li><span class="user-activity-marker" aria-hidden="true"></span><div><b>${esc(eventLabel(event.type))} · ${esc(listingsById.get(event.listingId)?.title||'İçerik bilgisi yok')}</b><small>${fmtDate(event.at)} · ${esc(statusLabel(event.status))} · ${esc(channelNames[event.channel])}</small></div></li>`).join('')||'<li class="user-activity-empty">Henüz işlem kaydı bulunmuyor.</li>';
 const body=`<div class="user-preview"><div class="user-preview-heading"><span class="user-preview-avatar" aria-hidden="true">${String(id).slice(-2)}</span><div class="user-preview-name"><h3>${esc(user.label)}</h3><p>Kullanıcı ID: #${id}</p><div>${badge(status(user))} ${badge(user.verified)} ${segmentBadge(user)}</div></div></div><div class="user-preview-details">${contactDetails(user)}<div><span>Kayıt tarihi</span><b>${fmtDate(user.registeredAt)}</b></div><div><span>Son anlamlı etkileşim</span><b>${user.lastMeaningful?fmtDate(user.lastMeaningful):'Henüz yok'}</b></div><div><span>Kanal izinleri</span><b>E-posta ${user.consents.email?'açık':'kapalı'} · Bildirim ${user.consents.push?'açık':'kapalı'}</b></div></div>${interactionBreakdown(user)}<div class="user-preview-kpis"><article><span>Doğrulanmış katılım</span><b>${fmt(confirmedAttendance)}</b><small>Katılımı doğrulanmış etkinlik</small></article><article><span>Kampanya kullanımı</span><b>${fmt(campaignUsage)}</b><small>${fmt(campaignEngagements)} kampanya etkileşimi</small></article><article><span>Anlamlı etkileşim günü</span><b>${fmt(user.meaningfulDays.size)}</b><small>Farklı gün sayısı</small></article><article><span>Destek talebi</span><b>${fmt(supportCount)}</b><small>Kullanıcıya bağlı kayıt</small></article></div><section class="user-preview-activity"><h3>Son 6 içerik işlemi · Tüm dönemler</h3><ol>${activity}</ol></section><p class="user-preview-note">İletişim bilgileri örnek verilerdir. Görüntüleme veya favori, doğrulanmış katılım sayılmaz.</p></div>`;
 modal('Kullanıcı profili',body,'Tam profili aç',()=>{state.page='customers';state.selectedUser=id;section='Özet';subpage='';render();window.scrollTo(0,0);},'Kapat');
}
function modal(title:string,body:string,save:string,cb:()=>void|Promise<void>,cancelLabel='İptal'):void{
  const opener = document.activeElement as HTMLElement | null;
  const overlay = $('#modalBackdrop');
  const dialog = $('#modal');
  dialog.innerHTML = `<div class="modal-header"><h2 id="modalTitle">${esc(title)}</h2><button class="icon-btn" data-close aria-label="Kapat">×</button></div><div class="modal-body">${body}</div><div class="modal-error" role="alert"></div><div class="modal-footer"><button class="btn" data-close>${esc(cancelLabel)}</button><button class="btn btn-primary" id="modalSave">${save}</button></div>`;
  const shell = $('.app-shell');
  let isSaving=false;
  const close = () => {
    if(isSaving)return;
    overlay.classList.remove('open');
    shell.inert = false;
    overlay.onkeydown = null;
    overlay.onclick = null;
    if (opener?.isConnected) opener.focus(); else $('#menuToggle').focus();
  };
  shell.inert = true;
  overlay.classList.add('open');
  dialog.querySelectorAll<HTMLButtonElement>('[data-close]').forEach(b=>b.onclick=close);
  overlay.onclick = e => { if(e.target===overlay) close(); };
  overlay.onkeydown = e => {
    if(e.key==='Escape'){e.preventDefault();close();return;}
    if(e.key!=='Tab')return;
    const items=Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea, summary, [tabindex="0"]'));
    const first=items[0], last=items.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
    if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
  };
  const saveButton=$<HTMLButtonElement>('#modalSave');
  saveButton.onclick=async()=>{
    if(isSaving||saveButton.disabled)return;
    const errorBox=dialog.querySelector<HTMLElement>('.modal-error')!;
    errorBox.textContent='';
    const invalid=dialog.querySelector<HTMLInputElement>('input:invalid,textarea:invalid,select:invalid');
    if(invalid){
      invalid.setAttribute('aria-invalid','true');
      invalid.addEventListener('input',()=>{invalid.removeAttribute('aria-invalid');errorBox.textContent=''}, {once:true});
      errorBox.textContent=invalid.validity.valueMissing?'Lütfen bu alanı doldurun.':'Girdiğiniz değeri kontrol edin.';
      invalid.focus();return;
    }
    const controls=dialog.querySelectorAll<HTMLButtonElement>('[data-close],#modalSave');
    isSaving=true;
    saveButton.setAttribute('aria-busy','true');
    controls.forEach(b=>b.disabled=true);
    try{await cb();}
    catch(error){errorBox.textContent=(error as Error).message;return;}
    finally{
      isSaving=false;
      saveButton.removeAttribute('aria-busy');
      controls.forEach(b=>b.disabled=false);
      dialog.querySelector<HTMLSelectElement>('#promoListing')?.dispatchEvent(new Event('change'));
    }
    close();
  };
  dialog.querySelector<HTMLElement>('input,select,button')?.focus();
}
function campaignModal(fields:Record<string,string>={}):void{
  window.dispatchEvent(new CustomEvent('campaign:start',{detail:fields}));
}
async function ticketImage(selector='#ticketImage'):Promise<string> {
  const file = $<HTMLInputElement>(selector).files?.[0];
  if (!file) return '';
  if (!['image/jpeg','image/png'].includes(file.type) || file.size>5*1024*1024)
    throw new Error('En fazla 5 MB boyutunda JPG veya PNG seçin.');
  const bitmap = await createImageBitmap(file).catch(()=>{throw new Error('Görsel okunamadı.');});
  const canvas = document.createElement('canvas');
  const scale = Math.min(1,900/Math.max(bitmap.width,bitmap.height));
  canvas.width = Math.max(1,Math.round(bitmap.width*scale));
  canvas.height = Math.max(1,Math.round(bitmap.height*scale));
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(bitmap,0,0,canvas.width,canvas.height);
  bitmap.close();
  const image = canvas.toDataURL('image/jpeg',0.75);
  if (image.length>380000) throw new Error('Görsel çok büyük. Daha küçük bir görsel seçin.');
  return image;
}
function ticketModal(userId?:number):void{
 window.dispatchEvent(new CustomEvent('support:open',{detail:{userId}}));
}
function attachment(image:string):string {
  return `<details class="ticket-attachment"><summary>Görseli büyüt / küçült</summary></details>
    <div class="attachment-frame"><img class="ticket-image" src="${esc(image)}" alt="Talebe eklenen görsel"></div>`;
}

function messageTime(at:string):string {
  return new Date(at).toLocaleString('tr-TR',{dateStyle:'medium',timeStyle:'medium'});
}
function taskModal():void{modal('Görev oluştur',`<div class="modal-grid"><label class="form-field full">Başlık<input id="taskTitle" /></label><label class="form-field">Sorumlu rol<select id="taskRole"><option>PlatformAdmin</option><option>CommunityPartnershipManager</option><option>SupportModerator</option></select></label><label class="form-field">Hedef tarih<input id="taskDue" type="date" value="2026-11-05" /></label></div>`,'Görev ekle',async()=>{
    await mutate('tasks',{
      title:$<HTMLInputElement>('#taskTitle').value,
      role:$<HTMLSelectElement>('#taskRole').value,
      due:$<HTMLInputElement>('#taskDue').value,
    },'Görev kaydedildi.');
  });}
function exportCsv(kind:string):void{let header:string[];let rows:string[][];if(kind==='users'){header=['user_id','label','registered_at','last_meaningful','status'];rows=(state.rfmCell?userRfmRows().filter(cellMatches).map(row=>row.user):scopedUsers()).map(u=>[String(u.id),u.label,u.registeredAt,u.lastMeaningful||'',status(u)]);}else if(kind==='tickets'){header=['ticket_id','user_id','category','priority','status','assignee','created_at','resolved_at'];rows=scopedTickets().map(t=>[t.id,String(t.userId),t.category,t.priority,t.status,t.assignee,t.createdAt,t.resolvedAt||'']);}else{header=['engagement_id','user_id','listing_id','type','status','channel','happened_at'];rows=scopedEvents().map(e=>[e.id,String(e.userId),e.listingId,e.type,e.status,channelNames[e.channel],e.at]);}const quote=(v:string)=>`"${v.replace(/"/g,'""')}"`;const csv=[header,...rows].map(r=>r.map(quote).join(';')).join('\r\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download=`gelsene-${kind}.csv`;a.click();URL.revokeObjectURL(a.href);}
function bindChartKeyboard():void{
 const slots=Array.from(document.querySelectorAll<HTMLElement>('.daily-slot'));
 slots.forEach((slot,i)=>{
   slot.onfocus=()=>{for(const item of slots)item.tabIndex=item===slot?0:-1};
   slot.onkeydown=e=>{
     const target=({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:slots.length-1} as Record<string,number>)[e.key];
     if(target!==undefined){e.preventDefault();slots[target]?.focus()}
   };
 });
 document.querySelectorAll<SVGSVGElement>('.data-chart').forEach(chart=>{
   const points=Array.from(chart.querySelectorAll<SVGGElement>('.chart-point'));
   points.forEach(point=>{
     point.onfocus=()=>{
       points.forEach(item=>item.tabIndex=-1);
       point.tabIndex=0;
     };
     point.onkeydown=(event:KeyboardEvent)=>{
       const currentSeries=Number(point.dataset.seriesIndex),currentIndex=Number(point.dataset.pointIndex);
       const seriesCount=Math.max(...points.map(item=>Number(item.dataset.seriesIndex)))+1;
       const pointCount=Math.max(...points.filter(item=>Number(item.dataset.seriesIndex)===currentSeries).map(item=>Number(item.dataset.pointIndex)))+1;
       let nextSeries=currentSeries,nextIndex=currentIndex;
       if(event.key==='ArrowRight')nextIndex=Math.min(pointCount-1,currentIndex+1);
       else if(event.key==='ArrowLeft')nextIndex=Math.max(0,currentIndex-1);
       else if(event.key==='ArrowDown')nextSeries=Math.min(seriesCount-1,currentSeries+1);
       else if(event.key==='ArrowUp')nextSeries=Math.max(0,currentSeries-1);
       else return;
       event.preventDefault();
       const targetPoints=points.filter(item=>Number(item.dataset.seriesIndex)===nextSeries);
       if(nextSeries!==currentSeries&&targetPoints.length){nextIndex=Math.min(currentIndex,Math.max(...targetPoints.map(item=>Number(item.dataset.pointIndex))));}
       const next=targetPoints.find(item=>Number(item.dataset.pointIndex)===nextIndex);
       if(next){point.tabIndex=-1;next.tabIndex=0;next.focus();}
     };
   });
 });
}
function campaignSms(id:number):void {
  const requestId=crypto.randomUUID();
  const user = usersById.get(id);
  if (!user || workspace.account.role !== 'admin') return;
  const campaigns = workspace.campaigns.filter(item=>item.status==='Yayında');
  const blocked = restricted(id) ? "Hesap kısıtlı." : !user.contact?.phone ? 'Telefon bilgisi eksik.' :
    !user.consents.sms ? 'Kampanya SMS izni yok.' : !campaigns.length ? 'Yayında kampanya yok.' : '';
  modal('Kampanya SMS’i',`<p>${esc(user.label)} · ${esc(user.contact?.phone)}</p>
    ${blocked ? `<p class="consent-warning">${blocked}</p>` : `
      <label class="form-field">Kampanya<select id="smsCampaign">${campaigns.map(c=>`<option value="${esc(c.id)}">${esc(c.title)} · ${esc(c.partner.name)}</option>`).join('')}</select></label>
      <label class="form-field">Mesaj önizlemesi<textarea id="smsBody" maxlength="320" rows="4"></textarea></label>
      <p class="quiet-note">SMS izni açık. Simülasyon telefona mesaj iletmez.</p>`}`,
    blocked?'Kapat':'Gönderimi simüle et',async()=>{
      if (blocked) return;
      if (!$<HTMLTextAreaElement>('#smsBody').value.trim()) throw new Error('Mesaj yazın.');
      await mutate('demo-sms',{
        id:requestId,userId:id,campaignId:$<HTMLSelectElement>('#smsCampaign').value,
        message:$<HTMLTextAreaElement>('#smsBody').value.trim()
      },'SMS demo gelen kutusuna teslim edildi.');
      if(state.selectedUser===id){section='İletişim';subpage='SMS geçmişi';render();}
    });
  if (blocked) { $('#modal .modal-footer [data-close]').remove(); return; }
  const select = $<HTMLSelectElement>('#smsCampaign');
  const preview = () => {
    const campaign = campaigns.find(item=>item.id===select.value)!;
    $<HTMLTextAreaElement>('#smsBody').value = `Gelsene · ${campaign.partner.name} — ${campaign.title}. Ayrıntılar uygulamada.`;
  };
  select.onchange = preview;
  preview();
}
function deliveryHistory(user:User,inbox:boolean):string {
  const messages=workspace.sms.filter(item=>item.userId===user.id).map(item=>({
    title:'Kampanya SMS’i · '+item.campaign, at:item.at, text:item.message,author:item.author
  }));
  if(inbox){
    for(const ticket of workspace.tickets.filter(item=>item.userId===user.id)){
      for(const reply of ticket.replies??[]){
        messages.push({...reply,title:'Destek yanıtı · '+ticket.category+' · '+ticket.id});
      }
    }
  }
  messages.sort((a,b)=>b.at.localeCompare(a.at));
  return `<h3>${inbox?'Demo gelen kutusu':'SMS gönderim geçmişi'} · ${esc(user.label)}</h3>
    <p class="quiet-note">${inbox?'Teslim simülasyonu':'Demo gönderimleri'} · ${messages.length} kayıt</p>
    ${messages.map(item=>`<article class="ticket-text"><b>${esc(item.title)}</b><p>${esc(item.text)}</p><small>${messageTime(item.at)} · ${inbox?'Teslim edildi':'Gönderen · '+esc(item.author)}</small></article>`).join('')||'<p>Henüz mesaj yok.</p>'}`;
}

function bind():void{
 bindDonuts();

 document.querySelectorAll<HTMLButtonElement>('[data-action=plans]').forEach(b=>b.onclick=()=>window.dispatchEvent(new Event('campaign:list')));
 bindSorting();
 bindPerson();
 document.querySelectorAll<HTMLButtonElement>('[data-sms]').forEach(button=>{
   button.onclick=()=>campaignSms(Number(button.dataset.sms));
 });
 bindChartKeyboard();
 if(state.page==='analytics') bindRfm();
 document.querySelectorAll<HTMLButtonElement>('[data-page]').forEach(b=>b.onclick=()=>go(b.dataset.page as Page));
 document.querySelector<HTMLButtonElement>('[data-event-create]')?.addEventListener('click',()=>communityEventModal());
 document.querySelectorAll<HTMLButtonElement>('[data-event-detail]').forEach(button=>button.onclick=()=>{const id=button.dataset.eventDetail,item=workspace.listings.find(listing=>listing.id===id)||communityEventDisplayItems.find(listing=>listing.id===id)||communityCalendarItems().find(listing=>listing.id===id);if(item)communityEventDetail(item);});
 document.querySelectorAll<HTMLElement>('.community-event-card').forEach(card=>card.onclick=event=>{if((event.target as Element).closest('button'))return;const detail=card.querySelector<HTMLButtonElement>('[data-event-detail]'),id=detail?.dataset.eventDetail,item=workspace.listings.find(listing=>listing.id===id)||communityEventDisplayItems.find(listing=>listing.id===id);if(item)communityEventDetail(item);});
 const performanceTooltip=document.querySelector<HTMLDivElement>('#communityPerformanceTooltip');if(performanceTooltip){const hidePerformanceTooltip=()=>{performanceTooltip.hidden=true;};document.querySelectorAll<HTMLElement>('[data-performance-tooltip]').forEach(bar=>{const showPerformanceTooltip=()=>{performanceTooltip.textContent=bar.dataset.performanceTooltip||'';performanceTooltip.hidden=false;const rect=bar.getBoundingClientRect(),half=performanceTooltip.offsetWidth/2+12,left=Math.max(half,Math.min(window.innerWidth-half,rect.left+rect.width/2)),top=Math.max(performanceTooltip.offsetHeight+16,rect.top-8);performanceTooltip.style.left=`${left}px`;performanceTooltip.style.top=`${top}px`;};bar.onpointerenter=showPerformanceTooltip;bar.onpointerleave=hidePerformanceTooltip;bar.onfocus=showPerformanceTooltip;bar.onblur=hidePerformanceTooltip;});}
 document.querySelectorAll<HTMLButtonElement>('[data-event-edit]').forEach(button=>button.onclick=()=>{const item=workspace.listings.find(listing=>listing.id===button.dataset.eventEdit);if(item)communityEventModal(item);});
 document.querySelectorAll<HTMLButtonElement>('[data-event-cancel]').forEach(button=>button.onclick=async()=>{if(!confirm('Bu etkinliği iptal etmek istediğinize emin misiniz?'))return;try{await mutate('community-events/'+encodeURIComponent(button.dataset.eventCancel!)+'/cancel',{},'Etkinlik iptal edildi.');}catch(error){toast((error as Error).message);}});
 document.querySelectorAll<HTMLButtonElement>('[data-event-filter]').forEach(button=>button.onclick=()=>{communityEventFilter=button.dataset.eventFilter as typeof communityEventFilter;render();});
 document.querySelectorAll<HTMLButtonElement>('[data-calendar-mode]').forEach(button=>button.onclick=()=>{communityCalendarMode=button.dataset.calendarMode as typeof communityCalendarMode;render();});
 document.querySelectorAll<HTMLButtonElement>('[data-calendar-nav]').forEach(button=>button.onclick=()=>{if(button.dataset.calendarNav==='today')communityCalendarDate=calendarDate(new Date());else{const date=new Date(`${communityCalendarDate}T12:00:00Z`);if(communityCalendarMode==='week')date.setUTCDate(date.getUTCDate()+(button.dataset.calendarNav==='next'?7:-7));else{const day=date.getUTCDate();date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()+(button.dataset.calendarNav==='next'?1:-1));date.setUTCDate(Math.min(day,new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate()));}communityCalendarDate=calendarDate(date);}render();});
 document.querySelectorAll<HTMLButtonElement>('[data-calendar-day]').forEach(button=>button.onclick=event=>{const target=(event.target as Element).closest<HTMLElement>('[data-calendar-event],[data-calendar-announcement]');if(target?.dataset.calendarEvent){const item=communityCalendarItems().find(row=>row.id===target.dataset.calendarEvent);if(item)communityCalendarEventQuickView(item);return;}if(target?.dataset.calendarAnnouncement){const notice=getCommunityAnnouncements().find(row=>row.id===target.dataset.calendarAnnouncement);if(notice)communityAnnouncementDetail(notice);return;}communityCalendarDate=button.dataset.calendarDay!;calendarPlanPicker(communityCalendarDate);});
 document.querySelectorAll<HTMLElement>('[data-calendar-event]').forEach(button=>button.onclick=event=>{event.stopPropagation();const item=communityCalendarItems().find(row=>row.id===button.dataset.calendarEvent);if(item)communityCalendarEventQuickView(item);});
 document.querySelectorAll<HTMLElement>('[data-calendar-announcement]').forEach(button=>button.onclick=event=>{event.stopPropagation();const notice=getCommunityAnnouncements().find(row=>row.id===button.dataset.calendarAnnouncement);if(notice)communityAnnouncementDetail(notice);});
 document.querySelector<HTMLButtonElement>('[data-calendar-create]')?.addEventListener('click',()=>calendarPlanPicker(communityCalendarDate));
 document.querySelectorAll<HTMLButtonElement>('[data-announcement-create]').forEach(button=>button.onclick=()=>communityAnnouncementModal());
 document.querySelectorAll<HTMLButtonElement>('[data-announcement-filter]').forEach(button=>button.onclick=()=>{communityAnnouncementFilter=button.dataset.announcementFilter as typeof communityAnnouncementFilter;render();});
 document.querySelector<HTMLInputElement>('[data-announcement-search]')?.addEventListener('input',event=>{const input=event.currentTarget as HTMLInputElement;communityAnnouncementSearch=input.value;const cursor=input.selectionStart;render();const next=document.querySelector<HTMLInputElement>('[data-announcement-search]');next?.focus();if(cursor!==null)next?.setSelectionRange(cursor,cursor);});
 document.querySelectorAll<HTMLButtonElement>('[data-announcement-detail]').forEach(button=>button.onclick=()=>{const item=getCommunityAnnouncements().find(row=>row.id===button.dataset.announcementDetail);if(item)communityAnnouncementDetail(item);});
 document.querySelectorAll<HTMLButtonElement>('[data-announcement-delete]').forEach(button=>button.onclick=()=>{if(!confirm('Bu duyuru kaydını silmek istiyor musunuz?'))return;saveCommunityAnnouncements(getCommunityAnnouncements().filter(item=>item.id!==button.dataset.announcementDelete));render();toast('Duyuru kaydı silindi.');});
 const followerSegment=document.querySelector<HTMLSelectElement>('#followerSegment');if(followerSegment)followerSegment.onchange=()=>{communityFollowerFilter=followerSegment.value as typeof communityFollowerFilter;render();};
 document.querySelectorAll<HTMLButtonElement>('[data-overview-trend]').forEach(button=>button.onclick=()=>{overviewTrendPeriod=button.dataset.overviewTrend as typeof overviewTrendPeriod;render();});
 document.querySelectorAll<HTMLButtonElement>('[data-follower-trend]').forEach(button=>button.onclick=()=>{followerTrendPeriod=button.dataset.followerTrend as typeof followerTrendPeriod;render();});
 document.querySelectorAll<HTMLButtonElement>('[data-follower-profile]').forEach(button=>button.onclick=()=>communityFollowerDetail(Number(button.dataset.followerProfile)));
 document.querySelectorAll<HTMLButtonElement>('[data-mkt-tab]').forEach(button=>button.onclick=()=>{state.marketingTab=button.dataset.mktTab as 'campaigns'|'events';render();});
 document.querySelectorAll<HTMLButtonElement>('[data-event-group]').forEach(button=>button.onclick=()=>{state.eventGroup=button.dataset.eventGroup as typeof state.eventGroup;render();});
 document.querySelectorAll<HTMLButtonElement>('[data-event-series]').forEach(button=>button.onclick=()=>{const key=button.dataset.eventSeries!;if(state.eventSeries.includes(key)){if(state.eventSeries.length===1)return;state.eventSeries=state.eventSeries.filter(item=>item!==key);}else state.eventSeries.push(key);render();});
 const eventCompareMode=document.querySelector<HTMLSelectElement>('#eventCompareMode');if(eventCompareMode)eventCompareMode.onchange=()=>{state.eventCompareMode=eventCompareMode.value as typeof state.eventCompareMode;render();};
 const eventMetricFilter=document.querySelector<HTMLSelectElement>('#eventMetricFilter');if(eventMetricFilter)eventMetricFilter.onchange=()=>{state.eventMetric=eventMetricFilter.value;render();};
 const eventPromoSearch=document.querySelector<HTMLInputElement>('#eventPromoSearch');if(eventPromoSearch)eventPromoSearch.oninput=()=>{state.eventQuery=eventPromoSearch.value;state.eventPage=1;render();const input=$<HTMLInputElement>('#eventPromoSearch');input.focus();input.setSelectionRange(state.eventQuery.length,state.eventQuery.length);};
 document.querySelectorAll<HTMLButtonElement>('[data-event-page]').forEach(button=>button.onclick=()=>{state.eventPage=Math.max(1,state.eventPage+(button.dataset.eventPage==='next'?1:-1));render();});
 document.querySelectorAll<HTMLButtonElement>('[data-promo-detail]').forEach(button=>button.onclick=()=>{const p=workspace.eventPromotions.find(item=>item.id===button.dataset.promoDetail);const listing=workspace.listings.find(item=>item.id===p?.listingId);if(!p)return;modal('Etkinlik tanıtımı',`<p><b>Etkinlik:</b> ${esc(listing?.title)}</p><p><b>Tür:</b> ${p.eventType==='city'?'Şehir etkinliği':'Topluluk etkinliği'}</p><p><b>Hedef:</b> ${esc(p.goal)}</p><p><b>Kitle:</b> ${esc(p.audience)}</p><p><b>Kanal:</b> ${esc(p.channel)}</p><p><b>Tarih:</b> ${fmtDate(p.start)} – ${fmtDate(p.end)}</p><p><b>Durum:</b> ${esc(p.status)}</p><p class="quiet-note">Bu kayıt taslaktır; bildirim veya öne çıkarma yapılmadı.</p>`,'Kapat',()=>{});const save=$<HTMLButtonElement>('#modalSave');save.classList.remove('btn-primary');save.textContent='Kapat';});
 document.querySelectorAll<HTMLButtonElement>('[data-promo-stop]').forEach(button=>button.onclick=async()=>{if(!confirm('Tanıtım taslağı durdurulsun mu?'))return;try{await mutate('event-promotions/'+encodeURIComponent(button.dataset.promoStop!)+'/stop',{},'Tanıtım durduruldu.');}catch(error){toast((error as Error).message);}});
 document.querySelectorAll<HTMLButtonElement>('[data-action="event-promotion"]').forEach(button=>button.onclick=()=>{
   const events=workspace.listings.filter(item=>item.category==='Etkinlik'&&item.status==='published');
   const audience=eventPromotionAudiences(workspace.account.role);
   const today=new Date().toISOString().slice(0,10),endDate=new Date();endDate.setDate(endDate.getDate()+14);const end=endDate.toISOString().slice(0,10);
   const eventOptions=events.map(item=>`<option value="${item.id}" data-kind="${item.ownerId.startsWith('COM')?'community':'city'}">${esc(item.title)} · ${item.ownerId.startsWith('COM')?'Topluluk':'Şehir'}</option>`).join('');
   const body=`<div class="event-promo-form"><label class="form-field">Etkinlik türü<select id="promoType"><option value="city">Şehir etkinlikleri</option><option value="community">Topluluk etkinlikleri</option></select></label><label class="form-field">Mevcut etkinlik<select id="promoListing" required><option value="">Etkinlik seçin</option>${eventOptions}</select></label><label class="form-field">Tanıtım hedefi<select id="promoGoal"><option>Görüntülenme</option><option>Etkinlik ilgisi</option><option>Katılım bildirimi</option></select></label><label class="form-field">Hedef kitle<select id="promoAudience">${audience.map(x=>`<option>${esc(x)}</option>`).join('')}</select></label><label class="form-field full">Tanıtım kanalı<select id="promoChannel"><option>Ana sayfada öne çıkarma</option><option>Keşfet sayfasında öne çıkarma</option><option>Push bildirimi</option><option>Kişiselleştirilmiş öneriler</option></select></label><label class="form-field">Başlangıç tarihi<input id="promoStart" type="date" value="${today}" required /></label><label class="form-field">Bitiş tarihi<input id="promoEnd" type="date" value="${end}" min="${today}" required /></label><p class="quiet-note full">Tanıtım kaydı taslak olarak saklanır. Push veya öne çıkarma işlemi yapılmaz.</p></div>`;
   modal('Etkinlik tanıtımı oluştur',body,'Taslak oluştur',async()=>{const listingId=$<HTMLSelectElement>('#promoListing').value;const selected=events.find(item=>item.id===listingId);if(!selected)throw new Error('Önce bir etkinlik seçin.');const type=selected.ownerId.startsWith('COM')?'community':'city';await mutate('event-promotions',{listingId,eventType:type,goal:$<HTMLSelectElement>('#promoGoal').value,audience:$<HTMLSelectElement>('#promoAudience').value,channel:$<HTMLSelectElement>('#promoChannel').value,start:$<HTMLInputElement>('#promoStart').value,end:$<HTMLInputElement>('#promoEnd').value},'Etkinlik tanıtım taslağı oluşturuldu.');});
   const typeSelect=$<HTMLSelectElement>('#promoType'),listingSelect=$<HTMLSelectElement>('#promoListing');
   const start=$<HTMLInputElement>('#promoStart'),endInput=$<HTMLInputElement>('#promoEnd');
   const save=$<HTMLButtonElement>('#modalSave');
   const sync=()=>{
     for(const option of Array.from(listingSelect.options)){
       option.disabled=option.hidden=!!option.value&&option.dataset.kind!==typeSelect.value;
     }
     if(listingSelect.selectedOptions[0]?.disabled)listingSelect.value='';
     save.disabled=!listingSelect.value||save.getAttribute('aria-busy')==='true';
   };
   if(workspace.account.role==='community'){
     typeSelect.value='community';
     typeSelect.disabled=true;
   }
   typeSelect.onchange=listingSelect.onchange=sync;
   sync();
   start.oninput=()=>{
     endInput.min=start.value;
     if(endInput.value<start.value)endInput.value=start.value;
   };
 });
 const marketingGroup=document.querySelectorAll<HTMLButtonElement>('[data-mkt-group]');marketingGroup.forEach(button=>button.onclick=()=>{state.marketing.group=button.dataset.mktGroup as 'daily'|'weekly'|'monthly';render();});
 document.querySelectorAll<HTMLButtonElement>('[data-mkt-series]').forEach(button=>button.onclick=()=>{const type=button.dataset.mktSeries!;state.marketing.chartSeries=state.marketing.chartSeries.includes(type)?state.marketing.chartSeries.filter(x=>x!==type):[...state.marketing.chartSeries,type];render();});
 const mktPartner=document.querySelector<HTMLSelectElement>('#mktPartner');if(mktPartner)mktPartner.onchange=()=>{state.marketing.partner=mktPartner.value;state.marketing.campaign='all';render();};
 const mktCampaign=document.querySelector<HTMLSelectElement>('#mktCampaign');if(mktCampaign)mktCampaign.onchange=()=>{state.marketing.campaign=mktCampaign.value;render();};
 const mktChannel=document.querySelector<HTMLSelectElement>('#mktChannel');if(mktChannel)mktChannel.onchange=()=>{state.filters.channel=mktChannel.value as FilterState['channel'];const globalChannel=$<HTMLSelectElement>('#channelFilter');globalChannel.value=mktChannel.value;render();};
 const topMetric=document.querySelector<HTMLSelectElement>('#mktTopMetric');if(topMetric)topMetric.onchange=()=>{state.marketing.topMetric=topMetric.value;render();};
 const categoryMetric=document.querySelector<HTMLSelectElement>('#mktCategoryMetric');if(categoryMetric)categoryMetric.onchange=()=>{state.marketing.metric=categoryMetric.value;render();};
 document.querySelectorAll<HTMLButtonElement>('[data-campaign]').forEach(button => {
   button.onclick = () => showCampaign(button.dataset.campaign!);
 });
 const mktSearch=document.querySelector<HTMLInputElement>('#mktSearch');if(mktSearch)mktSearch.oninput=()=>{state.marketing.query=mktSearch.value;const pos=mktSearch.selectionStart||0;render();const next=$<HTMLInputElement>('#mktSearch');next.focus();next.setSelectionRange(pos,pos);};
 document.querySelectorAll<HTMLButtonElement>('[data-action="mkt-reset"]').forEach(button=>button.onclick=()=>{state.marketing.partner='all';state.marketing.campaign='all';state.marketing.query='';state.filters.channel='all';$<HTMLSelectElement>('#channelFilter').value='all';render();});
 document.querySelectorAll<HTMLButtonElement>('[data-action="mkt-export"]').forEach(button=>button.onclick=()=>{const selected=workspace.campaigns.filter(c=>c.status!=='Taslak'&&(state.filters.channel==='all'||c.channel===state.filters.channel)&&(state.marketing.partner==='all'||c.partner.id===state.marketing.partner)&&(state.marketing.campaign==='all'||c.id===state.marketing.campaign)),rows=selected.map(c=>{const e=workspace.campaignEvents.filter(x=>x.campaignId===c.id&&inRange(x.at));const views=new Set(e.filter(x=>x.type==='open').map(x=>x.userId)),uses=new Set(e.filter(x=>x.type==='redeem').map(x=>x.userId));return[c.title,c.partner.name,channelNames[c.channel],c.start,c.status,...['open','click','save','redeem'].map(type=>String(e.filter(x=>x.type===type).length)),percent(uses.size,views.size)];}),csv=[['Kampanya','İşletme','Kanal','Başlangıç','Durum','Görüntüleme','Tıklama','Kaydetme','Kullanım','Dönüşüm'],...rows].map(row=>row.map(value=>'"'+value.replace(/"/g,'""')+'"').join(';')).join('\r\n'),link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));link.download='gelsene-kampanya-performansi.csv';link.click();URL.revokeObjectURL(link.href);});
 document.querySelectorAll<HTMLButtonElement>('[data-page-link]').forEach(b=>b.onclick=()=>go(b.dataset.pageLink as Page));
 document.querySelectorAll<HTMLButtonElement>('[data-customer-page]').forEach(button=>button.onclick=()=>{
   state.customerPage=Math.max(1,state.customerPage+(button.dataset.customerPage==='next'?1:-1));
   render();
   document.querySelector<HTMLButtonElement>('[data-customer-page="'+button.dataset.customerPage+'"]')?.focus();
 });
 document.querySelectorAll<HTMLElement>('[data-user]').forEach(b=>b.onclick=()=>openUser(Number(b.dataset.user)));
 document.querySelectorAll<HTMLTableRowElement>('[data-student-id]').forEach(row => {
   row.onclick = event => {
     if (event.target instanceof Element && event.target.closest('button, a, input, select, textarea, label')) return;
     if (window.getSelection()?.toString()) return;
     openUser(Number(row.dataset.studentId));
   };
 });
 document.querySelectorAll<HTMLElement>('[data-action=campaign],[data-action=ticket],[data-action=task],[data-action=back-customers],[data-action=contact],[data-action=quality-refresh]').forEach(b=>b.onclick=()=>{if(b.dataset.action==='campaign')campaignModal();if(b.dataset.action==='ticket')ticketModal(b.dataset.user?Number(b.dataset.user):undefined);if(b.dataset.action==='task')taskModal();if(b.dataset.action==='back-customers'){state.selectedUser=null;render();}if(b.dataset.action==='contact'){const u=usersById.get(Number(b.dataset.user));if(!u)return;modal('İzin denetimi · demo',`<p class="consent-warning">Kampanya SMS izni: ${u.consents.sms?"Açık":"Kapalı"}. Harici mesaj gönderilmez. Taslak yalnızca kanal izinlerini gösterir.</p><p>Push: ${u.consents.push?'İzin var':'İzin yok'}</p><p>E-posta: ${u.consents.email?'İzin var':'İzin yok'}</p><label class="form-field">Taslak kanalı<select id="contactChannel">${u.consents.push?'<option>Uygulama bildirimi</option>':''}${u.consents.email?'<option>E-posta</option>':''}${!u.consents.push&&!u.consents.email?'<option>İzinli kanal yok</option>':''}</select></label>`,'Taslağı incele',()=>toast(u.consents.push||u.consents.email?'İzin kontrol edildi; gönderim yapılmadı.':'İzin yok; temas engellendi.'));}if(b.dataset.action==='quality-refresh')render();});
 document.querySelectorAll<HTMLElement>('[data-export]').forEach(b=>b.onclick=()=>exportCsv(b.dataset.export||'events'));
 document.getElementById('clearCustomerCell')?.addEventListener('click',()=>{state.rfmCell=null;state.customerPage=1;render();});
 const cs=document.querySelector<HTMLInputElement>('#customerSearch');if(cs){cs.oninput=()=>{state.search=cs.value;state.customerPage=1;render();const next=$<HTMLInputElement>('#customerSearch');next.focus();next.setSelectionRange(state.search.length,state.search.length);};const filter=$<HTMLSelectElement>('#customerStatus');filter.value=state.customerStatus;filter.onchange=()=>{state.customerStatus=filter.value;state.customerPage=1;render();$<HTMLSelectElement>('#customerStatus').focus();};}
 const es=document.querySelector<HTMLInputElement>('#eventSearch');if(es)es.oninput=()=>{const query=es.value.toLocaleLowerCase('tr');const found=scopedEvents().filter(e=>usersById.get(e.userId)?.label.toLocaleLowerCase('tr').includes(query)||listingsById.get(e.listingId)?.title.toLocaleLowerCase('tr').includes(query));$('#eventTable').innerHTML=pagedTable('events',['KAYIT','ÖĞRENCİ','İÇERİK','KANAL','ETKİLEŞİM','TARİH','DURUM'],eventRows(sortedEvents(found).slice(0,100)));bind();};
 document.querySelectorAll<HTMLButtonElement>('[data-sla]').forEach(b=>b.onclick=()=>window.dispatchEvent(new CustomEvent('support:open',{detail:{settings:true}})));
 const ts=document.querySelector<HTMLSelectElement>('#ticketStatus');if(ts){ts.value=state.ticketStatus;ts.onchange=()=>{state.ticketStatus=ts.value;render();};}

 document.querySelectorAll<HTMLButtonElement>('[data-ticket]').forEach(b=>b.onclick=()=>ticketDetail(b.dataset.ticket!));
}
function ticketDetail(ticket:string):void{
 window.dispatchEvent(new CustomEvent('support:open',{detail:{ticket}}));
}
function applyDates(from:string,to:string):void {
  if (!from || !to || from>to || from<'2026-01-01' || to>'2026-10-31') {
    toast('Pilot tarihleri içinde geçerli bir başlangıç ve bitiş seçin.');
    $<HTMLInputElement>('#dateFrom').value=state.filters.from;
    $<HTMLInputElement>('#dateTo').value=state.filters.to;
    return;
  }
  state.filters.from=from;
  state.filters.to=to;
  $<HTMLInputElement>('#dateFrom').value=from;
  $<HTMLInputElement>('#dateTo').value=to;
  render();
}
function wireShell():void{
for(const id of ['dateFrom','dateTo']) $(`#${id}`).onchange=()=>{
  $<HTMLSelectElement>('#periodFilter').value='custom';
  applyDates($<HTMLInputElement>('#dateFrom').value,$<HTMLInputElement>('#dateTo').value);
};
$<HTMLSelectElement>('#periodFilter').onchange=e=>{
  const value=(e.currentTarget as HTMLSelectElement).value;
  if(value!=='custom')applyDates(value==='all'?'2026-01-01':'2026-10-02','2026-10-31');
};
$<HTMLSelectElement>('#channelFilter').onchange=e=>{state.filters.channel=(e.currentTarget as HTMLSelectElement).value as FilterState['channel'];render();};
$('#resetFilters').onclick=()=>{
  state.filters.channel='all';
  $<HTMLSelectElement>('#channelFilter').value='all';
  $<HTMLSelectElement>('#periodFilter').value='pilot';
  applyDates('2026-10-02','2026-10-31');
  toast('Global filtreler sıfırlandı.');
};
}
function closeNavigation():void {
  $('#sidebar').classList.remove('open');
  $('#mobileScrim').classList.remove('open');
  $('#menuToggle').setAttribute('aria-expanded','false');
}
function wireNavigation():void{
$('#menuToggle').setAttribute('aria-controls','sidebar');
$('#menuToggle').onclick=()=>{
  if(matchMedia('(min-width:1024px)').matches){
    document.body.classList.toggle('nav-collapsed');
    return;
  }
  $('#sidebar').classList.add('open');
  $('#mobileScrim').classList.add('open');
  $('#menuToggle').setAttribute('aria-expanded','true');
  $('#closeMenu').focus();
};
$('#closeMenu').onclick=$('#mobileScrim').onclick=()=>{closeNavigation();$('#menuToggle').focus();};
$('#sidebar').onkeydown=e=>{if(e.key==='Escape'&&$('#sidebar').classList.contains('open')){closeNavigation();$('#menuToggle').focus();}};
document.querySelectorAll<HTMLButtonElement>('.nav-item').forEach(button=>button.setAttribute('aria-label',button.innerText.trim()));
}
async function mutate(path:string,payload:object,message:string){
  await request(path,payload);
  hydrate(await request<WorkspaceData>('workspace'));
  render();
  toast(message);
}
function showLogin(){
  pageRoot?.unmount();
  pageRoot=undefined;
  document.body.classList.remove('nav-collapsed');
  application.render(createElement(Shell,{account:null,pages:[],onLogin:loadWorkspace,onLogout:logout,ready:()=>{}}));
}
async function logout(){
  try{await request('logout',{});showLogin();}
  catch(error){if(pageRoot)toast((error as Error).message);}
}
async function loadWorkspace(){
  orders.clear();
  Object.assign(state,structuredClone(initialWorkspaceState));
  Object.assign(studentOrder,{column:-1,desc:false});
  cafeTab='';
  hydrate(await request<WorkspaceData>('workspace'));
  state.page=workspace.pages[0]!;
  state.filters={from:'2026-10-02',to:'2026-10-31',channel:'all'};
  state.selectedUser=null;
  state.search='';
  state.customerStatus='all';
  state.ticketStatus='all';
  const ready=()=>{
    queueMicrotask(()=>{
      if(pageRoot)return;
      pageRoot=createRoot($('#pageReact'));
      wireShell();
      wireNavigation();
      render();
    });
  };
  application.render(createElement(Shell,{account:workspace.account,pages:workspace.pages,onLogin:loadWorkspace,onLogout:logout,ready}));
}
if(['/on-kayit','/iletisim'].includes(location.pathname)){
  application.render(createElement(VisitorIntake,{kind:location.pathname==='/on-kayit'?'registration':'contact'}));
}else{
  window.addEventListener('crm:signed-out',showLogin);
  loadWorkspace().catch(showLogin);
}
