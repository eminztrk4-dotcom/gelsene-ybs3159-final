import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { photos } from './demo';
import type { RoomActivity } from './demoRoom/api';
import type { RoomFeedState } from './demoRoom/useRoomFeed';
import { RoomActivityCard } from './demoRoom/RoomGlobal';
import { Button, Heading, Icon, colors, ui } from './ui';
import { PressableScale } from './PressableScale';
import { motion } from './motion';
import Animated, { FadeIn, FadeInRight } from 'react-native-reanimated';
import { useReducedMotionLive } from './useReducedMotionLive';

const events = [
  { id: 'hosted-game', title: 'YBST – Oyun Gecesi', date: '24 Ara, Çar', time: '20:00', place: 'YBST Kulüp Odası', attendees: 18, attended: 16, likes: 14, image: photos.eventGameNight, comments: [{ name: 'Deniz', text: 'Takım oyunları çok eğlenceliydi!' }, { name: 'Ece', text: 'Bir dahaki sefere yine geliyorum.' }] },
  { id: 'hosted-coffee', title: 'YBST – Kampüste Kahve Molası', date: '12 Ara, Cum', time: '16:00', place: 'Merkez Kampüs Kafe', attendees: 26, attended: 22, likes: 19, image: photos.eventCoffeeWorkshop, comments: [{ name: 'Sena', text: 'Güzel sohbet ve kahve için teşekkürler.' }, { name: 'Arda', text: 'Mekân çok güzeldi.' }] },
  { id: 'hosted-cinema', title: 'YBST – Sinema Etkinliği', date: '20 Ara, Cts', time: '19:30', place: 'Bandırma AVM Cinemax', attendees: 40, attended: 35, likes: 28, image: photos.eventOpenAirCinema, comments: [{ name: 'Zeynep', text: 'Çok keyifli bir akşamdı, tekrarını yapalım!' }, { name: 'Mert', text: 'Film seçimi harikaydı.' }, { name: 'Elif', text: 'Yeni etkinliği sabırsızlıkla bekliyorum.' }] },
  { id: 'hosted-career', title: 'YBST – Kariyer ve Teknoloji Sohbeti', date: '8 Ara, Pzt', time: '18:30', place: 'Üniversite Konferans Salonu', attendees: 34, attended: 30, likes: 24, image: photos.eventCareerTech, comments: [{ name: 'Ayşe', text: 'Kariyer önerileri çok faydalı oldu.' }, { name: 'Can', text: 'Konuşmacıları yeniden dinlemek isteriz.' }] },
];

function StatTile({ icon, value, label, compact }: { icon: 'users' | 'check' | 'heart'; value: number; label: string; compact: boolean }) {
  return <View style={[styles.statTile, compact && styles.fullTile]}>
    <View style={styles.tileIcon}><Icon name={icon} size={20} color={colors.deep} /></View>
    <View style={styles.tileCopy}><Text style={styles.tileValue}>{value}</Text><Text style={styles.metricLabel}>{label}</Text></View>
  </View>;
}

export function HostedEvents({ onBack, roomId, activities, feed, userId, openPlan, saved = [], onSave }: {
  saved?: string[]; onSave?: (id: string) => void;
  onBack: () => void;
  roomId?: string | null;
  activities?: RoomActivity[];
  feed?: RoomFeedState;
  userId?: string;
  openPlan?: (id: string) => void;
}) {
  const reducedMotion = useReducedMotionLive();
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const panelWidth = Math.min(width - Math.max(24, insets.left) - Math.max(24, insets.right), 360) - 40;
  const compact = panelWidth / fontScale < 300;
  const ringDiameter = Math.min(panelWidth, 104 * fontScale);
  const modalInsets = { paddingTop: Math.max(24, insets.top), paddingBottom: Math.max(24, insets.bottom), paddingLeft: Math.max(24, insets.left), paddingRight: Math.max(24, insets.right) };
  const [statsEvent, setStatsEvent] = useState<(typeof events)[number] | null>(null);
  const [commentsEvent, setCommentsEvent] = useState<(typeof events)[number] | null>(null);

  const closePanel = () => { setStatsEvent(null); setCommentsEvent(null); };

  return <View style={ui.stack}>
    <Heading title="Düzenlediğim Etkinlikler" onBack={onBack} />
    {roomId && feed && userId && openPlan && activities && activities.length > 0 && <View style={ui.stack}>
      <Text accessibilityRole="header" style={ui.section}>Aktif oda etkinliklerim</Text>
      {activities.map((activity) => <View key={activity.id} style={ui.stack}>
        <RoomActivityCard roomId={roomId} profileList activity={activity}
          userId={userId} feed={feed} openPlan={openPlan} />
        {onSave && <Button secondary label={saved.includes(activity.id) ? 'Favorilerden çıkar' : 'Favorilere ekle'} onPress={() => onSave(activity.id)} />}
      </View>)}
    </View>}
    {events.map((event) => <View key={event.id} style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.imageWrap}>
          <Image source={event.image} style={styles.image} />
          <View style={styles.organizer}><Icon name="users" size={12} color={colors.ink} /><Text style={styles.organizerText}>YBST</Text></View>
        </View>
        <View style={styles.eventInfo}>
          <View style={styles.eventHeading}>
            <Text style={styles.title}>{event.title}</Text>
            <View style={styles.done}><Icon name="check" size={13} color={colors.muted} /><Text style={styles.doneText}>Bitti</Text></View>
          </View>
          <View style={styles.metaRow}>
            <Icon name="calendar" size={14} color={colors.deep} /><Text style={styles.metaEmphasis}>{event.date}</Text>
            <Icon name="clock" size={14} color={colors.deep} /><Text style={styles.metaEmphasis}>{event.time}</Text>
          </View>
          <View style={[styles.metaRow, styles.locationRow]}><Icon name="map-pin" size={14} color={colors.deep} /><Text numberOfLines={1} style={styles.metaEmphasis}>{event.place}</Text></View>
        </View>
      </View>
      <View style={styles.cardFooter}>
        <View style={styles.attendees}><Icon name="users" size={16} color={colors.muted} /><Text style={styles.attendeeText}>{event.attendees} Katılımcı</Text></View>
        <PressableScale accessibilityRole="button" accessibilityLabel={`${event.title} istatistiklerini görüntüle`}
          onPress={() => setStatsEvent(event)} scrollSafe instantFeedback haptic="selection" scaleTo={motion.chip} style={styles.stats}>
          <Icon name="bar-chart-2" size={15} color="#C9360A" /><Text style={styles.statsText}>İstatistikler</Text>
        </PressableScale>
      </View>
    </View>)}
    <Modal visible={statsEvent !== null} transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={closePanel}>
      <View style={[styles.modalBackdrop, modalInsets]}>
        <Pressable accessibilityRole="button" accessibilityLabel="İstatistikleri kapat" style={StyleSheet.absoluteFill} onPress={closePanel} />
        {statsEvent && <Animated.View style={styles.statsPanel}>
        {!commentsEvent && <>
          {(() => {
            const participation = Math.round(statsEvent.attended / statsEvent.attendees * 100);
            const absence = 100 - participation;
            return <>
          <View style={styles.statsHeading}>
            <View style={styles.statsIcon}><Icon name="bar-chart-2" size={19} color={colors.deep} /></View>
            <PressableScale accessibilityRole="button" accessibilityLabel="Kapat" onPress={closePanel} scrollSafe instantFeedback haptic="selection" style={styles.closeButton}><Icon name="x" size={18} color={colors.muted} /></PressableScale>
          </View>
          <ScrollView style={styles.panelScroll} contentContainerStyle={styles.panelContent}>
          <Text style={styles.panelTitle}>Etkinlik istatistikleri</Text>
          <Text style={styles.panelSubtitle}>{statsEvent.title}</Text>
          <View style={styles.metricGrid}>
            <StatTile icon="users" value={statsEvent.attendees} label="Katılıyorum" compact={compact} />
            <StatTile icon="check" value={statsEvent.attended} label="Katılım sağladı" compact={compact} />
            <StatTile icon="heart" value={statsEvent.likes} label="Beğeni" compact={compact} />
            <PressableScale accessibilityRole="button" accessibilityLabel={`${statsEvent.comments.length} yorumu görüntüle`}
              onPress={() => { setCommentsEvent(statsEvent); }} scrollSafe instantFeedback haptic="selection" scaleTo={motion.tile} style={[styles.statTile, compact && styles.fullTile]}>
              <View style={styles.tileIcon}><Icon name="message-circle" size={20} color={colors.deep} /></View>
              <View style={styles.tileCopy}><Text style={styles.tileValue}>{statsEvent.comments.length}</Text><Text style={styles.metricLabel}>Yorum</Text></View>
            </PressableScale>
          </View>
          <Text style={styles.distributionTitle}>Katılımcı dağılımı</Text>
          <View accessible accessibilityLabel={`Katılım oranı yüzde ${participation}`} style={{ height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: '#FFD0BF', flexDirection: 'row' }}><View style={{ width: `${participation}%`, backgroundColor: colors.orangeControl }} /></View>
          <View style={[styles.distributionRow, compact && styles.distributionColumn]}>
            <View style={styles.ringFigure}>
            <View style={[styles.progressRing, { width: ringDiameter, height: ringDiameter }]}>
              <View style={styles.ringCenter}>
                <Text style={styles.ringPercent}>{participation}%</Text>
                <Text style={styles.ringCaption}>katılım</Text>
              </View>
            </View>
            <Text style={styles.ringLabel}>Katılım oranı</Text>
            </View>
            <View style={[styles.legend, compact && styles.fullLegend]}>
              <View style={styles.legendRow}><View style={styles.legendDot} /><Text style={styles.legendText}>Katıldı</Text><Text style={styles.legendValue}>{participation}% ({statsEvent.attended})</Text></View>
              <View style={styles.legendRow}><View style={[styles.legendDot, styles.absentDot]} /><Text style={styles.legendText}>Katılmadı</Text><Text style={styles.legendValue}>{absence}% ({statsEvent.attendees - statsEvent.attended})</Text></View>
            </View>
          </View>
          </ScrollView>
            </>;
          })()}
        </>}
        {commentsEvent && <Animated.View entering={reducedMotion ? FadeIn.duration(100) : FadeInRight.duration(320).easing(motion.out).withInitialValues({ opacity: 0, transform: [{ translateX: 18 }] })} style={{ flexShrink: 1, gap: 10 }}>
          <View style={styles.statsHeading}>
            <PressableScale accessibilityRole="button" accessibilityLabel="İstatistiklere dön" onPress={() => setCommentsEvent(null)} haptic="selection" style={styles.closeButton}><Icon name="arrow-left" size={20} color={colors.deep} /></PressableScale>
            <PressableScale accessibilityRole="button" accessibilityLabel="Kapat" onPress={closePanel} scrollSafe instantFeedback haptic="selection" style={styles.closeButton}><Icon name="x" size={18} color={colors.muted} /></PressableScale>
          </View>
          <ScrollView style={styles.panelScroll} contentContainerStyle={styles.panelContent}>
          <Text style={styles.panelTitle}>Yorumlar</Text>
          <Text style={styles.panelSubtitle}>{commentsEvent.title}</Text>
          {commentsEvent.comments.map((comment, index) => <View key={`${comment.name}-${index}`} style={styles.commentRow}>
            <View style={styles.commentAvatar}><Text style={styles.commentInitial}>{comment.name.slice(0, 1)}</Text></View>
            <View style={ui.flex}><Text style={styles.commentName}>{comment.name}</Text><Text style={styles.commentText}>{comment.text}</Text></View>
          </View>)}
          </ScrollView>
        </Animated.View>}
        </Animated.View>}
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  card: { padding: 10, gap: 8, borderRadius: 22, backgroundColor: colors.white, boxShadow: '0 3px 12px rgba(25,25,29,0.08)' },
  cardTop: { flexDirection: 'row', gap: 10, minHeight: 106 },
  imageWrap: { width: '30%', minHeight: 106, position: 'relative', overflow: 'hidden', borderRadius: 16, backgroundColor: colors.peach },
  image: { width: '100%', height: '100%', position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  organizer: { position: 'absolute', top: 6, left: 6, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 10, backgroundColor: '#FFFFFFE8' },
  organizerText: { fontFamily: 'InterSemi', fontSize: 12, color: colors.ink },
  eventInfo: { flex: 1, minWidth: 0, gap: 5 },
  eventHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 },
  title: { flex: 1, fontFamily: 'InterBold', fontSize: 15, lineHeight: 20, color: '#17171B' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 14, backgroundColor: '#EFEDEF' },
  doneText: { fontFamily: 'InterSemi', fontSize: 12, color: colors.muted },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  locationRow: { marginTop: 2 },
  metaEmphasis: { flexShrink: 1, fontFamily: 'InterSemi', fontSize: 12, color: '#302D32' },
  cardFooter: { minHeight: 44, flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderColor: '#F1ECE9', paddingTop: 6 },
  attendees: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  attendeeText: { fontFamily: 'InterSemi', fontSize: 12, color: '#242329' },
  stats: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, borderWidth: 1, borderColor: '#F5D4C8', borderRadius: 18, backgroundColor: '#FFF0E9' },
  statsText: { flexShrink: 1, fontFamily: 'InterSemi', fontSize: 12, color: '#A92E0A' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#19191D55' },
  statsPanel: { width: '100%', maxWidth: 360, maxHeight: '100%', flexShrink: 1, padding: 20, borderRadius: 24, backgroundColor: colors.white, gap: 10, boxShadow: '0 8px 28px rgba(25,25,29,0.2)' },
  panelScroll: { flexShrink: 1 },
  panelContent: { gap: 10 },
  statsHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statsIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.peach },
  closeButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24, backgroundColor: colors.paper },
  panelTitle: { fontFamily: 'InterBold', fontSize: 18, color: colors.ink },
  panelSubtitle: { fontFamily: 'Inter', fontSize: 13, color: colors.muted },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  statTile: { flexBasis: '48%', flexGrow: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 9, padding: 10, borderRadius: 18, backgroundColor: '#FFF0EC' },
  fullTile: { flexBasis: '100%' },
  tileCopy: { flex: 1, minWidth: 0 },
  tileIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20, backgroundColor: '#FFE2D7' },
  tileValue: { fontFamily: 'InterBold', fontSize: 19, lineHeight: 23, color: colors.ink },
  metricLabel: { fontFamily: 'Inter', fontSize: 13, color: colors.muted },
  distributionTitle: { marginTop: 6, fontFamily: 'InterBold', fontSize: 15, color: colors.ink },
  distributionRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 2 },
  distributionColumn: { flexDirection: 'column' },
  ringFigure: { alignItems: 'center', gap: 6, maxWidth: '100%' },
  progressRing: { alignItems: 'center', justifyContent: 'center', borderRadius: 999, padding: 6, backgroundColor: colors.peach, borderWidth: 1.5, borderColor: colors.orangeControl },
  ringCenter: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', borderRadius: 999, backgroundColor: '#FFF8F5' },
  ringPercent: { fontFamily: 'InterBold', fontSize: 20, color: colors.deep },
  ringCaption: { fontFamily: 'InterSemi', fontSize: 12, color: colors.muted },
  ringLabel: { fontFamily: 'Inter', fontSize: 12, textAlign: 'center', color: colors.muted },
  legend: { flex: 1, gap: 12 },
  fullLegend: { flex: 0, alignSelf: 'stretch' },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.orange },
  absentDot: { backgroundColor: '#FFD0BF' },
  legendText: { flex: 1, fontFamily: 'InterSemi', fontSize: 12, color: colors.ink },
  legendValue: { flexShrink: 1, fontFamily: 'InterSemi', fontSize: 12, color: colors.ink },
  commentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 11, borderRadius: 15, backgroundColor: colors.paper },
  commentAvatar: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 17, backgroundColor: colors.peach },
  commentInitial: { fontFamily: 'InterBold', fontSize: 14, color: colors.deep },
  commentName: { fontFamily: 'InterSemi', fontSize: 12, color: colors.ink },
  commentText: { marginTop: 2, fontFamily: 'Inter', fontSize: 12, lineHeight: 17, color: colors.muted },
});
