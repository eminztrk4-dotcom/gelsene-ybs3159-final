import { EmptyInbox } from './EmptyInbox';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useChatScroll } from './useChatScroll';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { authClient } from './auth';
import { readMessages, readThreads, useCampaignQuery, type RemoteStory } from './businessStoriesApi';
import { BusinessStoryPreview, type BusinessStoryActions } from './CampaignStories';
import { requestId } from './demoRoom/requestId';
import { Button, Heading, Icon, SkeletonCard, colors, ui } from './ui';

export function BusinessInbox({ userId, openThread, openCampaigns }: { userId: string; openThread: (id: string, title: string) => void; openCampaigns?: () => void }) {
  const { data, error, loading, refresh } = useCampaignQuery(readThreads, []);
  return <View style={ui.stack}>
    {!openCampaigns && <Text accessibilityRole="header" style={ui.section}>İşletme mesajları</Text>}
    {loading && <><SkeletonCard lines={1} /><SkeletonCard lines={1} /></>}
    {error && <Button label="Mesajları yeniden yükle" onPress={refresh} secondary />}
    {!loading && !error && !data.length && (openCampaigns ? <EmptyInbox business onPress={openCampaigns} /> : <Text style={ui.meta}>Henüz işletme sohbeti yok.</Text>)}
    {data.map((thread) => {
      const title = thread.publisher_id === userId ? thread.visitor_name : (thread.publisher_name || 'İşletme');
      return <Pressable key={thread.id} accessibilityRole="button" onPress={() => openThread(thread.id, title)}
        style={({ pressed }) => [ui.card, pressed && ui.pressed]}>
        <Text numberOfLines={1} style={ui.name}>{title}</Text>
        <Text numberOfLines={1} style={ui.meta}>{thread.last_message}</Text>
      </Pressable>;
    })}
  </View>;
}

export function BusinessConversation({ initialThread, initialStory, title, business, onBack }: {
  initialThread: string | null; initialStory: RemoteStory | null; title: string;
  business: BusinessStoryActions; onBack: () => void;
}) {
  const [thread, setThread] = useState(initialThread);
  const [reply, setReply] = useState(initialStory);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [previewId, setPreviewId] = useState<string>();
  const scroll = useChatScroll();
  const request = useRef<{ id: string; body: string } | null>(null);
  const submitting = useRef(false);
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);
  const read = useCallback(() => readMessages(thread), [thread]);
  const messages = useCampaignQuery(read, [], !!thread);
  const activeStory = (id: string) => business.stories.find((story) => story.id === id && Date.parse(story.expires_at) > Date.now());
  const preview = previewId ? activeStory(previewId) : undefined;

  async function send() {
    const body = draft.trim();
    if (!authClient || !body || submitting.current || (!thread && !reply)) return;
    submitting.current = true;
    setSending(true);
    setError('');
    try {
      if (request.current?.body !== body) request.current = { id: requestId(), body };
      const result = await authClient.rpc('demo_send_business_message', {
        target_thread: thread, target_story: reply?.id ?? null, message_body: body, message_id: request.current.id,
      });
      if (result.error) throw result.error;
      request.current = null;
      if (!mounted.current) return;
      setThread(result.data);
      setReply(null);
      setDraft('');
      messages.refresh();
    } catch {
      if (!mounted.current) return;
      setError(reply && Date.parse(reply.expires_at) <= Date.now()
        ? 'Hikâyenin süresi dolduğu için yanıt gönderilemedi.' : 'Mesaj gönderilemedi. Tekrar dene.');
    } finally {
      submitting.current = false;
      if (mounted.current) setSending(false);
    }
  }

  function storyQuote(id: string) {
    const story = activeStory(id);
    if (!story) return <Text style={ui.meta}>Süresi dolmuş veya erişilemeyen hikâye</Text>;
    return <Pressable accessibilityRole="button" accessibilityLabel={`Hikâyeyi aç, ${story.title}`}
      onPress={() => setPreviewId(story.id)} style={({ pressed }) => [styles.quote, pressed && ui.pressed]}>
      {!!story.uri && <Image source={{ uri: story.uri }} style={styles.thumb} />}
      <View style={ui.flex}>
        <Text style={ui.meta}>Kampanya hikâyesi</Text>
        <Text style={ui.name} numberOfLines={1}>{story.title}</Text>
      </View>
    </Pressable>;
  }

  return <View style={styles.thread}>
    <Heading title={title} maxLines={2} onBack={onBack} />
    <ScrollView {...scroll} style={ui.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.messages}>
      {!!thread && messages.loading && <ActivityIndicator color={colors.deep} accessibilityLabel="Mesajlar yükleniyor" />}
      {messages.error && <Button label="Mesajları yeniden yükle" onPress={messages.refresh} secondary />}
      {messages.data.map((message) => <View key={message.id}
        style={[ui.bubble, message.sender_id === business.userId && ui.ownBubble]}>
        {!!message.story_id && storyQuote(message.story_id)}
        <Text style={ui.body}>{message.body}</Text>
      </View>)}
    </ScrollView>
    {!!reply && storyQuote(reply.id)}
    {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
    <View style={ui.row}>
      <TextInput accessibilityLabel="Mesaj" placeholder="Mesaj yaz…" placeholderTextColor={colors.muted}
        value={draft} onChangeText={setDraft} maxLength={1000} editable={!sending} returnKeyType="send"
        onSubmitEditing={() => void send()} style={[ui.input, ui.flex]} />
      <Pressable accessibilityRole="button" accessibilityLabel="Mesajı gönder"
        accessibilityState={{ disabled: sending || !draft.trim(), busy: sending }}
        disabled={sending || !draft.trim()} onPress={() => void send()}
        style={[ui.iconButton, ui.actionSurface, !draft.trim() && ui.pressed]}>
        {sending ? <ActivityIndicator color={colors.deep} /> : <Icon name="send" color={colors.deep} />}
      </Pressable>
    </View>
    {preview && <BusinessStoryPreview story={preview} business={business} onClose={() => setPreviewId(undefined)} />}
  </View>;
}

const styles = StyleSheet.create({
  thread: { flex: 1, padding: 14, gap: 9 },
  messages: { gap: 10, paddingVertical: 6 },
  quote: { flexDirection: 'row', minHeight: 48, alignItems: 'center', gap: 9,
    borderLeftWidth: 2, borderLeftColor: colors.orange, paddingHorizontal: 8, paddingVertical: 4 },
  thumb: { width: 37, height: 44, borderRadius: 6, backgroundColor: colors.soft },
});
