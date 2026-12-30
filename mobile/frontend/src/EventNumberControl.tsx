import Slider from '@react-native-community/slider';
import { useEffect, useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { colors, Icon, ui } from './ui';

export function EventNumberControl({ label, value, minimum, maximum, unit, onChange, onZero, mode = 'slider' }: {
  label: string; value: number; minimum: number; maximum: number; unit: string;
  onChange: (value: number) => void;
  onZero?: () => void;
  mode?: 'slider' | 'stepper' | 'capacity';
}) {
  const [text, setText] = useState(String(value));
  const [sliding, setSliding] = useState(false);
  const [display, setDisplay] = useState(value);
  const { fontScale } = useWindowDimensions();
  const inputWidth = Math.ceil(Math.max(3, String(maximum).length) * (mode === 'capacity' ? 28 : 16) * 0.75 * fontScale + 30);
  useEffect(() => { setText(String(value)); setDisplay(value); }, [value]);
  const clamp = (next: number) => Math.min(maximum, Math.max(minimum, Math.round(next)));
  return <View style={[styles.control, mode === 'capacity' && styles.capacity]}>
    <Text style={ui.name}>{label}</Text>
    <View style={[styles.row, mode === 'stepper' && styles.stepper, mode === 'capacity' && styles.capacityRow]}>
      {mode === 'stepper' ? <Pressable accessibilityRole="button" accessibilityLabel={`${label} azalt`}
        disabled={value <= minimum} onPress={() => onChange(clamp(value - 1))}
        style={({ pressed }) => [styles.stepButton, (pressed || value <= minimum) && ui.pressed]}>
        <Icon name="minus" color={colors.ink} />
      </Pressable> : mode === 'capacity' ? <View style={styles.capacityCopy}>
        <View style={styles.capacityIcon}><Icon name="users" size={22} color={colors.deep} /></View>
        <Text style={ui.meta}>Kaç kişi katılabilir?</Text>
      </View> : <Slider style={styles.slider} value={value} minimumValue={minimum} maximumValue={maximum} step={1}
        minimumTrackTintColor={colors.orangeControl} maximumTrackTintColor={colors.peach} thumbTintColor={colors.orangeControl}
        accessibilityLabel={label} accessibilityValue={{ min: minimum, max: maximum, now: sliding ? display : value, text: `${sliding ? display : value} ${unit}` }}
        onSlidingStart={() => setSliding(true)} onValueChange={setDisplay}
        onSlidingComplete={(next) => {
          const number = clamp(next);
          setSliding(false);
          setText(String(number));
          setDisplay(number);
          onChange(number);
        }} />}
      <View style={[styles.number, mode === 'capacity' && styles.capacityNumber]}>
        <TextInput style={[styles.input, mode === 'capacity' && styles.capacityInput, { width: inputWidth, minWidth: inputWidth, maxWidth: inputWidth }]} value={sliding ? String(display) : text}
          selectionColor={colors.orange} cursorColor={colors.ink}
          accessibilityLabel={`${label}, elle gir`} accessibilityHint={`${minimum} ile ${maximum} arasında bir sayı yaz.`}
          keyboardType="number-pad" inputMode="numeric" returnKeyType="done" selectTextOnFocus
          onSubmitEditing={Keyboard.dismiss}
          onChangeText={(next) => {
            if (!/^\d*$/.test(next)) return;
            if (!next) { setText(''); return; }
            const number = Number(next);
            if (number === 0 && onZero) { onZero(); return; }
            setText(next);
            if (number >= minimum && number <= maximum) onChange(number);
          }}
          onBlur={() => {
            const number = text ? clamp(Number(text)) : value;
            setText(String(number));
            if (number !== value) onChange(number);
          }} />
        <Text style={ui.meta}>{unit}</Text>
      </View>
      {mode === 'stepper' && <Pressable accessibilityRole="button" accessibilityLabel={`${label} artır`}
        disabled={value >= maximum} onPress={() => onChange(clamp(value + 1))}
        style={({ pressed }) => [styles.stepButton, (pressed || value >= maximum) && ui.pressed]}>
        <Icon name="plus" color={colors.ink} />
      </Pressable>}
    </View>
    {mode === 'capacity' ? <Text style={ui.meta}>{minimum}–{maximum} kişi arasında seçebilirsiniz.</Text> : <>
      <View style={styles.range}><Text style={ui.meta}>{minimum} {unit}</Text><Text style={ui.meta}>{maximum} {unit}</Text></View>
      <Text style={ui.meta}>{mode === 'stepper' ? 'Artı ve eksiyle ayarla veya sayıya dokunup yaz.' : 'Kaydırarak ayarla veya sayıya dokunup yaz.'}</Text>
    </>}
  </View>;
}

const styles = StyleSheet.create({
  control: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  slider: { flex: 1, minWidth: 48, height: 48 },
  number: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  input: { ...ui.input, minWidth: 64, maxWidth: 130, flexShrink: 1, textAlign: 'center', fontFamily: 'InterBold', color: colors.ink },
  stepper: { justifyContent: 'space-between', backgroundColor: colors.paper, borderRadius: 22, padding: 6, borderWidth: 1, borderColor: colors.border },
  stepButton: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  range: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  capacity: { gap: 12, padding: 14, borderRadius: 22, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border },
  capacityRow: { justifyContent: 'space-between', flexWrap: 'wrap' },
  capacityCopy: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: 8 },
  capacityIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  capacityInput: { minWidth: 72, fontSize: 28, paddingVertical: 8, borderColor: colors.deep, backgroundColor: colors.white },
  capacityNumber: { flexShrink: 0 },
});
