import { EmptyInbox } from '../EmptyInbox';
import type { ReactNode } from 'react';
import { PeachBackdrop } from '../PeachBackdrop';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ProfileAvatar, showProfilePhoto, useRoomPersonPhoto } from '../profilePhoto';
import { PressableScale } from '../PressableScale';
import { motion } from '../motion';
import { Heading, Icon, IconButton, colors, ui } from '../ui';
import type { RoomPerson } from './api';
import type { RoomInboxState } from './useRoomInbox';

function messageTime(value: string, locale: string) {
  const date = new Date(value);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
}

export function RoomInbox({ roomId, previews, locale, inbox, userId, openPeople, openThread, openGlobal, businessTab, setBusinessTab, businessInbox }: {
  businessTab: boolean; setBusinessTab: (value: boolean) => void; businessInbox: ReactNode;
  roomId: string; previews: boolean; locale: string; inbox: RoomInboxState; userId: string;
  openPeople: () => void; openThread: (person: RoomPerson) => void; openGlobal: () => void;
}) {
  return <View style={ui.stack}>
    <Heading title="Mesajlar" action={<View style={ui.row}>{Platform.OS === 'web' &&
      <IconButton icon={inbox.soundEnabled ? 'volume-2' : 'volume-x'}
        label={inbox.soundEnabled ? 'Mesaj sesini kapat' : 'Mesaj sesini aç'}
        selected={inbox.soundEnabled} onPress={inbox.toggleSound} />}
      <IconButton icon="edit" label="Yeni sohbet başlat" onPress={openPeople} />
    </View>} />
    <PressableScale accessibilityRole="button" scrollSafe haptic="light" scaleTo={motion.card}
      onPress={openGlobal} style={[ui.card, styles.row, styles.global]}>
      <PeachBackdrop />
      <View style={styles.groupIcon}><Icon name="users" size={25} color={colors.deep} /></View>
      <View style={[ui.flex, ui.field]}>
        <Text style={ui.section}>Genel sohbet</Text>
        <Text style={ui.meta}>Oda mesajları ve planlar</Text>
      </View>
      <View style={styles.arrow}><Icon name="arrow-up-right" size={19} color={colors.deep} /></View>
    </PressableScale>
    <View accessibilityRole="tablist" style={styles.tabs}>
      {['Özel mesajlar', 'İşletmeler'].map((label, index) => {
        const selected = businessTab === (index === 1);
        return <Pressable key={label} accessibilityRole="tab" aria-selected={selected} accessibilityState={{ selected }}
          onPress={() => setBusinessTab(index === 1)} style={[styles.tab, selected && styles.selected]}>
          <Icon name={index ? 'briefcase' : 'message-circle'} size={16} color={selected ? colors.deep : colors.muted} />
          <Text style={[ui.accent, styles.tabLabel, !selected && { color: colors.muted }]}>{label}</Text>
        </Pressable>;
      })}
    </View>
    {businessTab ? businessInbox : <>
    {inbox.threads.length === 0 && <EmptyInbox onPress={openPeople} />}
    {inbox.threads.map(({ person, latest, unread }) => (
      <RoomInboxEntry key={person.user_id} roomId={roomId} person={person} latest={latest} unread={unread}
        previews={previews} locale={locale} userId={userId} openThread={openThread} />
    ))}
    </>}
  </View>;
}

function RoomInboxEntry({ roomId, person, latest, unread, previews, locale, userId, openThread }: {
  roomId: string; person: RoomPerson; latest: RoomInboxState['threads'][number]['latest']; unread: number;
  previews: boolean; locale: string; userId: string; openThread: (person: RoomPerson) => void;
}) {
  const photo = useRoomPersonPhoto(person.user_id, roomId);
  return <View style={[ui.card, styles.row, unread > 0 && styles.newRow]}>
    <Pressable accessibilityRole="button" accessibilityLabel={person.display_name + (photo ? ' fotoğrafını büyüt' : ' ile sohbeti aç')}
      onPress={() => { if (photo) showProfilePhoto(photo, person.display_name); else openThread(person); }}
      onLongPress={() => { if (photo) showProfilePhoto(photo, person.display_name); }} delayLongPress={450} style={ui.avatar}>
      <ProfileAvatar uri={photo} size={46} name={person.display_name} />
    </Pressable>
    <PressableScale accessibilityRole="button" scrollSafe haptic="selection" scaleTo={motion.card}
      accessibilityLabel={`${person.display_name}${unread ? `, ${unread} yeni mesaj` : ''}${latest && previews ? `, ${latest.body}` : ''}`}
      onPress={() => openThread(person)} style={styles.rowBody}>
      <View style={styles.preview}>
        <Text style={ui.name} numberOfLines={1}>{person.display_name}</Text>
        {latest && <Text numberOfLines={1} style={unread ? styles.unreadPreview : ui.meta}>
          {previews ? (latest.sender_id === userId ? 'Sen: ' : '') + latest.body : 'Mesaj'}
        </Text>}
      </View>
      <View style={styles.trailing}>
        {latest && <Text style={unread ? ui.accent : ui.meta}>{messageTime(latest.sent_at, locale)}</Text>}
        {unread > 0 && <View style={styles.badge}>
          <Text style={ui.accent}>{unread === 1 ? '1 yeni' : `${unread} yeni`}</Text>
        </View>}
      </View>
    </PressableScale>
  </View>;
}

const styles = StyleSheet.create({
  global: { backgroundColor: colors.peach, paddingVertical: 23, overflow: 'hidden' },
  arrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFFFFFBB', alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', backgroundColor: colors.peach, borderRadius: 28, padding: 4 },
  tab: { flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 6, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  tabLabel: { flexShrink: 1, textAlign: 'center' },
  selected: { backgroundColor: colors.white, boxShadow: '0 2px 5px rgba(122,55,21,0.10)' },
  groupIcon: { width: 50, height: 50, borderRadius: 19, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 66 },
  rowBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 48 },
  newRow: { borderWidth: 1, borderColor: colors.orangeControl },
  preview: { flex: 1, minWidth: 0, gap: 3 },
  trailing: { alignItems: 'flex-end', gap: 4 },
  badge: { borderRadius: 14, backgroundColor: colors.peach, paddingHorizontal: 8, paddingVertical: 4 },
  unreadPreview: { fontFamily: 'InterBold', color: colors.ink, fontSize: 13, lineHeight: 19 },
});
