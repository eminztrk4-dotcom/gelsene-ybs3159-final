import { useState } from 'react';
import { useChatScroll } from './useChatScroll';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { initials, lower, type Conversation } from './demo';
import { Chips, Heading, Icon, IconButton, SearchBox, colors, ui } from './ui';

const contactNames = ['Zeynep Demir', 'Mert Kaya', 'Elif Yılmaz', 'Ahmet Arslan', 'Üniversite Fotoğraf Topluluğu', 'Bandırma Etkinlikleri'];
const messageFilters = ['Tümü', 'Okunmamış', 'Etkinlik', 'Topluluk'];

export function Messages({ previews, conversations, onNew, onOpen, query, setQuery, filter, setFilter }: {
  previews: boolean; conversations: Conversation[]; onNew: () => void; onOpen: (name: string) => void;
  query: string; setQuery: (value: string) => void; filter: string; setFilter: (value: string) => void;
}) {
  const filtered = conversations.filter((entry) => {
    const latest = previews ? entry.messages.at(-1)?.text ?? '' : '';
    return lower(entry.name + ' ' + latest).includes(lower(query.trim())) &&
      (filter === 'Tümü' || (filter === 'Okunmamış' ? entry.unread > 0 : entry.kind === filter));
  });
  return <View style={ui.stack}>
    <Heading title="Mesajlar" action={<IconButton icon="plus" label="Yeni sohbet başlat" onPress={onNew} />} />
    <SearchBox value={query} onChangeText={setQuery} placeholder="Kişi veya sohbet ara…" />
    <Chips options={messageFilters} selected={filter} onSelect={setFilter} />
    {filtered.map((entry) => {
      const latest = entry.messages.at(-1);
      return <Pressable key={entry.name} accessibilityRole="button" style={({ pressed }) => [ui.card, ui.row, pressed && ui.pressed]} onPress={() => onOpen(entry.name)}>
        <Avatar name={entry.name} />
        <View style={[ui.flex, ui.field]}><Text numberOfLines={1} style={ui.name}>{entry.name}</Text><Text numberOfLines={1} style={ui.meta}>{latest && !previews ? 'Mesaj' : latest?.text ?? 'Sohbete başla'}</Text></View>
        <View style={styles.end}><Text style={ui.meta}>{latest?.time ?? ''}</Text>
          {entry.unread > 0 && <Text style={styles.badge}>{entry.unread}</Text>}
        </View>
      </Pressable>;
    })}
    {!filtered.length && <Text style={[ui.card, ui.meta]}>
      {query.trim() ? 'Bu aramayla eşleşen sohbet yok.'
        : filter !== 'Tümü' ? 'Bu kategoride sohbet yok.'
        : 'Henüz sohbetin yok. Yeni bir sohbet başlat.'}
    </Text>}
  </View>;
}

export function NewChat({ onBack, onOpen }: { onBack: () => void; onOpen: (name: string) => void }) {
  const [query, setQuery] = useState('');
  const results = contactNames.filter((name) => lower(name).includes(lower(query.trim())));
  return <View style={ui.stack}>
    <Heading title="Yeni Sohbet" onBack={onBack} />
    <SearchBox value={query} onChangeText={setQuery} placeholder="Kişi veya grup ara…" />
    {results.map((name) => <Pressable key={name} accessibilityRole="button" onPress={() => onOpen(name)} style={({ pressed }) => [ui.card, ui.row, pressed && ui.pressed]}>
      <Avatar name={name} /><Text numberOfLines={1} style={[ui.name, ui.flex]}>{name}</Text><Icon name="chevron-right" />
    </Pressable>)}
    {!results.length && <Text style={[ui.card, ui.meta]}>Bu ada uygun kişi bulunamadı.</Text>}
  </View>;
}

export function Thread({ conversation, onBack, send }: {
  conversation: Conversation; onBack: () => void; send: (text: string) => void;
}) {
  const [draft, setDraft] = useState('');
  const history = useChatScroll();
  function submit() {
    const text = draft.trim();
    if (!text) return;
    send(text);
    setDraft('');
  }
  return <View style={styles.thread}>
    <View style={ui.row}>
      <IconButton icon="chevron-left" label="Sohbet listesine dön" onPress={onBack} />
      <Avatar name={conversation.name} />
      <View style={ui.flex}><Text numberOfLines={2} style={ui.name}>{conversation.name}</Text><Text style={ui.meta}>{conversation.kind} sohbeti · Demo</Text></View>
    </View>
    <ScrollView {...history} style={ui.flex}
      keyboardShouldPersistTaps="handled" contentContainerStyle={ui.stack}>
      {conversation.messages.map((message, index) => <View key={index} style={[ui.bubble, message.mine && ui.ownBubble]}>
        <Text style={ui.body}>{message.text}</Text><Text style={ui.meta}>{message.time}</Text>
      </View>)}
      {!conversation.messages.length && <Text style={ui.meta}>İlk mesajını yaz.</Text>}
    </ScrollView>
    <View style={ui.row}>
      <TextInput accessibilityLabel="Mesaj" placeholder="Mesaj yaz…" placeholderTextColor={colors.muted}
        value={draft} onChangeText={setDraft} onSubmitEditing={submit} returnKeyType="send" maxLength={1000} style={[ui.input, ui.flex]} />
      <Pressable accessibilityRole="button" accessibilityLabel="Mesajı gönder" accessibilityState={{ disabled: !draft.trim() }}
        disabled={!draft.trim()} onPress={submit} style={[ui.iconButton, ui.actionSurface, !draft.trim() && ui.pressed]}>
        <Icon name="send" color={colors.deep} />
      </Pressable>
    </View>
  </View>;
}

function Avatar({ name }: { name: string }) {
  return <View style={ui.avatar}><Text style={ui.accent}>{initials(name)}</Text></View>;
}

const styles = StyleSheet.create({
  thread: { flex: 1, gap: 13, padding: 15 },
  end: { alignItems: 'flex-end', gap: 4 },
  badge: { backgroundColor: colors.peach, color: colors.deep, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, fontFamily: 'InterBold' },
});
