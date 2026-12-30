import { BrandText } from '../brand';
import { useFormScroll } from './useFormScroll';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Linking from 'expo-linking';
import { AuthFrame } from './AuthFrame';
import { LinearGradient } from 'expo-linear-gradient';
import type { User } from '@supabase/supabase-js';
import { authClient } from '../auth';
import { requestId } from '../demoRoom/requestId';
import { Chips, Field, Icon, IconButton, ui } from '../ui';
import { loginTheme } from './theme';
import { localDemo } from './google';
import { rules, type Kind } from './registrationRules';
import { pickDocument, type StudentDoc } from './studentDocument';

const c = loginTheme.colors;
const choices = [
  ['member', 'Üye Olarak Kayıt Ol', 'Kampüsündeki etkinlikleri keşfet, yeni insanlarla tanış.', 'users'],
  ['business', 'İşletme Olarak Kayıt Ol', 'Mekânını tanıt, öğrencilere özel fırsatlar sun.', 'briefcase'],
] as const;
const categories = ['Kafe', 'Restoran', 'Etkinlik mekânı', 'Diğer'];
const bucket = process.env.EXPO_PUBLIC_STUDENT_DOCUMENT_BUCKET;

function emailConfirmRedirect() {
  const appUrl = Linking.createURL('login');
  const webBase = process.env.EXPO_PUBLIC_WEB_URL?.trim().replace(/\/+$/, '');
  if (webBase) return `${webBase}/email-confirmed?app=${encodeURIComponent(appUrl)}`;
  const expHost = appUrl.match(/^exp:\/\/([^/]+)/)?.[1];
  if (expHost) return `http://${expHost}/email-confirmed?app=${encodeURIComponent(appUrl)}`;
  return undefined;
}

export function Registration({ user, onExit, onDone }: { user?: User; onExit: () => void; onDone?: () => void }) {
  const meta = user?.user_metadata;
  const fixed: Kind | undefined = meta?.registration_kind === 'member' || meta?.registration_kind === 'business'
    ? meta.registration_kind : undefined;
  const [kind, setKind] = useState<Kind | undefined>(fixed);
  const [step, setStep] = useState(0);
  const initialName = typeof meta?.full_name === 'string' ? meta.full_name : '';
  const [name, setName] = useState(initialName);
  const [city, setCity] = useState('Bandırma');
  const [school, setSchool] = useState('');
  const [business, setBusiness] = useState('');
  const [category, setCategory] = useState('');
  const [district, setDistrict] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [document, setDocument] = useState<StudentDoc | null>(null);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [preview, setPreview] = useState(false);
  const lock = useRef(false);
  const created = useRef<User | undefined>(user);
  const uploaded = useRef<StudentDoc | null>(null);
  const { scrollProps, reveal } = useFormScroll();
  const member = kind === 'member';
  const steps = [...(user ? [] : ['Hesabın']), member ? 'Profilin' : 'İşletmen', member ? 'Öğrenci belgen' : 'Yetkili ve konum'];
  const last = step === steps.length - 1;
  const credentials = !user && step === 0;
  const title = checkEmail ? 'E-postanı kontrol et' : preview ? 'Kayıt önizlemesi' :
    !kind ? 'Gelsene’ye katıl' : credentials ? (member ? 'Üye hesabı oluştur' : 'İşletme hesabı oluştur') :
    last ? (member ? 'Öğrenci belgeni yükle' : 'Yetkili ve konum') : member ? 'Seni tanıyalım' : 'İşletmeni tanıt';

  function resetView() {
    Keyboard.dismiss();
    scrollProps.ref.current?.scrollTo({ y: 0, animated: false });
    setVisible(false);
    setError('');
  }
  function back() {
    if (lock.current) return;
    resetView();
    if (preview) setPreview(false);
    else if (checkEmail) onExit();
    else if (!user && created.current) { void authClient?.auth.signOut({ scope: 'local' }); onExit(); }
    else if (step > 0) setStep(step - 1);
    else if (kind && !fixed) {
      setKind(undefined);
      setName(initialName);
      setEmail('');
      setSchool('');
      setBusiness('');
      setCategory('');
      setCity('Bandırma');
      setDistrict('');
      setDocument(null);
      setConsent(false);
      setPassword('');
    } else onExit();
  }

  async function chooseDocument() {
    if (lock.current) return;
    setError('');
    try {
      const file = await pickDocument();
      if (file) { setDocument(file); setConsent(false); }
    } catch {
      setError('Dosya okunamadı. En fazla 5 MB boyutunda PDF, JPG veya PNG seç.');
    }
  }

  async function next() {
    if (lock.current || !kind) return;
    const address = email.trim();
    if (credentials) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) return setError('Geçerli bir e-posta adresi yaz.');
      if (!rules.every(rule => rule.check(password))) return setError('Şifre koşullarının tümünü tamamla.');
    } else if (!last) {
      if (member && [name, school, city].some(v => v.trim().length < 2)) return setError('Adını, üniversiteni ve şehrini tamamla.');
      if (!member && (business.trim().length < 2 || !category)) return setError('İşletme adını yaz ve kategorini seç.');
    } else if (member) {
      if (!document || !consent) return setError('Öğrenci belgeni seç ve inceleme için paylaşımı onayla.');
    } else if ([name, city, district].some(v => v.trim().length < 2)) return setError('Yetkili adını, şehri ve ilçeyi tamamla.');
    resetView();
    if (!last) { setStep(step + 1); return; }
    if (localDemo) { setPreview(true); return; }
    if (Platform.OS === 'web') return setError('Yeni hesap kaydı yalnızca mobil uygulamadan yapılabilir.');
    if (!authClient) return setError('Kayıt servisi henüz hazır değil. Bilgilerin gönderilmedi.');
    lock.current = true;
    setPending(true);
    const profileData = {
      registration_kind: kind,
      signup_channel: 'mobile',
      full_name: name.trim(),
      city: city.trim(),
      onboarding_complete: true,
      ...(member
        ? { university: school.trim() }
        : { business_name: business.trim(), category, district: district.trim() }),
    };
    try {
      let account = created.current;
      if (account?.is_anonymous) return setError('Kayıt için önce odadan çık.');
      if (!account) {
        const emailRedirectTo = emailConfirmRedirect();
        const result = await authClient.auth.signUp({
          email: address, password,
          options: { data: profileData, ...(emailRedirectTo ? { emailRedirectTo } : {}) },
        });
        if (result.error) {
          const msg = result.error.message ?? '';
          setError(
            msg.includes('DEMO_MEMBER_SIGNUP_LIMIT') ? 'Demo için en fazla 4 kişisel hesap oluşturulabilir.' :
            msg.includes('DEMO_BUSINESS_SIGNUP_LIMIT') ? 'Demo için en fazla 4 yeni işletme hesabı oluşturulabilir.' :
            msg.includes('DEMO_SIGNUP_DISABLED') ? 'Yeni hesap kaydı şu anda yalnızca mobil uygulamada açık.' :
            result.error.status === 429 ? 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.' :
            'Kayıt başlatılamadı. Bilgilerini kontrol et veya mevcut hesabınla giriş yap.'
          );
          return;
        }
        setPassword('');
        if (!result.data.session) {
          setDocument(null);
          setCheckEmail(true);
          return;
        }
        account = result.data.session.user;
        created.current = account;
      }
      if (member && document && bucket && uploaded.current !== document) {
        const key = account.id + '/' + requestId() + '.' + document.ext;
        const upload = await authClient.storage.from(bucket).upload(key, document.buffer, {
          contentType: document.mime, upsert: false, cacheControl: '0',
        });
        if (upload.error) {
          setError('Belge yüklenemedi. Bağlantını kontrol edip tekrar dene.');
          return;
        }
        uploaded.current = document;
      }
      const { error: failure } = await authClient.auth.updateUser({ data: profileData });
      if (failure) { setError('Profil kaydedilemedi. Tekrar giriş yaparak devam et.'); return; }
      setDocument(null);
      onDone?.();
    } catch {
      setError('Bağlantı kurulamadı. Tekrar dene.');
    } finally {
      setPending(false);
      lock.current = false;
    }
  }

  const backRef = useRef(back);
  useEffect(() => { backRef.current = back; });
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => { backRef.current(); return true; });
    return () => listener.remove();
  }, []);

  const inStep = kind && !preview && !checkEmail;
  const content = (
      <ScrollView {...scrollProps} keyboardShouldPersistTaps="handled" contentContainerStyle={s.layout}
        showsVerticalScrollIndicator={false} onTouchStart={() => { if (error) setError(''); }}>
        <View style={ui.row}>
          <IconButton label="Geri dön" icon="chevron-left" onPress={back} />
          <Text accessibilityRole="header" style={s.title}><BrandText>{title}</BrandText></Text>
          {inStep && <Text style={ui.meta}>{step + 1} / {steps.length}</Text>}
        </View>
        {inStep && <View style={s.progress} accessible accessibilityRole="progressbar"
          accessibilityValue={{ min: 1, max: steps.length, now: step + 1 }} accessibilityLabel={steps[step]}>
          {steps.map((label, i) => <View key={label} style={[s.bar, i <= step && s.current]} />)}
        </View>}
        {checkEmail ? <View style={ui.card}>
          <Text style={ui.body}>{email.trim()} adresine gelen onay bağlantısını aç. Ardından hesabınla giriş yapabilirsin.</Text>
          {member && !!bucket && <Text style={ui.meta}>Belgen henüz gönderilmedi. Giriş yaptıktan sonra yeniden seçmen gerekecek.</Text>}
          <Action text="Girişe dön" onPress={onExit} />
        </View> : preview ? <View style={ui.card}>
          <Text style={ui.section}>{member ? name.trim() : business.trim()}</Text>
          <Text style={ui.body}>{member ? school.trim() : category + ' · ' + district.trim()} · {city.trim()}</Text>
          {member && <Text style={ui.accent}>Belge seçildi · {document?.ext.toUpperCase()}</Text>}
          <Text style={ui.meta}>Yerel demo tamamlandı. Hesap oluşturulmadı, hiçbir bilgi veya belge gönderilmedi.</Text>
          <Action text="Girişe dön" onPress={onExit} />
        </View> : !kind ? <>
          <Text style={s.lead}>{user ? 'Hesabını nasıl kullanmak istiyorsun?' : 'Nasıl katılmak istersin?'}</Text>
          {choices.map(([value, label, description, icon]) => <Pressable accessibilityRole="button" accessibilityLabel={label} key={value}
            onPress={() => { resetView(); setKind(value); }} style={({ pressed }) => [ui.card, s.choice, pressed && ui.pressed]}>
            <LinearGradient colors={['#FFDEC5', '#FFF0E0']} style={s.tile}>
              <Icon name={icon} color={c.deep} size={25} />
            </LinearGradient>
            <View style={ui.flex}>
              <Text style={s.choiceTitle}>{label}</Text>
              <Text style={s.lead}>{description}</Text>
            </View>
            <Icon name="chevron-right" color={c.deep} size={18} />
          </Pressable>)}
          <Pressable onPress={onExit} style={s.link} accessibilityRole="button"><Text style={ui.accent}>{user ? 'Oturumu kapat' : 'Hesabın var mı? Giriş yap'}</Text></Pressable>
        </> : <>
          <View style={s.form} pointerEvents={pending ? 'none' : 'auto'}>
            {credentials ? <>
              <Text style={ui.meta}>{member ? 'Giriş için istediğin e-postayı kullan. Öğrenciliğini son adımda belgenle doğrula.' : 'İşletmeni yöneteceğin hesapla başla.'}</Text>
              <Field onFocus={reveal} label="E-posta" autoComplete="email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                value={email} onChangeText={setEmail} placeholder="E-posta adresin" maxLength={254} />
              <View>
                <Field onFocus={reveal} label="Şifre" value={password} onChangeText={setPassword} autoComplete="new-password" autoCorrect={false}
                  autoCapitalize="none" secureTextEntry={!visible} style={s.password} placeholder="Şifre oluştur" />
                <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  style={s.eye} onPress={() => setVisible(!visible)}><Icon name={visible ? 'eye-off' : 'eye'} color={c.secondary} /></Pressable>
              </View>
              <View style={ui.field}>{rules.map(rule => {
                const ok = rule.check(password);
                return <View key={rule.label} style={ui.row} accessible accessibilityLabel={rule.label + (ok ? ', tamamlandı' : ', eksik')}>
                  <Icon name={ok ? 'check-circle' : 'circle'} size={16} color={ok ? '#21734B' : c.secondary} />
                  <Text style={[ui.meta, ok && s.ok]}>{rule.label}</Text>
                </View>;
              })}</View>
            </> : !member && !last ? <>
              <Field onFocus={reveal} label="İşletme adı" value={business} onChangeText={setBusiness} maxLength={80} placeholder="Mekânın adı" />
              <Text style={ui.name}>İşletme türü</Text>
              <Chips wrap options={categories} selected={category} onSelect={setCategory} />
            </> : member && last ? <>
              <Text style={ui.body}>Güncel e-Devlet veya üniversite belgeni seç. Adın, okulun ve aktif öğrencilik durumun okunmalı.</Text>
              <Pressable accessibilityRole="button" onPress={chooseDocument} style={s.upload}>
                <View style={s.fileIcon}><Icon name={document ? 'file-text' : 'upload-cloud'} size={27} color={c.deep} /></View>
                <Text style={[ui.name, s.center]} numberOfLines={2}>{document?.name ?? 'Belge seç'}</Text>
                <Text style={ui.meta}>{document ? 'Değiştir · ' + Math.ceil(document.buffer.byteLength / 1024) + ' KB' : 'PDF, JPG veya PNG · En fazla 5 MB'}</Text>
              </Pressable>
              {document && <Pressable accessibilityRole="button" style={s.link} onPress={() => { setDocument(null); setConsent(false); }}>
                <Text style={ui.accent}>Belgeyi kaldır</Text>
              </Pressable>}
              <Text style={ui.meta}>Gereksiz kişisel bilgileri ve kimlik numaranı kapat. Belge profilinde görünmez. Öğrencilik onayı inceleme sonrası verilir.</Text>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consent }} style={s.check} onPress={() => setConsent(!consent)}>
                <Icon name={consent ? 'check-square' : 'square'} color={c.deep} />
                <Text style={[ui.flex, s.lead]}>Belgemin öğrenci doğrulaması için incelenmesini kabul ediyorum.</Text>
              </Pressable>
            </> : <>
              <Field onFocus={reveal} label={member ? 'Ad soyad' : 'Yetkili adı ve soyadı'} value={name} onChangeText={setName} maxLength={60} autoComplete="name" placeholder="Adın ve soyadın" />
              {member && <Field onFocus={reveal} label="Üniversite" value={school} onChangeText={setSchool} maxLength={85} placeholder="Üniversitenin adı" />}
              <Field onFocus={reveal} label="Şehir" value={city} onChangeText={setCity} maxLength={50} />
              {!member && <Field onFocus={reveal} label="İlçe" value={district} onChangeText={setDistrict} maxLength={50} placeholder="İşletmenin bulunduğu ilçe" />}
              {!member && <Text style={ui.meta}>Başvurun incelendikten sonra işletme yetkilerin açılır.</Text>}
            </>}
          </View>
          {localDemo && <Text style={ui.meta}>Demo · Yalnızca örnek bilgi ve dosya kullan.</Text>}
          {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
          <Action text={!last ? 'Devam et' : localDemo ? 'Kaydı önizle' : member ? 'Belgeyi gönder ve tamamla' : 'Başvuruyu tamamla'}
            onPress={next} pending={pending} />
        </>}
      </ScrollView>
  );
  return user ? <AuthFrame registration>{content}</AuthFrame> : content;
}

function Action({ text, pending, onPress }: { text: string; pending?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" disabled={pending} accessibilityState={{ busy: !!pending }}
    style={({ pressed }) => [s.action, pressed && ui.pressed]} onPress={onPress}>
    {pending ? <ActivityIndicator color={c.deep} /> : <><Text style={[ui.name, ui.actionText, s.center]}>{text}</Text><Icon name="arrow-right" color={c.deep} size={19} /></>}
  </Pressable>;
}

const s = StyleSheet.create({
  layout: { padding: 20, gap: 12, flexGrow: 1 },
  lead: { color: c.secondary, fontFamily: 'Inter', fontSize: 14, lineHeight: 21 },
  title: { fontFamily: 'InterBold', fontSize: 21, flex: 1, color: c.ink, letterSpacing: -0.9 },
  choiceTitle: { fontFamily: 'InterBold', fontSize: 16, marginBottom: 4, letterSpacing: -0.6, color: c.ink },
  choice: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10, flexGrow: 1, borderWidth: 1, borderColor: c.edge },
  tile: { height: 44, width: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  form: { gap: 10 },
  progress: { flexDirection: 'row', gap: 6 },
  bar: { backgroundColor: c.edge, flex: 1, height: 5, borderRadius: 4 },
  current: { backgroundColor: c.orange },
  password: { paddingRight: 50 },
  eye: { position: 'absolute', right: 0, bottom: 0, width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  ok: { color: '#21734B' },
  action: { minHeight: 54, borderRadius: 28, padding: 12, gap: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', ...ui.actionSurface },
  upload: { alignItems: 'center', backgroundColor: c.white, borderColor: c.orange, borderWidth: 1.5, borderRadius: 22, gap: 9, padding: 18 },
  fileIcon: { width: 54, height: 54, borderRadius: 18, backgroundColor: c.peach, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center', flexShrink: 1 },
  check: { flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 10 },
});
