import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, colors, ui } from './ui';

export function EmptyInbox({ business = false, onPress }: { business?: boolean; onPress: () => void }) {
  return <View style={[ui.card, styles.empty]}>
      <View style={styles.emptyIcon}>
        <View style={styles.bubble}><Icon name={business ? "briefcase" : "more-horizontal"} size={29} color={colors.deep} /></View>
        <View style={styles.send}><Icon name="send" size={18} color={colors.white} /></View>
      </View>
      <Text style={ui.section}>{business ? 'İşletmeye mesaj gönder' : 'İlk mesajı sen gönder'}</Text>
      <Text style={[ui.meta, styles.hint]}>{business ? 'Bir kampanya hikâyesine yanıt vererek işletmeyle sohbet başlat.' : 'Odada aktif olan birini seç ve sohbete başla.'}</Text>
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [ui.primary, styles.start, pressed && ui.pressed]}>
        <Icon name={business ? "tag" : "user-plus"} size={18} color={colors.deep} /><Text style={ui.accent}>{business ? 'Kampanyaları keşfet' : 'Sohbet başlat'}</Text>
      </Pressable>
    </View>;
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: 9, paddingVertical: 30 },
  emptyIcon: { width: 84, height: 66, marginBottom: 6 },
  bubble: { width: 62, height: 49, borderRadius: 20, borderBottomLeftRadius: 5, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  send: { position: 'absolute', right: 0, bottom: 0, width: 43, height: 43, borderRadius: 22, backgroundColor: '#E85420', borderWidth: 3, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  start: { marginTop: 9, flexDirection: 'row', gap: 9, paddingHorizontal: 22 },
  hint: { textAlign: 'center', maxWidth: 230 },
});
