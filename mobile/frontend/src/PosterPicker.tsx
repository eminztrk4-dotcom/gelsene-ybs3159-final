import { useRef, useState } from 'react';
import { type ImageSourcePropType, Image, Keyboard, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, IconButton, colors, ui } from './ui';
import { PeachBackdrop } from './PeachBackdrop';

const posters = [
  ['meet', 'Tanışma buluşması', require('../assets/posters/meet.png')],
  ['sport', 'Spor buluşması', require('../assets/posters/sport.png')],
  ['coffee', 'Kahve molası', require('../assets/posters/coffee.png')],
  ['music', 'Müzik gecesi', require('../assets/posters/music.png')],
  ['hike', 'Doğa yürüyüşü', require('../assets/posters/hike.png')],
  ['game', 'Oyun gecesi', require('../assets/posters/game.png')],
  ['art', 'Sanat atölyesi', require('../assets/posters/art.png')],
  ['cinema', 'Sinema gecesi', require('../assets/posters/cinema.png')],
  ['book', 'Kitap kulübü', require('../assets/posters/book.png')],
  ['bike', 'Bisiklet turu', require('../assets/posters/bike.png')],
] as const;

function PosterFrame({ source, label }: { source: ImageSourcePropType; label?: string }) {
  return <View style={styles.cover}>
    <Image source={source} accessible={!!label} accessibilityLabel={label} resizeMode="contain" style={styles.artwork} />
  </View>;
}

export function eventCoverSource(value: string): ImageSourcePropType | undefined {
  return posters.find(([id]) => id === value)?.[2] ?? (value.startsWith('data:image/') ? { uri: value } : undefined);
}

export function EventCover({ value }: { value: string }) {
  const preset = posters.find(([id]) => id === value);
  if (!preset && !value.startsWith('data:image/')) return null;
  return <PosterFrame source={preset?.[2] ?? { uri: value }} label={preset?.[1] ?? 'Etkinlik kapağı'} />;
}

export function PosterPicker({ value, onChange, error, disabled }: {
  value: string; onChange: (image: string) => void; error?: string; disabled?: boolean;
}) {
  const [mode, setMode] = useState<'source' | 'library' | null>(null);
  const [issue, setIssue] = useState('');
  const pendingGallery = useRef(false);
  const { top, bottom, left, right } = useSafeAreaInsets();
  const close = () => setMode(null);
  async function gallery() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9, base64: true });
      const file = result.assets?.[0];
      if (!file || result.canceled) return;
      const raw = file.base64?.replace(/^data:[^,]+,/, '');
      const mime = raw?.startsWith('/9j/') ? 'jpeg' : raw?.startsWith('iVBORw0KGgo') ? 'png' : '';
      if (!raw || !mime || (file.fileSize ?? 0) > 5242880 || raw.length * 0.75 - (raw.endsWith('==') ? 2 : raw.endsWith('=') ? 1 : 0) > 5242880) {
        setIssue('En fazla 5 MB boyutunda bir JPG veya PNG seç.');
        return;
      }
      onChange('data:image/' + mime + ';base64,' + raw);
    } catch { setIssue('Galeri açılamadı. Fotoğraf erişimini kontrol edip tekrar dene.'); }
  }
  return <>
    <Pressable accessibilityRole="button" disabled={disabled} onPress={() => { Keyboard.dismiss(); setIssue(''); setMode('source'); }}
      style={({ pressed }) => [styles.upload, pressed && ui.pressed]}>
      <PeachBackdrop />
      {value ? <EventCover value={value} /> : <View style={styles.icon}><Icon name="image" color={colors.deep} size={24} /></View>}
      <Text style={[ui.name, { color: colors.deep }]}>{value ? 'Etkinlik görselini değiştir' : 'Etkinlik görseli ekle *'}</Text>
      {!value && <Text style={ui.meta}>Hazır afiş veya galeriden · En fazla 5 MB</Text>}
    </Pressable>
    {!!(issue || error) && <Text accessibilityRole="alert" style={ui.error}>{issue || error}</Text>}
    {!!value && <Button secondary disabled={disabled} label="Görseli kaldır" onPress={() => { setIssue(''); onChange(''); }} />}
    <Modal visible={mode !== null} transparent animationType="fade" onRequestClose={close}
      onDismiss={() => { if (pendingGallery.current) { pendingGallery.current = false; void gallery(); } }}>
      <View style={[styles.overlay, { paddingVertical: Math.max(16, top, bottom), paddingHorizontal: Math.max(16, left, right) }]}>
        <Pressable accessibilityLabel="Kapat" onPress={close} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={ui.row}>
            {mode === 'library' && <IconButton icon="chevron-left" label="Geri" onPress={() => setMode('source')} />}
            <Text style={[ui.section, { flex: 1 }]}>{mode === 'library' ? 'Afiş kütüphanesi' : 'Etkinlik görseli'}</Text>
            <IconButton icon="x" label="Kapat" onPress={close} />
          </View>
          {mode === 'library' ? <ScrollView style={styles.scroll} contentContainerStyle={styles.grid}>
            {posters.map(([id, label, image]) => <Pressable key={id} accessibilityRole="button" accessibilityLabel={label}
              accessibilityState={{ selected: value === id }} onPress={() => { onChange(id); close(); }}
              style={({ pressed }) => [styles.tile, value === id && styles.selected, pressed && ui.pressed]}>
              <PosterFrame source={image} />
              <Text style={ui.meta}>{label}</Text>
            </Pressable>)}
          </ScrollView> : <ScrollView style={styles.scroll} contentContainerStyle={{ gap: 12 }}>
            <Button label="Kütüphaneden seç" onPress={() => setMode('library')} />
            <Button label="Galeriden seç" secondary onPress={() => {
              pendingGallery.current = Platform.OS === 'ios';
              close();
              if (!pendingGallery.current) void gallery();
            }} />
          </ScrollView>}
        </View>
      </View>
    </Modal>
  </>;
}
const styles = StyleSheet.create({
  cover: { width: '100%', aspectRatio: 5 / 3, borderRadius: 14, overflow: 'hidden', flexShrink: 0 },
  artwork: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  upload: { minHeight: 154, overflow: 'hidden', borderRadius: 22, padding: 13, alignItems: 'center', justifyContent: 'center', gap: 8 },
  icon: { padding: 12, borderRadius: 17, backgroundColor: colors.white, transform: [{ rotate: '-7deg' }] },
  overlay: { flex: 1, backgroundColor: '#17110E66', justifyContent: 'center', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: 398, maxHeight: '92%', padding: 16, gap: 12, backgroundColor: colors.white, borderRadius: 26, overflow: 'hidden' },
  scroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  tile: { width: '49%', gap: 6, padding: 3, borderWidth: 2, borderColor: 'transparent', borderRadius: 18 },
  selected: { borderColor: colors.orangeControl, backgroundColor: colors.peach },
});
