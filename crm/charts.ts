import type { MetricPoint } from './models';

export interface ChartOptions { label: string; color?: string; suffix?: string }
const svg = (content: string, label: string, viewBox = '0 0 640 250') =>
  `<svg viewBox="${viewBox}" role="group" aria-label="${label}" class="data-chart" preserveAspectRatio="xMidYMid meet">${content}</svg>`;

function esc(value: string): string { return value.replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]!)); }

/** Accessible, dependency-free multi-series SVG line chart. Every plotted point carries a value tooltip. */
export function lineChart(series: { name: string; points: MetricPoint[]; color: string }[], label: string, fillId?: string, options: { xAxisLabel?: string; yAxisLabel?: string; xLabelEvery?: number; valueUnit?: string; yMax?: number; yStep?: number } = {}): string {
  const {xAxisLabel,yAxisLabel,xLabelEvery,valueUnit,yMax,yStep}=options;
  const w=640,h=270,l=yAxisLabel?66:49,r=18,t=18,b=xAxisLabel?56:38,iw=w-l-r,ih=h-t-b;
  const values=series.flatMap(s=>s.points.map(p=>p.value));
  const max=yMax??Math.max(1,...values), steps=yStep?Math.max(1,Math.ceil(max/yStep)):4;
  const count=Math.max(1,...series.map(s=>s.points.length));
  const x=(i:number)=>l+(count===1?iw/2:i*iw/(count-1));
  const y=(v:number)=>t+ih-(v/max)*ih;
  const grid=Array.from({length:steps+1},(_,i)=>{const val=yStep?Math.max(0,max-i*yStep):Math.round(max*(steps-i)/steps), yy=t+ih*i/steps;return `<g><line class="chart-gridline" x1="${l}" y1="${yy}" x2="${w-r}" y2="${yy}"/><text class="chart-axis" x="${l-9}" y="${yy+3}" text-anchor="end">${val}</text></g>`}).join('');
  const xLabels=(series[0]?.points||[]).map((p,i)=>{const every=xLabelEvery??Math.max(1,Math.ceil(count/7));if(i%every!==0&&i!==count-1)return '';return `<text class="chart-axis" x="${x(i)}" y="${h-22}" text-anchor="middle">${esc(p.label)}</text>`;}).join('');
  const paths=series.map((s,seriesIndex)=>{
    const pts=s.points.map((p,i)=>`${x(i)},${y(p.value)}`);
    const d=pts.map((p,i)=>`${i?'L':'M'}${p}`).join(' ');
    const area=fillId&&seriesIndex===0&&pts.length>1
      ?`<defs><linearGradient id="${fillId}" x2="0" y2="1"><stop stop-color="${s.color}" stop-opacity=".15"/><stop offset="1" stop-color="${s.color}" stop-opacity=".01"/></linearGradient></defs><path fill="url(#${fillId})" d="${d} L${x(pts.length-1)},${t+ih} L${x(0)},${t+ih} Z"/>` : '';
    const markers=s.points.map((p,i)=>{
      const details=series.flatMap(item=>item.points[i]?[{name:item.name,color:item.color,value:item.points[i]!.value}]:[]);
      const tipW=174,tipH=28+details.length*17;
      const tipX=Math.max(l+2,Math.min(w-r-tipW,x(i)-tipW/2));
      const tipY=Math.max(t+2,y(p.value)-tipH-11);
      const number=(value:number)=>new Intl.NumberFormat('tr-TR').format(value);
      const aria=`${p.label} · ${details.map(item=>`${item.name}: ${number(item.value)}`).join(' · ')}`;
      const rows=details.map((item,row)=>`<circle class="chart-tooltip-dot" cx="${tipX+12}" cy="${tipY+35+row*17}" r="3" fill="${item.color}"/><text class="chart-tooltip-value" x="${tipX+21}" y="${tipY+38+row*17}">${esc(item.name)} · ${number(item.value)}</text>`).join('');
      return `<g class="chart-point" data-series-index="${seriesIndex}" data-point-index="${i}" tabindex="${seriesIndex===0&&i===0?0:-1}" role="img" aria-label="${esc(aria)}"><title>${esc(aria)}</title><circle class="chart-point-hit" cx="${x(i)}" cy="${y(p.value)}" r="10"/><circle class="series-point" style="--series:${s.color}" cx="${x(i)}" cy="${y(p.value)}" r="3"/><g class="chart-tooltip" aria-hidden="true"><rect class="chart-tooltip-bg" x="${tipX}" y="${tipY}" width="${tipW}" height="${tipH}" rx="7"/><text class="chart-tooltip-title" x="${tipX+10}" y="${tipY+17}">${esc(p.label)}</text>${rows}</g></g>`;
    }).join('');
    return `<g class="chart-series">${area}<path class="series-line" style="--series:${s.color}" d="${d}"/>${markers}</g>`;
  }).join('');  const legend=series.map(s=>`<span class="chart-legend-item"><i style="--series:${s.color}"></i>${esc(s.name)}</span>`).join('');
  const axes=`${xAxisLabel?`<text class="chart-axis chart-axis-title" x="${l+iw/2}" y="${h-3}" text-anchor="middle">${esc(xAxisLabel)} →</text>`:''}${yAxisLabel?`<text class="chart-axis chart-axis-title" transform="translate(13 ${t+ih/2}) rotate(-90)" text-anchor="middle">${esc(yAxisLabel)} ↑</text>`:''}`;
  const periodHint=valueUnit?`<p class="chart-period-hint">Her nokta ${esc(valueUnit)} değerini gösterir.</p>`:'';
  return `${periodHint}<div class="chart-legend">${legend}</div><div class="chart-plot">${svg(`${grid}${paths}${xLabels}${axes}`,label,`0 0 ${w} ${h}`)}</div><details class="chart-data"><summary>Grafik verileri</summary>${series.map(s=>`<p><b>${esc(s.name)}</b> ${s.points.map(p=>`${esc(p.label)}: ${p.value}`).join(' · ')}`).join('')}</details>`;
}

/** Horizontal comparison bars scale to the actual largest value. */
export function barChart(points: MetricPoint[], label: string, color='#ff6b35'): string {
  const max=Math.max(1,...points.map(p=>p.value));
  const rows=points.map(p=>`<div class="bar-chart-row"><span class="bar-chart-label">${esc(p.label)}</span><div class="bar-chart-track"><span style="width:${p.value?Math.max(1,p.value/max*100):0}%;--bar:${color}"></span></div><strong>${new Intl.NumberFormat('tr-TR').format(p.value)}</strong></div>`).join('');
  return `<div class="bar-chart" role="img" aria-label="${esc(label)}">${rows||'<div class="chart-empty">Gösterilecek kayıt yok</div>'}</div>`;
}

/** Ranked, compact horizontal bars for the most attended community events. */
export function attendanceRankChart(points: MetricPoint[], label: string): string {
  const ranked = points.filter(point => point.value > 0).slice(0, 5);
  if (!ranked.length) return `<div class="attendance-empty">Bu dönemde doğrulanmış katılım yok.</div>`;
  const max = Math.max(1, ...ranked.map(point => point.value));
  const rows = ranked.map((point, index) => {
    const width = Math.max(3, point.value / max * 100);
    const value = new Intl.NumberFormat('tr-TR').format(point.value);
    return `<div class="attendance-rank-row"><span class="attendance-rank">${String(index + 1).padStart(2, '0')}</span><div class="attendance-rank-content"><div class="attendance-rank-heading"><span title="${esc(point.label)}">${esc(point.label)}</span><strong>${value} <small>kişi</small></strong></div><div class="attendance-rank-track"><span style="width:${width}%"></span></div></div></div>`;
  }).join('');
  return `<div class="attendance-rank-chart" role="img" aria-label="${esc(label)}"><div class="attendance-rank-caption"><span>ETKİNLİK</span><span>KATILIM</span></div>${rows}</div>`;
}

/** Ranked horizontal bars for categorical support volume. */
export function rankedBarChart(points: MetricPoint[], label: string, unit='talep'): string {
  const ranked=points.filter(point=>point.value>0).sort((a,b)=>b.value-a.value).slice(0,8);
  if(!ranked.length)return `<div class="attendance-empty">Gösterilecek kategori verisi yok.</div>`;
  const max=Math.max(1,...ranked.map(point=>point.value));
  const rows=ranked.map((point,index)=>{
    const value=new Intl.NumberFormat('tr-TR').format(point.value);
    return `<div class="attendance-rank-row"><span class="attendance-rank">${String(index+1).padStart(2,'0')}</span><div class="attendance-rank-content"><div class="attendance-rank-heading"><span title="${esc(point.label)}">${esc(point.label)}</span><strong>${value} <small>${esc(unit)}</small></strong></div><div class="attendance-rank-track"><span style="width:${Math.max(3,point.value/max*100)}%"></span></div></div></div>`;
  }).join('');
  return `<div class="attendance-rank-chart" role="img" aria-label="${esc(label)}"><div class="attendance-rank-caption"><span>KATEGORİ</span><span>DESTEK TALEBİ SAYISI</span></div>${rows}</div>`;
}

export function donutChart(points: MetricPoint[], label: string, colors=['#ee5926','#087f76','#efae42','#7065b8','#c74c68']): string {
  const total=points.reduce((sum,p)=>sum+p.value,0);
  const format=new Intl.NumberFormat('tr-TR');
  const circumference=2*Math.PI*39;
  let offset=0;
  const rings=points.map((p,i)=>{
    if(!p.value || !total)return '';
    const length=circumference*p.value/total;
    const ring=`<circle class="donut-ring" data-slice="${i}" cx="56" cy="56" r="39" fill="none" stroke="${colors[i%colors.length]}" stroke-width="12" stroke-dasharray="${length} ${circumference-length}" stroke-dashoffset="${-offset}"/>`;
    offset+=length;
    return ring;
  }).join('');
  const legend=points.map((p,i)=>`<button type="button" data-slice="${i}" class="donut-legend-row"><i style="--donut:${colors[i%colors.length]}"></i><span>${esc(p.label)}</span><b>${format.format(p.value)}</b></button>`).join('');
  return `<div class="donut-chart" role="group" aria-label="${esc(label)}"><svg viewBox="0 0 112 112" aria-hidden="true"><g transform="rotate(-90 56 56)">${rings}</g><text x="56" y="54" class="donut-total">${format.format(total)}</text><text x="56" y="66" class="donut-caption">TOPLAM</text></svg><div class="donut-legend">${legend}</div></div>`;
}

export function bindDonuts():void {
  document.querySelectorAll<HTMLElement>('.donut-chart').forEach(chart=>{
    const value=chart.querySelector<SVGTextElement>('.donut-total')!;
    const caption=chart.querySelector<SVGTextElement>('.donut-caption')!;
    const total=value.textContent;
    const rows=chart.querySelectorAll<HTMLButtonElement>('.donut-legend-row');
    const items=chart.querySelectorAll<HTMLElement|SVGElement>('[data-slice]');
    function show(index?:string){
      const row=index===undefined?undefined:rows[Number(index)];
      const name=row?.querySelector('span')?.textContent || 'TOPLAM';
      const color=row?.querySelector('i')?.style.getPropertyValue('--donut') || '';
      value.textContent=row?.querySelector('b')?.textContent || total;
      caption.textContent=name;
      caption.style.fontSize=Math.min(7,82/name.length)+'px';
      value.style.fill=color;
      caption.style.fill=color;
      items.forEach(item=>item.classList.toggle('is-current',item.dataset.slice===index));
    }
    items.forEach(item=>{
      item.onpointerenter=item.onfocus=()=>show(item.dataset.slice);
      item.onpointerleave=item.onblur=()=>show();
      item.onclick=()=>show(item.dataset.slice);
      item.onkeydown=e=>{if(e.key==='Escape')show();};
    });
  });
}

/** Scatter chart plots R, F and E metrics from the same selected user set used by segment counts. */
export function scatterChart(points: { label: string; recency: number; frequency: number; engagement: number; segment: string }[], label: string): string {
  const w=620,h=270,l=58,r=18,t=16,b=43,iw=w-l-r,ih=h-t-b;
  const maxF=Math.max(1,...points.map(p=>p.frequency)),maxE=Math.max(1,...points.map(p=>p.engagement));
  const x=(p:{frequency:number})=>l+(p.frequency/maxF)*iw,y=(p:{recency:number})=>t+(Math.max(0,60-p.recency)/60)*ih;
  const colors:Record<string,string>={'Şampiyon':'#e95124','Sadık':'#f19266','Potansiyel sadık':'#c8a64b','Uyumak üzere':'#78879b','Pasif':'#c8c5bf'};
  const circles=points.map(p=>`<circle cx="${x(p)}" cy="${y(p)}" r="${Math.min(7,3+p.engagement/maxE*3)}" fill="${colors[p.segment]||'#c8c5bf'}" opacity=".72"><title>${esc(p.label)} · R ${Math.round(p.recency)}g · F ${p.frequency} gün · E ${p.engagement} olay · ${esc(p.segment)}</title></circle>`).join('');
  const legend=Object.entries(colors).map(([name,c])=>`<span class="chart-legend-item"><i style="--series:${c}"></i>${name}</span>`).join('');
  return `<div class="chart-legend">${legend}</div>${svg(`<line class="chart-gridline" x1="${l}" y1="${t+ih}" x2="${w-r}" y2="${t+ih}"/><line class="chart-gridline" x1="${l}" y1="${t}" x2="${l}" y2="${t+ih}"/><text class="chart-axis" x="${l+iw/2}" y="${h-8}" text-anchor="middle">Etkin olunan farklı gün sayısı (F) →</text><text class="chart-axis" transform="translate(13 ${t+ih/2}) rotate(-90)" text-anchor="middle">Recency · son olayın gün uzaklığı →</text>${[0,1,2,3,4].map(i=>`<line class="chart-gridline" x1="${l}" y1="${t+i*ih/4}" x2="${w-r}" y2="${t+i*ih/4}"/><text class="chart-axis" x="${l-9}" y="${t+i*ih/4+3}" text-anchor="end">${60-i*15}g</text>`).join('')}${circles}`,label,`0 0 ${w} ${h}`)}`;
}
/** Daily counts, including days without events. */
export function dailyActivity(points:MetricPoint[]):string {
  const total=points.reduce((sum,p)=>sum+p.value,0);
  const peak=Math.max(0,...points.map(p=>p.value));
  if(!peak)return '<p class="quiet-note">Bu dönemde etkileşim yok.</p>';
  const avg=total/points.length;
  const fmt=(v:number)=>v.toLocaleString('tr-TR',{maximumFractionDigits:1});
  const interval=Math.max(1,Math.min(7,Math.ceil(points.length/5)));
  const bars=points.map(({label,value},i)=>{
    const high=value===peak;
    return `<div class="daily-slot${high?' peak':''}" tabindex="${i?'-1':'0'}" role="img" aria-label="${esc(label)} · ${fmt(value)} etkileşim">
      <i style="height:${100*value/peak}%"></i>
      <span class="daily-tip">${esc(label)} · ${fmt(value)}</span>
      ${i%interval===0&&points.length-i>1||!i?`<small>${esc(label)}</small>`:''}
    </div>`;
  }).join('');
  return `<div class="daily-meta"><strong>${fmt(total)}</strong> toplam <span>Günlük ortalama <b>${fmt(avg)}</b></span></div>
    <div class="daily-scroll"><div class="daily-track" style="min-width:${Math.max(220,points.length*12)}px">
    <div class="daily-mean" style="bottom:${avg/peak*100}%"></div>${bars}</div></div>
    <details class="chart-data"><summary>Grafik verileri</summary><p>${points.map(p=>esc(p.label)+' · '+fmt(p.value)).join(' / ')}</p></details>`;
}

export function returnShare(points:MetricPoint[]):string{
  const total=points.reduce((n,p)=>n+p.value,0);
  if(!total)return '<p class="quiet-note">Bu dönemde aktif öğrenci yok.</p>';
  const share=Math.round(points[0]!.value/total*100);
  return `<div class="return-share"><strong>%${share}</strong><p>Birden fazla gün aktif olan öğrenciler</p>
   <div class="return-track" aria-hidden="true"><i style="width:${100*points[0]!.value/total}%"></i></div>
   ${points.map((p,i)=>`<div class="return-row"><i></i>${esc(p.label)}<b>${p.value.toLocaleString('tr-TR')} kişi</b><span>%${i?100-share:share}</span></div>`).join('')}</div>`;
}
