import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, colors, Icon, ui } from './ui';

export function EventExitDialog({ onStay, onDiscard }: { onStay: () => void; onDiscard: () => void }) {
  return <Modal transparent visible animationType="none" onRequestClose={onStay}>
    <SafeAreaView style={styles.overlay}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={[ui.card, styles.dialog]} accessibilityViewIsModal>
          <View style={styles.icon}><Icon name="edit-3" color={colors.ink} /></View>
          <Text accessibilityRole="header" style={ui.section}>Formdan çıkılsın mı?</Text>
          <Text style={ui.body}>Değişiklikler silinecek, çıkmak istiyor musun?</Text>
          <Button label="Formda kal" onPress={onStay} />
          <Button label="Değişiklikleri sil ve çık" secondary onPress={onDiscard} />
        </View>
      </ScrollView>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(25,25,29,0.4)' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 420, alignSelf: 'center', gap: 16 },
  icon: { backgroundColor: colors.peach, width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
