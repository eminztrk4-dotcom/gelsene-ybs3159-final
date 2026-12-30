import { BrandText } from './brand';
import Constants from 'expo-constants';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authClient } from './auth';
import { pickProfilePhoto, ProfileAvatar, uploadProfilePhoto, useProfilePhoto, showProfilePhoto } from './profilePhoto';
import { Button, Field, Heading, Icon, colors, shadows, ui, type IconName } from './ui';
import Ionicons from '@expo/vector-icons/Ionicons';
import { accents, CategoryIcon } from './CategoryIcon';
import { PeachBackdrop } from './PeachBackdrop';
import { PressableScale } from './PressableScale';
import { motion } from './motion';
import { hapticLight, hapticSelection, isHapticsEnabled, setHapticsEnabled } from './haptics';
import { useReducedMotionLive } from './useReducedMotionLive';

const settings = [
  ['Hesap bilgileri', 'user'], ['Profil düzenle', 'edit-2'], ['İlgi alanları', 'compass'],
  ['Konum tercihleri', 'map-pin'], ['Bildirimler', 'bell'], ['Gizlilik ve güvenlik', 'lock'],
  ['Dil', 'globe'], ['Yardım ve destek', 'help-circle'], ['Hakkında', 'info'],
] as const satisfies ReadonlyArray<readonly [string, IconName]>;
export type Setting = typeof settings[number][0];
export const initialProfile = {
  name: 'Zeynep Demir', username: 'zeynepdemir', bio: '', email: 'zeynep@example.com', phone: '',
  university: '', city: 'Bandırma', distance: '10 km', language: 'Türkçe', interests: [] as string[], previews: true,
  eventAlerts: true, messageAlerts: true, offerAlerts: false, discoverable: true, online: true, messageRequests: false,
  communityAlerts: true, eventReminderAlerts: true, socialPlanAlerts: true,
  allNotifications: true,
  quietHours: true, quietStart: '23:00', quietEnd: '08:00',
};
export type ProfileData = typeof initialProfile;


export const eventLabels = { joined: 'Etkinliklerim', favorites: 'Favorilerim', hosted: 'Düzenlediğim Etkinlikler' };

function Identity({ name, subtitle, bio, university, photoUri, busy, edit }: {
  name: string; subtitle: string; bio?: string; university: string; photoUri?: string; busy: boolean; edit: () => void;
}) {
  return <View style={[ui.card, styles.center]}>
    <LinearGradient colors={['#FFD7BD', colors.peach, '#FFF4EB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cover}>
      <View style={styles.orbit} /><View style={[styles.orbit, styles.rightOrbit]} />
    </LinearGradient>
    <PressableScale accessibilityRole="button" accessibilityLabel={photoUri ? 'Profil fotoğrafını değiştir' : 'Profil fotoğrafı ekle'}
      accessibilityHint={photoUri ? 'Fotoğrafı büyütmek için basılı tut.' : undefined}
      disabled={busy} accessibilityState={{ busy }} onPress={edit}
      onLongPress={photoUri ? () => showProfilePhoto(photoUri, name) : undefined} delayLongPress={450}
      scrollSafe instantFeedback haptic="light" scaleTo={motion.card} style={styles.avatar}>
      <ProfileAvatar uri={photoUri} name={name} size={78} fallbackStyle={styles.initials} />
      <View style={styles.pencil}><Icon name={busy ? 'clock' : 'edit-2'} size={15} color={colors.deep} /></View>
    </PressableScale>
    <Text style={[ui.section, styles.name]}><BrandText>{name}</BrandText></Text>
    <Text style={ui.meta}>{subtitle}</Text>
    {!!university && <Text style={[ui.accent, styles.name]}>{university}</Text>}
    {!!bio?.trim() && <Text style={[ui.body, styles.name]}>{bio}</Text>}
  </View>;
}

function ProfileMenuIcon({ name }: { name: IconName }) {
  return <LinearGradient colors={['#FFD7BD', colors.peach, '#FFF4EB']}
    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.icon}>
    <View style={styles.iconRing} />
    <Icon name={name} size={19} color={colors.deep} />
  </LinearGradient>;
}

function SettingRow({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  return <PressableScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    scrollSafe instantFeedback haptic="selection" scaleTo={motion.card} style={styles.setting}>
    <ProfileMenuIcon name={icon} />
    <View style={[styles.settingCopy, ui.flex]}><Text style={[ui.flex, styles.rowLabel]}>{label}</Text><Icon name="chevron-right" size={16} color={colors.muted} /></View>
  </PressableScale>;
}

const notes: Record<Setting, string> = {
  'Hesap bilgileri': 'Oturumunu ve iletişim bilgilerini kontrol et.',
  'Profil düzenle': 'Kendini tanıt ve kampüs bilgilerini ekle.',
  'İlgi alanları': 'Seçtiklerin Keşfet’te hızlı arama olarak görünür.',
  'Konum tercihleri': 'Yakınındaki mekânlar için arama mesafesini belirle.',
  'Bildirimler': 'Bildirim tercihlerini düzenle.',
  'Gizlilik ve güvenlik': 'Mesaj gizliliğini ve hesap güvenliğini yönet.',
  'Dil': 'Dil tercihini ve mesajların tarih biçimini seç.',
  'Yardım ve destek': 'Sık sorulanlara göz at veya bir destek taslağı hazırla.',
  'Hakkında': 'Bandırma’daki üniversite öğrencileri için sosyal keşif uygulaması.',
};

const topics = ['Konser', 'Kahve', 'Fotoğraf', 'Spor', 'Gezi', 'Atölye', 'Söyleşi', 'Tiyatro', 'Oyun', 'Dans', 'Sinema', 'Kitap'];
const topicIcons: Record<string, IconName> = {
  Konser: 'music', Kahve: 'coffee', Fotoğraf: 'camera', Spor: 'globe', Gezi: 'map', Atölye: 'edit-3',
  Söyleşi: 'message-circle', Tiyatro: 'film', Oyun: 'play', Dans: 'activity', Sinema: 'video', Kitap: 'book-open',
};
const questions = [
  { title: 'Bir etkinliğe nasıl kaydolurum?', answer: 'Etkinlik kartını açıp katılım seçeneğine dokun. Katıldığın etkinlikleri Profil bölümünden görebilirsin.', group: 'Etkinlik Kaydı' },
  { title: 'Kampanyaları nerede bulabilirim?', answer: 'Keşfet ekranındaki kampanyalar bölümünden yakındaki fırsatları inceleyebilirsin. Koşullar mekâna göre değişebilir.', group: 'Kampanyalar' },
  { title: 'Topluluk etkinliklerini nasıl görürüm?', answer: 'Keşfet’te toplulukların paylaştığı etkinlikleri inceleyebilir, ilgilendiğin etkinlikleri açarak ayrıntılarına bakabilirsin.', group: 'Topluluklar' },
  { title: 'Profil bilgilerimi nasıl güncellerim?', answer: 'Profil → Hesap bilgileri → Kişisel Bilgiler bölümünden düzenlemek istediğin alanı değiştirip kaydedebilirsin.', group: 'Hesap ve Profil' },
  { title: 'Bir etkinliği nasıl favorilerime eklerim?', answer: 'Etkinlik ayrıntılarındaki kalp simgesine dokun. Tekrar dokunarak favorilerinden çıkarabilirsin. Kaydettiklerini Profil → Favorilerim bölümünde bulabilirsin. Misafir olarak yeni bir oturum açarsan önceki favorilerin görünmeyebilir.', group: 'Etkinlik Kaydı' },
  { title: 'Topluluk odasına nasıl katılırım?', answer: 'Oda koduyla katıl seçeneğini açıp topluluk yöneticisinin paylaştığı kodu ve bir takma adı gir. Kod çalışmıyorsa yöneticiden yenisini iste.', group: 'Topluluklar' },
  { title: 'Hesabıma erişemiyorsam ne yapmalıyım?', answer: 'Giriş ekranındaki Google veya e-posta bilgilerini kontrol et. Sorun sürerse destek talebi taslağına kullandığın e-posta adresini ekle; şifreni paylaşma.', group: 'Hesap ve Profil' },
  { title: 'Kampanya koşulları hakkında nasıl bilgi alırım?', answer: 'Kampanya kartındaki açıklama ve koşulları kontrol et. Kullanım koşullarını kampanyayı sunan mekân doğrular.', group: 'Kampanyalar' },
];

const helpCategories = [
  { title: 'Etkinlik Kaydı', icon: 'Etkinlik' }, { title: 'Kampanyalar', icon: 'Kampanya' },
  { title: 'Topluluklar', icon: 'Topluluk' }, { title: 'Hesap ve Profil', icon: 'Profil' },
] as const;

function Help({ notify }: { notify: (message: string) => void }) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const [topic, setTopic] = useState('Teknik Destek');
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [prepared, setPrepared] = useState(false);
  const filteredQuestions = questions.filter((item) => {
    const matchesQuery = `${item.title} ${item.answer} ${item.group}`.toLocaleLowerCase('tr').includes(query.trim().toLocaleLowerCase('tr'));
    return matchesQuery && (!category || item.group === category);
  });
  const visibleQuestions = showAll || query || category ? filteredQuestions : filteredQuestions.slice(0, 4);
  return <>
    <View style={styles.helpHero}>
      <PeachBackdrop />
      <View style={ui.row}>
        <View style={ui.flex}><Text style={styles.helpHeroTitle}>Soruların mı var?</Text><Text style={styles.helpHeroText}>Sık sorulan sorulara göz at veya bizimle iletişime geç.</Text></View>
        <View style={styles.helpHeroIcon}><Icon name="headphones" size={27} color={colors.deep} /></View>
      </View>
      <View style={styles.helpSearch}>
        <Icon name="search" size={19} color={colors.muted} />
        <TextInput accessibilityLabel="Yardım konularında ara" placeholder="Yardım konularında ara" placeholderTextColor={colors.muted}
          value={query} onChangeText={value => { setQuery(value); setExpanded(null); }} returnKeyType="search" style={styles.helpSearchInput} />
        {!!query && <PressableScale accessibilityRole="button" accessibilityLabel="Aramayı temizle" onPress={() => setQuery('')} scrollSafe instantFeedback haptic="selection" style={styles.clearQuery}>
          <Icon name="x" size={18} color={colors.muted} />
        </PressableScale>}
      </View>
    </View>
    <View style={styles.helpSection}>
      <Text style={styles.helpSectionTitle}>Hızlı Destek</Text>
      <View style={styles.helpCategoryGrid}>{helpCategories.map((item) => <PressableScale key={item.title} accessibilityRole="button" accessibilityLabel={item.title} accessibilityState={{ selected: category === item.title }} onPress={() => { hapticSelection(); setCategory(category === item.title ? '' : item.title); setShowAll(true); setExpanded(null); }} scrollSafe instantFeedback scaleTo={motion.tile} style={[styles.helpCategory, category === item.title && styles.helpCategorySelected]}>
        <CategoryIcon category={item.icon} />
        <Text style={[styles.helpCategoryText, category === item.title && ui.accent]}>{item.title}</Text>
      </PressableScale>)}</View>
    </View>
    <View style={styles.helpSection}>
      <View style={ui.between}><Text style={styles.helpSectionTitle}>Sık Sorulan Sorular</Text><PressableScale accessibilityRole="button" onPress={() => { hapticSelection(); setShowAll((value) => !value); setCategory(''); }} scrollSafe instantFeedback style={styles.helpAllButton}><Text style={styles.helpAllText}>{showAll ? 'Daha az göster' : 'Tümünü gör'}</Text><Icon name={showAll ? 'chevron-up' : 'chevron-right'} size={15} color={colors.deep} /></PressableScale></View>
      <View style={styles.helpFaqList}>{visibleQuestions.map((item) => {
        const index = questions.indexOf(item);
        return <View key={item.title} style={styles.helpFaqItem}>
          <PressableScale accessibilityRole="button" accessibilityLabel={item.title} accessibilityState={{ expanded: expanded === index }} onPress={() => { hapticSelection(); setExpanded(expanded === index ? null : index); }} scrollSafe instantFeedback scaleTo={motion.card} style={styles.helpFaqButton}>
            <Text style={[ui.flex, styles.helpFaqQuestion, expanded === index && { color: colors.deep }]}>{item.title}</Text>
            <Icon name={expanded === index ? 'minus' : 'plus'} size={19} color={expanded === index ? colors.deep : colors.muted} />
          </PressableScale>
          {expanded === index && <Text style={styles.helpFaqAnswer}>{item.answer}</Text>}
        </View>;
      })}
      {visibleQuestions.length === 0 && <Text style={styles.helpEmpty}>Bu aramayla eşleşen bir soru bulamadık. Destek talebi oluşturabilirsin.</Text>}</View>
    </View>
    <View style={styles.helpForm}>
      <Text style={styles.helpSectionTitle}>Destek Talebi Oluştur</Text>
      <View style={styles.helpTopicRow}>{['Teknik Destek', 'Geri Bildirim', 'Öneri'].map((value) => <PressableScale key={value} accessibilityRole="radio" accessibilityState={{ checked: topic === value }} onPress={() => { hapticSelection(); setTopic(value); setPrepared(false); }} scrollSafe instantFeedback scaleTo={motion.chip} style={[styles.helpTopic, topic === value && styles.helpTopicSelected]}>
        <Text style={[styles.helpTopicText, topic === value && styles.helpTopicSelectedText]}>{value}</Text>
      </PressableScale>)}</View>
      <View style={styles.helpMessageField}><Text style={styles.helpMessageLabel}>Mesajın</Text><TextInput accessibilityLabel="Destek mesajın" multiline maxLength={500} placeholder="Yaşadığın sorunu veya talebini detaylıca yaz…" placeholderTextColor={colors.muted} value={message} onChangeText={(value) => { setMessage(value); setPrepared(false); }} textAlignVertical="top" style={styles.helpMessageInput} /><Text style={styles.helpCounter}>{message.length}/500</Text></View>
      <PressableScale accessibilityRole="button" onPress={() => { hapticLight(); if (!message.trim()) { setPrepared(true); return; } setPrepared(true); notify('Destek talebin bu oturum için taslak olarak hazırlandı.'); }} scrollSafe instantFeedback style={styles.helpSubmit}><Icon name="send" size={16} color={colors.deep} /><Text style={styles.helpSubmitText}>Destek Talebi Taslağı Oluştur</Text></PressableScale>
    </View>
    {prepared && (message.trim() ? <View style={styles.note}>
      <Text style={ui.name}>{topic}</Text><Text selectable style={ui.body}>{message.trim()}</Text>
      <Text style={ui.meta}>Bu taslak gönderilmedi; metni kopyalayıp destek ekibine iletebilirsin. Ekrandan çıkınca silinir.</Text>
    </View> : <Text accessibilityRole="alert" style={ui.error}>Önce mesajını yaz.</Text>)}
  </>;
}

export function Profile({ profile, openSetting, onSignOut, guest, peopleLabel, onPeople, photoKey, onEvents }: {
  onEvents: (kind: keyof typeof eventLabels) => void;
  profile: ProfileData; openSetting: (setting: Setting) => void; onSignOut: () => void;
  guest: boolean; peopleLabel: string; onPeople: () => void; photoKey: string;
}) {
  const storedPhoto = useProfilePhoto(photoKey);
  const [preview, setPreview] = useState<string>();
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const photoUri = preview ?? storedPhoto;
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);

  async function changePhoto() {
    if (photoBusy) return;
    setPhotoBusy(true);
    setPhotoError('');
    try {
      const photo = await pickProfilePhoto();
      if (photo) {
        await uploadProfilePhoto(photoKey, photo);
        if (mounted.current) setPreview(photo.uri);
      }
    } catch (issue) {
      if (mounted.current) setPhotoError(issue instanceof Error ? issue.message : 'Profil fotoğrafı kaydedilemedi.');
    } finally {
      if (mounted.current) setPhotoBusy(false);
    }
  }

  return <View style={ui.stack}>
    <Heading title="Profil" />
    <Identity name={profile.name} subtitle={guest ? 'Misafir · Demo odası' : profile.username ? '@' + profile.username : profile.city} bio={profile.bio}
      university={profile.university} photoUri={photoUri} busy={photoBusy} edit={changePhoto} />
    {photoBusy && <Text accessibilityLiveRegion="polite" style={ui.meta}>Fotoğraf hazırlanıyor…</Text>}
    {!!photoError && <Text accessibilityRole="alert" style={ui.error}>{photoError}</Text>}
    <View style={styles.settings}>
      <SettingRow icon="heart" label={eventLabels.favorites} onPress={() => onEvents('favorites')} />
      <SettingRow icon="check-circle" label={eventLabels.joined} onPress={() => onEvents('joined')} />
      <SettingRow icon="calendar" label={eventLabels.hosted} onPress={() => onEvents('hosted')} />
    </View>
    {[0, 3, 6].map((start) => <View key={start} style={styles.settings}>
      {settings.slice(start, start + 3).filter(([name]) => name !== 'Profil düzenle').map(([name, icon]) =>
        <SettingRow key={name} label={name} icon={icon} onPress={() => openSetting(name)} />)}
    </View>)}
    {guest && <View style={styles.settings}><SettingRow icon="users" label={peopleLabel} onPress={onPeople} /></View>}
    <Button label={guest ? 'Odadan çık' : 'Çıkış yap'} secondary onPress={onSignOut} />
  </View>;
}

// Cover crops the sides of the 2:1 maps, preserving their full height.
const mapAspectRatio = 1.6;
const maps: Record<string, { image: number; heightKm: number }> = {
  '2 km': { image: require('../assets/images/bandirma.png'), heightKm: 6.4 },
  '5 km': { image: require('../assets/images/bandirma5.png'), heightKm: 14.5 },
  '10 km': { image: require('../assets/images/bandirma10.png'), heightKm: 27 },
  '25 km': { image: require('../assets/images/bandirma25.png'), heightKm: 63 },
  '50 km': { image: require('../assets/images/bandirma50.png'), heightKm: 120 },
};

function AccountPhoto({ photoKey, name }: { photoKey: string; name: string }) {
  const uri = useProfilePhoto(photoKey);
  return <View style={styles.identityPhoto}>
    <ProfileAvatar uri={uri} name={name} size={60} fallbackStyle={styles.identityLetters} />
  </View>;
}

export function SettingScreen({ photoKey, setting, profile, onBack, onSave, notify, room, sound, onOpenSetting, onSignOut }: {
  photoKey: string;
  setting: Setting; profile: ProfileData; onBack: () => void; onSave: (profile: ProfileData) => void;
  notify: (message: string) => void;
  onOpenSetting: (setting: Setting) => void;
  onSignOut: () => void;
  room?: { editAbout: () => void };
  sound?: { enabled: boolean; toggle: () => void };
}) {
  const [draft, setDraft] = useState(profile);
  const map = maps[draft.distance] ?? maps['10 km'];
  const radiusKm = parseInt(draft.distance, 10) || 10;
  const [issue, setIssue] = useState('');
  const reducedMotion = useReducedMotionLive();
  const [soundOn, setSoundOn] = useState(sound?.enabled ?? false);
  const [hapticsOn, setHapticsOn] = useState(() => isHapticsEnabled());
  const [quietTimeTarget, setQuietTimeTarget] = useState<'quietStart' | 'quietEnd' | null>(null);
  const [securityDialog, setSecurityDialog] = useState<'password' | 'mfa' | 'sessions' | null>(null);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  useEffect(() => {
    if (setting !== 'Gizlilik ve güvenlik' || !authClient) return;
    let active = true;
    void authClient.auth.mfa.listFactors().then(({ data, error }) => {
      if (active && !error) setMfaEnabled(data.totp.some((item) => item.status === 'verified'));
    }).catch(() => {});
    return () => { active = false; };
  }, [setting]);
  const update = <K extends keyof ProfileData>(key: K, value: ProfileData[K]) => {
    setIssue('');
    setDraft((current) => ({ ...current, [key]: value }));
  };
  const index = settings.findIndex(([name]) => name === setting);
  let content;
  switch (setting) {
    case 'Hesap bilgileri':
      content = <>
        <View style={styles.identityHeader}>
          <PeachBackdrop />
          <AccountPhoto photoKey={photoKey} name={draft.name} />
          <View style={ui.flex}>
            <Text style={styles.accountName}><BrandText>{draft.name}</BrandText></Text>
            <View style={styles.accountLocation}>
              <Ionicons name="location" size={15} color={colors.deep} />
              <Text style={[styles.helpHeroText, ui.flex]}>{draft.city || 'Bandırma'}</Text>
            </View>
          </View>
        </View>
        <AccountSection title="Kişisel Bilgiler" description="Ad, kullanıcı adı, e-posta ve iletişim bilgilerin.">
          {room ? <>
            <AccountLink icon="user" label="Görünen ad" value={profile.name} onPress={room.editAbout} />
            <AccountLink icon="file-text" label="Hakkımda" onPress={room.editAbout} />
            <View style={styles.guestNote}>
            <Ionicons name="information-circle" size={22} color={colors.deep} />
            <Text style={[styles.guestText, ui.flex]}>Adın ve biyografin odadaki diğer kişilere görünür.</Text>
          </View></> : <>
            <AccountFieldRow icon="user" label="Ad Soyad" value={draft.name} onChangeText={(value) => update('name', value)} />
            <AccountFieldRow icon="at-sign" label="Kullanıcı adı" value={draft.username} onChangeText={(value) => update('username', value)} autoCapitalize="none" maxLength={25} />
            <AccountFieldRow icon="mail" label="E-posta" value={draft.email} onChangeText={(value) => update('email', value)} keyboardType="email-address" autoCapitalize="none" />
            <AccountFieldRow icon="phone" label="Telefon" value={draft.phone} onChangeText={(value) => update('phone', value)} keyboardType="phone-pad" placeholder="Telefon ekle" />
            <AccountFieldRow icon="book-open" label="Üniversite" value={draft.university} onChangeText={(value) => update('university', value)} maxLength={85} placeholder="Örn. Bandırma Onyedi Eylül" />
            <AccountFieldRow icon="file-text" label="Hakkımda" value={draft.bio} onChangeText={(value) => update('bio', value)} maxLength={180} multiline placeholder="Kendinden kısaca bahset" />
          </>}
        </AccountSection>
      </>;
      break;
    case 'Profil düzenle':
      content = <>
        <View style={styles.detailCard}>
          {room ? <>
            <View style={ui.row}><AccountPhoto photoKey={photoKey} name={profile.name} /><Text style={[ui.name, ui.flex]}><BrandText>{profile.name}</BrandText></Text></View>
            <Text style={ui.meta}>Görünen adın ve biyografin odadaki diğer kişilere görünür.</Text>
            {!!profile.bio && <Text style={ui.body}>{profile.bio}</Text>}
            <Button label="Oda profilini düzenle" onPress={room.editAbout} />
          </> : <>
            <Field label="Ad soyad" value={draft.name} maxLength={60} onChangeText={(value) => update('name', value)} />
            <Field label="Kullanıcı adı" autoCapitalize="none" value={draft.username} maxLength={25} onChangeText={(value) => update('username', value)} />
            <Field label="Hakkımda" multiline maxLength={180} value={draft.bio} onChangeText={(value) => update('bio', value)} />
          </>}
          <Field label="Üniversite (isteğe bağlı)" placeholder="Örn. Bandırma Onyedi Eylül" maxLength={85} value={draft.university} onChangeText={(value) => update('university', value)} />
        </View>
      </>;
      break;
    case 'İlgi alanları':
      content = <>
        <View style={styles.interestIntro}>
          <View style={styles.interestIntroIcon}><Icon name="compass" size={20} color={colors.deep} /></View>
          <Text style={[ui.meta, ui.flex]}>İlgi alanlarını seçerek sana daha uygun etkinlik, kampanya ve öneriler sunmamıza yardımcı ol.</Text>
        </View>
        <View style={ui.between}>
          <View style={ui.flex}><Text style={ui.name}>İlgilendiğin Alanları Seç</Text><Text style={ui.meta}>En az 1, en fazla 5 alan seçebilirsin.</Text></View>
          <View style={styles.interestCount}><Text style={styles.interestCountText}>{draft.interests.length} / 5 Seçildi</Text></View>
        </View>
        <View style={styles.interestGrid}>
          {Array.from({ length: Math.ceil(topics.length / 2) }, (_, i) => i * 2).map((start) => <View key={start} style={styles.interestRow}>
            {topics.slice(start, start + 2).map((topic) => {
              const selected = draft.interests.includes(topic);
              return <PressableScale key={topic} accessibilityRole="checkbox" accessibilityLabel={topic}
                accessibilityState={{ checked: selected }} onPress={() => {
                  hapticSelection();
                  if (selected && draft.interests.length === 1) { setIssue('En az bir ilgi alanı seçili kalmalı.'); return; }
                  if (!selected && draft.interests.length === 5) { setIssue('En fazla 5 ilgi alanı seçebilirsin.'); return; }
                  update('interests', selected ? draft.interests.filter((interest) => interest !== topic) : [...draft.interests, topic]);
                }} scrollSafe instantFeedback scaleTo={motion.tile} style={[styles.interestTile, selected && styles.interestTileSelected]}>
                <View style={styles.interestIconArea}>
                  <Icon name={topicIcons[topic]} size={22} color={selected ? colors.deep : colors.ink} />
                  <View style={[styles.interestCheck, selected && styles.interestCheckSelected]}>
                    {selected && <Icon name="check" size={11} color={colors.white} />}
                  </View>
                </View>
                <Text style={styles.interestLabel}>{topic}</Text>
              </PressableScale>;
            })}
          </View>)}
        </View>
        <View style={styles.interestSuggestion}>
          <View style={styles.suggestionIcon}><Icon name="star" size={21} color={colors.deep} /></View>
          <View style={ui.flex}><Text style={styles.suggestionTitle}>Sana Özel Öneriler</Text><Text style={ui.meta}>Seçtiğin alanlara göre Keşfet sayfasında sana daha ilgili içerikler göstereceğiz.</Text></View>
        </View>
      </>;
      break;
    case 'Konum tercihleri':
      content = <>
        <View style={styles.locationIntro}>
          <View style={styles.locationIntroIcon}><Icon name="map-pin" size={21} color={colors.deep} /></View>
          <Text style={[ui.meta, ui.flex]}>Etkinlik, kampanya ve önerileri sana en uygun konumlara göre gösterebiliriz.</Text>
        </View>
        {!room && <View style={styles.locationSection}>
          <View style={styles.locationHeading}><Text style={styles.locationTitle}>Profil Şehri</Text><Text style={ui.meta}>Ana olarak bulunduğun şehir.</Text></View>
          <View style={styles.locationCity}>
            <View style={styles.locationSmallIcon}><Icon name="home" size={17} color={colors.deep} /></View>
            <TextInput accessibilityLabel="Profil şehri" value={draft.city} onChangeText={(value) => update('city', value)} maxLength={50} style={styles.locationCityInput} />
            <Icon name="chevron-down" size={17} color={colors.ink} />
          </View>
        </View>}
        <View style={styles.locationSection}>
          <View style={styles.locationHeading}><Text style={styles.locationTitle}>Keşif Bölgesi</Text><Text style={ui.meta}>Önerileri hangi bölgede görmek istediğini seç.</Text></View>
          <View style={styles.locationChoices}>
            <View accessibilityRole="radio" accessibilityState={{ checked: true }} style={[styles.locationChoice, styles.locationChoiceSelected]}>
              <View style={styles.locationChoiceIconPlain}><Icon name="map-pin" size={17} color={colors.deep} /></View>
              <Text style={[styles.locationChoiceText, ui.flex]}>Sadece Profil Şehrim ({draft.city || 'Bandırma'})</Text>
              <View style={styles.locationRadioSelected}><Icon name="check" size={12} color={colors.white} /></View>
            </View>
            <View accessibilityRole="radio" accessibilityState={{ checked: false, disabled: true }} style={[styles.locationChoice, styles.locationChoiceDisabled]}>
              <View style={styles.locationChoiceIcon}><Icon name="globe" size={17} color={colors.muted} /></View>
              <Text style={[styles.locationChoiceText, ui.flex]}>Diğer Şehirler de Dahil Olsun</Text>
              <Text style={styles.locationSoon}>Yakında</Text>
            </View>
          </View>
        </View>
        <View style={styles.locationSection}>
          <View style={styles.locationHeading}><Text style={styles.locationTitle}>Varsayılan keşif mesafesi</Text><Text style={ui.meta}>Keşfet için başlangıç mesafen. Arama filtrelerindeki geçici mesafe bu tercihi değiştirmez.</Text></View>
          <View style={styles.distances}>
            {['2 km', '5 km', '10 km', '25 km', '50 km'].map(value => {
              const selected = draft.distance === value;
              return <PressableScale key={value} accessibilityRole="radio" accessibilityLabel={value} accessibilityState={{ checked: selected }}
                scrollSafe instantFeedback haptic="selection" scaleTo={motion.chip} style={[styles.distance, selected && styles.activeDistance]} onPress={() => {
                  update('distance', value);
                }}>
                <Text style={[styles.distanceText, selected && { color: colors.deep }]}>{value}</Text>
              </PressableScale>;
            })}
          </View>
        </View>
        <View style={styles.mapPreview}>
          <Image fadeDuration={0} source={map.image} style={{ width: '100%', height: '100%' }}
            accessibilityLabel="Bandırma merkez ve çevresi yol haritası" resizeMode="cover" />
          <View pointerEvents="none" style={styles.mapOverlay}>
            <View style={[styles.rangeCircle, { width: `${200 * radiusKm / (map.heightKm * mapAspectRatio)}%` }]} />
          </View>
          <View style={styles.mapPlaceTag}><View style={styles.mapPlacePin}><Icon name="map-pin" size={13} color={colors.deep} /></View><View><Text style={styles.mapPlaceName}>Bandırma</Text><Text style={styles.mapPlaceMeta}>Keşif mesafesi {draft.distance}</Text></View></View>
          <View style={styles.mapRadiusPosition}>
              <View style={styles.mapMarker}><Icon name="map-pin" size={21} color={colors.white} /></View>
          </View>
          <Text accessibilityRole="link" onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
            style={styles.mapCaption}>OpenFreeMap · © OpenMapTiles · © OpenStreetMap</Text>
        </View>
        <View style={styles.locationNotice}><Icon name="info" size={15} color={colors.deep} /><Text style={[ui.meta, ui.flex]}>Bu ayar yalnızca Bandırma içeriklerinin mesafe filtresini etkiler. GPS kullanılmaz.</Text></View>
      </>;
      break;
    case 'Bildirimler':
      content = <>
        <View style={[styles.quietCard, !draft.allNotifications && styles.disabledQuietCard]}>
          <PeachBackdrop />
          <View style={ui.row}>
            <View style={styles.moon}><Ionicons name="moon" size={23} color={colors.deep} /></View>
            <View style={ui.flex}>
              <Text style={styles.helpHeroTitle}>Sessiz Saatler</Text>
              <Text style={styles.helpHeroText}>Belirlediğin saat aralığında bildirim alma.</Text>
            </View>
            <Switch {...switchColors} accessibilityLabel="Sessiz Saatleri aç veya kapat"
              accessibilityState={{ checked: draft.quietHours, disabled: !draft.allNotifications }}
              disabled={!draft.allNotifications} value={draft.quietHours} onValueChange={value => update('quietHours', value)} />
          </View>
          <View style={[styles.quietTimes, (!draft.quietHours || !draft.allNotifications) && styles.disabledContent]}>
            {(['quietStart', 'quietEnd'] as const).map(target => (
              <PressableScale key={target} accessibilityRole="button"
                accessibilityLabel={`Sessiz saat ${target === 'quietStart' ? 'başlangıcı' : 'bitişi'} ${draft[target]}`}
                disabled={!draft.quietHours || !draft.allNotifications} onPress={() => setQuietTimeTarget(target)}
                scrollSafe instantFeedback haptic="selection" style={styles.timeButton}>
                <Text style={styles.timeLabel}>{target === 'quietStart' ? 'Başlangıç' : 'Bitiş'}</Text>
                <View style={ui.between}>
                  <Text style={styles.timeValue}>{draft[target]}</Text>
                  <Icon name="chevron-down" size={17} color={colors.deep} />
                </View>
              </PressableScale>
            ))}
          </View>
        </View>
        <View style={styles.notificationList}>
          <Toggle icon="bell" label="Tüm bildirimler" detail="Uygulamadaki tüm bildirimleri aç veya kapat." value={draft.allNotifications} onChange={(value) => update('allNotifications', value)} />
        </View>
        <Text style={styles.notificationGroupLabel}>Bildirim Türleri</Text>
        <View style={styles.notificationList}>
          <Toggle disabled={!draft.allNotifications} icon="calendar" label="Etkinlik bildirimleri" detail="İlgi alanlarına uygun yeni etkinliklerden haberdar ol." value={draft.eventAlerts} onChange={(value) => update('eventAlerts', value)} />
          <Toggle disabled={!draft.allNotifications} icon="tag" label="Kampanya bildirimleri" detail="Mekânlardaki yeni öğrenci fırsatlarını kaçırma." value={draft.offerAlerts} onChange={(value) => update('offerAlerts', value)} />
          <Toggle disabled={!draft.allNotifications} icon="users" label="Topluluk bildirimleri" detail="Takip ettiğin toplulukların etkinlik ve duyuruları." value={draft.communityAlerts} onChange={(value) => update('communityAlerts', value)} />
          <Toggle disabled={!draft.allNotifications} icon="star" label="Etkinlik hatırlatmaları" detail="Katılacağın etkinlikler için hatırlatma al." value={draft.eventReminderAlerts} onChange={(value) => update('eventReminderAlerts', value)} />
          <Toggle disabled={!draft.allNotifications} icon="message-circle" label="Sosyal plan güncellemeleri" detail="Katıldığın buluşma planlarındaki değişiklikleri gör." value={draft.socialPlanAlerts} onChange={(value) => update('socialPlanAlerts', value)} />
          <Toggle disabled={!draft.allNotifications} icon="message-square" label="Mesaj bildirimleri" detail="Mesajlar sekmesinde yeni mesajları göster." value={draft.messageAlerts} onChange={(value) => update('messageAlerts', value)} />
          {sound && <Toggle disabled={!draft.allNotifications} icon="volume-2" label="Özel mesaj sesi" detail="Oda sohbetinde yeni mesaj geldiğinde ses çal." value={soundOn} onChange={setSoundOn} />}
          <Toggle icon="smartphone" label="Dokunsal geri bildirim" detail="Dokunma ve seçimlerde hafif titreşim kullan." value={hapticsOn}
            onChange={(value) => {
              setHapticsOn(value);
              setHapticsEnabled(value);
              void AsyncStorage.setItem('gelsene:haptics-enabled', value ? '1' : '0').catch(() => {});
              if (value) hapticSelection();
            }} />
        </View>
        <Modal visible={quietTimeTarget !== null} transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={() => setQuietTimeTarget(null)}>
          <Pressable accessibilityRole="button" accessibilityLabel="Saat seçiciyi kapat" style={styles.timeModalBackdrop} onPress={() => setQuietTimeTarget(null)}>
            <Pressable style={styles.timeModal} onPress={(event) => event.stopPropagation()}>
              <Text style={styles.helpHeroTitle}>{quietTimeTarget === 'quietStart' ? 'Başlangıç saati' : 'Bitiş saati'}</Text>
              <ScrollView style={styles.timeOptions} contentContainerStyle={styles.timeOptionsContent} showsVerticalScrollIndicator>
                {Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`).map((time) => {
                  const selected = quietTimeTarget ? draft[quietTimeTarget] === time : false;
                  return <PressableScale key={time} accessibilityRole="button" accessibilityLabel={time} accessibilityState={{ selected }}
                    style={[styles.timeOption, selected && styles.timeOptionSelected]}
                    onPress={() => {
                      hapticSelection();
                      if (quietTimeTarget) update(quietTimeTarget, time);
                      setQuietTimeTarget(null);
                    }} scrollSafe instantFeedback scaleTo={motion.chip}>
                    <Text style={selected ? styles.timeOptionSelectedText : styles.timeOptionText}>{time}</Text>
                  </PressableScale>;
                })}
              </ScrollView>
              <Button label="Kapat" secondary onPress={() => setQuietTimeTarget(null)} />
            </Pressable>
          </Pressable>
        </Modal>
      </>;
      break;
    case 'Gizlilik ve güvenlik':
      content = <>
        <View style={styles.privacyHero}>
          <PeachBackdrop />
          <View style={styles.privacyHeroIcon}><Icon name="shield" size={26} color={colors.deep} /></View>
          <View style={ui.flex}>
            <Text accessibilityRole="header" style={styles.helpHeroTitle}>Gizlilik senin kontrolünde</Text>
            <Text style={styles.privacyDescription}>Mesajlarının görünümünü ve hesap güvenliğini tek yerden yönet.</Text>
          </View>
        </View>
        <View style={styles.privacySection}>
          <Text accessibilityRole="header" style={styles.accountSectionTitle}>Mesaj Gizliliği</Text>
          <View style={styles.notificationList}>
            <PrivacyToggle icon="message-square" label="Son mesaj önizlemesi" detail="Sohbet listesinde son mesajın metnini göster." value={draft.previews} onChange={(value) => update('previews', value)} />
            <View style={styles.privacyPreview}>
              <View style={styles.privacyPreviewHeading}>
                <Text style={styles.privacyCaption}>Liste önizlemesi</Text>
                <View style={styles.privacyPreviewState}>
                  <Icon name={draft.previews ? 'eye' : 'eye-off'} size={14} color={colors.deep} />
                  <Text accessibilityLiveRegion="polite" style={styles.privacyStatus}>{draft.previews ? 'İçerik görünür' : 'İçerik gizli'}</Text>
                </View>
              </View>
              <View style={styles.privacyPreviewMessage}>
                <View style={styles.accountSmallIcon}><Icon name={draft.previews ? 'message-circle' : 'lock'} size={18} color={colors.deep} /></View>
                <View style={ui.flex}>
                  <Text style={styles.privacyPreviewName}>Örnek sohbet</Text>
                  <Text style={styles.privacyDescription}>{draft.previews ? 'Etkinlikte görüşürüz!' : 'Mesaj içeriği gizli'}</Text>
                </View>
              </View>
              <Text style={styles.privacyCaption}>Bu seçim yalnızca liste görünümünü etkiler. Sohbeti açtığında mesajları görebilirsin.</Text>
            </View>
          </View>
        </View>
        {room ? <View style={styles.privacySection}>
          <Text accessibilityRole="header" style={styles.accountSectionTitle}>Odadaki Görünürlüğün</Text>
          <View style={styles.note}>
            <View style={ui.row}><View style={styles.accountSmallIcon}><Icon name="users" size={19} color={colors.deep} /></View><Text style={[styles.privacyRowLabel, ui.flex]}>Oda üyeleri neleri görür?</Text></View>
            <Text style={styles.privacyDescription}>Aktif kişiler takma adını ve oda biyografini görebilir. Genel sohbette paylaştıklarını tüm oda üyeleri okuyabilir.</Text>
            <Text style={styles.privacyCaption}>Oda kodunu, şifreni veya özel iletişim bilgilerini genel sohbette paylaşma.</Text>
          </View>
        </View> : <>
          <View style={styles.privacySection}>
            <View style={styles.privacyPreviewHeading}>
              <Text accessibilityRole="header" style={[styles.accountSectionTitle, ui.flex]}>Profil ve İletişim</Text>
              <View style={styles.privacyBadge}><Text style={styles.privacyStatus}>Demo</Text></View>
            </View>
            <Text style={styles.privacyDescription}>Bu demo tercihleri gerçek hesap görünürlüğünü veya mesaj izinlerini değiştirmez.</Text>
            <View style={styles.notificationList}>
              <PrivacyToggle icon="eye" label="Profilimi Keşfet’te göster" detail="Keşfet’te bulunma tercihin." value={draft.discoverable} onChange={(value) => update('discoverable', value)} />
              <PrivacyToggle icon="activity" label="Çevrimiçi durumumu göster" detail="Aktif olduğunda görünür olma tercihin." value={draft.online} onChange={(value) => update('online', value)} />
              <PrivacyToggle icon="mail" label="Mesaj isteklerine izin ver" detail="Yeni kişilerden mesaj alma tercihin." value={draft.messageRequests} onChange={(value) => update('messageRequests', value)} />
            </View>
          </View>
          <View style={styles.privacySection}>
            <Text accessibilityRole="header" style={styles.accountSectionTitle}>Hesap Güvenliği</Text>
            <View style={styles.accountRows}>
              <AccountLink icon="lock" label="Şifre Değiştir" onPress={() => setSecurityDialog('password')} />
              <AccountSecurityToggle value={mfaEnabled} onPress={() => setSecurityDialog('mfa')} />
              <MfaInline visible={securityDialog === 'mfa'} onClose={() => setSecurityDialog(null)} notify={notify} onEnabledChange={setMfaEnabled} />
              <AccountLink icon="smartphone" label="Aktif Oturumlar" value="Bu cihaz" onPress={() => setSecurityDialog('sessions')} />
            </View>
          </View>
        </>}
      </>;
      break;
    case 'Dil':
      content = <>
        <Text style={ui.name}>Tercih edilen dil</Text>
        <View style={styles.notificationList}>
          {['Türkçe', 'English'].map(language => {
            const active = language === draft.language;
            return <PressableScale key={language} accessibilityRole="radio" accessibilityState={{ checked: active }}
              onPress={() => { hapticSelection(); update('language', language); }} scrollSafe instantFeedback style={styles.toggle}>
              <Text style={[styles.toggleLabel, ui.flex, active && { color: colors.deep }]}>{language}</Text>
              {active && <Icon name="check" size={20} color={colors.deep} />}
            </PressableScale>;
          })}
        </View>
        <Text style={ui.meta}>Arayüz şu an Türkçe. Dil seçimin odadaki özel mesaj listesinin tarih ve saat biçimine uygulanır.</Text>
        <View style={styles.accountHero}><Icon name="clock" color={colors.deep} /><Text style={[ui.body, ui.flex]}>{new Date().toLocaleString(draft.language === 'English' ? 'en-US' : 'tr-TR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text></View>
      </>;
      break;
    case 'Yardım ve destek':
      content = <Help notify={notify} />;
      break;
    case 'Hakkında':
      content = <>
        <View style={styles.aboutIntro}>
          <View style={styles.aboutIntroIcon}><Icon name="info" size={19} color={colors.deep} /></View>
          <Text style={[styles.aboutIntroText, ui.flex]}>Gelsene hakkında bilgi al, özelliklerini keşfet ve uygulama sürümünü görüntüle.</Text>
        </View>
        <View style={styles.aboutHero}>
          <View style={ui.row}>
            <Image source={require('../assets/images/gelsene-app-icon.png')} accessibilityLabel="Gelsene uygulama logosu" resizeMode="contain" style={styles.aboutAppIcon} />
            <Text style={styles.aboutWordmark}><BrandText>gelsene</BrandText></Text>
          </View>
          <Text style={styles.aboutDescription}>Kampüsteki etkinlikleri keşfet, yeni insanlarla tanış, ortak planlar yap ve şehrindeki fırsatları gör.</Text>
        </View>
        <View style={styles.aboutSection}>
          <Text style={styles.aboutSectionTitle}>Öne Çıkan Özellikler</Text>
          <View style={styles.aboutFeatureGrid}>{([
            ['Etkinlik Keşfi', 'Etkinlik'], ['Topluluklar', 'Topluluk'], ['Ortak Taksi', 'Taksi'],
            ['Kampanyalar', 'Kampanya'], ['Buluşma Planları', 'Buluşma'],
          ] as const).map(([label, icon]) => <View key={label} style={styles.aboutFeature}>
            <CategoryIcon category={icon} /><Text style={styles.aboutFeatureLabel}>{label}</Text>
          </View>)}</View>
        </View>
        <View style={styles.aboutVersionRow}>
          <View style={styles.aboutInfoIcon}><Icon name="box" size={18} color={colors.deep} /></View>
          <View style={ui.flex}><Text style={styles.aboutCardTitle}>Uygulama Sürümü</Text><Text style={ui.meta}>Kullanılan uygulama sürümü</Text></View>
          <View style={styles.aboutVersionTag}><Text style={styles.aboutVersionText}>Mobil · {Constants.expoConfig?.version ?? '0.1.0'}</Text></View>
        </View>
        <View style={styles.aboutSection}>
          <Text style={styles.aboutSectionTitle}>Yardım ve İletişim</Text>
          <PressableScale accessibilityRole="button" onPress={() => onOpenSetting('Yardım ve destek')} scrollSafe instantFeedback haptic="selection" scaleTo={motion.card} style={styles.aboutContactRow}>
            <View style={styles.aboutInfoIcon}><Icon name="headphones" size={18} color={colors.deep} /></View>
            <View style={ui.flex}><Text style={styles.aboutCardTitle}>Yardım ve Destek</Text><Text style={ui.meta}>Sık sorulan sorulara göz at veya mesaj taslağı hazırla.</Text></View>
            <Icon name="chevron-right" size={18} color={colors.muted} />
          </PressableScale>
        </View>
      </>;
      break;
  }
  function save() {
    const name = draft.name.trim();
    const username = draft.username.trim().replace(/^@/, '');
    if (!room && (setting === 'Profil düzenle' || setting === 'Hesap bilgileri') && (!name || !/^[a-z0-9._]{3,24}$/i.test(username))) {
      setIssue('Adını ve 3–24 karakterli kullanıcı adını kontrol et.');
    } else if (!room && setting === 'Hesap bilgileri' && !/^\S+@\S+\.\S+$/.test(draft.email.trim())) {
      setIssue('Geçerli bir e-posta adresi yaz.');
    } else if (setting === 'İlgi alanları' && (draft.interests.length < 1 || draft.interests.length > 5)) {
      setIssue('En az 1, en fazla 5 ilgi alanı seçmelisin.');
    } else {
      if (setting === 'Bildirimler' && sound && soundOn !== sound.enabled) sound.toggle();
      onSave({ ...draft, city: draft.city.trim() || 'Bandırma', name, username, email: draft.email.trim(), university: draft.university.trim() });
      onBack();
      notify('Tercihler bu oturum için kaydedildi.');
    }
  }
  const editable = setting !== 'Hakkında' && setting !== 'Yardım ve destek' && !(room && setting === 'Hesap bilgileri');
  return <View style={ui.stack}>
    <Heading title={setting} onBack={onBack} />
    <View style={ui.stack}>
      {setting !== 'Hesap bilgileri' && setting !== 'İlgi alanları' && setting !== 'Konum tercihleri' && setting !== 'Yardım ve destek' && setting !== 'Hakkında' && setting !== 'Bildirimler' && setting !== 'Gizlilik ve güvenlik' && <View style={ui.row}>
        <ProfileMenuIcon name={settings[index][1]} />
        <Text style={[ui.meta, ui.flex]}>{notes[setting]}</Text>
      </View>}
      {content}
      {issue !== '' && <Text accessibilityRole="alert" style={ui.error}>{issue}</Text>}
      {editable && <>
        <Text style={ui.meta}>Bu ekrandaki tercihler oturum kapandığında sıfırlanır.</Text>
        <Button label="Değişiklikleri kaydet" onPress={save} />
      </>}
    </View>
    {setting === 'Hesap bilgileri' && <View style={styles.accountActions}>
      <AccountAction icon="log-out" label="Çıkış Yap" onPress={onSignOut} />
      <AccountAction icon="trash-2" label="Hesabı Sil" destructive onPress={() => notify('Hesap silme işlemi uygulama üzerinden henüz desteklenmiyor.')} />
    </View>}
    <PasswordChangeModal visible={securityDialog === 'password'} onClose={() => setSecurityDialog(null)} notify={notify} />
    <SessionsModal visible={securityDialog === 'sessions'} onClose={() => setSecurityDialog(null)} notify={notify} />
  </View>;
}

function AccountSection({ title, description, children, spaced = false }: { title: string; description: string; children: ReactNode; spaced?: boolean }) {
  return <View style={[styles.accountSection, spaced && styles.accountSectionSpaced]}>
    <View style={styles.accountSectionHeading}><Text style={styles.accountSectionTitle}>{title}</Text><Text style={ui.meta}>{description}</Text></View>
    <View style={styles.accountRows}>{children}</View>
  </View>;
}

function AccountFieldRow({ icon, label, value, onChangeText, keyboardType = 'default', autoCapitalize = 'sentences', placeholder, maxLength, multiline = false }: {
  icon: IconName; label: string; value: string; onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'email-address' | 'phone-pad'; autoCapitalize?: 'none' | 'sentences'; placeholder?: string;
  maxLength?: number; multiline?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const iconName = icon === 'user' ? 'person' : icon === 'mail' ? 'mail' : icon === 'phone' ? 'call' : icon === 'at-sign' ? 'at-outline' : icon === 'book-open' ? 'school' : 'document-text';
  return <View style={[styles.accountFieldRow, multiline && styles.accountFieldRowMultiline]}>
    <View style={styles.accountSmallIcon}><Ionicons name={iconName} size={18} color={colors.deep} /></View>
    <View style={ui.flex}>
      <Text style={styles.accountHint}>{label}</Text>
      {editing ? <TextInput accessibilityLabel={label} autoFocus value={value} onChangeText={onChangeText}
        keyboardType={keyboardType} autoCapitalize={autoCapitalize} placeholder={placeholder} maxLength={maxLength} multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'} placeholderTextColor={colors.muted} style={[styles.accountInput, multiline && styles.accountMultilineInput]} /> :
        <Text numberOfLines={multiline ? 3 : 1} style={styles.accountFieldValue}>{value || placeholder || '—'}</Text>}
    </View>
    <PressableScale accessibilityRole="button" accessibilityLabel={editing ? `${label} düzenlemesini bitir` : `${label} bilgisini düzenle`}
      accessibilityState={{ selected: editing }} onPress={() => { hapticSelection(); setEditing((current) => !current); }}
      scrollSafe instantFeedback haptic="none" scaleTo={motion.tile} style={styles.accountEditButton}>
      <Icon name={editing ? 'check' : 'edit-2'} size={16} color={colors.deep} />
    </PressableScale>
  </View>;
}

function AccountLink({ icon, label, value, onPress, disabled = false }: { icon: IconName; label: string; value?: string; onPress: () => void; disabled?: boolean }) {
  return <PressableScale accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} scrollSafe instantFeedback haptic="selection" scaleTo={motion.card} style={[styles.accountLink, disabled && styles.accountDisabled]}>
    <View style={styles.accountSmallIcon}><Ionicons name={icon === 'lock' ? 'lock-closed' : 'phone-portrait'} size={19} color={colors.deep} /></View>
    <Text style={[styles.accountFieldLabel, ui.flex]}>{label}</Text>
    {!!value && <Text style={styles.deviceLabel}>{value}</Text>}
    <Icon name="chevron-right" size={17} color={colors.muted} />
  </PressableScale>;
}

function AccountAction({ icon, label, destructive = false, onPress }: { icon: IconName; label: string; destructive?: boolean; onPress: () => void }) {
  return <PressableScale accessibilityRole="button" onPress={onPress} scrollSafe instantFeedback haptic={destructive ? 'light' : 'selection'}
    style={[styles.accountAction, !destructive && styles.signOut]}>
    <Ionicons name={icon === 'log-out' ? 'log-out-outline' : 'trash-outline'} size={20} color={destructive ? '#B42318' : colors.deep} />
    <Text style={[styles.accountActionLabel, destructive && styles.accountActionLabelDestructive]}>{label}</Text>
  </PressableScale>;
}

function AccountSecurityToggle({ value, onPress }: { value: boolean; onPress: () => void }) {
  return <View style={styles.accountLink}>
    <View style={styles.accountSmallIcon}><Ionicons name="shield-checkmark" size={20} color={colors.deep} /></View>
    <View style={ui.flex}>
      <Text style={styles.accountFieldLabel}>İki Aşamalı Doğrulama</Text>
      <Text style={styles.accountHint}>{value ? 'Açık · Kimlik doğrulama uygulaması' : 'Hesabını daha güvenli hâle getir.'}</Text>
    </View>
    <Switch accessibilityLabel="İki Aşamalı Doğrulama" accessibilityState={{ checked: value }} value={value} onValueChange={onPress}
      {...switchColors} ios_backgroundColor={colors.border} />
  </View>;
}

function PasswordChangeModal({ visible, onClose, notify }: { visible: boolean; onClose: () => void; notify: (message: string) => void }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  const reducedMotion = useReducedMotionLive();
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);
  useEffect(() => {
    if (visible) { setPassword(''); setConfirm(''); setIssue(''); }
  }, [visible]);
  async function save() {
    setIssue('');
    if (password.length < 8) { setIssue('Şifren en az 8 karakter olmalı.'); return; }
    if (password !== confirm) { setIssue('Şifreler eşleşmiyor.'); return; }
    if (!authClient) { setIssue('Şifre değiştirmek için hesaba giriş yapmalısın.'); return; }
    setBusy(true);
    const { error } = await authClient.auth.updateUser({ password });
    if (!mounted.current) return;
    setBusy(false);
    if (error) { setIssue('Şifre güncellenemedi. Bilgilerini kontrol edip tekrar dene.'); return; }
    onClose();
    notify('Şifren güncellendi.');
  }
  return <Modal visible={visible} transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={() => { if (!busy) onClose(); }}>
    <KeyboardAvoidingView style={styles.securityBackdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 16 }}>
      <View style={[styles.securityDialog, styles.passwordDialog]}>
        <Text style={ui.section}>Şifre Değiştir</Text>
        <Text style={ui.meta}>Yeni şifren en az 8 karakter olmalı.</Text>
        <Field label="Yeni şifre" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" autoCapitalize="none" autoCorrect={false} />
        <Field label="Yeni şifreyi tekrar yaz" value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" autoCapitalize="none" autoCorrect={false} />
        {issue !== '' && <Text accessibilityRole="alert" style={ui.error}>{issue}</Text>}
        <Button label={busy ? 'Güncelleniyor…' : 'Şifreyi güncelle'} onPress={() => { void save(); }} />
        <Button label="Vazgeç" secondary onPress={onClose} />
      </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </Modal>;
}

function MfaInline({ visible, onClose, notify, onEnabledChange }: {
  visible: boolean; onClose: () => void; notify: (message: string) => void; onEnabledChange: (enabled: boolean) => void;
}) {
  const [factorId, setFactorId] = useState('');
  const [secret, setSecret] = useState('');
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<'loading' | 'setup' | 'disable' | 'error'>('loading');
  const [retryTick, setRetryTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);
  useEffect(() => {
    if (!visible) return;
    setIssue(''); setMode('loading'); setCode('');
    if (!authClient) { setIssue('İki aşamalı doğrulama için giriş yapmalısın.'); setMode('error'); return; }
    let active = true;
    void (async () => {
      try {
        const { data, error } = await authClient.auth.mfa.listFactors();
        if (!active) return;
        if (error) { setIssue('Güvenlik ayarları alınamadı. Tekrar dene.'); setMode('error'); return; }
        const factor = data.totp.find((item) => item.status === 'verified');
        setFactorId(factor?.id ?? ''); onEnabledChange(!!factor);
        if (factor) { setMode('disable'); return; }
        const stale = data.totp.filter((item) => item.status !== 'verified');
        for (const item of stale) { await authClient.auth.mfa.unenroll({ factorId: item.id }).catch(() => {}); }
        if (!active) return;
        setBusy(true);
        const { data: enrollment, error: enrollmentError } = await authClient.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Gelsene' });
        if (!active) return;
        setBusy(false);
        if (enrollmentError) { setIssue('Kurulum başlatılamadı. Tekrar dene.'); setMode('error'); return; }
        setFactorId(enrollment.id); setSecret(enrollment.totp.secret); setCode(''); setMode('setup');
      } catch {
        if (!active) return;
        setBusy(false);
        setIssue('Güvenlik ayarları alınamadı. Tekrar dene.');
        setMode('error');
      }
    })();
    return () => { active = false; };
  }, [visible, onEnabledChange, retryTick]);
  async function verifyCode() {
    if (!authClient || !factorId) return;
    if (!/^\d{6}$/.test(code)) { setIssue('6 haneli doğrulama kodunu yaz.'); return; }
    setBusy(true); setIssue('');
    const { data: challenge, error: challengeError } = await authClient.auth.mfa.challenge({ factorId });
    if (!mounted.current) return;
    if (challengeError) { setBusy(false); setIssue('Doğrulama kodu oluşturulamadı. Tekrar dene.'); return; }
    const { error: verifyError } = await authClient.auth.mfa.verify({ factorId, challengeId: challenge.id, code });
    if (!mounted.current) return;
    if (verifyError) { setBusy(false); setIssue('Kod doğrulanamadı. Kodu kontrol edip tekrar dene.'); return; }
    if (mode === 'disable') {
      const { error: unenrollError } = await authClient.auth.mfa.unenroll({ factorId });
      if (!mounted.current) return;
      setBusy(false);
      if (unenrollError) { setIssue('İki aşamalı doğrulama kapatılamadı. Tekrar dene.'); return; }
      onEnabledChange(false); onClose(); notify('İki aşamalı doğrulama kapatıldı.');
    } else {
      setBusy(false); onEnabledChange(true); onClose(); notify('İki aşamalı doğrulama açıldı.');
    }
  }
  if (!visible) return null;
  return <View style={styles.mfaInline}>
    <Text style={ui.name}>{mode === 'disable' ? 'İki aşamalı doğrulama açık' : 'Kimlik doğrulama uygulamasını bağla'}</Text>
    {mode === 'loading' ? <Text style={ui.meta}>Güvenlik ayarları kontrol ediliyor…</Text> : mode === 'error' ? <>
      <Text accessibilityRole="alert" style={ui.error}>{issue}</Text>
      <Button label="Tekrar dene" secondary onPress={() => setRetryTick((value) => value + 1)} />
    </> : mode === 'setup' ? <>
      <View style={styles.secretBox}><Text style={ui.meta}>Kimlik doğrulama uygulamasına bu anahtarı ekle:</Text><Text selectable style={styles.secretText}>{secret}</Text></View>
      <Field label="6 haneli doğrulama kodu" value={code} onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} />
      {issue !== '' && <Text accessibilityRole="alert" style={ui.error}>{issue}</Text>}
      <Button label={busy ? 'Kontrol ediliyor…' : 'Kodu doğrula ve aç'} onPress={() => { void verifyCode(); }} />
    </> : <>
      <Text style={ui.meta}>Kapatmak için kimlik doğrulama uygulamanın kodunu gir.</Text>
      <Field label="6 haneli doğrulama kodu" value={code} onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" maxLength={6} />
      {issue !== '' && <Text accessibilityRole="alert" style={ui.error}>{issue}</Text>}
      <Button label={busy ? 'Kontrol ediliyor…' : 'Kodu doğrula ve kapat'} secondary onPress={() => { void verifyCode(); }} />
    </>}
    <Button label="Vazgeç" secondary onPress={onClose} />
  </View>;
}

function SessionsModal({ visible, onClose, notify }: { visible: boolean; onClose: () => void; notify: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  const reducedMotion = useReducedMotionLive();
  const device = Platform.OS === 'ios' ? 'Bu Apple cihazı' : Platform.OS === 'android' ? 'Bu Android cihazı' : 'Bu cihaz';
  async function signOutOthers() {
    if (!authClient) { setIssue('Oturum yönetimi için giriş yapmalısın.'); return; }
    setBusy(true); setIssue('');
    const { error } = await authClient.auth.signOut({ scope: 'others' });
    setBusy(false);
    if (error) { setIssue('Diğer oturumlar kapatılamadı. Tekrar dene.'); return; }
    onClose(); notify('Diğer cihazlardaki oturumlar kapatıldı.');
  }
  return <Modal visible={visible} transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onClose}>
    <View style={styles.securityBackdrop}>
      <View style={[styles.securityDialog, styles.sessionsDialog]}>
        <Text style={ui.section}>Aktif Oturumlar</Text>
        <View style={styles.sessionRow}><View style={styles.accountSmallIcon}><Icon name="smartphone" size={17} color={colors.deep} /></View><View style={ui.flex}><Text style={styles.accountFieldLabel}>{device}</Text><Text style={ui.meta}>Şu an kullandığın oturum</Text></View><View style={styles.activeSessionTag}><Text style={styles.activeSessionText}>Etkin</Text></View></View>
        {issue !== '' && <Text accessibilityRole="alert" style={ui.error}>{issue}</Text>}
        <Button label={busy ? 'Oturumlar kapatılıyor…' : 'Diğer cihazlardan çıkış yap'} secondary onPress={() => { void signOutOthers(); }} />
        <Button label="Kapat" secondary onPress={onClose} />
      </View>
    </View>
  </Modal>;
}

const switchColors = {
  trackColor: { false: '#DBD8D5', true: colors.orangeControl },
  thumbColor: colors.white,
  ...(Platform.OS === 'web' && { activeThumbColor: colors.white }),
};

const alertIcons = {
  bell: 'notifications', calendar: accents.Etkinlik[0], tag: accents.Kampanya[0], users: accents.Topluluk[0],
  star: 'alarm', 'message-circle': accents.Buluşma[0], 'message-square': 'chatbox', 'volume-2': 'volume-high',
} as const;

function Toggle({ label, detail, value, onChange, icon, disabled = false }: { label: string; detail?: string; value: boolean; onChange: (value: boolean) => void; icon?: IconName; disabled?: boolean }) {
  const alertIcon = icon && detail && icon in alertIcons ? alertIcons[icon as keyof typeof alertIcons] : null;
  return <View style={styles.toggle}>
    {icon && <View style={[styles.notificationIcon, disabled && styles.disabledContent]}>
      {alertIcon ? <Ionicons name={alertIcon} size={19} color={colors.deep} /> : <Icon name={icon} size={19} color={colors.deep} />}
    </View>}
    <View style={ui.flex}>
      <Text style={[styles.toggleLabel, icon === 'bell' && styles.helpSectionTitle, disabled && styles.disabledContent]}>{label}</Text>
      {detail && <Text style={[ui.meta, disabled && styles.disabledContent]}>{detail}</Text>}
    </View>
    <Switch {...switchColors} accessibilityLabel={label} accessibilityHint={detail}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled} value={value} onValueChange={onChange} />
  </View>;
}

function PrivacyToggle({ label, detail, value, onChange, icon }: { label: string; detail: string; value: boolean; onChange: (value: boolean) => void; icon: IconName }) {
  return <View style={styles.privacyToggle}>
    <View style={styles.accountSmallIcon}><Icon name={icon} size={19} color={colors.deep} /></View>
    <View style={ui.flex}>
      <Text style={styles.privacyRowLabel}>{label}</Text>
      <Text style={styles.privacyDescription}>{detail}</Text>
    </View>
    <Switch {...switchColors} accessibilityLabel={label} accessibilityHint={detail}
      accessibilityState={{ checked: value }} value={value} hitSlop={10}
      onValueChange={(next) => { hapticSelection(); onChange(next); }} />
  </View>;
}

const styles = StyleSheet.create({
  privacyHero: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20, borderRadius: 26, overflow: 'hidden' },
  privacyHeroIcon: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
  privacySection: { gap: 12, marginTop: 6 },
  privacyToggle: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 76, padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  privacyRowLabel: { fontFamily: 'InterSemi', fontSize: 16, lineHeight: 24, color: colors.ink },
  privacyDescription: { fontFamily: 'Inter', fontSize: 14, lineHeight: 20, color: colors.muted },
  privacyCaption: { fontFamily: 'Inter', fontSize: 12, lineHeight: 18, color: colors.muted },
  privacyPreview: { gap: 12, padding: 16 },
  privacyPreviewHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  privacyPreviewState: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  privacyStatus: { fontFamily: 'InterSemi', fontSize: 12, lineHeight: 18, color: colors.deep },
  privacyPreviewMessage: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, backgroundColor: colors.paper },
  privacyPreviewName: { fontFamily: 'InterSemi', fontSize: 14, lineHeight: 20, color: colors.ink },
  privacyBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: colors.peach },
  aboutIntro: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  aboutIntroIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.peach },
  aboutIntroText: { fontFamily: 'Inter', fontSize: 14, lineHeight: 20, color: colors.muted },
  aboutHero: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, padding: 20, gap: 12 },
  aboutWordmark: { fontFamily: 'InterBold', fontSize: 29, letterSpacing: -1.5, color: colors.ink },
  aboutDescription: { fontFamily: 'Inter', fontSize: 14, lineHeight: 20, color: colors.muted },
  aboutAppIcon: { width: 46, height: 46, borderRadius: 12 },
  aboutSection: { gap: 12 },
  aboutSectionTitle: { fontFamily: 'InterBold', fontSize: 18, lineHeight: 24, letterSpacing: -0.5, color: colors.ink },
  aboutFeatureGrid: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, paddingHorizontal: 16 },
  aboutFeature: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66 },
  aboutFeatureLabel: { fontFamily: 'InterSemi', fontSize: 15, color: colors.ink },
  aboutInfoIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.peach },
  aboutCardTitle: { fontFamily: 'InterBold', fontSize: 14, lineHeight: 18, color: colors.ink },
  aboutCardDescription: { fontFamily: 'Inter', fontSize: 14, lineHeight: 20, color: colors.muted },
  aboutVersionRow: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  aboutVersionTag: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 12, backgroundColor: colors.peach },
  aboutVersionText: { fontFamily: 'InterSemi', fontSize: 12, color: colors.deep },
  aboutContactRow: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  helpHero: { gap: 16, padding: 16, borderRadius: 26, overflow: 'hidden' },
  clearQuery: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  helpForm: { padding: 16, gap: 14, borderRadius: 24, backgroundColor: colors.white, marginTop: 6 },
  helpHeroIcon: { width: 54, height: 54, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF9F4', transform: [{ rotate: '8deg' }] },
  helpHeroTitle: { fontFamily: 'InterBold', fontSize: 22, lineHeight: 28, letterSpacing: -0.5, color: colors.ink },
  helpHeroText: { fontFamily: 'Inter', fontSize: 13, lineHeight: 19, color: '#694D40' },
  helpSearch: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 16, paddingRight: 4, borderRadius: 25, backgroundColor: colors.white },
  helpSearchInput: { flex: 1, minWidth: 0, minHeight: 42, paddingVertical: 7, fontFamily: 'Inter', fontSize: 16, color: colors.ink },
  helpSection: { gap: 10, marginTop: 4 },
  helpSectionTitle: { fontFamily: 'InterBold', fontSize: 18, lineHeight: 24, letterSpacing: -0.5, color: colors.ink, flexShrink: 1 },
  helpCategoryGrid: { flexDirection: 'row', gap: 4 },
  helpCategory: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 5, borderRadius: 20 },
  helpCategorySelected: { backgroundColor: '#FFFFFF', boxShadow: '0 2px 9px rgba(70,30,12,0.08)' },
  helpCategoryText: { fontFamily: 'InterSemi', fontSize: 12, lineHeight: 16, textAlign: 'center', color: colors.ink },
  helpAllButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 8 },
  helpAllText: { fontFamily: 'InterSemi', fontSize: 12, color: colors.deep },
  helpFaqList: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, overflow: 'hidden' },
  helpFaqItem: { marginHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#F1E9E5' },
  helpFaqButton: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, minHeight: 56 },
  helpFaqQuestion: { fontFamily: 'InterSemi', fontSize: 14, lineHeight: 20, color: colors.ink },
  helpFaqAnswer: { fontFamily: 'Inter', fontSize: 14, lineHeight: 20, color: colors.muted, paddingRight: 12, paddingBottom: 16 },
  helpEmpty: { padding: 14, fontFamily: 'Inter', fontSize: 12, lineHeight: 18, color: colors.muted },
  helpTopicRow: { flexDirection: 'row', padding: 4, borderRadius: 24, backgroundColor: '#F6F2EF' },
  helpTopic: { flexGrow: 1, flexShrink: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44, paddingHorizontal: 4, borderRadius: 22 },
  helpTopicSelected: { backgroundColor: colors.white, boxShadow: '0 2px 6px rgba(60,30,15,0.08)' },
  helpTopicText: { fontFamily: 'InterSemi', textAlign: 'center', fontSize: 12, color: colors.muted },
  helpTopicSelectedText: { color: colors.deep },
  helpMessageField: { gap: 5 },
  helpMessageLabel: { fontFamily: 'InterSemi', fontSize: 14, color: colors.ink },
  helpMessageInput: { minHeight: 118, paddingHorizontal: 11, paddingTop: 10, paddingBottom: 23, borderWidth: 1, borderColor: colors.border, borderRadius: 15, backgroundColor: colors.paper, fontFamily: 'Inter', fontSize: 16, lineHeight: 22, color: colors.ink },
  helpCounter: { alignSelf: 'flex-end', marginTop: 4, marginRight: 9, marginBottom: 4, fontFamily: 'Inter', fontSize: 12, color: colors.muted },
  helpSubmit: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 25, backgroundColor: colors.peach, borderWidth: 1, borderColor: colors.orange },
  helpSubmitText: { fontFamily: 'InterSemi', fontSize: 14, color: colors.deep },
  locationIntro: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 3 },
  locationIntroIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.peach },
  locationSection: { gap: 12, marginTop: 6 },
  locationHeading: { gap: 1, paddingHorizontal: 2 },
  locationTitle: { fontFamily: 'InterBold', fontSize: 18, lineHeight: 24, color: colors.ink },
  locationCity: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 9, borderWidth: 1, borderColor: colors.border, borderRadius: 17, backgroundColor: colors.paper },
  locationSmallIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.peach },
  locationCityInput: { flex: 1, minWidth: 0, minHeight: 42, paddingVertical: 5, fontFamily: 'InterSemi', fontSize: 16, color: colors.ink },
  locationChoices: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, paddingHorizontal: 15 },
  locationChoice: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 10 },
  locationChoiceSelected: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  locationChoiceDisabled: { opacity: 0.78 },
  locationChoiceIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.paper },
  locationChoiceIconPlain: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.peach },
  locationChoiceText: { fontFamily: 'InterSemi', fontSize: 15, lineHeight: 21, color: colors.ink },
  locationRadioSelected: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: colors.orangeControl },
  locationSoon: { fontFamily: 'InterSemi', fontSize: 12, color: colors.muted, backgroundColor: colors.paper, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 12 },
  mapOverlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  rangeCircle: { aspectRatio: 1, borderRadius: 999, borderWidth: 2, borderColor: '#F36128', backgroundColor: 'rgba(255,110,45,0.22)' },
  mapPreview: { aspectRatio: mapAspectRatio, width: '100%', overflow: 'hidden', position: 'relative', borderRadius: 22, backgroundColor: '#EDEBE5' },
  mapPlaceTag: { position: 'absolute', left: 9, top: 9, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 12, backgroundColor: '#FFFFFFE8' },
  mapPlacePin: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.peach },
  mapPlaceName: { fontFamily: 'InterSemi', fontSize: 12, color: colors.ink },
  mapPlaceMeta: { fontFamily: 'Inter', fontSize: 12, color: colors.muted },
  mapRadiusPosition: { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
  mapMarker: { width: 36, height: 36, borderWidth: 2, borderColor: colors.white, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: colors.deep },
  mapCaption: { position: 'absolute', right: 8, bottom: 6, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, backgroundColor: '#FFFFFFEE', fontFamily: 'Inter', fontSize: 12, color: colors.ink },
  locationNotice: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 },
  interestIntro: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  interestIntroIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.peach },
  interestCount: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 13, backgroundColor: colors.peach },
  interestCountText: { fontFamily: 'InterSemi', fontSize: 14, color: colors.deep },
  interestGrid: { gap: 8 },
  interestRow: { flexDirection: 'row', gap: 8 },
  interestTile: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, flex: 1, minHeight: 74, padding: 12, gap: 9, borderWidth: 1, borderColor: 'transparent' },
  interestTileSelected: { borderColor: colors.orange, backgroundColor: colors.peach },
  interestIconArea: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  interestCheck: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center', borderRadius: 18, borderWidth: 1, borderColor: colors.border },
  interestCheckSelected: { borderColor: colors.deep, backgroundColor: colors.deep },
  interestLabel: { fontFamily: 'InterSemi', fontSize: 14, lineHeight: 19, color: colors.ink },
  interestSuggestion: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  suggestionIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: colors.peach },
  suggestionTitle: { fontFamily: 'InterBold', fontSize: 14, color: colors.ink },
  pencil: { position: 'absolute', bottom: -3, right: -3, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.peach, borderWidth: 2, borderColor: colors.white },
  note: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, gap: 10, padding: 18 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#F0EBE7' },
  toggleLabel: { fontFamily: 'InterSemi', fontSize: 15, lineHeight: 21, color: colors.ink },
  notificationList: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, overflow: "hidden" },
  notificationGroupLabel: { fontFamily: 'InterBold', fontSize: 18, letterSpacing: -0.5, color: colors.ink, marginTop: 6, marginLeft: 3 },
  identityHeader: { flexDirection: 'row', gap: 16, alignItems: 'center', padding: 20, borderRadius: 26, overflow: 'hidden' },
  identityPhoto: { width: 66, height: 66, borderRadius: 33, backgroundColor: '#FFF9F4', borderWidth: 3, borderColor: colors.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  identityLetters: { fontFamily: 'InterBold', fontSize: 24, color: colors.deep },
  guestNote: { flexDirection: 'row', gap: 10, paddingVertical: 14 },
  guestText: { fontFamily: 'Inter', fontSize: 14, lineHeight: 21, color: colors.muted },
  deviceLabel: { fontFamily: 'InterSemi', fontSize: 12, color: '#206B52', backgroundColor: '#E5F6EE', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 14 },
  accountHero: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  accountName: { fontFamily: 'InterBold', fontSize: 24, lineHeight: 30, letterSpacing: -0.7, color: colors.ink },
  accountLocation: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  accountSection: { gap: 12 },
  accountSectionSpaced: { marginTop: 3 },
  accountSectionHeading: { gap: 2, paddingHorizontal: 2 },
  accountSectionTitle: { fontFamily: 'InterBold', fontSize: 18, lineHeight: 24, letterSpacing: -0.5, color: colors.ink },
  accountRows: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, paddingHorizontal: 16, overflow: "hidden" },
  accountFieldRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 70, paddingVertical: 10, backgroundColor: colors.white, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  accountFieldRowMultiline: { alignItems: 'flex-start', minHeight: 88 },
  accountSmallIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.peach },
  accountFieldLabel: { fontFamily: 'InterSemi', fontSize: 15, color: colors.ink },
  accountFieldValue: { fontFamily: 'InterSemi', fontSize: 15, color: colors.ink },
  accountInput: { minHeight: 42, paddingHorizontal: 0, paddingVertical: 5, fontFamily: 'Inter', fontSize: 16, color: colors.ink },
  accountMultilineInput: { minHeight: 64, paddingTop: 5, textAlignVertical: 'top' },
  accountEditButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  accountLink: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#F0EBE7' },
  accountActions: { alignItems: 'center', gap: 4 },
  accountAction: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18 },
  signOut: { alignSelf: 'stretch', minHeight: 52, borderRadius: 26, borderWidth: 1, borderColor: colors.orange, backgroundColor: colors.peach },
  accountActionLabel: { fontFamily: 'InterSemi', fontSize: 15, color: colors.deep },
  accountActionLabelDestructive: { fontSize: 14, color: '#B42318' },
  accountDisabled: { opacity: 0.62 },
  accountHint: { fontFamily: 'Inter', fontSize: 13, lineHeight: 19, color: colors.muted },
  securityBackdrop: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: '#19191D77' },
  securityDialog: { gap: 12, padding: 18, borderRadius: 24, backgroundColor: colors.white },
  passwordDialog: { width: '88%', maxWidth: 340, alignSelf: 'center', padding: 15, gap: 10 },
  secretBox: { gap: 7, padding: 12, borderRadius: 15, backgroundColor: colors.paper },
  secretText: { fontFamily: 'InterBold', fontSize: 16, letterSpacing: 1.4, color: colors.ink },
  sessionRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 9, borderRadius: 16, backgroundColor: colors.paper },
  sessionsDialog: { width: '88%', maxWidth: 340, alignSelf: 'center', padding: 15, gap: 10 },
  activeSessionTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, backgroundColor: colors.peach },
  activeSessionText: { fontFamily: 'InterSemi', fontSize: 12, color: colors.deep },
  mfaInline: { gap: 10, padding: 12, borderRadius: 16, backgroundColor: colors.paper },
  quietCard: { borderRadius: 26, padding: 16, gap: 16, overflow: 'hidden' },
  moon: { width: 44, height: 44, borderRadius: 17, backgroundColor: '#FFF9F3', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-12deg' }] },
  disabledQuietCard: { opacity: 0.6 },
  quietTimes: { flexDirection: 'row', gap: 10 },
  timeLabel: { fontFamily: 'InterSemi', fontSize: 13, color: colors.muted },
  timeButton: { flex: 1, paddingHorizontal: 14, paddingVertical: 12, gap: 4, backgroundColor: colors.white, borderRadius: 18 },
  timeValue: { fontFamily: 'InterBold', fontSize: 24, letterSpacing: -0.8, flexShrink: 1, color: colors.ink },
  timeModalBackdrop: { flex: 1, justifyContent: 'center', padding: 22, backgroundColor: '#19191D88' },
  timeModal: { alignSelf: 'center', width: '100%', maxWidth: 420, maxHeight: '95%', gap: 12, padding: 16, borderRadius: 26, backgroundColor: colors.white },
  timeOptions: { flexShrink: 1 },
  timeOptionsContent: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  timeOption: { minHeight: 46, flexBasis: '22%', flexGrow: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.paper, borderWidth: 1, borderColor: 'transparent' },
  timeOptionSelected: { backgroundColor: colors.peach, borderColor: colors.orange },
  timeOptionText: { fontFamily: 'InterSemi', fontSize: 14, color: colors.ink },
  timeOptionSelectedText: { fontFamily: 'InterBold', fontSize: 15, color: colors.deep },
  notificationIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.peach },
  disabledContent: { opacity: 0.42 },
  detailCard: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, padding: 16, gap: 16 },
  distances: { flexDirection: 'row', padding: 4, borderRadius: 26, backgroundColor: '#F3ECE7' },
  distance: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  activeDistance: { backgroundColor: colors.white, boxShadow: '0 2px 6px rgba(71,35,15,0.12)' },
  distanceText: { fontFamily: 'InterSemi', fontSize: 14, color: colors.muted, textAlign: 'center' },
  center: { alignItems: 'center', paddingTop: 32, paddingBottom: 22, gap: 6 },
  cover: { position: 'absolute', left: 0, top: 0, right: 0, height: 80, borderTopLeftRadius: 25, borderTopRightRadius: 25, overflow: 'hidden' },
  orbit: { position: 'absolute', width: 190, height: 190, borderRadius: 95, borderWidth: 22, borderColor: '#FFFFFF55', top: -76, left: -62 },
  rightOrbit: { left: '65%', top: 15 },
  avatar: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ink, borderWidth: 5, borderColor: colors.white },
  initials: { color: colors.peach, fontFamily: 'InterBold', fontSize: 26 },
  name: { textAlign: 'center' },
  settings: { backgroundColor: colors.white, borderRadius: 22, boxShadow: shadows.soft, paddingHorizontal: 14 },
  icon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 18, overflow: 'hidden' },
  iconRing: { position: 'absolute', right: -14, bottom: -17, width: 37, height: 37, borderRadius: 19, borderWidth: 5, borderColor: '#FFFFFF70' },
  settingCopy: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56, paddingVertical: 10 },
  rowLabel: { fontFamily: 'InterSemi', color: colors.ink, fontSize: 15 },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingVertical: 0 },
});
