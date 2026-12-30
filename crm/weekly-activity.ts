import type {CampaignEvent,Engagement,FilterState,User} from './models.ts';
import {ENGAGEMENT_WEIGHTS,CAMPAIGN_EVENT_WEIGHTS} from './rfm-analytics.ts';

export const metrics={meaningful:'Anlamlı etkileşim',users:'Aktif kullanıcı',open:'Kampanya görüntüleme',redeem:'Kampanya kullanımı'};
export type Metric=keyof typeof metrics;
export type Feed={engagements:Engagement[];campaignEvents:CampaignEvent[];users:User[];filters:FilterState};
type Point={date:number;day:number;hour:number;user:number;type:string};
export const dayNames=['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'];
export const range=(n:number)=>Array.from({length:n},(_,i)=>i);
const dayMs=86400000;
const dayIndex=(date:number)=>((date+3)%7+7)%7;
export const hourLabel=(h:number)=>String(h).padStart(2,'0')+'.00';
export const span=(h:number,width=1)=>hourLabel(h)+'–'+hourLabel(h+width>24?h+width-24:h+width);

// Convert before applying calendar boundaries, including events crossing midnight.
export function prepare(feed:Feed,zone:string){
 const {from,to,channel}=feed.filters;
 const start=Date.parse(from)/dayMs,end=Date.parse(to)/dayMs;
 if(!Number.isInteger(start)||!Number.isInteger(end)||start>end)throw Error('Geçersiz tarih aralığı');
 const width=end-start+1;
 const people=new Set(feed.users.map(u=>u.id));
 const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
 const cache=new Map<number,{date:number;hour:number}>();
 const points:Point[]=[];
 let skipped=0;
 function add(e:Engagement|CampaignEvent,campaign:boolean){
   if(!people.has(e.userId)||channel!=='all'&&channel!==e.channel)return;
   if('status' in e&&(e.status!=='valid'||ENGAGEMENT_WEIGHTS[e.type]===undefined))return;
   if(campaign&&CAMPAIGN_EVENT_WEIGHTS[e.type]===undefined)return;
   const ms=Date.parse(e.at);
   if(!Number.isFinite(ms)||!e.at.includes('T')){skipped++;return}
   const key=Math.floor(ms/3600000);
   let local=cache.get(key);
   if(!local){
     const parts=Object.fromEntries(clock.formatToParts(ms).map(p=>[p.type,p.value]));
     local={date:Date.UTC(+parts.year,+parts.month-1,+parts.day)/dayMs,hour:+parts.hour};
     cache.set(key,local);
   }
   if(local.date>=start-width&&local.date<=end)points.push({...local,day:dayIndex(local.date),user:e.userId,type:campaign?e.type:'engagement'});
 }
 feed.engagements.forEach(e=>add(e,false));
 feed.campaignEvents.forEach(e=>add(e,true));
 return {points,start,end,width,skipped};
}
type Prepared=ReturnType<typeof prepare>;
export function selectMetric(data:Prepared,m:Metric){
 const rows=data.points.filter(p=>m==='meaningful'||m==='users'||p.type===m);
 const current=rows.filter(p=>p.date>=data.start);
 const previous=rows.filter(p=>p.date<data.start);
 const occupied=new Set(current.map(p=>p.hour));
 const active=range(24).filter(h=>!occupied.size||occupied.has(h));
 return {current,previous,active,unique:m==='users'};
}

// Each bucket owns its unique population. Daily averages count a user once per date.
export function aggregate(points:Point[],hours:number[],start:number,width:number,unique:boolean,avg:boolean){
 const counts=range(7).fill(0);
 for(let i=0;i<width;i++)counts[dayIndex(start+i)]++;
 const visible=new Set(hours);
 const rows=points.filter(p=>visible.has(p.hour));
 const buckets=range(168+7+24+1).map(()=>({count:0,seen:new Set<string>()}));
 for(const p of rows){
   const id=avg?p.date+'/'+p.user:String(p.user);
   for(const index of [p.day*24+p.hour,168+p.day,175+p.hour,199]){
     const b=buckets[index];
     if(unique)b.seen.add(id);else b.count++;
   }
 }
 const get=(i:number,n:number)=>n?(unique?buckets[i].seen.size:buckets[i].count)/(avg?n:1):null;
 const cells=range(7).map(d=>hours.map(h=>get(d*24+h,counts[d])));
 const daily=counts.map((n,d)=>get(168+d,n));
 const hourly=hours.map(h=>get(175+h,width)!);
 const total=get(199,width)!;
 const peak=Math.max(0,...cells.flat().map(v=>v??0));
 const pos=cells.flat().indexOf(peak),day=Math.floor(pos/hours.length),col=pos%hours.length;
 const top=Math.max(...daily.map(n=>n??-1)),low=Math.min(...daily.map(n=>n??Infinity));
 const high=Math.max(...hourly);
 const windows=hours.flatMap((h,i)=>{
   if(hours[i+2]!==h+2)return [];
   const hits=rows.filter(p=>p.hour>=h&&p.hour<h+3);
   const value=unique?new Set(hits.map(p=>avg?p.date+'/'+p.user:p.user)).size:hits.length;
   return [{h,value:value/(avg?width:1)}];
 }).sort((a,b)=>b.value-a.value);
 return {daily,hourly,cells,counts,total,top,low,high,peak,day,col,windows,rows};
}
export const shades=['#F3F4F6','#FFF7ED','#FFEDD5','#FED7AA','#FDBA74','#FB923C','#EA580C','#C2410C','#9A3412'];
export const levels=['Sıfır','Çok düşük','Düşük','Orta düşük','Orta','Orta yüksek','Yüksek','Çok yüksek','Zirve'];
export function scale(cells:(number|null)[][]){
 const values=cells.flat().filter((n):n is number=>n!==null&&n>0).sort((a,b)=>a-b);
 const groups=new Map<number,number[]>();
 const colors=new Map<number,number>();
 colors.set(0,0);groups.set(0,[0]);
 // Tied values use the same lower percentile. Reserve the darkest shade for the upper tail.
 const cuts=[.15,.3,.45,.6,.75,.88,.96];
 values.forEach((n,i)=>{
   if(colors.has(n))return;
   const percentile=i/Math.max(1,values.length-1);
   const level=values.length===1?8:values[0]===values.at(-1)?4:1+cuts.filter(c=>percentile>=c).length;
   colors.set(n,level);
   if(!groups.has(level))groups.set(level,[]);
   groups.get(level)!.push(n);
 });
 return {groups,colors};
}

export function suggestedTime(day:number,hour:number,zone:string,now=new Date()){
 const local=new Date(now.getTime()+3*3600000);
 const start=new Date(local);
 start.setUTCDate(local.getUTCDate()+(day+7-(local.getUTCDay()+6)%7)%7);
 start.setUTCHours(hour+(zone==='UTC'?3:0),-30,0,0);
 while(start<=local)start.setUTCDate(start.getUTCDate()+7);
 if(+start-+local>7*dayMs)start.setUTCDate(start.getUTCDate()-7);
 const end=new Date(+start+90*60000);
 return {start:start.toISOString().slice(0,16),end:end.toISOString().slice(0,16),when:'later'};
}
