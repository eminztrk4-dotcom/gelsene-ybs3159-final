import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { ProfileAvatar, showProfilePhoto, useRoomPersonPhoto } from '../profilePhoto';
import { hapticSelection } from '../haptics';
import { Button, Heading, IconButton, SkeletonCard, colors, ui } from '../ui';
import { DemoRoomError, demoRpc, type RoomMessage, type RoomPerson } from './api';
import { requestId } from './requestId';

function mergeMessages(current: RoomMessage[], page: RoomMessage[]) {
  const merged = new Map(current.map((message) => [message.id, message]));
  for (const message of page) merged.set(message.id, message);
  return [...merged.values()].sort((first, second) => first.id - second.id);
}

export function RoomThread({ roomId, userId, peer, onBack, onError, onLivePage }: {
  roomId: string; userId: string; peer: RoomPerson; onBack: () => void; onError: (error: unknown) => string;
  onLivePage: (messages: readonly RoomMessage[]) => void;
}) {
  const peerPhoto = useRoomPersonPhoto(peer.user_id, roomId);
  const myPhoto = useRoomPersonPhoto(userId, roomId);
  const [history, setHistory] = useState<RoomMessage[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [more, setMore] = useState(false);
  const [paging, setPaging] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [sendError, setSendError] = useState('');
  const pending = useRef<{ text: string; id: string } | null>(null);
  const sendingRef = useRef(false);
  const pagingRef = useRef(false);
  const log = useRef<FlatList<RoomMessage>>(null);
  const [refreshing, setRefreshing] = useState(false);
  const stickToBottom = useRef(true);
  const refresh = useRef<() => void>(() => {});
  const report = useRef(onError);
  const reportPage = useRef(onLivePage);

  useEffect(() => { report.current = onError; }, [onError]);
  useEffect(() => { reportPage.current = onLivePage; }, [onLivePage]);
  useEffect(() => {
    if (blocked) return;
    let disposed = false;
    let firstPage = true;
    let active = AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
    let controller: AbortController | null = null;
    let followUp = false;

    async function poll(force = false) {
      if (!active || disposed) return;
      if (controller) {
        if (force) followUp = true;
        return;
      }
      controller = new AbortController();
      const signal = controller.signal;
      let expired = false;
      const deadline = setTimeout(() => {
        expired = true;
        controller?.abort();
      }, 9000);
      try {
        const page = await demoRpc('demo_conversation', { target_room_id: roomId, peer_id: peer.user_id }, signal);
        if (disposed || signal.aborted) return;
        setHistory((current) => mergeMessages(current, page));
        reportPage.current(page);
        if (firstPage) {
          setMore(page.length === 50);
          setInitialized(true);
          firstPage = false;
        }
        setLoadError('');
      } catch (error) {
        if (disposed || (signal.aborted && !expired)) return;
        setLoadError(report.current(error));
        setInitialized(true);
        if (error instanceof DemoRoomError && error.code === 'DEMO_MEMBER_UNAVAILABLE') setBlocked(true);
      } finally {
        clearTimeout(deadline);
        controller = null;
        if (followUp) {
          followUp = false;
          void poll();
        }
      }
    }

    refresh.current = () => { void poll(true); };
    void poll();
    const timer = setInterval(poll, 3000);
    const app = AppState.addEventListener('change', (state) => {
      active = state === 'active';
      if (active) void poll(true);
      else controller?.abort();
    });
    return () => {
      disposed = true;
      clearInterval(timer);
      controller?.abort();
      app.remove();
      refresh.current = () => {};
    };
  }, [blocked, peer.user_id, roomId]);

  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);
  async function loadEarlier() {
    const first = history[0]?.id;
    if (first === undefined || pagingRef.current) return;
    pagingRef.current = true;
    setPaging(true);
    stickToBottom.current = false;
    try {
      const page = await demoRpc('demo_conversation', { target_room_id: roomId, peer_id: peer.user_id, before_id: first });
      if (!mounted.current) return;
      setHistory((current) => mergeMessages(current, page));
      setMore(page.length === 50);
    } catch (error) {
      if (!mounted.current) return;
      setLoadError(onError(error));
      if (error instanceof DemoRoomError && error.code === 'DEMO_MEMBER_UNAVAILABLE') setBlocked(true);
    } finally {
      pagingRef.current = false;
      if (mounted.current) setPaging(false);
    }
  }

  async function send() {
    const text = draft.trim();
    if (!text || blocked || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setSendError('');
    try {
      if (pending.current?.text !== text) pending.current = { text, id: requestId() };
      await demoRpc('demo_send_message', {
        target_room_id: roomId, peer_id: peer.user_id, message_body: text, client_request_id: pending.current.id,
      });
      pending.current = null;
      if (!mounted.current) return;
      setDraft('');
      stickToBottom.current = true;
      refresh.current();
    } catch (error) {
      if (!mounted.current) return;
      setSendError(onError(error));
      if (error instanceof DemoRoomError && error.code === 'DEMO_MEMBER_UNAVAILABLE') setBlocked(true);
      if (error instanceof DemoRoomError && error.code === 'DEMO_REQUEST_CONFLICT') pending.current = null;
    } finally {
      sendingRef.current = false;
      if (mounted.current) setSending(false);
    }
  }

  const renderMessage = useCallback(({ item: message }: { item: RoomMessage }) => (
    <ThreadMessageRow message={message} isOwn={message.sender_id === userId}
      myPhoto={myPhoto} peerPhoto={peerPhoto} peerName={peer.display_name} />
  ), [userId, myPhoto, peerPhoto, peer.display_name]);

  return <View style={styles.thread}>
    <Heading title={peer.display_name} maxLines={2} onBack={onBack}
      action={<Avatar uri={peerPhoto} name={peer.display_name} />} />
    <Text style={ui.meta}>Özel sohbet</Text>
    <FlatList ref={log} data={history} keyExtractor={(message) => String(message.id)}
      renderItem={renderMessage} style={ui.flex} contentContainerStyle={ui.stack}
      keyboardShouldPersistTaps="handled" scrollEventThrottle={32}
      initialNumToRender={18} windowSize={7}
      refreshControl={<RefreshControl refreshing={refreshing}
        tintColor={colors.orangeControl} colors={[colors.orangeControl]}
        onRefresh={() => {
          hapticSelection();
          setRefreshing(true);
          refresh.current();
          setTimeout(() => setRefreshing(false), 550);
        }} />}
      onScroll={({ nativeEvent }) => {
        const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
        stickToBottom.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 60;
      }}
      onContentSizeChange={() => { if (stickToBottom.current) log.current?.scrollToEnd({ animated: false }); }}
      ListHeaderComponent={<>
        {more && (paging ? <ActivityIndicator accessibilityLabel="Eski mesajlar yükleniyor" color={colors.deep} /> :
          <Button label="Önceki mesajları yükle" secondary onPress={loadEarlier} />)}
        {!initialized && <View style={ui.stack}><SkeletonCard lines={1} /><SkeletonCard lines={2} /></View>}
      </>}
      ListEmptyComponent={initialized && loadError === '' ? <Text style={ui.meta}>İlk mesajını yaz.</Text> : undefined} />
    {loadError !== '' && <Text accessibilityRole="alert" style={ui.error}>{loadError}</Text>}
    {sendError !== '' && <Text accessibilityRole="alert" style={ui.error}>{sendError}</Text>}
    {!blocked && <View style={ui.row}>
      <TextInput accessibilityLabel="Özel mesaj" value={draft} onChangeText={(value) => { setDraft(value); setSendError(''); }}
        editable={!sending} onSubmitEditing={send} returnKeyType="send" maxLength={1000}
        placeholder="Mesaj yaz…" placeholderTextColor={colors.muted} style={[ui.input, ui.flex]} />
      {sending ? <ActivityIndicator accessibilityLabel="Mesaj gönderiliyor" color={colors.deep} /> :
        <IconButton icon="send" label={sendError ? 'Mesajı tekrar gönder' : 'Mesajı gönder'} onPress={send} />}
    </View>}
  </View>;
}

const ThreadMessageRow = memo(function ThreadMessageRow({ message, isOwn, myPhoto, peerPhoto, peerName }: {
  message: RoomMessage; isOwn: boolean; myPhoto?: string; peerPhoto?: string; peerName: string;
}) {
  return <View style={[styles.messageRow, isOwn && styles.ownRow]}>
    <Avatar uri={isOwn ? myPhoto : peerPhoto} name={isOwn ? 'Sen' : peerName} />
    <View style={[ui.bubble, styles.messageBubble, isOwn && ui.ownBubble]}>
      <Text style={ui.body}>{message.body}</Text>
      <Text style={ui.meta}>{new Date(message.sent_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</Text>
    </View>
  </View>;
});

function Avatar({ uri, name }: { uri?: string; name: string }) {
  const avatar = <ProfileAvatar uri={uri} size={40} name={name} />;
  return uri
    ? <Pressable accessibilityRole="button" accessibilityLabel={name + ' fotoğrafını büyüt'}
        hitSlop={4} style={styles.avatar} onPress={() => showProfilePhoto(uri, name)}>{avatar}</Pressable>
    : <View style={styles.avatar}>{avatar}</View>;
}

const styles = StyleSheet.create({
  thread: { flex: 1, gap: 12, padding: 15 },
  avatar: { width: 40, height: 40, flexShrink: 0, borderRadius: 20, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  ownRow: { flexDirection: 'row-reverse' },
  messageBubble: { flexShrink: 1 },
});
