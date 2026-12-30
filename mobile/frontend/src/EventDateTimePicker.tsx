import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList, Keyboard, Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions,
} from 'react-native';
import { eventDateTimeOptions } from './eventDateTimeOptions';
import { useReducedMotionLive } from './useReducedMotionLive';
import { hapticSelection } from './haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, colors, Icon, ui } from './ui';

const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const twoDigits = (value: number) => String(value).padStart(2, '0');
const monthName = (value: number) => `${months[value % 12]} ${Math.floor(value / 12)}`;

type PickerKind = 'date' | 'time';

export function EventDateTimePicker({ kind, value, eventDate, error, onChange }: {
  kind: PickerKind; value: string; eventDate?: string; error?: string; onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const date = kind === 'date';
  const label = date ? 'Tarih' : 'Saat';
  const prompt = `${label} seç`;
  return <View style={ui.field}>
    <Text style={ui.name}>{label} *</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}. Değiştir` : prompt}
      onPress={() => { Keyboard.dismiss(); setOpen(true); }}
      style={({ pressed }) => [ui.input, styles.field, error && styles.fieldInvalid, pressed && ui.pressed]}>
      <Icon name={date ? 'calendar' : 'clock'} color={colors.deep} size={19} />
      <Text style={[ui.body, ui.flex, !value && styles.placeholder]}>{value || prompt}</Text>
      <Icon name="chevron-down" color={colors.muted} size={18} />
    </Pressable>
    {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}
    {open && <PickerDialog kind={kind} value={value} eventDate={eventDate} onClose={() => setOpen(false)}
      onChange={(next) => { onChange(next); setOpen(false); }} />}
  </View>;
}

function PickerDialog({ kind, value, eventDate, onClose, onChange }: {
  kind: PickerKind; value: string; eventDate?: string; onClose: () => void; onChange: (value: string) => void;
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(previous => {
      const next = new Date();
      return Math.floor(next.getTime() / 60000) === Math.floor(previous.getTime() / 60000) ? previous : next;
    }), 1000);
    return () => clearInterval(timer);
  }, []);
  const date = kind === 'date';
  const dateMatch = date ? /^(\d{2})\.(0[1-9]|1[0-2])\.([1-9]\d{3})$/.exec(value) : null;
  const timeMatch = !date ? /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value) : null;
  const [rawYear, setYear] = useState(() => dateMatch ? Number(dateMatch[3]) : now.getFullYear());
  const [rawMonth, setMonth] = useState(() => dateMatch ? Number(dateMatch[2]) : now.getMonth() + 1);
  const [rawDay, setDay] = useState(() => dateMatch ? Math.max(1, Number(dateMatch[1])) : now.getDate());
  const [rawHour, setHour] = useState(() => timeMatch ? Number(timeMatch[1]) : now.getHours());
  const [rawMinute, setMinute] = useState(() => timeMatch ? Number(timeMatch[2]) : now.getMinutes());
  const { year, month, day: selectedDay, hour, minute, monthTimeline, selectedMonth, days, hours, minutes } = useMemo(
    () => eventDateTimeOptions(now, { year: rawYear, month: rawMonth, day: rawDay, hour: rawHour, minute: rawMinute }, eventDate),
    [now, rawYear, rawMonth, rawDay, rawHour, rawMinute, eventDate],
  );
  const { fontScale } = useWindowDimensions();
  const rowHeight = Math.max(48, Math.ceil(29 * fontScale + 12));
  const reducedMotion = useReducedMotionLive();
  const picked = date ? `${twoDigits(selectedDay)}.${twoDigits(month)}.${year}` : `${twoDigits(hour)}:${twoDigits(minute)}`;
  function selectMonth(value: number) {
    setYear(Math.floor(value / 12));
    setMonth(value % 12 + 1);
  }

  return <Modal visible transparent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onClose}>
    <SafeAreaView style={styles.overlay} edges={['top', 'bottom', 'left', 'right']}>
      <Pressable accessibilityRole="button" accessibilityLabel="Seçiciyi kapat" onPress={onClose} style={StyleSheet.absoluteFill} />
      <View accessibilityViewIsModal style={styles.dialog}>
        <Text accessibilityRole="header" style={ui.section}>{date ? 'Tarih seç' : 'Saat seç'}</Text>
        <View style={styles.wheels}>
          <View pointerEvents="none" style={[styles.selection, { top: rowHeight, height: rowHeight }]} />
          {date ? <>
            <Wheel label="Gün" values={days} value={selectedDay} format={twoDigits} onChange={setDay} rowHeight={rowHeight} />
            <Wheel label="Ay ve yıl" values={monthTimeline} value={selectedMonth} format={monthName} onChange={selectMonth} rowHeight={rowHeight} weight={2} />
          </> : <>
            <Wheel label="Saat" values={hours} value={hour} format={twoDigits} onChange={setHour} rowHeight={rowHeight} />
            <Text accessible={false} style={[styles.timeSeparator, { lineHeight: rowHeight, marginTop: rowHeight }]}>:</Text>
            <Wheel label="Dakika" values={minutes} value={minute} format={twoDigits} onChange={setMinute} rowHeight={rowHeight} />
          </>}
        </View>
        <View style={ui.wrap}>
          <Button label="Vazgeç" onPress={onClose} secondary />
          <Button label={date ? 'Tarihi seç' : 'Saati seç'} onPress={() => onChange(picked)} />
        </View>
      </View>
    </SafeAreaView>
  </Modal>;
}

function Wheel({ label, values, value, format, onChange, rowHeight, weight = 1 }: {
  label: string; values: number[]; value: number; format: (value: number) => string;
  onChange: (value: number) => void; rowHeight: number; weight?: number;
}) {
  const initialIndex = useRef(values.indexOf(value));
  const list = useRef<FlatList<number>>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const previousLayout = useRef({ values, rowHeight });
  useEffect(() => () => clearTimeout(settle.current), []);
  useEffect(() => {
    const previous = previousLayout.current;
    previousLayout.current = { values, rowHeight };
    if (previous.rowHeight === rowHeight && previous.values.length === values.length &&
      previous.values.every((item, index) => item === values[index])) return;
    // Keep the mounted wheel aligned when a month has fewer days or text size changes.
    clearTimeout(settle.current);
    list.current?.scrollToOffset({ offset: Math.max(0, values.indexOf(value)) * rowHeight, animated: false });
  }, [values, value, rowHeight]);

  function move(index: number) {
    if (index < 0 || index >= values.length) return;
    clearTimeout(settle.current);
    if (values[index] !== value) hapticSelection();
    onChange(values[index]);
    list.current?.scrollToOffset({ offset: index * rowHeight, animated: false });
  }

  return <View style={{ flex: weight, minWidth: 0 }} accessible={Platform.OS !== 'web'}
    accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: format(value) }}
    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
    onAccessibilityAction={({ nativeEvent }) => move(values.indexOf(value) + (nativeEvent.actionName === 'increment' ? 1 : -1))}>
    <FlatList ref={list} data={values} extraData={value} style={{ height: rowHeight * 3, flexGrow: 0 }}
      initialScrollIndex={initialIndex.current || undefined} initialNumToRender={7} windowSize={5}
      getItemLayout={(_, index) => ({ index, length: rowHeight, offset: index * rowHeight })}
      keyExtractor={String} contentContainerStyle={{ paddingVertical: rowHeight }}
      showsVerticalScrollIndicator={false} snapToInterval={rowHeight} decelerationRate="fast"
      bounces={false} overScrollMode="never" scrollEventThrottle={16}
      onScroll={({ nativeEvent }) => {
        const offset = nativeEvent.contentOffset.y;
        const index = Math.min(values.length - 1, Math.max(0, Math.round(offset / rowHeight)));
        if (values[index] !== value) { hapticSelection(); onChange(values[index]); }
        if (Platform.OS === 'web') {
          clearTimeout(settle.current);
          if (Math.abs(offset - index * rowHeight) > 1) settle.current = setTimeout(() => move(index), 120);
        }
      }}
      renderItem={({ item, index }) => <Pressable accessibilityRole="button"
        accessibilityLabel={`${label}, ${format(item)}`} accessibilityState={{ selected: item === value }}
        onPress={() => move(index)} style={({ pressed }) => [styles.wheelRow, { height: rowHeight }, pressed && ui.pressed]}>
        <Text numberOfLines={1} style={[styles.wheelText, item === value && styles.wheelSelected]}>{format(item)}</Text>
      </Pressable>}
    />
  </View>;
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  fieldInvalid: { borderWidth: 1, borderColor: colors.deep },
  placeholder: { color: colors.muted },
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18, backgroundColor: 'rgba(25,25,29,0.48)' },
  dialog: { width: '100%', maxWidth: 420, borderRadius: 24, backgroundColor: colors.paper, padding: 16, gap: 14 },
  wheels: { flexDirection: 'row', columnGap: 4 },
  selection: { position: 'absolute', left: 0, right: 0, backgroundColor: colors.peach, borderRadius: 13 },
  wheelRow: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  wheelText: { color: colors.muted, fontFamily: 'Inter', fontSize: 18 },
  wheelSelected: { color: colors.ink, fontFamily: 'InterBold', fontSize: 20 },
  timeSeparator: { color: colors.deep, fontFamily: 'InterBold', fontSize: 21 },
});
