import { useState } from 'react';
import { BlurView } from 'expo-blur';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { RoomActivity } from './demoRoom/api';
import { photos, listings, social, type Listing } from './demo';
import { Button, Chips, Heading, Icon, ListingRow, SkeletonCard, colors, ui } from './ui';
import { PressableScale } from './PressableScale';
import { motion } from './motion';
import { useReducedMotionLive } from './useReducedMotionLive';

type Filter = 'Tümü' | 'Yaklaşanlar' | 'Geçmiş' | 'Favoriler';
type SampleEvent = { id: string; title: string; date: Date; place: string; image: typeof photos.event; description: string; tag: string; community: boolean; communityName?: string };
const favoriteItems = new Map([...listings, ...social].map(item => [item.id, item]));
const favoriteRed = '#C62828';

export function JoinedEvents({ favorites, onSave, onOpen, campaigns, favoritesPage, loadingFavorites, activities, userId, now, pending, error, retry, openPlan, onBack, onLeave, leavingId }: {
  favorites: string[]; onSave: (id: string) => void; onOpen: (item: Listing) => void;
  campaigns: Listing[]; favoritesPage: boolean; loadingFavorites: boolean;
  activities: RoomActivity[]; userId: string; now: number; pending: boolean; error: string;
  retry: () => void; openPlan: (id: string) => void; onBack: () => void;
  onLeave?: (id: string) => void; leavingId?: string | null;
}) {
  const { height: screenHeight } = useWindowDimensions();
  const reducedMotion = useReducedMotionLive();
  const [filter, setFilter] = useState<Filter>(favoritesPage ? 'Favoriler' : 'Tümü');
  const [group, setGroup] = useState('Tümü');
  const [declined, setDeclined] = useState<string[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<SampleEvent | null>(null);
  const joined = activities.filter((activity) => activity.joined_by_me);
  const eventDate = (dayOffset: number, hour: number, minute = 0) => {
    const date = new Date(now);
    date.setDate(date.getDate() + dayOffset);
    date.setHours(hour, minute, 0, 0);
    return date;
  };
  const samples: SampleEvent[] = [
    { id: 'sample-festival', title: 'Bandırma Gençlik Festivali', date: eventDate(2, 20), place: 'Bandırma Meydanı', image: photos.eventFestival, description: 'Canlı müzik, kampüs toplulukları ve gün boyu süren etkinliklerle Bandırma’da buluşuyoruz.', tag: 'Konser', community: true, communityName: 'Yönetim Bilişim Sistemleri Topluluğu' },
    { id: 'sample-coffee', title: 'Kahve Tadım Atölyesi', date: eventDate(5, 17), place: 'Münferit Coffee', image: photos.eventCoffeeWorkshop, description: 'Farklı çekirdekleri tanıyıp demleme yöntemlerini birlikte deneyeceğimiz samimi bir kahve atölyesi.', tag: 'Atölye', community: true, communityName: 'Kahve ve Gastronomi Topluluğu' },
    { id: 'sample-walk', title: 'Kazdağları Yürüyüşü', date: eventDate(-3, 8), place: 'Bandırma Doğa Kulübü', image: photos.eventHiking, description: 'Doğa kulübüyle kolay tempolu parkurda yürüyüş yaptık. Rahat ayakkabı ve su önerilmişti.', tag: 'Doğa', community: true, communityName: 'Bandırma Doğa Kulübü' },
    { id: 'sample-cinema', title: 'Açık Hava Sineması', date: eventDate(-7, 20, 30), place: 'Bandırma Sahil', image: photos.eventOpenAirCinema, description: 'Sahil etkinlik alanında film gösterimi ve gösterim sonrası kısa bir sohbet düzenlendi.', tag: 'Film gösterimi', community: false },
    { id: 'sample-art', title: 'Resim Atölyesi', date: eventDate(-12, 14), place: 'Kültür Sanat Merkezi', image: photos.eventArtWorkshop, description: 'Temel çizim ve renk çalışmalarıyla herkesin katılabildiği yaratıcı bir atölye gerçekleştirdik.', tag: 'Atölye', community: false },
    { id: 'sample-yoga', title: 'Sahilde Gün Doğumu Yogası', date: eventDate(-16, 7), place: 'Bandırma Sahil', image: photos.eventBeachYoga, description: 'Güne sahilde hafif esneme ve başlangıç seviyesine uygun yoga hareketleriyle başladık.', tag: 'Spor', community: true, communityName: 'Spor ve Sağlıklı Yaşam Topluluğu' },
    { id: 'sample-theatre', title: 'Kampüs Tiyatro Gecesi', date: eventDate(-21, 19), place: 'Üniversite Kültür Salonu', image: photos.eventTheatre, description: 'Öğrenci topluluklarının kısa oyunlarını izleyip ekiplerle tanıştığımız bir tiyatro gecesiydi.', tag: 'Tiyatro', community: true, communityName: 'Tiyatro Topluluğu' },
  ];
  const grouped = favorites.flatMap(id => {
    const item = favoriteItems.get(id) ?? campaigns.find(campaign => campaign.id === id);
    if (!item) return [];
    const section = item.venue ? 'Mekânlar' : item.post ? 'İlanlar' : item.category === 'Etkinlik' ? 'Etkinlikler' : 'Diğer';
    return [{ item, section }];
  });
  const groups = ['Tümü', 'Etkinlikler', 'Mekânlar', 'İlanlar'];
  if (group === 'Diğer' || grouped.some(row => row.section === 'Diğer')) groups.push('Diğer');
  const visible = filter === 'Favoriler' ? grouped.filter(row => group === 'Tümü' || row.section === group) : [];
  const showEvents = group === 'Tümü' || group === 'Etkinlikler';
  const upcomingSamples = samples.filter((event) => event.date.getTime() >= now);
  const pastSamples = samples.filter((event) => event.date.getTime() < now);
  const attending = samples.filter(event => !declined.includes(event.id));
  const organizerEvents = attending.filter((event) => event.community).length + joined.filter((activity) => activity.organizer_id !== userId).length;
  const total = attending.length + joined.length;
  const upcomingVisible = (filter === 'Favoriler' ? upcomingSamples.filter((event) => favorites.includes(event.id)) : upcomingSamples);
  const pastVisible = (filter === 'Favoriler' ? pastSamples.filter((event) => favorites.includes(event.id)) : pastSamples);
  const planVisible = filter === 'Geçmiş' ? [] : filter === 'Favoriler' ? activities.filter((activity) => favorites.includes(activity.id)) : joined;
  const showUpcoming = filter !== 'Geçmiş';
  const showPast = filter === 'Tümü' || filter === 'Geçmiş' || filter === 'Favoriler';
  const count = (showUpcoming ? upcomingVisible.length + planVisible.length : 0) + (showPast ? pastVisible.length : 0);

  return <View style={ui.stack}>
    <Heading title={favoritesPage ? 'Favorilerim' : 'Etkinliklerim'} onBack={onBack} />
    {favoritesPage ? <Chips options={groups} selected={group} onSelect={setGroup} wrap /> : <>
    <View style={styles.filters} accessibilityRole="tablist">
      {(['Tümü', 'Yaklaşanlar', 'Geçmiş'] as const).map((item) => {
        const selected = filter === item;
        return <PressableScale key={item} accessibilityRole="tab" accessibilityLabel={item} accessibilityState={{ selected }}
          onPress={() => setFilter(item)} scrollSafe instantFeedback haptic="selection" scaleTo={motion.chip} style={[styles.filter, selected && styles.filterSelected]}>
          <Text style={[styles.filterText, selected && styles.filterTextSelected]}>{item}</Text>
        </PressableScale>;
      })}
    </View>
    <View style={styles.summary}>
      <Summary icon="calendar" title="Toplam katılım" value={`${total} etkinlik`} />
      <Summary icon="users" title="Topluluk Etkinliği" value={`${organizerEvents} etkinlik`} />
    </View>
    </>}
    {visible.map(({ item }) => <ListingRow key={item.id} item={item} onOpen={onOpen} />)}
    {!showEvents ? (!visible.length && !loadingFavorites && <View style={styles.empty}>
      <View style={styles.emptyIcon}><Icon name="heart" size={25} color={colors.deep} /></View>
      <Text style={ui.name}>Henüz bir şey kaydetmedin</Text>
      <Text style={[ui.meta, styles.emptyCopy]}>Kalbe dokunarak favorilerine ekleyebilirsin.</Text>
    </View>) : error && !favoritesPage ? <View style={ui.card}><Text accessibilityRole="alert" style={ui.error}>{error}</Text><Button label="Tekrar dene" secondary onPress={retry} /></View> : (favoritesPage ? loadingFavorites : pending) ?
      <><SkeletonCard lines={2} /><SkeletonCard lines={2} /></> : <>
        {showUpcoming && (upcomingVisible.length + planVisible.length > 0) && <EventSection title={filter === 'Favoriler' ? 'Yaklaşan favoriler' : 'Yaklaşan Etkinlikler'} count={upcomingVisible.length + planVisible.length}>
          {planVisible.map((activity) => {
          const expires = Math.max(0, Math.ceil((Date.parse(activity.expires_at) - now) / 60000));
          const remaining = expires >= 60 ? `${Math.floor(expires / 60)} sa kaldı` : `${expires} dk kaldı`;
          const busy = leavingId === activity.id;
          return <View key={activity.id} style={styles.eventCard}>
            <View style={styles.eventMain}>
            <PressableScale accessibilityRole="button" accessibilityLabel={`${activity.title}, plan ayrıntıları`}
              onPress={() => openPlan(activity.id)} scrollSafe instantFeedback haptic="light" scaleTo={motion.card} style={styles.eventCopy}>
              <View style={styles.eventArt}><Icon name="calendar" size={22} color={colors.deep} /></View>
              <View style={ui.flex}>
                <Text numberOfLines={2} style={styles.eventTitle}>{activity.title}</Text>
                <Text numberOfLines={2} style={ui.meta}>{activity.organizer_name} · {activity.joined_count}/{activity.slots_requested} katıldı</Text>
                <View style={styles.status}><Icon name="clock" size={13} color={colors.deep} /><Text style={styles.statusText}>{remaining}</Text></View>
              </View>
            </PressableScale>
            <View style={styles.eventRight}>
              {activity.joined_by_me && <View style={styles.joinedBadge}><Text style={styles.joinedText}>Katıldın</Text></View>}
            </View>
            </View>
            <Button secondary label={favorites.includes(activity.id) ? 'Favorilerden çıkar' : 'Favorilere ekle'} onPress={() => onSave(activity.id)} />
            {onLeave && activity.joined_by_me && <Button secondary label={busy ? 'İptal ediliyor…' : 'Katılımı iptal et'} disabled={busy} onPress={() => onLeave(activity.id)} />}
          </View>;
          })}
          {upcomingVisible.map((event) => <SampleEventCard key={event.id} event={event} now={now}
            declined={declined.includes(event.id)} onToggle={() => {
              setDeclined(ids => ids.includes(event.id) ? ids.filter(id => id !== event.id) : [...ids, event.id]);
            }}
            open={() => setSelectedEvent(event)} />)}
        </EventSection>}
        {showPast && pastVisible.length > 0 && <EventSection title={filter === 'Favoriler' ? 'Geçmiş favoriler' : 'Geçmiş Etkinlikler'} count={pastVisible.length}>
          {pastVisible.map((event) => <SampleEventCard key={event.id} event={event} now={now}
            open={() => setSelectedEvent(event)} />)}
        </EventSection>}
        {!visible.length && !count && <View style={styles.empty}>
          <View style={styles.emptyIcon}><Icon name={filter === 'Favoriler' ? 'heart' : 'calendar'} size={25} color={colors.deep} /></View>
          <Text style={ui.name}>{filter === 'Favoriler' ? 'Henüz favorin yok' : 'Henüz katıldığın bir plan yok'}</Text>
          <Text style={[ui.meta, styles.emptyCopy]}>{filter === 'Favoriler' ? 'Favori olarak işaretlediğin etkinlikler burada listelenir.' : 'Katıldığın oda planları burada listelenir.'}</Text>
        </View>}
      </>}
    <Modal visible={selectedEvent !== null} transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={() => setSelectedEvent(null)}>
      <View style={styles.modalBackdrop}>
        <BlurView intensity={38} tint="light" style={StyleSheet.absoluteFill} />
        <Pressable accessibilityRole="button" accessibilityLabel="Etkinlik ayrıntılarını kapat" style={styles.dismissLayer} onPress={() => setSelectedEvent(null)} />
        <Pressable style={[styles.detailCard, { height: Math.min(screenHeight * 0.66, 580) }]} onPress={(event) => event.stopPropagation()}>
          {selectedEvent && <>
            <View style={styles.detailImageWrap}>
              <Image source={selectedEvent.image} style={[styles.detailImage, { height: Math.min(screenHeight * 0.2, 155) }]} />
              <PressableScale accessibilityRole="button" accessibilityLabel="Etkinlik ayrıntılarını kapat" onPress={() => setSelectedEvent(null)} scrollSafe instantFeedback haptic="selection" style={styles.closeButton}>
                <Icon name="x" size={20} color={colors.ink} />
              </PressableScale>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.detailContent}>
              <View style={ui.between}>
                <Text accessibilityRole="header" style={[ui.section, ui.flex]}>{selectedEvent.title}</Text>
                {selectedEvent.date.getTime() >= now && (() => {
                  const isFavorite = favorites.includes(selectedEvent.id);
                  return <PressableScale accessibilityRole="button" accessibilityLabel={isFavorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                    accessibilityState={{ selected: isFavorite }}
                    onPress={() => onSave(selectedEvent.id)}
                    scrollSafe instantFeedback haptic="selection" scaleTo={motion.tile} style={[styles.detailFavorite, isFavorite && styles.detailFavoriteSelected]}>
                    {isFavorite ? <Ionicons name="heart" size={21} color={favoriteRed} /> : <Icon name="heart" size={21} color={colors.deep} />}
                  </PressableScale>;
                })()}
              </View>
              <View style={styles.detailTags}>
                <View style={styles.categoryTag}><Text style={styles.categoryTagText}>{selectedEvent.tag}</Text></View>
                {selectedEvent.community && <View style={styles.communityTag}><Icon name="users" size={12} color={colors.deep} /><Text style={styles.categoryTagText}>Topluluk</Text></View>}
              </View>
              <Text style={ui.body}>{selectedEvent.description}</Text>
              <View style={styles.detailDivider} />
              {selectedEvent.communityName && <>
                <View style={styles.detailInfoRow}><Icon name="users" size={18} color={colors.deep} /><View><Text style={ui.meta}>Topluluk</Text><Text style={ui.name}>{selectedEvent.communityName}</Text></View></View>
                <View style={styles.detailDivider} />
              </>}
              <View style={styles.detailInfoRow}><Icon name="calendar" size={18} color={colors.deep} /><View><Text style={ui.meta}>Tarih</Text><Text style={ui.name}>{selectedEvent.date.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })} · {selectedEvent.date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</Text></View></View>
              <View style={styles.detailDivider} />
              <View style={styles.detailInfoRow}><Icon name="map-pin" size={18} color={colors.deep} /><View><Text style={ui.meta}>Konum</Text><Text style={ui.name}>{selectedEvent.place}</Text></View></View>
            </ScrollView>
          </>}
        </Pressable>
      </View>
    </Modal>
  </View>;
}

function EventSection({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return <View style={styles.eventSection}>
    <View style={ui.between}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.count}>{count} etkinlik</Text>
    </View>
    <View style={styles.sectionCards}>{children}</View>
  </View>;
}

function SampleEventCard({ event, declined, onToggle, now, open }: {
  declined?: boolean; onToggle?: () => void;
  event: SampleEvent; now: number; open: () => void;
}) {
  const dateLabel = event.date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const timeLabel = event.date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const past = event.date.getTime() < now;
  return <View style={styles.eventCard}>
    <View style={styles.sampleMain}>
      <PressableScale accessibilityRole="button" accessibilityLabel={event.title} onPress={open} scrollSafe instantFeedback haptic="light" scaleTo={motion.card} style={styles.photoArea}>
        <Image source={event.image} style={styles.eventPhoto} />
      </PressableScale>
      <View style={ui.flex}>
      <PressableScale accessibilityRole="button" accessibilityLabel={`${event.title}, kısa açıklamayı aç`}
        onPress={open} scrollSafe instantFeedback haptic="light" scaleTo={motion.card} style={styles.sampleCopy}>
        <View>
          <Text numberOfLines={2} style={styles.eventTitle}>{event.title}</Text>
          <View style={styles.metadata}><Icon name="calendar" size={13} color={colors.muted} /><Text style={styles.metadataText}>{dateLabel} · {timeLabel}</Text></View>
          <View style={styles.metadata}><Icon name="map-pin" size={13} color={colors.muted} /><Text numberOfLines={2} style={styles.metadataText}>{event.place}</Text></View>
        </View>
      </PressableScale>
      <View style={styles.eventRight}>
        {past ? <View style={[styles.joinedBadge, styles.pastBadge]}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#339773' }} />
          <Text style={[styles.joinedText, styles.pastBadgeText]}>Katıldım</Text>
        </View> : <PressableScale accessibilityRole="switch" accessibilityState={{ checked: !declined }}
          accessibilityLabel={`${event.title} · ${declined ? 'Katılmıyorum' : 'Katılıyorum'}`}
          accessibilityHint="Katılım durumunu değiştir" onPress={onToggle}
          scrollSafe instantFeedback haptic="selection" scaleTo={motion.chip} style={styles.joinedBadge}>
          <Text style={[styles.joinedText, declined && styles.declinedText]}>{declined ? 'Katılmıyorum' : 'Katılıyorum'}</Text>
          <View style={[styles.track, declined && styles.trackOff]}><View style={styles.thumb} /></View>
        </PressableScale>}
      </View>
      </View>
    </View>
  </View>;
}

function Summary({ icon, title, value }: { icon: 'calendar' | 'users'; title: string; value: string }) {
  return <View style={styles.summaryItem}>
    <View style={styles.summaryIcon}><Icon name={icon} size={18} color={colors.deep} /></View>
    <View ><Text style={ui.meta}>{title}</Text><Text style={styles.summaryValue}>{value}</Text></View>
  </View>;
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', padding: 4, backgroundColor: '#F3ECE7', borderRadius: 26 },
  filter: { flexGrow: 1, flexShrink: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 22 },
  filterSelected: { backgroundColor: colors.white, boxShadow: '0 2px 6px rgba(71,35,15,0.12)' },
  filterText: { flexShrink: 1, textAlign: 'center', fontFamily: 'InterSemi', fontSize: 12, color: colors.muted },
  filterTextSelected: { color: colors.deep },
  summary: { flexDirection: 'row', gap: 10 },
  summaryItem: { flex: 1, alignItems: 'flex-start', gap: 6, padding: 14, borderRadius: 22, backgroundColor: colors.white },
  summaryIcon: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: colors.peach },
  summaryValue: { fontFamily: 'InterBold', fontSize: 18, color: colors.ink },
  count: { overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14, backgroundColor: colors.peach, color: colors.deep, fontFamily: 'InterSemi', fontSize: 12 },
  eventCard: { position: 'relative', padding: 12, borderRadius: 24, backgroundColor: colors.white, boxShadow: '0 2px 9px rgba(25,25,29,0.06)', gap: 8 },
  eventSection: { gap: 10 },
  sectionCards: { gap: 8 },
  sectionTitle: { fontFamily: 'InterBold', fontSize: 18, color: colors.ink },
  eventMain: { gap: 8 },
  eventCopy: { minWidth: 0, minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 10 },
  sampleMain: { flexDirection: 'row', gap: 12 },
  sampleCopy: { paddingTop: 3, paddingBottom: 4 },
  photoArea: { width: '27%', borderRadius: 16, overflow: 'hidden' },
  eventPhoto: { width: '100%', height: '100%', position: 'absolute' },
  metadata: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metadataText: { fontFamily: 'Inter', fontSize: 12, lineHeight: 17, color: colors.muted, flexShrink: 1 },
  eventArt: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: colors.peach },
  eventTitle: { fontFamily: 'InterBold', fontSize: 15, lineHeight: 20, color: colors.ink },
  status: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  statusText: { fontFamily: 'InterSemi', fontSize: 12, color: colors.deep },
  eventRight: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginBottom: -6 },
  joinedBadge: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: { width: 34, height: 20, padding: 3, borderRadius: 10, backgroundColor: colors.orangeControl, alignItems: 'flex-end' },
  trackOff: { backgroundColor: '#8996A9', alignItems: 'flex-start' },
  thumb: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.white },
  declinedText: { color: '#365686' },
  joinedText: { fontFamily: 'InterSemi', fontSize: 13, color: colors.deep },
  pastBadge: { minHeight: 36, paddingHorizontal: 6 },
  pastBadgeText: { color: '#24765C' },
  empty: { alignItems: 'center', gap: 9, padding: 24, borderRadius: 22, backgroundColor: colors.white },
  emptyIcon: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center', borderRadius: 18, backgroundColor: colors.peach },
  emptyCopy: { textAlign: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#19191D30' },
  dismissLayer: { ...StyleSheet.absoluteFill },
  detailCard: { width: '86%', maxWidth: 460, borderRadius: 24, padding: 12, backgroundColor: colors.white, overflow: 'hidden', boxShadow: '0 8px 28px rgba(25,25,29,0.18)' },
  detailImageWrap: { position: 'relative' },
  detailImage: { width: '100%', height: 155, borderRadius: 16 },
  closeButton: { position: 'absolute', right: 10, top: 10, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: colors.white },
  detailContent: { gap: 9, paddingTop: 10, paddingHorizontal: 2, paddingBottom: 4 },
  detailFavorite: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: colors.paper },
  detailFavoriteSelected: { backgroundColor: '#FCE8E8' },
  detailTags: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  categoryTag: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 13, backgroundColor: colors.peach },
  communityTag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 13, backgroundColor: colors.paper },
  categoryTagText: { fontFamily: 'InterSemi', fontSize: 12, color: colors.deep },
  detailDivider: { height: 1, backgroundColor: colors.border },
  detailInfoRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
