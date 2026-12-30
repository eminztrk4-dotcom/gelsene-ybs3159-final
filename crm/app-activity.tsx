import { useEffect, useState } from 'react';
import { request } from './shell';

const labels = { registration: 'Yeni kayıt', activity: 'Etkinlik', story: 'İşletme hikâyesi' };
type Kind = keyof typeof labels;
type Activity = {
  id: string; kind: Kind; title: string; email: string | null;
  publisher: string | null; state: string; occurred_at: string;
};
const date = new Intl.DateTimeFormat('tr-TR', {
  dateStyle: 'short', timeStyle: 'medium', timeZone: 'Europe/Istanbul',
});

export function AppActivity() {
  const [items, setItems] = useState<Activity[] | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Kind | 'all'>('all');

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const result = await request<Activity[]>('app-activity');
        if (active) { setItems(result); setError(''); }
      } catch (error) {
        if (active) setError(error instanceof Error ? error.message : 'Canlı akışa ulaşılamadı.');
      } finally {
        if (active) timer = setTimeout(refresh, 1000);
      }
    }
    void refresh();
    return () => { active = false; clearTimeout(timer); };
  }, []);

  const visible = items?.filter(item => filter === 'all' || filter === item.kind);
  return <section className="panel table-panel" aria-labelledby="app-activity-title">
    <div className="table-toolbar">
      <div><h2 id="app-activity-title">Uygulama Akışı</h2><p>Son 100 kayıt, etkinlik ve işletme hikâyesi</p></div>
      <label className="app-activity-filter">
        <span>İşlem türü</span>
        <select value={filter} onChange={event => setFilter(event.target.value as Kind | 'all')}>
          <option value="all">Tümü</option>
          {Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
    </div>
    {error ? <p className="quiet-note" role="alert">{error}</p> :
      !items ? <p className="quiet-note" role="status">Uygulama akışı yükleniyor…</p> :
      <p className="quiet-note">Canlı · {visible?.length ?? 0} işlem</p>}
    {visible?.length ? <div className="table-scroll" tabIndex={0} role="region" aria-label="Uygulama işlemleri">
      <table><thead><tr>
        <th scope="col">İşlem</th><th scope="col">Ad veya başlık</th><th scope="col">E-posta veya yayıncı</th>
        <th scope="col">Durum</th><th scope="col">Zaman</th>
      </tr></thead><tbody>{visible.map(item => <tr key={item.kind + ':' + item.id}>
        <td>{labels[item.kind]}</td><td>{item.title}</td><td style={{ overflowWrap: 'anywhere' }}>{item.email || item.publisher || '—'}</td>
        <td>{item.state}</td><td><time dateTime={item.occurred_at}>{date.format(new Date(item.occurred_at))}</time></td>
      </tr>)}</tbody></table>
    </div> : items && !error && <p className="empty-state">Bu filtrede henüz işlem yok.</p>}
  </section>;
}
