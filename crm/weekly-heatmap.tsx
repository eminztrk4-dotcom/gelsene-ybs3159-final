import {useEffect,useMemo,useRef,useState,useLayoutEffect,Fragment,type CSSProperties,type ReactNode,type KeyboardEvent} from 'react';
import {createPortal} from 'react-dom';
import {Info,Maximize2,Minimize2,Clock3,Flame,Megaphone,ArrowUpRight,Table2} from 'lucide-react';
import {aggregate,dayNames,hourLabel,levels,metrics,prepare,range,scale,selectMetric,shades,span,suggestedTime,type Feed,type Metric} from './weekly-activity';
import './weekly-heatmap.css';

const fmt=(n:number|null)=>n===null?'—':n.toLocaleString('tr-TR',{maximumFractionDigits:2});
const share=(n:number,d:number)=>d?'%'+fmt(n/d*100):'—';
const change=(n:number,old:number|null)=>old?((n>old?'↑ ':n<old?'↓ ':'')+share(Math.abs(n-old),old)):null;
const shortDays=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
const ranges=['Tüm gün','Aktif saatler','Sabah','Öğleden sonra','Akşam','Özel saat aralığı'];
const explanations={
 meaningful:'RFM sıklığına giren geçerli etkileşimler ve kampanya olayları.',
 users:'Anlamlı etkileşim kuran kişiler her aralıkta ayrı tekilleştirilir. Satırlar toplanamaz.',
 open:'Kampanya kayıtlarındaki görüntüleme olayları.',
 redeem:'Kampanya kullanım olayları. Satış veya ziyaret anlamına gelmez.'
};
type Tip={node:HTMLElement;content:ReactNode;row?:number;col?:number};
function Tooltip({tip}:{tip:Tip}){
 const ref=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
   const box=ref.current!,anchor=tip.node.getBoundingClientRect();
   const left=Math.max(8,Math.min(innerWidth-box.offsetWidth-8,anchor.left+(anchor.width-box.offsetWidth)/2));
   const top=anchor.top>=box.offsetHeight+14?anchor.top-box.offsetHeight-9:anchor.bottom+9;
   box.style.left=left+'px';box.style.top=Math.max(6,Math.min(innerHeight-box.offsetHeight-6,top))+'px';
 },[tip]);
 return <div ref={ref} role="tooltip" id="wh-tooltip" className="wh-tooltip">{tip.content}</div>
}
type Props=Feed&{canPlan:boolean};
export function WeeklyHeatmap(props:Props){
 const [zone,setZone]=useState('Europe/Istanbul');
 const [metric,setMetric]=useState<Metric>('meaningful');
 const [mode,setMode]=useState(1),[from,setFrom]=useState(9),[to,setTo]=useState(18);
 const [mean,setMean]=useState(false),[full,expand]=useState(false);
 const [tip,setTip]=useState<Tip|null>(null);
 const dlg=useRef<HTMLDialogElement>(null);
 const scroll=useRef<HTMLDivElement>(null);
 const trigger=useRef<HTMLButtonElement>(null);
 const {filters}=props;
 const data=useMemo(()=>{
   try{return prepare(props,zone)}catch{return null}
 },[props.users,props.engagements,props.campaignEvents,filters.from,filters.to,filters.channel,zone]);
 const series=useMemo(()=>data&&selectMetric(data,metric),[data,metric]);
 const avg=mean&&!!data&&data.width>7;
 const hours=useMemo(()=>{
   if(mode===1&&series)return series.active;
   const [start,end]=[[0,24],[0,24],[6,12],[12,18],[18,24],[from,to]][mode];
   return range(end-start).map(i=>i+start);
 },[series,mode,from,to]);
 const analysis=useMemo(()=>{
   if(!data||!series)return null;
   const current=aggregate(series.current,hours,data.start,data.width,series.unique,avg);
   const prior=series.previous.length&&data.start-data.width>=Date.parse('2026-01-01')/86400000?
     aggregate(series.previous,hours,data.start-data.width,data.width,series.unique,avg):null;
   return {current,prior,...scale(current.cells)};
 },[series,data,hours,avg]);
 useEffect(()=>{
   const hide=()=>setTip(null);
   const escape=(e:globalThis.KeyboardEvent)=>{if(e.key==='Escape')hide()};
   const outside=(e:PointerEvent)=>{if(!(e.target as HTMLElement).closest('.wh [data-hint]'))hide()};
   window.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);
   document.addEventListener('keydown',escape);document.addEventListener('pointerdown',outside);
   return ()=>{window.removeEventListener('scroll',hide,true);window.removeEventListener('resize',hide);
    document.removeEventListener('keydown',escape);document.removeEventListener('pointerdown',outside)};
 },[]);
 useEffect(()=>{setTip(null)},[analysis,full]);
 useLayoutEffect(()=>{
   const pane=scroll.current;
   if(!pane||!analysis)return;
   const first=analysis.current.hourly.findIndex(v=>v>0);
   const bar=pane.querySelectorAll<HTMLElement>('.wh-bin')[first];
   pane.scrollLeft=bar&&first>0?bar.getBoundingClientRect().left-pane.querySelector('.wh-bin')!.getBoundingClientRect().left+pane.scrollLeft:0;
 },[analysis,full]);
 useLayoutEffect(()=>{
   if(!full)return;
   const dialog=dlg.current!;
   dialog.showModal();
   return ()=>{dialog.close();trigger.current?.focus()};
 },[full]);
 if(props.engagements===undefined||props.campaignEvents===undefined)return <section className="panel wh" role="status">Aktivite haritası yükleniyor…</section>;
 if(!analysis||!data||!series)return <section className="panel wh" role="alert">Aktivite haritası hesaplanamadı. Tarih aralığını kontrol edin.</section>;
 const {current:c,prior,groups,colors}=analysis;
 const active=!!c.total;
 const h=hours[c.col];
 const bestHour=c.hourly.indexOf(c.high);
 const equal=c.top===c.low;
 const delta=change(c.total,prior?.total??null);
 const peakWindow=c.windows[0];
 const unit=metric==='users'?'kişi':metric==='open'?'görüntüleme':metric==='redeem'?'kullanım':'etkileşim';
 const suggest=active&&data.width>=14&&c.rows.length>=50&&!equal&&c.peak>0&&
   c.cells.flat().filter(n=>n===c.peak).length===1&&new Set(c.rows.filter(p=>p.day===c.day&&p.hour===h).map(p=>p.date)).size>=2;
 const schedule=suggest?suggestedTime(c.day,h,zone):null;
 const hide=()=>setTip(null);
 function hint(content:ReactNode,row?:number,col?:number){
   const display=(node:HTMLElement)=>setTip({node,content,row,col});
   return {'data-hint':'',onPointerEnter:(e:React.PointerEvent<HTMLElement>)=>{if(e.pointerType!=='touch')display(e.currentTarget)},
    onPointerLeave:(e:React.PointerEvent<HTMLElement>)=>{if(e.pointerType!=='touch')hide()},
    onFocus:(e:React.FocusEvent<HTMLElement>)=>display(e.currentTarget),onBlur:hide,
    onClick:(e:React.MouseEvent<HTMLElement>)=>display(e.currentTarget)};
 }
 const groupRange=(i:number)=>{
   const values=groups.get(i);
   return !values?'Bu aralıkta değer yok':values.length===1?fmt(values[0]):fmt(values[0])+' – '+fmt(values.at(-1)!);
 };
 const info=explanations[metric]+' Olaylar seçilen saat diliminde gruplanır. Aktif saatler, seçili dönemde en az bir kayıt bulunan saatlerdir. Günlük ortalamada her gün kendi tekrar sayısına bölünür.';
 const metricLabel=metrics[metric];
 const summary=(title:string,value:string,note:ReactNode)=><div><span>{title}</span><strong>{value}</strong><small>{note}</small></div>;
 const dayValue=(v:number)=>!active?'—':c.counts.filter(Boolean).length===1?dayNames[c.daily.indexOf(v)]:equal?'Eşit':c.daily.filter(n=>n===v).length>1?c.daily.filter(n=>n===v).length+' gün eşit':dayNames[c.daily.indexOf(v)];
 const detail=(value:number)=>fmt(value)+' '+unit;
 const dailyBar=(n:number|null,d:number)=><div className={'wh-daybar '+(n===c.top&&active&&!equal?'wh-best':'')} aria-label={dayNames[d]+' '+fmt(n)}>
 <span><i style={{width:(c.top?(n??0)/c.top*100:0)+'%'}}/></span><b>{fmt(n)}</b></div>;
 function keyboard(e:KeyboardEvent<HTMLButtonElement>,i:number){
   const move:Record<string,number>={ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-hours.length,ArrowDown:i+hours.length,Home:i-i%hours.length,End:i-i%hours.length+hours.length-1};
   if(!(e.key in move))return;
   e.preventDefault();
   const next=e.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>('.wh-cell')[move[e.key]];
   if(next){next.scrollIntoView({block:'nearest',inline:'nearest'});next.focus({preventScroll:true})}
 }
 const cell=(d:number,j:number)=>{
   const val=c.cells[d][j],level=val===null?-1:colors.get(val)!;
   const faint=tip?.col!==undefined&&tip.col!==j&&tip.row!==d;
   const title=dayNames[d]+', '+span(hours[j]);
   const previous=prior?.cells[d][j]??null;
   const comparison=val===null?null:change(val,previous);
   const intensity=levels[level]||'Veri yok';
   const text=<><strong>{title}</strong>{val===null?'Bu gün seçilen dönemde yok.':<>
    <div>{metricLabel}<b>{fmt(val)}</b></div>
    <div>Gün içindeki payı<b>{share(val,c.daily[d]!)}</b></div>
    <div>Toplamdaki payı<b>{share(val,avg?c.total*data.width/c.counts[d]:c.total)}</b></div>
    <div>Önceki dönem{prior&&!avg&&prior.counts[d]!==c.counts[d]?' (×'+prior.counts[d]+')':''}<b>{comparison??(previous===0?'0':'—')}</b></div>
    <div>Yoğunluk<b>{intensity}</b></div></>}</>;
   const label=title+' · '+(val===null?'Veri yok':fmt(val)+' '+unit+' · '+intensity);
   return <button key={hours[j]} className={'wh-cell'+(faint?' wh-faint':'')+(tip?.row===d&&tip?.col===j?' wh-selected':'')+(level<0?' wh-missing':'')}
     tabIndex={d===(active?c.day:0)&&j===(active?c.col:0)?0:-1}
     style={{backgroundColor:shades[level]}} aria-label={label} aria-describedby={tip?.row===d&&tip?.col===j?'wh-tooltip':undefined}
     onKeyDown={e=>keyboard(e,d*hours.length+j)} {...hint(text,d,j)}/>;
 };

 const body=<section className="panel wh" aria-label="Haftalık aktivite haritası">
 <header className="wh-head">
 <div><div className="wh-title"><h2>Haftalık aktivite haritası</h2>
 <button aria-label={info} {...hint(info)}><Info size={16}/></button></div>
 <p>Kullanıcıların gün ve saat bazındaki etkileşim yoğunluğu</p></div>
 <div className="wh-controls">
 <select aria-label="Metrik" value={metric} onChange={e=>setMetric(e.target.value as Metric)}>
 {Object.entries(metrics).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select>
 <select aria-label="Saat aralığı" value={mode} onChange={e=>setMode(+e.target.value)}>
 {ranges.map((r,i)=><option key={r} value={i}>{r}</option>)}</select>
 <button ref={full?undefined:trigger} aria-label={full?'Tam ekrandan çık':'Tam ekran'} onClick={()=>{if(full)requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));expand(!full)}}>{full?<Minimize2 size={17}/>:<Maximize2 size={17}/>}</button>
 </div></header>
 <div className="wh-options">
 {data.width>7&&<div className="wh-modes">{['Toplam','Günlük ortalama'].map((m,i)=><button key={m} aria-pressed={avg===!!i} onClick={()=>setMean(!!i)}>{m}</button>)}</div>}
 <select aria-label="Saat dilimi" value={zone} onChange={e=>setZone(e.target.value)}><option value="Europe/Istanbul">İstanbul (UTC+3)</option><option value="UTC">UTC</option></select>
 {mode===5&&<div className="wh-custom">
 <select aria-label="İlk saat" value={from} onChange={e=>setFrom(+e.target.value)}>{range(to).map(i=><option value={i} key={i}>{hourLabel(i)}</option>)}</select>–
 <select aria-label="Son saat" value={to} onChange={e=>setTo(+e.target.value)}>{range(25).slice(from+1).map(i=><option value={i} key={i}>{hourLabel(i)}</option>)}</select></div>}
 <span>{data.width} gün · {hours.length} saat</span>
 </div>
 <div className="wh-stats" aria-live="polite">
 {summary((avg?'Günlük ortalama':'Toplam')+' '+unit,fmt(c.total),delta?<span title="Eşit uzunluktaki önceki dönem">{delta} önceki döneme göre</span>:metricLabel)}
 {summary('En yoğun gün',dayValue(c.top),detail(c.top))}
 {summary('Zirve saati',active&&c.hourly.filter(x=>x===c.high).length===1?span(hours[bestHour]):active?'Birden fazla':'—',detail(c.high))}
 {summary('En sakin gün',dayValue(c.low),detail(c.low))}
 </div>
 {!active&&<p role="status" className="wh-notice">Bu saatlerde seçili filtrelerle eşleşen aktivite yok.</p>}
 <div className="wh-canvas" style={{'--cols':hours.length,'--size':(hours.length*48+257)+'px'} as CSSProperties}>
 <div className="wh-scroll" ref={scroll}>
 <div className="wh-grid" role="group" aria-label="Gün ve saat yoğunluğu. Ok tuşlarıyla gezin.">
 <span className="wh-axis wh-sticky wh-mask">Saat</span>
 {hours.map((hour,j)=><button key={hour} aria-label={span(hour)+' · '+detail(c.hourly[j])} tabIndex={-1}
 className={'wh-bin'+(tip?.col===j?' wh-lit':'')+(c.hourly[j]===c.high&&active?' wh-best':'')}
 {...hint(<><strong>{span(hour)}</strong><div>{metricLabel}<b>{fmt(c.hourly[j])}</b></div></>,undefined,j)}>
 <i style={{height:(c.high?c.hourly[j]*100/c.high:0)+'%'}}/></button>)}
 <span className="wh-end wh-axis">{avg?'Ortalama':'Toplam'}</span>
 <span className="wh-sticky wh-mask"/>
 {hours.map((hour,j)=><span key={hour} className={'wh-hour'+(hours.length<10||hours[j]!==hours[j-1]+1?' wh-force':'')+(j%2?' wh-odd':'')+(j%3?' wh-skip':'')+(tip?.col===j?' wh-lit':'')}>{String(hour).padStart(2,'0')}</span>)}
 <span className="wh-end"/>
 {dayNames.map((day,d)=><Fragment key={day}>
 <span className={'wh-sticky wh-day'+(tip?.row===d?' wh-lit':'')+(d>4?' wh-weekend':'')}><span>{day}</span><abbr title={day}>{shortDays[d]}</abbr><small title="Dönemdeki gün sayısı">×{c.counts[d]}</small></span>
 {hours.map((_,j)=>cell(d,j))}
 <div className="wh-end">{dailyBar(c.daily[d],d)}</div></Fragment>)}
 </div></div>
 <div className="wh-mobile">{dayNames.map((day,d)=><div key={day}><span>{shortDays[d]}</span>{dailyBar(c.daily[d],d)}</div>)}</div>
 <div className="wh-foot"><span>× Gün sayısı{!avg&&new Set(c.counts).size>1?' · Gün sayıları farklı':''}</span>
 <div className="wh-key">
 {c.counts.includes(0)&&<span><i className="wh-missing"/> Veri yok</span>}
 <span>Düşük · 0</span>{shades.map((bg,i)=>{
 const label=levels[i]+' · '+groupRange(i);
 return <button key={bg} aria-label={label} {...hint(label)}><i style={{backgroundColor:bg}}/></button>})}<span>{fmt(c.peak)} · Yüksek</span>
 </div></div></div>
 {active&&<div className="wh-insights">
 <div><Flame/><div><b>En yoğun zaman</b><p>{c.cells.flat().filter(v=>v===c.peak).length>1?'Birden fazla zirve':dayNames[c.day]+' · '+span(h)} · {detail(c.peak)}</p></div></div>
 {peakWindow&&<div><Clock3/><div><b>En aktif üç saat</b><p>{c.windows[1]?.value===peakWindow.value?'Birden fazla aralık':span(peakWindow.h,3)} · {share(peakWindow.value,c.total)}</p></div></div>}
 {schedule&&<div><Megaphone/><div><b>Duyuru önerisi</b><p>{dayNames[(c.day+(h===0?6:0))%7]} {String((h+23)%24).padStart(2,'0')}.30 için bir duyuru test edebilirsiniz.</p>
 {props.canPlan&&<button onClick={()=>{
   const launch=()=>window.dispatchEvent(new CustomEvent('campaign:start',{detail:{...schedule,notify:schedule.start}}));
   if(full){expand(false);requestAnimationFrame(launch)}else launch();
 }}>Kampanya oluştur <ArrowUpRight size={15}/></button>}</div></div>}
 </div>}
 {data.skipped>0&&<p>{fmt(data.skipped)} saat bilgisi eksik kayıt hesaba katılmadı.</p>}
 <details className="wh-table"><summary><Table2 size={15}/> Grafik verileri ve renk eşikleri</summary>
 <p>{info} Çizgili hücreler tarih aralığında bulunmayan günlerdir. Sıfır, dönem içinde eşleşen kayıt olmadığını gösterir. Önceki dönem eşit uzunluktadır.</p>
 <p>{[...groups.keys()].map(i=>levels[i]+' '+groupRange(i)).join(' · ')}</p>
 <div tabIndex={0}><table><caption>{metricLabel} · {avg?'Günlük ortalama':'Toplam'} · {zone}</caption>
 <thead><tr><th scope="col">Gün</th>{hours.map(x=><th key={x} scope="col">{hourLabel(x)}</th>)}<th scope="col">{avg?'Ortalama':'Toplam'}</th></tr></thead>
 <tbody>{dayNames.map((d,i)=><tr key={d}><th scope="row">{d}</th>{c.cells[i].map((n,j)=><td key={j}>{n===null?'Veri yok':fmt(n)}</td>)}<td>{fmt(c.daily[i])}</td></tr>)}</tbody>
 <tfoot><tr><th scope="row">{avg?'Ortalama':'Toplam'}</th>{c.hourly.map((n,j)=><td key={j}>{fmt(n)}</td>)}<td>{fmt(c.total)}</td></tr></tfoot></table></div></details>
 {tip&&(full?<Tooltip tip={tip}/>:createPortal(<Tooltip tip={tip}/>,document.body))}
 </section>;
 return full?createPortal(<dialog className="wh-dialog" ref={dlg} onCancel={()=>{expand(false);requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}))}}>{body}</dialog>,document.body):body;
}
