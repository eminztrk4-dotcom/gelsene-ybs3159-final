import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Keyboard, StyleSheet, Text, View } from 'react-native';
import { authClient } from './auth';
import { Button, colors, Field, Heading, Icon, SkeletonCard, Tag, ui } from './ui';

export type BusinessPublisherProfile = { display_name: string; category: string; city: string };
const campaignTable = 'demo_business_campaigns';
const columns = 'id,title,offer,details,created_at,publisher_name,publisher_city';
const initial = { title: '', offer: '', details: '' };
type Campaign = typeof initial & { id: string; created_at: string; publisher_name: string; publisher_city: string };

export function useBusinessPublisher() {
  const [profile, setProfile] = useState<BusinessPublisherProfile | null>(null);
  useEffect(() => {
    let active = true;
    void authClient?.rpc('demo_business_profile').then(({ data, error }) => {
      if (active && !error) setProfile(data && typeof data === 'object' ? (data as BusinessPublisherProfile) : null);
    });
    return () => { active = false; };
  }, []);
  return { allowed: profile !== null, profile };
}

export function BusinessProfile({ profile, openCampaigns, signOut, switchAccount }: {
  profile: BusinessPublisherProfile | null; openCampaigns: () => void; signOut: () => void; switchAccount: () => void;
}) {
  return <View style={ui.stack}>
    <Heading title="İşletme profili" />
    <View style={styles.venue}>
      <View style={styles.emblem}><Icon name="activity" size={31} color={colors.ink} /></View>
      <Text style={styles.venueName}>{profile?.display_name ?? 'İşletme'}</Text>
      <Text style={styles.venueMeta}>{`${profile?.category ?? 'İşletme'} · ${profile?.city ?? 'Bandırma'}`}</Text>
    </View>
    <View style={ui.card}>
      <Text style={ui.section}>Mekân kampanyaları</Text>
      <Text style={ui.body}>İndirimlerini, öğrenci fırsatlarını ve geçerli koşulları paylaş.</Text>
      <Button label="Kampanyalara git" onPress={openCampaigns} />
    </View>
    <View style={ui.card}>
      <Text style={ui.section}>Demo odası</Text>
      <Text style={ui.body}>Oda kodunu görmek için organizatör hesabına geç.</Text>
    </View>
    <Button label="Çıkış yap" secondary onPress={signOut} />
    <Button label="Hesap değiştir" secondary onPress={switchAccount} />
  </View>;
}

export function BusinessCampaigns({ canPublish }: { canPublish: boolean }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initial);
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');
  const [saving, setSaving] = useState(false);
  const posting = useRef(false);

  useEffect(() => {
    const client = authClient;
    if (!client) return;
    let active = true;
    const read = async () => {
      const { data, error } = await client.from(campaignTable).select(columns)
        .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(50);
      if (!active) return;
      if (!error) setCampaigns(data as Campaign[]);
      setLoadError(!!error);
      setLoading(false);
    };
    void read();
    let timer: ReturnType<typeof setInterval> | undefined;
    const sync = (state: string | null | undefined) => {
      if (timer) { clearInterval(timer); timer = undefined; }
      if (state === 'active' || !state) timer = setInterval(() => void read(), 12000);
    };
    sync(AppState.currentState);
    const sub = AppState.addEventListener('change', (state) => {
      sync(state);
      if (state === 'active') void read();
    });
    return () => { active = false; if (timer) clearInterval(timer); sub.remove(); };
  }, [reload]);

  async function publish() {
    if (!canPublish || !authClient || posting.current) return;
    const values = { title: draft.title.trim(), offer: draft.offer.trim(), details: draft.details.trim() };
    if (!values.title || !values.offer || !values.details) {
      setFailure('Başlığı, fırsatı ve kampanya koşullarını yaz.');
      return;
    }
    posting.current = true;
    setSaving(true);
    setFailure('');
    setNotice('');
    try {
      const { error } = await authClient.from(campaignTable).insert(values);
      if (error) throw error;
      Keyboard.dismiss();
      setDraft(initial);
      setEditing(false);
      setNotice('Kampanya yayınlandı.');
      setReload((current) => current + 1);
    } catch {
      setFailure('Kampanya yayınlanamadı. Tekrar dene.');
    } finally {
      posting.current = false;
      setSaving(false);
    }
  }

  return <View style={ui.stack}>
    {canPublish && !editing && <Button label="Kampanya paylaş" onPress={() => {
      setNotice('');
      setEditing(true);
    }} />}
    {canPublish && editing && <View style={ui.card}>
      <Text style={ui.section}>Yeni kampanya</Text>
      <Field label="Başlık" maxLength={80} returnKeyType="next" value={draft.title} onChangeText={(title) => setDraft((value) => ({ ...value, title }))} />
      <Field label="İndirim veya fırsat" maxLength={100} returnKeyType="next" value={draft.offer} onChangeText={(offer) => setDraft((value) => ({ ...value, offer }))} />
      <Field label="Koşullar ve geçerli tarihler" multiline maxLength={500} value={draft.details}
        onChangeText={(details) => setDraft((value) => ({ ...value, details }))} />
      {!!failure && <Text accessibilityRole="alert" style={ui.error}>{failure}</Text>}
      {saving ? <ActivityIndicator accessibilityLabel="Kampanya yayınlanıyor" color={colors.deep} />
        : <View style={ui.wrap}>
          <Button label="Yayınla" onPress={() => void publish()} />
          <Button label="Vazgeç" secondary onPress={() => { Keyboard.dismiss(); setEditing(false); setFailure(''); }} />
        </View>}
    </View>}
    {!!notice && <Text accessibilityLiveRegion="polite" style={ui.accent}>{notice}</Text>}
    {loading && <><SkeletonCard lines={2} /><SkeletonCard lines={2} /></>}
    {loadError && <>
      <Text accessibilityRole="alert" style={ui.error}>İşletme kampanyaları yüklenemedi.</Text>
      <Button secondary label="Tekrar yükle" onPress={() => setReload((current) => current + 1)} />
    </>}
    {!loading && !loadError && !campaigns.length && <View style={ui.card}>
      <Text style={ui.name}>Henüz kampanya yok</Text>
      <Text style={ui.meta}>{canPublish ? 'İlk öğrenci kampanyanı yukarıdan paylaşabilirsin.' : 'Yeni öğrenci fırsatları yayınlandığında burada görünecek.'}</Text>
    </View>}
    {campaigns.map((campaign) => <View key={campaign.id} style={ui.card}>
      <Tag label={campaign.offer} />
      <Text style={ui.section}>{campaign.title}</Text>
      <Text style={ui.meta}>{`${campaign.publisher_name || 'İşletme'} · ${campaign.publisher_city || 'Bandırma'}`}</Text>
      <Text style={ui.body}>{campaign.details}</Text>
    </View>)}
  </View>;
}

const styles = StyleSheet.create({
  venue: { borderRadius: 26, backgroundColor: colors.ink, padding: 22, gap: 8 },
  emblem: { alignItems: 'center', justifyContent: 'center', width: 58, height: 58,
    borderRadius: 16, backgroundColor: colors.orange, marginBottom: 6 },
  venueName: { color: colors.white, fontFamily: 'Display', fontSize: 42 },
  venueMeta: { color: colors.peach, fontFamily: 'Inter', fontSize: 15 },
});
