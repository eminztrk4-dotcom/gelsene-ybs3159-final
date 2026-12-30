import { PosterPicker, EventCover } from './PosterPicker';
import { useLayoutEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Button, Chips, Field, Heading, Icon, Tag, colors, ui } from './ui';
import { hapticSelection } from './haptics';
import { EventDateTimePicker } from './EventDateTimePicker';
import { presidencies } from './eventOrganizers';
import { EventNumberControl } from './EventNumberControl';

const steps = ['Etkinlik bilgileri', 'Zaman ve yer', 'Düzenleyen'];
const eventCategories = ['Konser', 'Söyleşi', 'Atölye', 'Spor', 'Gezi', 'Yarışma'];
const extras = [
  { label: 'Ücret bilgisi', icon: 'credit-card', hint: 'Kişi başı katılım ücretini belirle.', minimum: 1, maximum: 1000, initial: 1, unit: 'TL' },
  { label: 'Yaş sınırı', icon: 'shield', hint: 'Katılım için gereken en düşük yaşı belirle.', minimum: 17, maximum: 100, initial: 18, unit: 'yaş' },
] as const;
const emptyDraft = { title: '', description: '', category: 'Konser', date: '', time: '', place: '', organizer: '', image: '', slots: 10 };
export type EventDraft = typeof emptyDraft;
export const newEvent = () => ({ ...emptyDraft });
type Errors = Partial<Record<Exclude<keyof EventDraft, 'slots'>, string>>;

function beginsAt(draft: EventDraft) {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(draft.date);
  const time = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(draft.time);
  if (!match || !time) return null;
  const [, day, month, year] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(time[1]), Number(time[2]));
  return date.getFullYear() === Number(year) && date.getMonth() === Number(month) - 1 &&
    date.getDate() === Number(day) ? date : null;
}

export type RoomPublishAction = {
  ready: boolean;
  busy: boolean;
  error: string;
  publish: (input: { title: string; slots: number; image: string; details: string }) => Promise<boolean>;
};

export function CreateEvent({ onModeChange, onDirtyChange, personalName, communityRoles, guest = false, business = false, roomPublish }: {
  personalName: string; communityRoles: unknown;
  onModeChange: () => void;
  onDirtyChange: (dirty: boolean) => void;
  guest?: boolean;
  business?: boolean;
  roomPublish?: RoomPublishAction;
}) {
  const [draft, update] = useState(newEvent);
  const [extraFields, setExtraFields] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState(0);
  const dirty = (Object.keys(emptyDraft) as (keyof EventDraft)[]).some(key => draft[key] !== emptyDraft[key]) || Object.keys(extraFields).length > 0;
  useLayoutEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);
  const communities = presidencies(communityRoles);
  const community = communities.find(entry => entry.community_id === draft.organizer);
  const invalidOrganizer = !!draft.organizer && !community;
  const wordLimit = 100;
  const words = draft.description.match(/\S+/g)?.length ?? 0;
  const wordError = words > wordLimit ? `Açıklamayı en fazla ${wordLimit} kelimeye indir.` : undefined;
  const [preview, setPreview] = useState<Date | null>(null);
  const edit = (key: Exclude<keyof EventDraft, 'slots'>, value: string) => {
    update({ ...draft, [key]: value, ...(key === 'date' && value !== draft.date ? { time: '' } : {}) });
    setErrors((existing) => ({ ...existing, [key]: undefined, ...(key === 'date' ? { time: undefined } : {}) }));
  };
  const setSlots = (next: number) => {
    const clamped = Math.min(200, Math.max(1, next));
    if (clamped !== draft.slots) hapticSelection();
    update({ ...draft, slots: clamped });
  };
  const toggleExtra = (field: string, enabled: boolean) => {
    Keyboard.dismiss();
    const next = { ...extraFields };
    if (enabled) next[field] = String(extras.find(extra => extra.label === field)?.initial ?? 0);
    else delete next[field];
    setExtraFields(next);
  };

  function goTo(index: number, errors: Errors = {}) {
    setErrors(errors);
    setStep(index);
    onModeChange();
  }

  function advance() {
    if (guest) return;
    const next: Errors = {};
    if (!draft.image) next.image = 'Devam etmek için bir afiş veya galeri görseli seç.';
    if (draft.title.trim().length < 3) next.title = 'En az 3 karakter yaz.';
    if (draft.description.trim().length < 10) next.description = 'En az 10 karakterlik bir açıklama yaz.';
    if (wordError) next.description = wordError;
    if (!draft.category) next.category = 'Bir kategori seç.';
    if (Object.keys(next).length) return goTo(0, next);
    if (step === 0) return goTo(1);
    const date = beginsAt(draft);
    if (!draft.place.trim()) next.place = 'Etkinlik konumunu yaz.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time)) next.time = 'Saat seç.';
    if (!draft.date || (!date && !next.time)) next.date = 'Geçerli bir tarih seç.';
    const now = new Date();
    if (date && date <= now) {
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const field = date < today ? 'date' : 'time';
      next[field] = 'Etkinlik ileri bir tarihte olmalı.';
    }
    if (!date || Object.keys(next).length) return goTo(1, next);
    if (step === 1) return goTo(2);
    if (invalidOrganizer) return;
    changeMode(date);
  }

  function changeMode(next: Date | null) {
    onModeChange();
    setPreview(next);
  }

  if (preview && draft.image && !invalidOrganizer) return <View style={ui.stack}>
    <Heading title="Etkinlik önizlemesi" onBack={() => changeMode(null)} />
    <View style={ui.card}>
      <EventCover value={draft.image} />
      <Text style={ui.section}>{draft.title.trim()}</Text>
      <Text style={ui.meta}>{[preview.toLocaleDateString('tr-TR'), draft.time, draft.place].join(' · ')}</Text>
      <Text style={ui.name}>Düzenleyen · {community?.community_name ?? personalName}</Text>
      <Text style={ui.body}>{draft.description.trim()}</Text>
      <View style={ui.wrap}>{[draft.category, `Kontenjan · ${draft.slots} kişi`, ...extras.flatMap(({ label, unit }) =>
        extraFields[label]?.trim() ? [`${label} · ${extraFields[label].trim()} ${unit === 'yaş' ? 'yaş ve üzeri' : 'TL'}`] : [])].map((value, index) =>
        <Tag key={index} label={value} />)}</View>
      {roomPublish ? <>
        {!!roomPublish.error && <Text accessibilityRole="alert" style={ui.error}>{roomPublish.error}</Text>}
        <Button label={roomPublish.busy ? 'Yayınlanıyor…' : 'Odada canlı yayınla'}
          disabled={!roomPublish.ready || roomPublish.busy}
          onPress={() => {
            const details = [draft.date, draft.time, draft.place.trim(), draft.description.trim()].filter(Boolean).join(' · ').slice(0, 300);
            void roomPublish.publish({ title: draft.title.trim(), slots: draft.slots, image: draft.image, details }).then((ok) => {
              if (!ok) return;
              onDirtyChange(false);
              update(newEvent());
              setExtraFields({});
              setStep(0);
              changeMode(null);
            });
          }} />
        {!roomPublish.ready && <Text style={ui.meta}>Oda bağlantısı kontrol ediliyor…</Text>}
      </> : null}
      <Button label="Düzenlemeye dön" secondary onPress={() => changeMode(null)} />
      {!roomPublish && <Text style={ui.meta}>{business
        ? 'İşletme hesabıyla oda etkinliği yayınlanamaz. Misafirlere duyuru yapmak için Kampanyalar bölümünden hikâye paylaşabilirsin.'
        : 'Etkinliği misafirlerle paylaşmak için organizatör hesabından bir demo odası aç.'}</Text>}
    </View>
  </View>;

  return <View style={ui.stack}>
    <Heading title="Etkinlik ekle" onBack={step ? () => goTo(step - 1) : undefined}
      action={<Text style={ui.meta}>{step + 1} / {steps.length}</Text>} />
    <View style={styles.progress} accessible accessibilityRole="progressbar" accessibilityLabel={steps[step]}
      accessibilityValue={{ min: 1, max: steps.length, now: step + 1 }}>
      {steps.map((label, index) => <View key={label} style={[styles.segment, index <= step && styles.active]} />)}
    </View>
    <View style={ui.card}>
      {step === 0 && <>
        <PosterPicker value={draft.image} onChange={value => edit('image', value)} error={errors.image} />
        <Field label="Etkinlik başlığı *" placeholder="Örn. Brain Battle" returnKeyType="next" value={draft.title} onChangeText={(value) => edit('title', value)} maxLength={80} error={errors.title} />
        <Field label="Açıklama *" placeholder="Etkinlikte neler olacak?" value={draft.description} onChangeText={(value) => edit('description', value)} multiline maxLength={500} error={wordError ?? errors.description} />
        <Text style={[ui.meta, styles.counter]}>{words}/{wordLimit} kelime · {draft.description.length}/500 karakter</Text>
        <Text style={ui.name}>Kategori *</Text>
        <Chips options={eventCategories} selected={draft.category} onSelect={(value) => edit('category', value)} />
        {errors.category && <Text accessibilityRole="alert" style={ui.error}>{errors.category}</Text>}
        <EventNumberControl label="Kontenjan" value={draft.slots} minimum={1} maximum={200} unit="kişi" mode="capacity" onChange={setSlots} />
      </>}
      {step === 1 && <>
        <View style={ui.row}><Icon name="calendar" color={colors.deep} /><Text style={ui.section}>{steps[step]}</Text></View>
        <EventDateTimePicker kind="date" value={draft.date} onChange={(value) => edit('date', value)} error={errors.date} />
        <EventDateTimePicker kind="time" value={draft.time} eventDate={draft.date} onChange={(value) => edit('time', value)} error={errors.time} />
        <Field label="Konum *" placeholder="Mekân adı veya adres" returnKeyType="done" value={draft.place} onChangeText={(value) => edit('place', value)} error={errors.place} />
      </>}
      {step === 2 && <>
        <View style={ui.row}><Icon name="users" color={colors.deep} /><Text style={ui.section}>{steps[step]}</Text></View>
        <View accessibilityRole="radiogroup" accessibilityLabel="Düzenleyen" style={ui.stack}>
          {[{ community_id: '', community_name: personalName }, ...communities].map(entry => {
            const selected = draft.organizer === entry.community_id;
            return <Pressable key={entry.community_id} accessibilityRole="radio" accessibilityState={{ checked: selected }}
              onPress={() => { setPreview(null); edit('organizer', entry.community_id); }}
              style={({ pressed }) => [ui.row, styles.choice, selected && styles.selected, pressed && ui.pressed]}>
              <Icon name={entry.community_id ? 'users' : 'user'} color={colors.deep} />
              <View style={ui.flex}>
                <Text style={ui.name}>{entry.community_id ? entry.community_name : 'Kendi adıma'}</Text>
                <Text style={ui.meta}>{entry.community_id ? 'Topluluk başkanı' : personalName}</Text>
              </View>
              <Icon name={selected ? 'check-circle' : 'circle'} color={selected ? colors.deep : colors.muted} />
            </Pressable>;
          })}
        </View>
        {invalidOrganizer && <Text accessibilityRole="alert" style={ui.error}>Bu topluluk için başkanlık yetkin yok. Düzenleyeni yeniden seç.</Text>}
        {!communities.length && <Text style={ui.meta}>Topluluk adına etkinlik oluşturmak için o topluluğun başkanı olarak atanmış olmalısın.</Text>}
        <View style={styles.extrasHeading}>
          <Text style={ui.section}>Katılım detayları</Text>
          <Text style={ui.meta}>İsteğe bağlı bilgileri açarak ekleyebilirsin. Kapattığında eklediğin bilgi kaldırılır.</Text>
        </View>
        <View style={styles.extrasList}>
          {extras.map(({ label, icon, hint, minimum, maximum, initial, unit }) => {
            const enabled = label in extraFields;
            return <View key={label} style={[styles.extraCard, enabled && styles.extraCardActive]}>
              <View style={styles.extraHeader}>
                <View style={styles.extraIcon} accessible={false} importantForAccessibility="no-hide-descendants">
                  <Icon name={icon} color={colors.ink} size={20} />
                </View>
                <View style={styles.extraCopy}>
                  <Text style={ui.name}>{label}</Text>
                  <Text style={ui.meta}>{enabled ? (extraFields[label]?.trim() ? 'Eklendi' : 'Detay ekle') : 'Belirtilmedi'}</Text>
                </View>
                <View style={styles.extraSwitch}><Switch value={enabled} onValueChange={(value) => toggleExtra(label, value)}
                  accessibilityLabel={`${label} ekle`}
                  accessibilityHint="Kapatıldığında bu bilgi etkinlikten kaldırılır."
                  trackColor={{ false: colors.border, true: colors.orange }}
                  thumbColor={colors.white} ios_backgroundColor={colors.border} /></View>
              </View>
              {enabled && <View style={styles.extraBody}>
                <Text style={ui.meta}>{hint}</Text>
                <EventNumberControl label={unit === 'TL' ? 'Kişi başı ücret' : 'En düşük yaş'}
                  value={Number(extraFields[label] ?? initial)} minimum={minimum} maximum={maximum} unit={unit}
                  onZero={unit === 'TL' ? () => toggleExtra(label, false) : undefined}
                  onChange={(value) => setExtraFields({ ...extraFields, [label]: String(value) })} />
              </View>}
            </View>;
          })}
        </View>
      </>}
      {guest && <Text accessibilityRole="alert" style={styles.guestNote}>
        Demo misafir hesabıyla etkinlik detaylarını inceleyebilirsin; oluşturmak için gerçek bir Gelsene hesabıyla giriş yapmalısın.
      </Text>}
      <Button label={step === 2 ? 'Etkinliği önizle' : 'Devam et'} disabled={guest} onPress={advance} />
    </View>
  </View>;
}

const styles = StyleSheet.create({
  extrasHeading: { gap: 6, marginTop: 8 },
  extrasList: { gap: 12 },
  extraCard: { borderWidth: 1, borderColor: colors.border, borderRadius: 18, backgroundColor: colors.white },
  extraCardActive: { borderColor: colors.orange },
  extraHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  extraIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  extraCopy: { flex: 1, gap: 4 },
  extraSwitch: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  extraBody: { gap: 12, padding: 14, paddingTop: 0 },
  choice: { padding: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.border },
  selected: { backgroundColor: colors.peach, borderColor: colors.orangeControl },
  progress: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 5, borderRadius: 5, backgroundColor: colors.peach },
  active: { backgroundColor: colors.orangeControl },
  counter: { textAlign: 'right', marginTop: -8 },
  guestNote: { fontFamily: 'Inter', fontSize: 13, lineHeight: 19, color: colors.deep, backgroundColor: colors.peach, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16 },
});
