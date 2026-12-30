import { PressAccent } from './Reveal';
import { PressableScale } from './PressableScale';
import { motion } from './motion';
import { VenuePhoto } from './VenuePhoto';
import { useEffect, useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useReducedMotionLive } from './useReducedMotionLive';
import {
  Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
  type TextInputProps,
} from 'react-native';
import type { Listing } from './demo';

export type IconName = ComponentProps<typeof Feather>['name'];
export const colors = {
  orange: '#FF6B35', orangeControl: '#C84912', deep: '#A63815', peach: '#FFE8DD', paper: '#FAF9F6',
  white: '#FFFFFF', ink: '#19191D', muted: '#5D5E69', soft: '#F1F0F3', border: '#E7E4E2',
  danger: '#9E2A17', dangerText: '#B42318', track: '#F3ECE7',
};
export const radius = { card: 24, sheet: 28, control: 18, pill: 26, tag: 14 } as const;
export const shadows = {
  card: '0 2px 9px rgba(25,25,29,0.06)',
  soft: '0 3px 14px rgba(68,37,20,0.055)',
  sheet: '0 8px 28px rgba(25,25,29,0.2)',
} as const;

const actionSurface = { backgroundColor: colors.peach, borderColor: colors.orange, borderWidth: 1.5 };

export const ui = StyleSheet.create({
  stack: { gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  flex: { flex: 1 },
  title: { fontFamily: 'InterBold', fontSize: 27, letterSpacing: -0.9, color: colors.ink, flexShrink: 1 },
  section: { fontFamily: 'InterBold', fontSize: 21, letterSpacing: -0.7, color: colors.ink, flexShrink: 1 },
  name: { fontFamily: 'InterBold', fontSize: 16, color: colors.ink },
  body: { fontFamily: 'Inter', fontSize: 15, color: colors.ink, lineHeight: 22 },
  meta: { fontFamily: 'Inter', fontSize: 13, color: colors.muted, lineHeight: 19 },
  accent: { color: colors.deep, fontFamily: 'InterBold', fontSize: 13 },
  card: { borderRadius: 25, padding: 16, backgroundColor: colors.white, boxShadow: shadows.card, gap: 12 },
  iconButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border },
  actionSurface,
  actionText: { color: colors.deep },
  primary: { ...actionSurface, minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  secondary: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  pressed: { opacity: 0.72 },
  chip: { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 24, minHeight: Platform.OS === 'android' ? 48 : 44, paddingHorizontal: 13, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.peach, borderColor: colors.peach },
  tag: { borderRadius: 14, backgroundColor: colors.peach, paddingHorizontal: 9, paddingVertical: 5, alignSelf: 'flex-start' },
  input: { minHeight: 48, borderRadius: 18, backgroundColor: colors.paper, borderColor: colors.border, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, color: colors.ink, fontFamily: 'Inter', fontSize: 16 },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  field: { gap: 6 },
  strip: { gap: 9 },
  webHorizontalScroll: { flexGrow: 0, flexShrink: 0, minWidth: 0, maxWidth: '100%' },
  tileImage: { width: 72, height: 72, borderRadius: 19 },
  cover: { width: '100%', height: 210, borderRadius: 21 },
  bubble: { maxWidth: '84%', alignSelf: 'flex-start', paddingHorizontal: 15, paddingVertical: 11, gap: 4, borderRadius: 21, borderBottomLeftRadius: 6, backgroundColor: colors.white },
  ownBubble: { alignSelf: 'flex-end', borderBottomLeftRadius: 21, borderBottomRightRadius: 6, backgroundColor: colors.peach },
  avatar: { width: 46, height: 46, borderRadius: 24, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  error: { color: colors.danger, fontFamily: 'Inter', fontSize: 14 },
});

export function Icon({ name, color = colors.ink, size = 21 }: { name: IconName; color?: string; size?: number }) {
  return <Feather accessible={false} name={name} size={size} color={color} />;
}

export function IconButton({ icon, label, onPress, selected }: {
  icon: IconName; label: string; onPress: () => void; selected?: boolean;
}) {
  return <PressableScale accessibilityRole="button" accessibilityLabel={label} haptic="selection"
    accessibilityState={selected === undefined ? undefined : { selected }} onPress={onPress}
    style={[ui.iconButton]}>
    <Icon name={icon} color={selected ? colors.deep : colors.ink} />
  </PressableScale>;
}

export function Button({ label, onPress, secondary = false, disabled = false }: {
  label: string; onPress: () => void; secondary?: boolean; disabled?: boolean;
}) {
  return <PressableScale accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    scaleTo={secondary ? motion.secondaryButton : motion.button} haptic={disabled ? 'none' : secondary ? 'none' : 'light'}
    style={[ui.primary, secondary && ui.secondary, disabled && { opacity: 0.45 }]}>
    <Text style={[ui.name, styles.buttonLabel, !secondary && ui.actionText]}>{label}</Text>
  </PressableScale>;
}

export function Chips({ options, selected, onSelect, wrap = false }: {
  options: readonly string[]; selected?: string | readonly string[];
  onSelect: (option: string) => void; wrap?: boolean;
}) {
  const children = options.map((option) => {
    const active = typeof selected === 'string' ? selected === option : selected?.includes(option) ?? false;
    return <PressableScale key={option} accessibilityRole="button" accessibilityState={{ selected: active }}
      scaleTo={motion.chip} scrollSafe={!wrap} haptic="selection" onPress={() => onSelect(option)} style={[ui.chip, active && ui.chipOn]}>
      <Text style={active ? ui.accent : styles.chipLabel}>{option}</Text>
    </PressableScale>;
  });
  return wrap ? <View style={ui.wrap}>{children}</View> :
    <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false}
      style={Platform.OS === 'web' ? ui.webHorizontalScroll : undefined} contentContainerStyle={ui.strip}>{children}</ScrollView>;
}

export function SearchBox({ autoFocus = false, value, onChangeText, placeholder, compactPlaceholder }: {
  autoFocus?: boolean; value: string; onChangeText: (value: string) => void; placeholder: string; compactPlaceholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const hint = compactPlaceholder && width / fontScale < 385 ? compactPlaceholder : placeholder;
  return <View style={[styles.search, focused && styles.focus]}>
    <Icon name="search" color={colors.muted} size={19} />
    <TextInput autoFocus={autoFocus} accessibilityLabel={placeholder} placeholder={hint} value={value} onChangeText={onChangeText}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      placeholderTextColor={colors.muted} returnKeyType="search" style={[ui.flex, styles.searchText]} />
    {!!value && <Pressable accessibilityLabel="Aramayı temizle" accessibilityRole="button"
      onPress={() => onChangeText('')} style={styles.clear}><Icon name="x-circle" color={colors.muted} size={18} /></Pressable>}
  </View>;
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  const [focused, setFocused] = useState(false);
  return <View style={ui.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput {...props} accessibilityLabel={label} placeholderTextColor={colors.muted}
      onFocus={(event) => { setFocused(true); props.onFocus?.(event); }}
      onBlur={(event) => { setFocused(false); props.onBlur?.(event); }}
      style={[ui.input, props.multiline && ui.multiline, focused && styles.focus, !!error && styles.invalid, props.style]} />
    {error ? <Text accessibilityRole="alert" style={ui.error}>{error}</Text> : null}
  </View>;
}

export function Heading({ title, onBack, action, maxLines }: { title: string; maxLines?: number; onBack?: () => void; action?: ReactNode }) {
  return <View style={ui.between}>
    <View style={[ui.row, ui.flex]}>
      {onBack && <IconButton icon="chevron-left" label="Geri dön" onPress={onBack} />}
      <Text accessibilityRole="header" numberOfLines={maxLines} style={ui.title}>{title}</Text>
    </View>
    {action}
  </View>;
}

export function SectionTitle({ title, onOpen, featured }: { title: string; onOpen?: () => void; featured?: boolean }) {
  return <View style={ui.between}>
    <Text accessibilityRole="header" style={[styles.heading, featured && styles.featuredHeading]}>{title}</Text>
    {onOpen && <PressableScale accessibilityRole="button" accessibilityLabel={title + ' bölümünün tümünü gör'}
      onPress={onOpen} hitSlop={10} style={styles.link}>{(down) => <>
        <PressAccent down={down} opacity={0.7}><Text style={styles.more}>Tümünü gör</Text></PressAccent>
        <PressAccent down={down} x={3}><Icon name="chevron-right" size={15} color={colors.deep} /></PressAccent>
      </>}</PressableScale>}
  </View>;
}

export function ListingRow({ item, onOpen }: { item: Listing; onOpen: (item: Listing) => void }) {
  return <PressableScale accessibilityRole="button" scaleTo={motion.card} onPress={() => onOpen(item)}
    style={[ui.card, ui.row]}>
    {item.venue ? <VenuePhoto item={item} style={ui.tileImage} /> : item.post ?
      <Image source={item.image} resizeMode="contain" style={{ width: 100, height: 60, borderRadius: 11 }} /> :
      <Image source={item.id === 'sahne' ? require('../assets/posters/stage-square.png') : item.image} style={ui.tileImage} />}
    <View style={[ui.flex, ui.field]}>
      <Text style={ui.name}>{item.title}</Text>
      <Text style={ui.meta}>{item.meta}</Text>
      <Tag label={item.tag} />
    </View>
    <Icon name="chevron-right" color={colors.muted} />
  </PressableScale>;
}

export function Tag({ label }: { label: string }) {
  return <View style={ui.tag}><Text style={ui.accent}>{label}</Text></View>;
}

export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  const reduced = useReducedMotionLive();
  const opacity = useSharedValue(reduced ? 0.7 : 0.65);
  useEffect(() => {
    if (reduced) { cancelAnimation(opacity); opacity.value = 0.7; return; }
    opacity.value = withRepeat(
      withSequence(withTiming(0.42, { duration: 700 }), withTiming(0.95, { duration: 700 })),
      -1,
    );
    return () => cancelAnimation(opacity);
  }, [opacity, reduced]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View accessible accessibilityLabel="Yükleniyor" style={[ui.card, pulse]}>
    <View style={styles.skeletonBarShort} />
    {Array.from({ length: lines }, (_, index) => (
      <View key={index} style={index === lines - 1 ? styles.skeletonBarMid : styles.skeletonBarFull} />
    ))}
  </Animated.View>;
}

const styles = StyleSheet.create({
  buttonLabel: { textAlign: 'center', fontFamily: 'InterSemi' },
  label: { fontFamily: 'InterSemi', fontSize: 15, color: colors.ink },
  chipLabel: { fontFamily: 'InterSemi', fontSize: 13, color: colors.muted },
  focus: { borderColor: colors.orangeControl, backgroundColor: colors.white },
  invalid: { borderColor: colors.danger },
  search: { flexDirection: 'row', gap: 9, paddingLeft: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, borderRadius: 26, alignItems: 'center' },
  searchText: { minWidth: 0, minHeight: 48, fontFamily: 'Inter', fontSize: 16, color: colors.ink, paddingRight: 10 },
  clear: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  featuredHeading: { color: colors.orangeControl },
  heading: { flexShrink: 1, fontFamily: 'InterBold', fontSize: 21, lineHeight: 28, letterSpacing: -0.75, color: colors.ink },
  more: { fontFamily: 'InterSemi', color: colors.deep, fontSize: 13 },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2 },
  skeletonBarShort: { width: '38%', height: 14, borderRadius: 7, backgroundColor: '#EFE6E0' },
  skeletonBarFull: { width: '100%', height: 12, borderRadius: 6, backgroundColor: '#F5EFEA' },
  skeletonBarMid: { width: '72%', height: 12, borderRadius: 6, backgroundColor: '#F5EFEA' },
});
