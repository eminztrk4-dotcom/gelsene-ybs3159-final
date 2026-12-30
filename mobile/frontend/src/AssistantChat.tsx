import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { authClient } from './auth';
import { motion } from './motion';
import { PressableScale } from './PressableScale';
import { Icon, colors, ui } from './ui';

export type AssistantMessage = { role: 'user' | 'model'; text: string };
export type VenuePreference = 'pilaf' | 'alcohol' | 'fish' | 'burger' | 'fun' | 'night' | 'music' | 'dessert';

const popularQuestions = [
  { icon: 'calendar' as const, text: 'Bu hafta Bandırma’da ne etkinlik var?', answer: 'Bandırma’da bu hafta Brain Battle ve Alternatif Sahne etkinlikleri listeleniyor. Tarih ve ayrıntılar için Etkinlikler bölümüne göz atabilirsin.' },
  { icon: 'coffee' as const, text: 'Arkadaşlarımla gidebileceğim mekânlar?', answer: 'Demo Müzik 23 veya Demo Kahve 24’ı deneyebilirsiniz; ikisi de kafe türünde.' },
  { icon: 'tag' as const, text: 'Bu hafta hangi kampanyalar var?', answer: 'Listede öğrenciye kahve ikramı ve öğrenci kartıyla %15 menü indirimi kampanyaları var.' },
  { icon: 'sun' as const, text: 'Bu akşam ne yapabilirim?', answer: 'Alternatif Sahne etkinliğine ya da yakındaki kafe ve pub/bar mekânlarına göz atabilirsin.' },
];

const venuePreferences: { id: VenuePreference; label: string; icon: ComponentProps<typeof Ionicons>['name'] }[] = [
  { id: 'pilaf', label: 'Pilav', icon: 'restaurant-outline' },
  { id: 'alcohol', label: 'Pub', icon: 'beer-outline' },
  { id: 'fish', label: 'Balık', icon: 'fish-outline' },
  { id: 'burger', label: 'Burger', icon: 'fast-food-outline' },
  { id: 'fun', label: 'Eğlence', icon: 'sparkles-outline' },
  { id: 'night', label: 'Gece', icon: 'moon-outline' },
  { id: 'music', label: 'Müzik', icon: 'musical-notes-outline' },
  { id: 'dessert', label: 'Tatlı', icon: 'ice-cream-outline' },
];

const preferenceMatches: Record<VenuePreference, { kinds?: string[]; terms?: string[] }> = {
  pilaf: { terms: ['pilav', 'pilaf'] },
  alcohol: { kinds: ['Pub / Bar'] },
  fish: { terms: ['balik', 'fish', 'seafood', 'deniz urunu'] },
  burger: { terms: ['burger', 'hamburger'] },
  fun: { kinds: ['Pub / Bar'] },
  night: { kinds: ['Pub / Bar'] },
  music: { terms: ['muzik', 'music', 'canli muzik', 'live music'] },
  dessert: { terms: ['tatli', 'dessert', 'patisserie', 'pastane', 'bakery', 'mado'] },
};

function normalizeVenueText(value: string) {
  return value.toLocaleLowerCase('tr-TR').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function venueMatchesPreference(venue: { kind: string; name: string; address: string }, preference: VenuePreference) {
  const criteria = preferenceMatches[preference];
  if (criteria.kinds?.includes(venue.kind)) return true;
  if (!criteria.terms?.length) return false;
  const searchable = normalizeVenueText(`${venue.name} ${venue.address} ${venue.kind}`);
  return criteria.terms.some((term) => searchable.includes(normalizeVenueText(term)));
}

export function AssistantChat({ messages, setMessages, onRecommendVenue }: {
  messages: AssistantMessage[];
  setMessages: (messages: AssistantMessage[]) => void;
  onRecommendVenue: (preferences: VenuePreference[]) => boolean;
}) {
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [showVenuePicker, setShowVenuePicker] = useState(false);
  const [selectedVenuePreferences, setSelectedVenuePreferences] = useState<VenuePreference[]>([]);
  const [activePopularQuestion, setActivePopularQuestion] = useState<string | null>(null);
  const sending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);

  function toggleVenuePreference(preference: VenuePreference) {
    setSelectedVenuePreferences((current) => current.includes(preference)
      ? current.filter((item) => item !== preference)
      : [...current, preference]);
  }

  function showRecommendedVenue() {
    if (onRecommendVenue(selectedVenuePreferences)) {
      setShowVenuePicker(false);
      setSelectedVenuePreferences([]);
    }
  }

  function answerPopularQuestion(question: typeof popularQuestions[number]) {
    if (sending.current) return;
    if (activePopularQuestion === question.text) {
      setActivePopularQuestion(null);
      setMessages([]);
      return;
    }
    setActivePopularQuestion(question.text);
    setError('');
    setMessages([{ role: 'user', text: question.text }, { role: 'model', text: question.answer }]);
  }

  async function send(question = draft) {
    const text = question.trim();
    if (!text || sending.current) return;
    if (!authClient) {
      setError('Asistanı kullanmak için giriş yap.');
      return;
    }

    sending.current = true;
    setPending(text);
    setError('');
    const next: AssistantMessage[] = [...messages, { role: 'user', text }];
    try {
      const requestMessages = next.slice(-9).map((message, index, visible) => ({
        ...message,
        text: message.role === 'user' && index === visible.length - 1
          ? `Türkçe, kısa ve net yanıt ver; en fazla 2 cümle kullan. Soru: ${message.text.slice(0, 1450)}`
          : message.text.slice(0, 1500),
      }));
      const result = await authClient.functions.invoke<{ reply: string }>('gelsene-assistant', {
        body: { messages: requestMessages },
      });
      if (result.error || !result.data?.reply) throw result.error ?? new Error('EMPTY');
      if (!mounted.current) return;
      setMessages([...next, { role: 'model', text: result.data.reply }]);
      setDraft('');
    } catch (failure) {
      if (!mounted.current) return;
      const status = failure instanceof FunctionsHttpError ? failure.context.status : 0;
      setError(status === 429 ? 'Asistanın kullanım sınırına ulaşıldı. Daha sonra tekrar dene.'
        : status === 401 ? 'Asistanı kullanmak için tekrar giriş yap.'
          : 'Asistandan yanıt alınamadı. Tekrar dene.');
    } finally {
      sending.current = false;
      if (mounted.current) setPending('');
    }
  }

  return <>
  <View style={styles.container}>
    <View style={styles.topContent}>
      <View style={styles.hero}>
        <View style={styles.heroCopy}>
          <Text accessibilityRole="header" style={styles.heroTitle}>Gelsene Asistanı</Text>
          <Text style={styles.heroDescription}>Etkinlikleri keşfet, sana uygun mekânı birlikte bulalım.</Text>
          <View style={styles.accentLine} />
        </View>
        <View accessible={false} style={styles.heroDecoration}>
          <View style={styles.heroCircleOuter} />
          <View style={styles.heroCircleInner} />
        </View>
      </View>

      <PressableScale accessibilityRole="button" accessibilityLabel="Mekân önerisi al"
        haptic="light" scaleTo={motion.card} onPress={() => setShowVenuePicker(true)}
        style={styles.recommendButton}>
        <View style={styles.recommendIcon}><Icon name="map-pin" color={colors.white} size={21} /></View>
        <View style={styles.recommendCopy}>
          <Text style={ui.name}>Mekân Öner</Text>
          <Text style={ui.meta}>Tercihini seç, sana uygun bir yer bulalım.</Text>
        </View>
        <View style={styles.recommendArrow}><Icon name="arrow-up-right" color={colors.deep} size={17} /></View>
      </PressableScale>

      {!pending && <View style={styles.questions}>
        <View style={ui.between}>
          <Text accessibilityRole="header" style={ui.name}>Popüler Sorular</Text>
          <Text style={styles.questionHint}>Birine dokun, hemen sor</Text>
        </View>
        <View style={styles.questionGrid}>
          {popularQuestions.map(({ icon, text, answer }) => {
            const selected = activePopularQuestion === text;
            return <PressableScale key={text}
            accessibilityRole="button" accessibilityLabel={`Asistana sor: ${text}`}
            accessibilityState={{ selected }} haptic="selection" scaleTo={motion.chip}
            onPress={() => answerPopularQuestion({ icon, text, answer })}
            style={[styles.questionCard, selected && styles.questionCardSelected]}>
            <Icon name={icon} color={selected ? colors.deep : colors.deep} size={17} />
            <Text style={styles.questionText}>{text}</Text>
            {selected && <Icon name="check-circle" color={colors.deep} size={17} />}
          </PressableScale>;
          })}
        </View>
      </View>}

      {!!messages.length && <View style={styles.messages}>
        {messages.map((message, index) => <View key={`${index}-${message.role}`}
          style={[ui.bubble, message.role === 'user' && ui.ownBubble]}>
          {message.role === 'model' && <Text style={styles.assistantLabel}>Gelsene Asistanı</Text>}
          <Text style={ui.body}>{message.text}</Text>
        </View>)}
      </View>}

      {!!pending && <View style={styles.pending}>
        <View style={[ui.bubble, ui.ownBubble]}><Text style={ui.body}>{pending}</Text></View>
        <View style={styles.thinking}><ActivityIndicator color={colors.deep} accessibilityLabel="Asistan yanıt hazırlıyor" />
          <Text style={ui.meta}>Yanıt hazırlanıyor…</Text></View>
      </View>}
      {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
    </View>

    <View style={styles.composerGroup}>
      <View style={styles.composer}>
        <Icon name="search" color={colors.deep} size={19} />
        <TextInput accessibilityLabel="Asistana sor" accessibilityHint="Sorunu yazıp gönder düğmesine dokun."
          placeholder="Bir soru sor, öneri iste…" placeholderTextColor={colors.muted}
          value={draft} onChangeText={setDraft} maxLength={1500} editable={!pending}
          returnKeyType="send" onSubmitEditing={() => void send()} style={styles.input} />
        <PressableScale accessibilityRole="button" accessibilityLabel="Asistana gönder"
          accessibilityState={{ disabled: !!pending }} disabled={!!pending || !draft.trim()}
          haptic="light" onPress={() => void send()} style={[styles.sendButton, (!draft.trim() || !!pending) && styles.sendDisabled]}>
          {pending ? <ActivityIndicator color={colors.white} size="small" /> : <Icon name="send" color={colors.white} size={18} />}
        </PressableScale>
      </View>
      <Text style={styles.disclaimer}>Yanıtlar yapay zekâ tarafından oluşturulur. Kişisel bilgilerini paylaşma.</Text>
    </View>
  </View>
  <Modal transparent visible={showVenuePicker} animationType="fade" onRequestClose={() => setShowVenuePicker(false)}>
    <View style={styles.modalOverlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="Mekân seçimini kapat"
        style={StyleSheet.absoluteFill} onPress={() => setShowVenuePicker(false)} />
      <View accessibilityViewIsModal style={styles.picker}>
        <View style={ui.between}>
          <View style={ui.flex}>
            <Text accessibilityRole="header" style={styles.pickerTitle}>Ne tür bir mekân arıyorsun?</Text>
            <Text style={styles.pickerSubtitle}>Bir veya birden fazla tercih seçebilirsin.</Text>
          </View>
          <PressableScale accessibilityRole="button" accessibilityLabel="Kapat" onPress={() => setShowVenuePicker(false)}
            style={styles.closeButton}><Icon name="x" color={colors.ink} size={19} /></PressableScale>
        </View>
        <ScrollView style={styles.preferenceScroll} contentContainerStyle={styles.preferenceGrid}
          showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {venuePreferences.map(({ id, label, icon }) => {
            const selected = selectedVenuePreferences.includes(id);
            return <PressableScale key={id} accessibilityRole="button" accessibilityLabel={label}
              accessibilityState={{ selected }} haptic="selection" scaleTo={motion.chip}
              onPress={() => toggleVenuePreference(id)} style={[styles.preference, selected && styles.preferenceSelected]}>
              <Ionicons accessible={false} name={icon} color={selected ? colors.deep : colors.orange} size={29} />
              <Text style={[styles.preferenceLabel, selected && styles.preferenceLabelSelected]}>{label}</Text>
            </PressableScale>;
          })}
        </ScrollView>
        <PressableScale accessibilityRole="button" accessibilityLabel="Seçilen tercihlere göre mekân göster"
          disabled={!selectedVenuePreferences.length} haptic="light" onPress={showRecommendedVenue}
          style={[styles.showButton, !selectedVenuePreferences.length && styles.showButtonDisabled]}>
          <Text style={styles.showButtonText}>Mekânı Göster</Text>
        </PressableScale>
      </View>
    </View>
  </Modal>
  </>;
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', paddingBottom: 8 },
  topContent: { gap: 20 },
  recommendButton: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 15, borderRadius: 22, backgroundColor: colors.white, borderWidth: 1, borderColor: '#F0DCD2', boxShadow: '0 4px 12px rgba(90,45,25,0.06)' },
  recommendIcon: { width: 46, height: 46, borderRadius: 17, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center', boxShadow: '0 3px 7px rgba(166,56,21,0.16)' },
  recommendCopy: { flex: 1, gap: 3 },
  recommendArrow: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  composerGroup: { gap: 8, paddingTop: 18 },
  hero: {
    position: 'relative',
    minHeight: 152, overflow: 'hidden', flexDirection: 'row', alignItems: 'center',
    paddingVertical: 17, paddingLeft: 18, paddingRight: 10, borderRadius: 26,
    backgroundColor: '#FFF1EA',
  },
  heroCopy: { flex: 1, gap: 6, zIndex: 1 },
  heroTitle: { maxWidth: 190, fontFamily: 'InterBold', fontSize: 25, lineHeight: 29, letterSpacing: -0.8, color: colors.ink },
  heroDescription: { maxWidth: 220, fontFamily: 'Inter', fontSize: 14, lineHeight: 19, color: colors.muted },
  accentLine: { width: 31, height: 3, borderRadius: 2, backgroundColor: colors.orange, marginTop: 1 },
  heroDecoration: { position: 'absolute', width: 150, height: 150, right: -48, top: -34, alignItems: 'center', justifyContent: 'center' },
  heroCircleOuter: { position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,107,53,0.10)' },
  heroCircleInner: { width: 112, height: 112, borderRadius: 56, backgroundColor: 'rgba(255,107,53,0.08)' },
  questions: { gap: 11 },
  questionHint: { fontFamily: 'Inter', fontSize: 12, color: colors.muted },
  questionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  questionCard: {
    flexBasis: '48%', flexGrow: 1, minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 9,
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 18,
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border,
    boxShadow: '0 2px 8px rgba(25,25,29,0.04)',
  },
  questionCardSelected: { backgroundColor: colors.peach, borderColor: colors.orange },
  questionText: { flex: 1, flexShrink: 1, fontFamily: 'InterSemi', fontSize: 12, lineHeight: 16, color: colors.ink },
  messages: { gap: 10 },
  assistantLabel: { fontFamily: 'InterSemi', fontSize: 12, color: colors.deep },
  pending: { gap: 8 },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8 },
  composer: {
    flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingLeft: 14, paddingRight: 6,
    borderRadius: 30, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border,
    boxShadow: '0 3px 12px rgba(25,25,29,0.08)',
  },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingVertical: 9, fontFamily: 'Inter', fontSize: 14, color: colors.ink },
  sendButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { opacity: 0.55 },
  disclaimer: { paddingHorizontal: 4, fontFamily: 'Inter', fontSize: 12, lineHeight: 17, color: colors.muted },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, backgroundColor: 'rgba(25,25,29,0.42)' },
  picker: { width: '100%', maxWidth: 420, maxHeight: '92%', alignSelf: 'center', padding: 22, gap: 18, borderRadius: 28, backgroundColor: colors.white },
  pickerTitle: { fontFamily: 'InterBold', fontSize: 25, lineHeight: 31, letterSpacing: -0.7, color: colors.ink },
  pickerSubtitle: { fontFamily: 'Inter', fontSize: 15, lineHeight: 21, color: colors.muted },
  closeButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
  preferenceScroll: { flexShrink: 1 },
  preferenceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 1 },
  preference: { flexBasis: '48%', flexGrow: 1, minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, borderRadius: 22, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border },
  preferenceSelected: { backgroundColor: colors.peach, borderColor: colors.orange, borderWidth: 1.5 },
  preferenceLabel: { flex: 1, fontFamily: 'InterSemi', fontSize: 18, color: colors.ink },
  preferenceLabelSelected: { color: colors.deep },
  showButton: { minHeight: 58, alignItems: 'center', justifyContent: 'center', borderRadius: 29, backgroundColor: colors.orange },
  showButtonDisabled: { opacity: 0.52 },
  showButtonText: { fontFamily: 'InterBold', fontSize: 16, color: colors.white },
});
