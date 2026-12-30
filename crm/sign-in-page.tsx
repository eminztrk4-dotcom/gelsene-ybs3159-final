import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, Eye, EyeOff, LockKeyhole, Store, UserRound, UsersRound } from 'lucide-react';
import logo from './gelsene-app-icon.png';
import people from './assets/insanlar.png';
import './sign-in.css';
import { termsVersion, noticeVersion } from './registration-documents';

const savedRoleKey = 'gelsene-saved-role';
const choices = [
  { id: 'business', name: 'İşletme', icon: Store, description: 'İşletmeni ve kampanyalarını yönet.' },
  { id: 'community', name: 'Topluluk', icon: UsersRound, description: 'Topluluğunu ve etkinliklerini yönet.' },
  { id: 'personal', name: 'Bireysel kullanıcı', icon: UserRound, description: 'GELSENE pilot ön kayıt bilgilerine ulaş.' },
] as const;
type RegistrationChoice = typeof choices[number]['id'];

function RegistrationPrivacy() {
  return <details className="auth-privacy">
    <summary>KVKK aydınlatma metni · Taslak</summary>
    <dl>
      <dt>Yerel demo · {noticeVersion}</dt>
      <dd>Yalnızca örnek bilgiler gir. Bu form işletme ve topluluk yetkilileri içindir.</dd>
      <dt>Veri sorumlusu ve başvuru kanalı</dt>
      <dd>Yerel demo için hesapla ilgili taleplerini kurulumu yöneten kişiye iletebilirsin. Canlı hizmetin veri sorumlusu ve resmî başvuru adresi henüz belirlenmedi.</dd>
      <dt>Veriler ve işleme amacı</dt>
      <dd>Kuruluş adı ve hesap türü panel erişimini belirler. Yetkili adı ve telefon iletişim kaydını oluşturur. E-posta ve parolanın tek yönlü özeti giriş kontrolünde kullanılır. Sözleşme sürümü, kabul zamanı ve sunulan aydınlatma metninin sürümü kayıt sürecini belgelemek için saklanır.</dd>
      <dt>Toplama yöntemi ve hukuki sebep</dt>
      <dd>Formu gönderdiğinde bilgiler elektronik olarak bu bilgisayardaki veritabanına kaydedilir. Canlı hizmette her amaç için geçerli hukuki sebep henüz kesinleşmedi.</dd>
      <dt>Aktarım</dt>
      <dd>Demo kayıt akışı harici bir servise veri göndermez. CRM yöneticisi kuruluş adını görebilir. Kayıtlar oturumu kapattığında silinmez. Canlı hizmetin saklama süreleri ve aktarım koşulları henüz kesinleşmedi.</dd>
      <dt>Hakların</dt>
      <dd>KVKK’nın 11. maddesi uyarınca verilerinin işlenip işlenmediğini, amacını, amaca uygun kullanılıp kullanılmadığını ve aktarıldığı kişileri öğrenebilirsin. Düzeltme, şartları oluştuğunda silme veya yok etme ve bu işlemlerin alıcılara bildirilmesini isteyebilirsin. Yalnızca otomatik analizle aleyhine çıkan sonuca itiraz edebilir, hukuka aykırı işleme nedeniyle uğradığın zararın giderilmesini talep edebilirsin.</dd>
    </dl>
  </details>;
}

function Registration({back,created}:{back:()=>void;created:(email:string)=>void}) {
  const [selected,setSelected] = useState<RegistrationChoice | null>(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const choice = choices.find(item => item.id === selected);
  useEffect(() => { heading.current?.focus(); }, [selected]);

  return <>
    <button type="button" className="auth-link auth-back" disabled={busy} onClick={() => {
      if (!selected) { back(); return; }
      setSelected(null);
      setError('');
    }}><ArrowLeft size={17} aria-hidden="true"/>{selected ? 'Hesap türlerine dön' : 'Girişe dön'}</button>
    <h1 ref={heading} tabIndex={-1}>{choice ? `${choice.name} kaydı` : 'Kayıt ol'}</h1>
    {!selected && <>
      <p>Hesap türünü seç.</p>
      <div className="auth-choices" role="group" aria-label="Hesap türü">
      {choices.map(({id,icon: Icon,name,description})=>
        <button type="button" key={id} onClick={()=>setSelected(id)}>
          <Icon size={23} aria-hidden="true"/>
          <span>{name}<small>{description}</small></span>
          <ChevronRight size={18} aria-hidden="true"/>
        </button>)}
      </div>
    </>}
    {selected === 'personal' && <>
      <p>Bu panel işletme ve toplulukların yönetim işlemleri içindir. Bireysel katılım için GELSENE pilot ön kayıt sayfasına geçebilirsin.</p>
      <p className="auth-note"><a className="auth-link" href="/on-kayit">Pilot ön kayıt sayfasına git</a></p>
    </>}
    {(selected === 'business' || selected === 'community') && <>
      <p id="registration-demo">Yerel demo hesabı için örnek bilgiler ve farklı bir parola kullan. Bilgiler bu bilgisayarda saklanır.</p>
      <RegistrationPrivacy />
      <form className="auth-form auth-registration" aria-describedby="registration-demo" onSubmit={async event => {
        event.preventDefault();
        if (busy) return;
        const values = new FormData(event.currentTarget);
        if(values.get('password')!==values.get('confirm')) {
          setError('Parolalar eşleşmiyor.');
          return;
        }
        values.delete('confirm');
        setBusy(true);
        setError('');
        try {
          const response = await fetch('/api/register',{
            method:'POST',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({
              acceptedTerms:values.get('terms')==='on', termsVersion, noticeVersion,
              type:selected, organization:values.get('organization'), contact:values.get('contact'),
              email:values.get('email'), phone:values.get('phone'), password:values.get('password')
            })
          });
          const result = await response.json();
          if(!response.ok) { setError(result.error || 'Kayıt tamamlanamadı.'); return; }
          created(result.email);
        } catch {
          setError('Sunucuya ulaşılamadı. Tekrar deneyin.');
        } finally { setBusy(false); }
      }}>
        <label htmlFor="registration-organization">{selected === 'business' ? 'İşletme adı' : 'Topluluk adı'}</label>
        <div className="auth-field"><input id="registration-organization" name="organization" autoComplete="off" maxLength={120} pattern=".*\S.*" required /></div>
        <label htmlFor="registration-name">Yetkili adı ve soyadı</label>
        <div className="auth-field"><input id="registration-name" name="contact" autoComplete="off" maxLength={120} pattern=".*\S.*" required /></div>
        <label htmlFor="registration-email">İletişim e-postası</label>
        <div className="auth-field"><input id="registration-email" name="email" type="email" autoComplete="off" maxLength={254} required /></div>
        <label htmlFor="registration-phone">Telefon</label>
        <div className="auth-field"><input id="registration-phone" name="phone" type="tel" autoComplete="off" maxLength={24} pattern="\+?(?: *[0-9]){10,15} *" title="10–15 rakam gir. Boşluk ve başta artı işareti kullanabilirsin." required /></div>
        <label htmlFor="signup-password">Parola (en az 8 karakter)</label>
        <div className="auth-field"><input id="signup-password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={256} required /></div>
        <label htmlFor="signup-confirm">Parolayı tekrarla</label>
        <div className="auth-field"><input id="signup-confirm" name="confirm" type="password" autoComplete="new-password" minLength={8} maxLength={256} required /></div>
        <details className="auth-privacy">
          <summary>CRM kullanıcı sözleşmesi</summary>
          <dl>
            <dt>Kapsam · {termsVersion}</dt>
            <dd>Bu koşullar, Gelsene CRM’in yerel demosunu işletme veya topluluk adına denemeni kapsar. Hesap ücretsizdir.</dd>
            <dt>Hesabın ve yetkilerin</dt>
            <dd>Yalnızca temsil etmeye yetkili olduğun kuruluş için işlem yap. Parolanı paylaşma. Şüpheli erişimi demo yöneticisine bildir.</dd>
            <dt>Veri kullanımı</dt>
            <dd>Örnek kayıtlar kullan. Gerçek öğrenci belgeleri, kişisel bilgiler veya üçüncü kişilere ait özel içerikler yükleme. Panelde eriştiğin bilgileri kuruluş dışına aktarma.</dd>
            <dt>Deneme işlemleri</dt>
            <dd>Kampanya ve bildirim denemeleri ücret doğurmaz. Mesajlar simülasyon olarak gösterilir. Hesabının kapatılması için demo yöneticisine başvurabilirsin.</dd>
          </dl>
        </details>
        <label className="signup-terms">
          <input type="checkbox" name="terms" required disabled={busy} />
          <span>CRM kullanıcı sözleşmesini okudum ve kabul ediyorum.</span>
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="auth-submit" type="submit" disabled={busy}>{busy?'Hesap oluşturuluyor…':'Hesap oluştur'} <ArrowRight size={19} aria-hidden="true"/></button>
      </form>
    </>}
  </>;
}

export function Login({authenticate}:{authenticate:(role:string,password:string)=>Promise<void>}) {
  const [register,setRegister]=useState(false);
  const [email,setEmail]=useState('');
  const [created,setCreated]=useState(false);
  const [visible,setVisible]=useState(false);
  const [help,setHelp]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [role,setRole]=useState(()=>sessionStorage.getItem('gelsene-demo-role') || localStorage.getItem(savedRoleKey) || 'admin');
  const [remember,setRemember]=useState(()=>Boolean(localStorage.getItem(savedRoleKey)));

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy)return;
    const form=new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try{
      await authenticate(role==='email'?email:role,String(form.get('password')));
      if(remember)localStorage.setItem(savedRoleKey,role);
      else localStorage.removeItem(savedRoleKey);
    }catch(error){setError((error as Error).message);}
    finally{setBusy(false);}
  }

  return <main className="auth-page">
    <aside className="auth-photo">
      <img src={people} alt=""/>
      <div className="auth-caption">
        <strong>Şehirde hayat var.<br/>Gelsene</strong>
        <p>Bandırma’daki etkinlikleri, toplulukları ve işletmeleri tek yerden yönet.</p>
      </div>
    </aside>
    <section className="auth-pane" aria-label="GELSENE CRM">
      <div className="auth-content">
        <div className="auth-brand"><img src={logo} width="40" height="40" alt=""/>gelsene<span>CRM</span></div>
        {register ? <Registration back={()=>setRegister(false)} created={address=>{
          setEmail(address);
          setRole('email');
          setCreated(true);
          setRegister(false);
        }}/> : <>
          <h1>Tekrar hoş geldin</h1>
          {created && <p role="status">Hesabın oluşturuldu. Parolanla giriş yapabilirsin.</p>}
          <form className="auth-form" onSubmit={submit}>
            <label htmlFor="login-role">Giriş yöntemi</label>
            <div className="auth-field">
              <UserRound size={18} aria-hidden="true"/>
              <select id="login-role" name="username" autoComplete="username" value={role} disabled={busy} onChange={e=>{setCreated(false);setRole(e.target.value);setError('');}}>
                <option value="email">E-posta ile giriş</option>
                <option value="admin">Yönetici</option><option value="cafe">Kafe sahibi</option><option value="community">Topluluk sahibi</option>
              </select>
            </div>
            {role==='email' && <>
              <label htmlFor="login-email">E-posta</label>
              <div className="auth-field"><UserRound size={18} aria-hidden="true"/>
                <input id="login-email" type="email" autoComplete="username" required value={email} onChange={event=>setEmail(event.target.value)} />
              </div>
            </>}
            <label htmlFor="login-password">Parola</label>
            <div className="auth-field">
              <LockKeyhole size={18} aria-hidden="true"/>
              <input id="login-password" type={visible?'text':'password'} placeholder="Parolanı gir" name="password" autoComplete="current-password" maxLength={256} required/>
              <button type="button" aria-label={visible?'Parolayı gizle':'Parolayı göster'} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button>
            </div>
            <div className="auth-options">
              <label><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/>Rolümü hatırla</label>
              <button type="button" className="auth-link" aria-expanded={help} onClick={()=>setHelp(!help)}>Parolamı unuttum</button>
            </div>
            {help && <p className="auth-note">Parolanı yenilemek için CRM yöneticinle iletişime geç.</p>}
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button type="submit" className="auth-submit" disabled={busy}>{busy?'Oturum açılıyor…':'Oturum aç'}<ArrowRight size={19}/></button>
          </form>
          <div className="auth-divider">veya</div>
          <p className="auth-signup">Hesabın yok mu? <button className="auth-link" disabled={busy} onClick={()=>{setCreated(false);setRegister(true);setVisible(false);setError('');setHelp(false);}}>Kayıt ol</button></p>
        </>}
        <nav aria-label="Ziyaretçi formları"><a href="/on-kayit">Pilot ön kayıt</a><span aria-hidden="true">·</span><a href="/iletisim">İletişim</a></nav>
      </div>
    </section>
  </main>;
}
