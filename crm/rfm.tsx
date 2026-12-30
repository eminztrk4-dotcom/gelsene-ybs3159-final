import { useState } from 'react';
import type { FilterState } from './models';

export interface PartnerTransaction {
  id:string; partnerId:string; at:string; amount:number; status:'completed'|'cancelled';
}
const groups = [
  ['Şampiyonlar','Pilot ortağı erken erişimi','Yeni kampanya araçlarını önce bu grupla deneyin.','30 günde yeniden işlem yapan partnerlerin oranı'],
  ['Sadık partnerler','Düzenli kampanya paketi','Bir sonraki dönem için tekrarlanan kampanya takvimi önerin.','30 günde yenilenen kampanya paketi'],
  ['Potansiyel sadıklar','İkinci kampanyaya destek','İlk deneyime yakın bir paket önerin ve kurulum desteği verin.','İkinci geçerli işlem oranı'],
  ['Yeni partnerler','İlk ay rehberliği','Kısa bir kurulum görüşmesi ve performans özeti sunun.','30 günde ikinci işlem'],
  ['Umut vadedenler','Yerel görünürlük denemesi','Bir kampanya formatı önerin ve sonuçlarını birlikte değerlendirin.','Öneriyi kabul eden partnerler'],
  ['İlgi bekleyenler','Performans görüşmesi','Düşen etkileşimi inceleyip bir sonraki kampanyanın hedefini daraltın.','30 günde yeni işlem oranı'],
  ['Uyumak üzere','Hatırlatma ve yeni format','İzinli kanalda önceki işe uygun küçük bir deneme önerisi paylaşın.','30 günlük geri dönüş oranı'],
  ['Risk altında','Geri kazanım görüşmesi','Ayrılma nedenini sorun, uygun bir pilot paketi önerin ve maliyeti izleyin.','Geri kazanılan partner başına maliyet'],
  ['Kaybetmemeliyiz','Bire bir ilişki planı','Sorumlu atayın ve önceki iş hacmine uygun bir görüşme planlayın.','30 günlük geri dönüş ve net katkı'],
  ['Uykuda','Düşük sıklıklı geri kazanım','İzin varsa tek bir güncelleme paylaşın. Yanıt gelmezse teması durdurun.','İzinli temas başına geri dönen partner'],
] as const;
const cellGroups=[
  [8,8,1,1,0],
  [7,7,1,1,0],
  [7,5,5,2,2],
  [9,6,5,2,2],
  [9,6,4,4,3],
];
const dateOnly=(value:string)=>value.slice(0,10);
const format=new Intl.NumberFormat('tr-TR');
const money=new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY'});

export function Rfm({transactions,filters,onCampaign}:{transactions:PartnerTransaction[];filters:FilterState;onCampaign:(segment:number,name:string)=>void}){
  const [selected,setSelected]=useState(0);
  const rows=new Map<string,{last:string;orders:number;total:number}>();
  for(const transaction of transactions){
    const date=dateOnly(transaction.at);
    if(transaction.status!=='completed'||date<filters.from||date>filters.to)continue;
    const row=rows.get(transaction.partnerId)||{last:'',orders:0,total:0};
    row.last=row.last>date?row.last:date;
    row.orders++;
    row.total+=transaction.amount;
    rows.set(transaction.partnerId,row);
  }
  const scores=[...rows.entries()].map(([id,row])=>{
    const recency=(Date.parse(filters.to)-Date.parse(row.last))/86400000;
    const r=recency<=7?5:recency<=14?4:recency<=30?3:recency<=60?2:1;
    const f=Math.min(5,row.orders);
    const m=row.total>=500000?5:row.total>=250000?4:row.total>=100000?3:row.total>=50000?2:1;
    return {id,...row,recency,r,f,m,group:cellGroups[5-f]![r-1]!};
  });
  const selectedRows=scores.filter(score=>score.group===selected);
  const [name,campaign,strategy,metric]=groups[selected]!;
  const peak=Math.max(1,...cellGroups.flatMap((row,i)=>row.map((_,j)=>scores.filter(s=>s.r===j+1&&s.f===5-i).length)));
  return <section className="rfm-block grid gap-4 min-w-0">
    <header><h2 className="font-display text-3xl font-bold">RFM segment haritası</h2><p className="mt-1 text-sm text-crm-muted">Sentetik partner hizmet işlemleri, seçili tarih aralığı · Bir hücre seçip stratejisini inceleyin.</p></header>
    <div className="rfm-layout grid gap-4">
      <div className="panel">
        <div className="mb-2 text-xs font-semibold text-crm-muted">↑ F · Geçerli işlem sıklığı</div>
        <div className="rfm-map grid gap-1" role="group" aria-label="RFM yakınlık ve sıklık matrisi">
          {cellGroups.map((row,i)=><div className="contents" key={i}>
            <span className="self-center text-xs">{5-i}</span>
            {row.map((group,j)=>{
              const count=scores.filter(score=>score.r===j+1&&score.f===5-i).length;
              return <button type="button" key={j} className="rfm-cell min-h-11 p-1 text-center" style={{backgroundColor:count?'rgba(255,107,53,'+(0.12+count/peak*.53)+')':undefined}}
                aria-pressed={group===selected} onClick={()=>setSelected(group)} aria-label={groups[group]![0]+', yakınlık '+(j+1)+', sıklık '+(5-i)+', '+count+' partner'}>
                <strong className="block text-base">{count}</strong><span className="rfm-cell-label">{groups[group]![0]}</span>
              </button>;
            })}
          </div>)}
          <span></span>{[1,2,3,4,5].map(r=><span className="text-center text-xs" key={r}>{r}</span>)}
        </div>
        <p className="mt-2 text-right text-xs font-semibold text-crm-muted">R · Son işleme yakınlık →</p>
        <details className="chart-data"><summary>Puanlama</summary><p>R puanı 7, 14, 30 ve 60 gün eşiklerinden; F puanı geçerli işlem adedinden oluşur (en fazla 5). M 500, 1.000, 2.500 ve 5.000 TL eşikleriyle puanlanır ve tablodan okunur. Harita segmenti R ve F belirler.</p></details>
      </div>
      <aside className="rfm-strategy border border-crm-line p-5" aria-live="polite">
        <h3 className="font-display text-2xl font-bold">{name}</h3>
        <p className="mt-1 text-sm text-crm-muted">{format.format(selectedRows.length)} partner · {money.format(selectedRows.reduce((sum,row)=>sum+row.total,0)/100)} toplam işlem</p>
        <hr className="my-4 border-crm-line"/>
        <p className="text-xs font-semibold text-crm-accent">Önerilen kampanya</p>
        <h4 className="mt-1 font-bold">{campaign}</h4>
        <p className="mt-2 text-sm">{strategy}</p>
        <p className="mt-4 text-xs font-semibold text-crm-muted">Başarı ölçütü</p>
        <p className="mt-1 text-sm">{metric}</p>
        <button className="btn btn-primary mt-4" type="button" disabled={!selectedRows.length} onClick={()=>onCampaign(selected,campaign)}>Segment için taslak oluştur</button>
      </aside>
    </div>
    <section className="panel">
      <h3 className="mb-3 text-base font-semibold">Seçili segmentte partnerler</h3>
      {selectedRows.length===0?<p className="text-sm text-crm-muted">Seçili dönem ve segmentte işlem yok.</p>:
        <div className="overflow-auto"><table><thead><tr>{['Partner','Son işlem','Adet','Net tutar','R / F / M'].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{selectedRows.sort((a,b)=>b.total-a.total).map(row=><tr key={row.id}><td>{row.id}</td><td>{row.recency} gün önce</td><td>{row.orders}</td><td>{money.format(row.total/100)}</td><td>{row.r} / {row.f} / {row.m}</td></tr>)}</tbody>
        </table></div>}
    </section>
  </section>;
}
