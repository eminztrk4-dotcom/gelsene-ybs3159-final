import { EventCover, PosterPicker } from '../PosterPicker';
import { demoRpc } from './api';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Alert, FlatList, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ProfileAvatar, showProfilePhoto, useRoomPersonPhoto } from '../profilePhoto';
import { hapticSelection } from '../haptics';
import { Button, Field, Heading, Icon, IconButton, SkeletonCard, colors, ui } from '../ui';
import type { RoomActivity, RoomActivityParticipant, RoomPerson } from './api';
import type { RoomFeedState } from './useRoomFeed';
import { isValidSlotCount, roomActivityStatus } from './roomActivityModel';

type PlanCallbacks = {
  roomId: string;
  feed: RoomFeedState;
  userId: string;
  openPlan: (id: string) => void;
};

function expiresIn(expiresAt: string, now: number) {
  const minutes = Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / 60000));
  if (minutes >= 60) return `${Math.floor(minutes / 60)} sa kaldı`;
  return minutes ? `${minutes} dk kaldı` : 'Süresi doldu';
}

export function RoomGlobal({ roomId, feed, userId, people, peopleError, goBack, openPerson, openPeople, openPlan, createPlan, canCreate = true }: PlanCallbacks & {
  roomId: string;
  people: RoomPerson[] | null;
  peopleError: string;
  goBack: () => void;
  openPerson: (person: RoomPerson) => void;
  openPeople: () => void;
  createPlan: () => void;
  canCreate?: boolean;
}) {
  const [draft, setDraft] = useState('');
  const nearBottom = useRef(true);
  const items = useMemo(() => [
    ...feed.feed.messages.map((message) => ({ kind: 'text' as const, at: Date.parse(message.sent_at), message })),
    ...feed.activities.map((activity) => ({ kind: 'plan' as const, at: Date.parse(activity.published_at), activity })),
  ].sort((a, b) => a.at - b.at), [feed.feed.messages, feed.activities]);
  const log = useRef<FlatList<typeof items[number]>>(null);
  const renderItem = useCallback(({ item }: { item: typeof items[number] }) => (
    item.kind === 'text'
      ? <RoomMessageRow roomId={roomId} userId={userId} message={item.message} onHold={showProfilePhoto} />
      : <RoomActivityCard roomId={roomId} activity={item.activity} userId={userId} feed={feed} openPlan={openPlan} />
  ), [roomId, userId, feed, openPlan]);

  async function send() {
    const body = draft.trim();
    if (!body || feed.action || !feed.ready) return;
    if (await feed.send(body)) {
      nearBottom.current = true;
      log.current?.scrollToEnd({ animated: false });
      setDraft('');
    }
  }

  return <View style={styles.chat}>
    <Heading title="Genel sohbet" onBack={goBack}
      action={canCreate ? <IconButton icon="plus" label="Etkinlik planla" onPress={createPlan} /> : undefined} />
    <View style={styles.roster}>
      <Pressable accessibilityRole="button" style={styles.rosterHeading} onPress={openPeople}>
        <Text style={ui.name}>{people ? `Aktif kişiler · ${people.length}` : 'Aktif kişiler'}</Text>
        <Icon name="chevron-right" size={17} color={colors.deep} />
      </Pressable>
      {people === null ? <Text accessibilityRole={peopleError ? 'alert' : undefined} style={peopleError ? ui.error : ui.meta}>
        {peopleError || 'Aktif kişiler yükleniyor…'}
      </Text> :
        people.length === 0 ? <Text style={ui.meta}>Şu anda aktif katılımcı yok.</Text> :
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.personStrip}>
            {people.map((person) => <RoomRosterPerson key={person.user_id} roomId={roomId}
              person={person} userId={userId} onOpen={openPerson} onHold={showProfilePhoto} />)}
          </ScrollView>}
    </View>
    <FlatList ref={log} data={items} keyExtractor={(item) => item.kind === 'text' ? `message-${item.message.id}` : `plan-${item.activity.id}`}
      renderItem={renderItem} style={ui.flex} contentContainerStyle={styles.stream}
      keyboardShouldPersistTaps="handled" scrollEventThrottle={32}
      initialNumToRender={16} windowSize={7}
      refreshControl={<RefreshControl refreshing={feed.pending && items.length > 0}
        tintColor={colors.orangeControl} colors={[colors.orangeControl]}
        onRefresh={() => { hapticSelection(); feed.refresh(); }} />}
      onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
        nearBottom.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 64;
      }}
      onContentSizeChange={() => { if (nearBottom.current) log.current?.scrollToEnd({ animated: false }); }}
      ListHeaderComponent={<>
        {feed.pending && items.length === 0 && <View style={ui.stack}><SkeletonCard lines={2} /><SkeletonCard lines={1} /></View>}
        {!feed.pending && !!feed.error && <View style={ui.card}>
          <Text accessibilityRole="alert" style={ui.error}>{feed.error}</Text>
          <Button label="Tekrar dene" secondary onPress={feed.refresh} />
        </View>}
      </>}
      ListEmptyComponent={feed.ready ? <View style={ui.card}>
        <Text style={ui.name}>İlk mesajı yaz</Text>
        <Text style={ui.meta}>{canCreate ? 'Bir etkinlik planlamak için üstteki + düğmesine dokun.' : 'Odada sohbete katıl veya açılan etkinliklere katıl.'}</Text>
      </View> : undefined} />
    {feed.actionError !== '' && <Text accessibilityRole="alert" style={ui.error}>{feed.actionError}</Text>}
    <View style={ui.row}>
      <TextInput accessibilityLabel="Genel sohbete mesaj" value={draft} onChangeText={setDraft}
        editable={feed.ready && feed.action !== 'message'} onSubmitEditing={send} returnKeyType="send"
        maxLength={1000} placeholder="Odaya mesaj yaz…" placeholderTextColor={colors.muted} style={[ui.input, ui.flex]} />
      {feed.action === 'message' ? <ActivityIndicator accessibilityLabel="Mesaj gönderiliyor" color={colors.deep} /> :
        <Pressable accessibilityRole="button" accessibilityLabel="Mesajı gönder"
          accessibilityState={{ disabled: !feed.ready || !draft.trim() || Boolean(feed.action) }}
          disabled={!feed.ready || !draft.trim() || Boolean(feed.action)} onPress={send}
          style={({ pressed }) => [styles.send, (!feed.ready || !draft.trim() || pressed) && ui.pressed]}>
          <Icon name="send" color={colors.deep} />
        </Pressable>}
    </View>
  </View>;
}

function RoomRosterPerson({ roomId, person, userId, onOpen, onHold }: {
  roomId: string; person: RoomPerson; userId: string;
  onOpen: (person: RoomPerson) => void;
  onHold: (uri: string, name: string) => void;
}) {
  const photo = useRoomPersonPhoto(person.user_id, roomId);
  return <Pressable accessibilityRole="button"
    accessibilityLabel={person.user_id === userId ? 'Oda profilim' : person.display_name + ' profili'}
    onPress={() => onOpen(person)}
    onLongPress={() => { if (photo) onHold(photo, person.display_name); }}
    delayLongPress={450}
    style={({ pressed }) => [styles.person, pressed && ui.pressed]}>
    <View style={styles.personAvatar}>
      <ProfileAvatar uri={photo} size={48} name={person.display_name} />
      <View style={styles.activeDot} />
    </View>
    <Text style={ui.meta} numberOfLines={1}>{person.user_id === userId ? 'Sen' : person.display_name}</Text>
  </Pressable>;
}

const RoomMessageRow = memo(function RoomMessageRow({ roomId, userId, message, onHold }: {
  roomId: string; userId: string; message: RoomFeedState['feed']['messages'][number];
  onHold: (uri: string, name: string) => void;
}) {
  const photo = useRoomPersonPhoto(message.sender_id, roomId);
  const own = message.sender_id === userId;
  return <View style={[styles.messageRow, own && styles.ownMessageRow]}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${message.sender_name} fotoğrafını büyüt`}
      hitSlop={6} onPress={() => { if (photo) onHold(photo, message.sender_name); }}
      onLongPress={() => { if (photo) onHold(photo, message.sender_name); }} delayLongPress={450}
      style={styles.messageAvatar}>
      <ProfileAvatar uri={photo} size={36} name={message.sender_name} />
    </Pressable>
    <View style={[ui.bubble, styles.messageBubble, own && ui.ownBubble]}>
      <Text style={ui.accent}>{own ? 'Sen' : message.sender_name}</Text>
      <Text style={ui.body}>{message.body}</Text>
      <Text style={ui.meta}>{new Date(message.sent_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</Text>
    </View>
  </View>;
});

const ParticipantAvatar = memo(function ParticipantAvatar({ roomId, person, size = 26, overlap = false }: {
  roomId: string; person: RoomActivityParticipant; size?: number; overlap?: boolean;
}) {
  const photo = useRoomPersonPhoto(person.user_id, roomId);
  return <View style={[styles.participantAvatar, { width: size, height: size, borderRadius: size / 2 }, overlap && styles.participantOverlap]}>
    <ProfileAvatar uri={photo} size={size} name={person.display_name}
      fallbackStyle={[styles.participantInitials, size >= 32 && { fontSize: 12 }]} />
  </View>;
});

function participantsSummary(participants: readonly RoomActivityParticipant[], userId: string) {
  if (!participants.length) return 'Henüz katılan yok';
  const names = participants.slice(0, 2).map((p) => p.user_id === userId ? 'Sen' : p.display_name);
  const rest = participants.length - names.length;
  if (rest > 0) return `${names.join(', ')} ve ${rest} kişi daha`;
  return names.join(', ');
}

function ActivityQuotaBar({ joined, slots }: { joined: number; slots: number }) {
  const ratio = slots > 0 ? Math.min(1, joined / slots) : 0;
  return <View style={styles.quotaWrap}>
    <View style={styles.quotaTrack} accessible accessibilityRole="progressbar"
      accessibilityLabel={`${joined} bölü ${slots} kontenjan`}
      accessibilityValue={{ min: 0, max: slots, now: joined }}>
      <View style={[styles.quotaFill, { width: `${Math.round(ratio * 100)}%` }]} />
    </View>
    <Text style={styles.quotaText}>{joined}/{slots} kontenjan</Text>
  </View>;
}

function ActivityParticipantsStrip({ roomId, participants, joinedCount, userId }: {
  roomId: string; participants: readonly RoomActivityParticipant[]; joinedCount: number; userId: string;
}) {
  const shown = participants.slice(0, 5);
  const extra = Math.max(0, participants.length - shown.length);
  return <View style={styles.participantsRow}>
    {shown.length > 0 && <View style={styles.avatarStack}>
      {shown.map((person, index) => <ParticipantAvatar key={person.user_id} roomId={roomId} person={person} overlap={index > 0} />)}
      {extra > 0 && <View style={[styles.participantAvatar, styles.participantOverlap, styles.extraBadge]}>
        <Text style={[styles.participantInitials, styles.extraBadgeText]}>+{extra}</Text>
      </View>}
    </View>}
    <Text style={ui.meta} numberOfLines={1}>
      {participants.length > 0 ? participantsSummary(participants, userId) : joinedCount > 0 ? `${joinedCount} kişi katıldı` : 'Henüz katılan yok'}
    </Text>
  </View>;
}

const ParticipantRow = memo(function ParticipantRow({ roomId, person, userId }: {
  roomId: string; person: RoomActivityParticipant; userId: string;
}) {
  const photo = useRoomPersonPhoto(person.user_id, roomId);
  const name = person.user_id === userId ? 'Sen' : person.display_name;
  return <Pressable accessibilityRole="button" accessibilityLabel={name}
    disabled={!photo} onPress={() => { if (photo) showProfilePhoto(photo, person.display_name); }}
    style={styles.participantListRow}>
    <ParticipantAvatar roomId={roomId} person={person} size={36} />
    <Text style={ui.name} numberOfLines={1}>{name}</Text>
  </Pressable>;
});

export const RoomActivityCard = memo(function RoomActivityCard({ roomId, activity, profileList, userId, feed, openPlan }: PlanCallbacks & { profileList?: boolean; activity: RoomActivity }) {
  const status = roomActivityStatus(activity, userId);
  const joining = feed.action === activity.id;
  const disabled = Boolean(status || feed.action) || !feed.ready;
  const participants = activity.participants ?? [];
  return <View style={[styles.planCard, profileList && styles.profileCard]}>
    {profileList && <View style={styles.profileIcon}><Icon name="calendar" size={20} color={colors.deep} /></View>}
    <Pressable onPress={() => openPlan(activity.id)} accessibilityRole="button"
      accessibilityLabel={`${activity.title}, ${activity.joined_count} bölü ${activity.slots_requested} kontenjan, plan detayları`}
      style={({ pressed }) => [styles.planBody, pressed && ui.pressed]}>
      <Text style={ui.accent}>{`Etkinlik · ${expiresIn(activity.expires_at, feed.now)}`}</Text>
      <Text style={ui.section}>{activity.title}</Text>
      <Text style={ui.meta}>{activity.organizer_name}</Text>
      <ActivityQuotaBar joined={activity.joined_count} slots={activity.slots_requested} />
      <ActivityParticipantsStrip roomId={roomId} participants={participants} joinedCount={activity.joined_count} userId={userId} />
      {status !== '' && <Text style={ui.accent}>{status}</Text>}
    </Pressable>
    {status === '' && <Pressable accessibilityRole="button" accessibilityLabel={`${activity.title} etkinliğine katıl`}
      accessibilityState={{ disabled, busy: joining }} disabled={disabled}
      onPress={() => { void feed.join(activity.id); }}
      style={({ pressed }) => [styles.join, (disabled || pressed) && ui.pressed]}>
      {joining ? <ActivityIndicator color={colors.deep} /> : <Icon name="plus" color={colors.deep} />}
    </Pressable>}
  </View>;
});

export function RoomActivities({ roomId, profileList, feed, userId, openPlan }: PlanCallbacks & { profileList?: boolean }) {
  if (feed.activities.length === 0) return null;
  return <View style={ui.stack}>
    <Text accessibilityRole="header" style={ui.section}>Odadaki etkinlik planları</Text>
    {feed.activities.map((activity) => <RoomActivityCard roomId={roomId} profileList={profileList} key={activity.id} activity={activity}
      userId={userId} feed={feed} openPlan={openPlan} />)}
    {feed.actionError !== '' && <Text accessibilityRole="alert" style={ui.error}>{feed.actionError}</Text>}
  </View>;
}

export function RoomPlanDetails({ roomId, feed, userId, id, goBack, saved = [], onSave }: {
  saved?: string[]; onSave?: (id: string) => void;
  roomId: string; feed: RoomFeedState; userId: string; id: string; goBack: () => void;
}) {
  const [cover, setCover] = useState<{ id: string; image: string }>();
  const [coverError, setCoverError] = useState(false);
  useEffect(() => {
    let active = true;
    setCoverError(false);
    void demoRpc('demo_activity_cover', { target_room_id: roomId, target_activity_id: id })
      .then(image => { if (active && image) setCover({ id, image }); })
      .catch(() => { if (active) setCoverError(true); });
    return () => { active = false; };
  }, [roomId, id]);
  const activity = feed.activities.find((entry) => entry.id === id);
  const status = activity ? roomActivityStatus(activity, userId) : '';
  const participants = activity?.participants ?? [];
  const remaining = activity ? Math.max(0, activity.slots_requested - activity.joined_count) : 0;
  return <View style={ui.stack}>
    <Heading title="Etkinlik planı" onBack={goBack} />
    {activity ? <View style={ui.card}>
      <Text style={ui.accent}>{expiresIn(activity.expires_at, feed.now)}</Text>
      {cover?.id === id && <EventCover value={cover.image} />}
      {coverError && <Text style={ui.meta}>Etkinlik görseli yüklenemedi.</Text>}
      <Text style={ui.title}>{activity.title}</Text>
      {onSave && <Button secondary label={saved.includes(id) ? 'Favorilerden çıkar' : 'Favorilere ekle'} onPress={() => onSave(id)} />}
      <Text style={ui.meta}>{`Düzenleyen · ${activity.organizer_name}`}</Text>
      <ActivityQuotaBar joined={activity.joined_count} slots={activity.slots_requested} />
      <Text style={ui.meta}>{remaining > 0 ? `${remaining} kişilik yer kaldı` : 'Kontenjan doldu'}</Text>
      {activity.details !== '' && <Text style={ui.body}>{activity.details}</Text>}
      <View style={styles.participantsList}>
        <Text style={ui.name}>{`Katılımcılar (${activity.joined_count})`}</Text>
        {participants.length > 0 ? participants.map((person) => (
          <ParticipantRow key={person.user_id} roomId={roomId} person={person} userId={userId} />
        )) : <Text style={ui.meta}>Henüz katılan yok. İlk sen katılabilirsin.</Text>}
      </View>
      {status !== '' ? <Text style={ui.accent}>{status}</Text> :
        feed.action === id ? <ActivityIndicator accessibilityLabel="Katılım kaydediliyor" color={colors.deep} /> :
          feed.ready && !feed.action && <Button label="Etkinliğe katıl" onPress={() => { void feed.join(id); }} />}
      {activity.joined_by_me && (feed.action === `leave:${id}`
        ? <ActivityIndicator accessibilityLabel="Katılım iptal ediliyor" color={colors.deep} />
        : <Button secondary label="Katılımı iptal et" disabled={!feed.ready || Boolean(feed.action)} onPress={() => { void feed.leave(id); }} />)}
      {activity.organizer_id === userId && (feed.action === `cancel:${id}`
        ? <ActivityIndicator accessibilityLabel="Etkinlik iptal ediliyor" color={colors.deep} />
        : <Button secondary label="Etkinliği iptal et" disabled={!feed.ready || Boolean(feed.action)} onPress={() => {
          const confirmCancel = () => {
            void feed.cancel(id).then((ok) => { if (ok) goBack(); });
          };
          if (Platform.OS === 'web') {
            if (window.confirm('Bu etkinlik iptal edilsin mi? Katılımcılar listeden kaldırılır.')) confirmCancel();
            return;
          }
          Alert.alert('Etkinliği iptal et', 'Bu etkinlik silinsin mi? Katılımcılar listeden kaldırılır.', [
            { text: 'Vazgeç', style: 'cancel' },
            { text: 'İptal et', style: 'destructive', onPress: confirmCancel },
          ]);
        }} />)}
      {feed.actionError !== '' && <Text accessibilityRole="alert" style={ui.error}>{feed.actionError}</Text>}
    </View> : feed.pending ? <ActivityIndicator accessibilityLabel="Etkinlik yükleniyor" color={colors.deep} /> :
      <Text style={ui.meta}>{feed.error || 'Bu planın süresi doldu veya plan artık erişilebilir değil.'}</Text>}
  </View>;
}

export function RoomPlanForm({ feed, goBack, canCreate = true }: { feed: RoomFeedState; goBack: () => void; canCreate?: boolean }) {
  const mounted = useRef(false);
  const [image, setImage] = useState('');
  const [title, setTitle] = useState('');
  const [slots, setSlots] = useState('10');
  const [details, setDetails] = useState('');
  const [checked, setChecked] = useState(false);
  const validTitle = Array.from(title.trim()).length >= 3;
  const validSlots = isValidSlotCount(slots);
  const numericSlots = validSlots ? Number(slots) : 10;
  const publishing = feed.action === 'publish';
  const disabled = !canCreate || !feed.ready || Boolean(feed.action);

  const stepSlots = (delta: number) => {
    const next = Math.min(100, Math.max(1, numericSlots + delta));
    if (next !== numericSlots) hapticSelection();
    setSlots(String(next));
  };

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function publish() {
    if (!canCreate) return;
    setChecked(true);
    if (!image || !validTitle || !validSlots || disabled) return;
    if (await feed.publish({ image, title: title.trim(), slots: Number(slots), details: details.trim() }) && mounted.current) goBack();
  }

  const dirty = !publishing && (!!image || !!title.trim() || slots !== '10' || !!details.trim());
  function handleBack() {
    if (!dirty) { goBack(); return; }
    if (Platform.OS === 'web') {
      if (window.confirm('Kaydedilmemiş değişiklikler silinsin mi?')) goBack();
      return;
    }
    Alert.alert('Değişiklikler silinsin mi?', 'Yazdığın plan bilgileri kaydedilmedi.', [
      { text: 'Kal', style: 'cancel' },
      { text: 'Çık', style: 'destructive', onPress: goBack },
    ]);
  }

  return <View style={ui.stack}>
    <Heading title="Etkinlik planla" onBack={handleBack} />
    <View style={ui.card}>
      <PosterPicker value={image} onChange={setImage} disabled={publishing}
        error={checked && !image ? 'Bir afiş veya galeri görseli seç.' : undefined} />
      <Field label="Etkinlik adı" value={title} onChangeText={setTitle} editable={!publishing}
        maxLength={80} placeholder="Örn. Futbol turnuvası" error={checked && !validTitle ? 'En az 3 karakter yaz.' : undefined} />
      <View style={styles.slotBlock}>
        <Text style={ui.name}>Kontenjan (kişi sayısı)</Text>
        <View style={styles.stepper}>
          <Pressable accessibilityRole="button" accessibilityLabel="Kontenjanı azalt"
            disabled={publishing || numericSlots <= 1} onPress={() => stepSlots(-1)}
            style={({ pressed }) => [styles.stepBtn, (publishing || numericSlots <= 1 || pressed) && ui.pressed]}>
            <Icon name="minus" color={colors.deep} size={20} />
          </Pressable>
          <TextInput accessibilityLabel="Kontenjan kişi sayısı" value={slots} onChangeText={setSlots}
            editable={!publishing} keyboardType="number-pad" maxLength={3} style={styles.stepInput} />
          <Pressable accessibilityRole="button" accessibilityLabel="Kontenjanı artır"
            disabled={publishing || numericSlots >= 100} onPress={() => stepSlots(1)}
            style={({ pressed }) => [styles.stepBtn, (publishing || numericSlots >= 100 || pressed) && ui.pressed]}>
            <Icon name="plus" color={colors.deep} size={20} />
          </Pressable>
        </View>
        {checked && !validSlots && <Text accessibilityRole="alert" style={ui.error}>1 ile 100 arasında bir sayı gir.</Text>}
      </View>
      <Field label="Buluşma bilgisi (isteğe bağlı)" value={details} onChangeText={setDetails} editable={!publishing}
        multiline maxLength={300} placeholder="Örn. Yarın 16.00, kampüs sahası" />
      <Text style={ui.meta}>Plan, yayınlandığı andan itibaren 24 saat görünür.</Text>
      {!canCreate && <Text accessibilityRole="alert" style={ui.error}>Etkinlik oluşturmak için gerçek bir Gelsene hesabıyla giriş yapmalısın.</Text>}
      {canCreate && !feed.ready && <Text accessibilityRole="alert" style={ui.meta}>{feed.error || 'Oda bağlantısı kontrol ediliyor…'}</Text>}
      {feed.actionError !== '' && <Text accessibilityRole="alert" style={ui.error}>{feed.actionError}</Text>}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy: publishing }} disabled={disabled}
        onPress={publish} style={({ pressed }) => [ui.primary, (pressed || disabled) && ui.pressed]}>
        {publishing ? <ActivityIndicator color={colors.deep} /> : <Text style={[ui.name, ui.actionText]}>Planı paylaş</Text>}
      </Pressable>
      {canCreate && !feed.ready && feed.error !== '' && <Button label="Bağlantıyı tekrar dene" secondary onPress={feed.refresh} />}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  chat: { flex: 1, gap: 10, padding: 15 },
  roster: { borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 9, gap: 4 },
  rosterHeading: { minHeight: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 7 },
  personStrip: { gap: 8 },
  person: { width: 68, alignItems: 'center', gap: 4 },
  personAvatar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.peach },
  activeDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: '#287A4B', borderColor: colors.white, borderWidth: 1.5, position: 'absolute', bottom: 0, right: 0 },
  stream: { gap: 11, paddingVertical: 5 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  ownMessageRow: { flexDirection: 'row-reverse' },
  messageAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.peach, overflow: 'hidden' },
  messageBubble: { flexShrink: 1 },
  planCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 22, borderWidth: 1, borderColor: colors.peach, backgroundColor: colors.white },
  profileCard: { padding: 16, borderWidth: 0, boxShadow: '0 3px 14px rgba(68,37,20,0.055)' },
  profileIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  planBody: { flex: 1, gap: 4 },
  join: { width: 50, height: 50, justifyContent: 'center', alignItems: 'center', borderRadius: 25, ...ui.actionSurface },
  send: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', ...ui.actionSurface },
  quotaWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  quotaTrack: { flex: 1, height: 7, borderRadius: 4, backgroundColor: colors.peach, overflow: 'hidden' },
  quotaFill: { height: '100%', borderRadius: 4, backgroundColor: colors.orangeControl },
  quotaText: { fontFamily: 'InterSemi', fontSize: 12, color: colors.deep },
  participantsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 },
  avatarStack: { flexDirection: 'row', alignItems: 'center' },
  participantAvatar: { backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 2, borderColor: colors.white },
  participantOverlap: { marginLeft: -8 },
  extraBadge: { backgroundColor: colors.deep },
  extraBadgeText: { color: colors.white },
  participantInitials: { fontFamily: 'InterBold', fontSize: 12, color: colors.ink },
  participantsList: { gap: 8, paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.border },
  participantListRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  slotBlock: { gap: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 6, borderRadius: 24, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  stepBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.peach },
  stepInput: { flex: 1, textAlign: 'center', fontFamily: 'InterBold', fontSize: 20, color: colors.ink, minHeight: 44 },
});
