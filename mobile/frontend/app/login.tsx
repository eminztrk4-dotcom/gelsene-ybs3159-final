import { useFormScroll } from '../src/login/useFormScroll';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { AuthFrame, Entrance } from '../src/login/AuthFrame';
import { AuthSheet } from '../src/login/AuthSheet';
import { PressableScale } from '../src/PressableScale';
import { hapticError, hapticSelection, hapticSuccess } from '../src/haptics';
import { motion as appMotion } from '../src/motion';
import { Registration } from '../src/login/Registration';
import { googleLogin, localDemo } from '../src/login/google';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  ActivityIndicator, Keyboard, Platform,
  ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type TextInputProps,
} from 'react-native';
import Animated, {
  FadeIn, ReduceMotion, interpolateColor, useAnimatedStyle,
  useSharedValue, withSequence, withTiming,
} from 'react-native-reanimated';
import { useReducedMotionLive } from '../src/useReducedMotionLive';
import { signIn } from '../src/login/signIn';
import { LoginOrbit, orbitTiming, type LoginPhase } from '../src/login/LoginOrbit';
import { loginTheme as theme } from '../src/login/theme';
import { demoErrorMessage, joinGuest } from '../src/demoRoom/api';
import { pickProfilePhoto, ProfilePhotoImage, type ProfilePhoto } from '../src/profilePhoto';
import { Icon, ui } from '../src/ui';

const { colors, glass, motion, radius, size, spacing, type } = theme;
const frosted = glass.surface === 'glass';
const ink = frosted ? glass.ink : colors.ink;
const secondary = frosted ? glass.secondary : colors.secondary;
const fieldRadius = frosted ? glass.inputRadius : radius.field;
const focusColor = frosted ? glass.orange : colors.orange;
const loginModes = [['team', 'Hesabımla gir'], ['room', 'Oda koduyla katıl']] as const;

export default function LoginScreen() {
  const router = useRouter();
  const { scrollProps, reveal } = useFormScroll();
  const keyboardOpen = useKeyboardState(state => state.isVisible);
  const { height } = useWindowDimensions();
  const compact = height < 650;
  const { roomEnded, switchEmail } = useLocalSearchParams<{ roomEnded?: string; switchEmail?: string }>();
  const [expanded, setExpanded] = useState(roomEnded === '1' || !!switchEmail);
  const wasKeyboardOpen = useRef(false);
  const [registering, setRegistering] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const blurTarget = useRef<ComponentRef<typeof View>>(null);
  const submitting = useRef(false);
  const [email, setEmail] = useState(switchEmail ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const webGuestOnly = Platform.OS === 'web';
  const [mode, setMode] = useState<'team' | 'room'>(webGuestOnly || roomEnded === '1' ? 'room' : 'team');
  const [roomCode, setRoomCode] = useState('');
  const aboutRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [about, setAbout] = useState('');
  const [photo, setPhoto] = useState<ProfilePhoto | null>(null);
  const [picking, setPicking] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState(roomEnded === '1' ? 'Oda kapandı. Yeni bir oda koduyla tekrar katılabilirsin.' : '');
  const [phase, setPhase] = useState<LoginPhase>('idle');
  const busy = googleBusy || phase !== 'idle';
  const reduced = useReducedMotionLive();
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mounted = useRef(true);
  const shake = useSharedValue(0);
  const buttonMotion = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const empty = !email.trim() && !password && !roomCode.trim() && !nickname.trim() && !about.trim() && !photo;

  useEffect(() => {
    if (wasKeyboardOpen.current && !keyboardOpen && empty && !error && !busy && !registering) {
      setExpanded(false);
      hapticSelection();
    }
    wasKeyboardOpen.current = keyboardOpen;
  }, [busy, empty, error, keyboardOpen, reduced, registering]);

  function snap(next: boolean, feedback = true) {
    if (next === expanded) return;
    if (!next) Keyboard.dismiss();
    setExpanded(next);
    if (feedback) hapticSelection();
  }

  function openMode(next: 'team' | 'room') {
    setMode(webGuestOnly ? 'room' : next);
    setError('');
    snap(true, false);
  }

  function focusField() {
    snap(true);
    reveal();
  }

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (successTimer.current !== null) clearTimeout(successTimer.current);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'success') return;
    const timer = setTimeout(() => router.replace('/'), reduced ? 0 : orbitTiming.open);
    return () => clearTimeout(timer);
  }, [phase, reduced, router]);

  function showError(message: string) {
    Keyboard.dismiss();
    setError(message);
    hapticError();
    if (!reduced) shake.value = withSequence(...motion.shake.map((x) => withTiming(x, { duration: motion.shakeStepMs })));
  }

  async function choosePhoto() {
    if (picking || busy) return;
    setPicking(true);
    setPhotoError('');
    try {
      const selected = await pickProfilePhoto();
      if (selected) { setPhoto(selected); setError(''); }
    } catch (issue) {
      setPhotoError(issue instanceof Error ? issue.message : 'Fotoğraf seçilemedi. Tekrar dene.');
    } finally {
      setPicking(false);
    }
  }

  async function submit() {
    if (submitting.current || picking) return;
    const address = email.trim();
    const code = roomCode.replace(/[\s-]+/g, '').toUpperCase();
    const name = nickname.trim();
    if (mode === 'team' && localDemo) return showError('Yerel demoda oda koduyla giriş yapabilirsin.');
    if (mode === 'team' && (!/^\S+@\S+\.\S+$/.test(address) || !password)) {
      showError('E-posta adresini ve şifreni kontrol et.');
      return;
    }
    if (mode === 'room' && (!/^[0-9A-F]{12}$/.test(code) || Array.from(name).length < 2 ||
      Array.from(name).length > 40 || /[\u0000-\u001f\u007f-\u009f]/.test(name))) {
      showError('12 karakterli oda kodunu ve 2–40 karakterli takma adını kontrol et.');
      return;
    }
    submitting.current = true;
    Keyboard.dismiss();
    setPhase('checking');
    setError('');
    const startedAt = Date.now();
    let failure: string | null;
    try {
      if (mode === 'room') {
        await joinGuest(code, name, about.trim(), photo);
        failure = null;
      } else {
        failure = (await signIn({ email: address, password })).error;
      }
    } catch (issue) {
      failure = demoErrorMessage(issue);
    }
    if (!mounted.current) return;
    if (failure) {
      submitting.current = false;
      setPhase('idle');
      showError(failure);
      return;
    }
    const remaining = reduced ? 0 : Math.max(0, orbitTiming.minimum - (Date.now() - startedAt));
    successTimer.current = setTimeout(() => { hapticSuccess(); setPhase('success'); }, remaining);
  }

  async function google() {
    if (submitting.current) return;
    Keyboard.dismiss();
    setError('');
    setGoogleBusy(true);
    submitting.current = true;
    try {
      const issue = await googleLogin();
      if (!mounted.current) return;
      if (issue) showError(issue);
      else { hapticSuccess(); router.replace('/'); }
    } catch {
      if (mounted.current) showError('Google oturumu açılamadı. Bağlantını kontrol edip tekrar dene.');
    } finally {
      submitting.current = false;
      if (mounted.current) setGoogleBusy(false);
    }
  }

  const preview = <View style={styles.preview}>
    <Text accessibilityRole="header" style={styles.title}>Hoş geldin</Text>
    <Text style={styles.body}>Kampüste neler oluyor, birlikte keşfedelim.</Text>
    <View style={styles.previewActions}>
      {!webGuestOnly && <PressableScale accessibilityLabel="Giriş yap" scaleTo={appMotion.button} haptic="light" hapticOn="pressIn"
        pressedOverlayColor={motion.primaryPressed} onPress={() => openMode('team')} style={[styles.touch, styles.previewButton, ui.actionSurface]}>
        <Text style={styles.buttonText}>Giriş yap</Text>
      </PressableScale>}
      <PressableScale accessibilityLabel="Oda koduyla katıl" scaleTo={appMotion.button} haptic="light" hapticOn="pressIn"
        pressedOverlayColor={motion.primaryPressed} onPress={() => openMode('room')} style={[styles.touch, styles.previewButton, ui.actionSurface]}>
        <Text style={styles.buttonText}>Oda koduyla katıl</Text>
      </PressableScale>
    </View>
  </View>;

  return <>
    <AuthFrame busy={busy} registration={registering} sheet={!registering} blurTarget={frosted ? blurTarget : undefined}>
      {registering ? <View style={styles.fill}>
        <Registration onExit={() => setRegistering(false)} onDone={() => router.replace('/')} />
      </View> : <AuthSheet room={mode === 'room'} expanded={expanded} onChange={snap} reduced={reduced} keyboardOpen={keyboardOpen} busy={busy} preview={preview} blurTarget={blurTarget}>
        <Animated.View style={styles.fill}>
            <ScrollView {...scrollProps} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
              bounces={false} overScrollMode="never" style={styles.login}
              contentContainerStyle={[styles.content, compact && styles.compact, mode === 'room' && { paddingTop: 2 }]}>
              <Entrance reduced={reduced} delay={90} style={!compact && styles.intro}>
                {!webGuestOnly && <AnimatedTabs mode={mode} reduced={reduced} onChange={(value) => {
                      if (value === mode) return;
                      hapticSelection();
                      Keyboard.dismiss();
                      setMode(value);
                      setError('');
                      setShowPassword(false);
                    }} />}
                {!compact && <>
                <Text accessibilityRole="header" style={styles.title}>{mode === 'team' ? 'Hoş geldin' : 'Odaya katıl'}</Text>
                <Text style={styles.body}>{mode === 'team' ? 'Kampüste neler oluyor, birlikte keşfedelim.' : 'Oda kodunu gir ve kendini tanıt.'}</Text>
                </>}
              </Entrance>
              <Entrance reduced={reduced} delay={160}>
                {mode === 'team' ? <AnimatedInput onFocus={focusField} key="email" label="E-posta" placeholder="E-posta adresin" value={email}
                  keyboardType="email-address" autoComplete="email" autoCapitalize="none" autoCorrect={false}
                  returnKeyType="next" editable={!busy} onSubmitEditing={() => passwordRef.current?.focus()}
                  onChangeText={(value) => { setEmail(value); setError(''); }} /> :
                  <AnimatedInput room onFocus={focusField} key="code" label="Oda kodu" placeholder="12 karakterli kod" value={roomCode}
                    accessory={<View style={{ marginRight: 16 }}><Icon name="hash" color={colors.deep} size={18} /></View>}
                    autoCapitalize="characters" autoComplete="off" autoCorrect={false} maxLength={18}
                    returnKeyType="next" editable={!busy} onSubmitEditing={() => passwordRef.current?.focus()}
                    onChangeText={(value) => { setRoomCode(value.toUpperCase()); setError(''); }} />}
              </Entrance>
              <Entrance reduced={reduced} delay={230}>
                {mode === 'team' ? <AnimatedInput onFocus={focusField} key="password" inputRef={passwordRef} label="Şifre" placeholder="Şifren" value={password}
                  secureTextEntry={!showPassword} autoComplete="current-password" autoCapitalize="none" autoCorrect={false}
                  returnKeyType="go" editable={!busy} onSubmitEditing={submit}
                  onChangeText={(value) => { setPassword(value); setError(''); }}
                  accessory={<PressableScale scaleTo={appMotion.tile} haptic="selection" hapticOn="pressIn"
                    accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                    onPress={() => setShowPassword((value) => !value)} style={[styles.touch, styles.visibility]}>
                    <Animated.View key={String(showPassword)} entering={FadeIn.duration(motion.fadeMs)}>
                      <Icon name={showPassword ? 'eye-off' : 'eye'} color={secondary} size={20} />
                    </Animated.View>
                  </PressableScale>} /> :
                  <View style={styles.person}>
                    <PressableScale scaleTo={appMotion.secondaryButton} haptic="light" hapticOn="pressIn" pressedOverlayColor={motion.secondaryPressed}
                      accessibilityLabel={photo ? 'Profil fotoğrafını değiştir' : 'Profil fotoğrafı ekle'} disabled={busy || picking} onPress={choosePhoto} style={[styles.touch, styles.avatar]}>
                      {photo ? <ProfilePhotoImage uri={photo.uri} size={54} /> : <Icon name={picking ? 'clock' : 'camera'} size={23} color={colors.deep} />}
                      <View style={styles.plus}><Icon name={photo ? 'edit-2' : 'plus'} size={13} color={colors.deep} /></View>
                    </PressableScale>
                    <View style={styles.fill}>
                  <AnimatedInput room onFocus={focusField} key="nickname" inputRef={passwordRef} label="Takma ad" placeholder="Odada görünen adın" value={nickname}
                    autoCapitalize="words" autoComplete="off" maxLength={40} returnKeyType="next" editable={!busy}
                    onSubmitEditing={() => aboutRef.current?.focus()} onChangeText={(value) => { setNickname(value); setError(''); }} />
                    </View>
                  </View>}
              </Entrance>
              {mode === 'room' && <View style={{ gap: 8 }}>
                <AnimatedInput room onFocus={focusField} inputRef={aboutRef} label="Hakkında (isteğe bağlı)"
                  placeholder="Kısaca kendinden bahset…" value={about} onChangeText={setAbout}
                  multiline maxLength={240} editable={!busy} />
                {photo && <PressableScale scaleTo={appMotion.secondaryButton} haptic="light" hapticOn="pressIn" pressedOverlayColor={motion.secondaryPressed}
                  accessibilityLabel="Fotoğrafı kaldır" disabled={busy || picking}
                  onPress={() => { setPhoto(null); setPhotoError(''); setError(''); }} style={[styles.touch, styles.google, { minHeight: 48 }]}>
                  <Text style={styles.googleLabel}>Fotoğrafı kaldır</Text>
                </PressableScale>}
                {!!photoError && <Text accessibilityRole="alert" style={styles.error}>{photoError}</Text>}
              </View>}
              {error !== '' && <Entrance reduced={reduced} offset={0} duration={180}>
                <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
              </Entrance>}
              {mode === 'team' && <Entrance reduced={reduced} delay={300}>
                <Animated.View style={buttonMotion}>
                  <PressableScale scaleTo={appMotion.button} haptic="light" hapticOn="pressIn" pressedOverlayColor={motion.primaryPressed}
                    accessibilityLabel="Giriş yap" accessibilityState={{ busy, disabled: busy }}
                    disabled={busy || picking} onPress={submit}
                    style={[styles.touch, styles.button]}>
                    <ButtonLoader phase={phase} label="Giriş yap" />
                  </PressableScale>
                </Animated.View>
              </Entrance>}
              {mode === 'team' && <PressableScale scaleTo={appMotion.secondaryButton} haptic="light" hapticOn="pressIn" pressedOverlayColor={motion.secondaryPressed}
                accessibilityLabel="Google ile giriş yap" accessibilityState={{ busy: googleBusy, disabled: busy }} onPress={google} disabled={busy}
                style={[styles.touch, styles.google]}>
                {googleBusy ? <ActivityIndicator color={colors.deep} /> : <MaterialCommunityIcons name="google" size={21} color={ink} />}
                <Text style={styles.googleLabel}>Google ile giriş yap</Text>
              </PressableScale>}
            </ScrollView>
            {mode === 'room' && <Animated.View style={[styles.join, buttonMotion]}>
              <PressableScale scaleTo={appMotion.button} haptic="light" hapticOn="pressIn" pressedOverlayColor={motion.primaryPressed}
                accessibilityLabel="Odaya katıl" disabled={busy || picking}
                accessibilityState={{ busy, disabled: busy || picking }} onPress={submit} style={[styles.touch, styles.button]}>
                <ButtonLoader phase={phase} label="Odaya katıl" />
              </PressableScale>
            </Animated.View>}
            {!webGuestOnly && <PressableScale scaleTo={1} haptic="none" pressedOpacity={motion.linkOpacity} accessibilityLabel="Kayıt ol" style={styles.signup}
              onPress={() => { Keyboard.dismiss(); setError(''); setPassword(''); setShowPassword(false); setRegistering(true); }}>
              <Text style={styles.body}>Hesabın yok mu? <Text style={styles.signupText}>Kayıt ol</Text></Text>
            </PressableScale>}
        </Animated.View>
      </AuthSheet>}
    </AuthFrame>
    <LoginOrbit phase={phase} reduced={reduced} />
  </>;
}

function AnimatedTabs({ mode, reduced, onChange }: {
  mode: 'team' | 'room'; reduced: boolean; onChange: (value: 'team' | 'room') => void;
}) {
  const [width, setWidth] = useState(0);
  const selected = useSharedValue(mode === 'team' ? 0 : 1);
  const step = Math.max(0, (width - 12) / 2);
  useEffect(() => {
    selected.value = withTiming(mode === 'team' ? 0 : 1, { duration: reduced ? 0 : motion.tabMs });
  }, [mode, reduced, selected]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: selected.value * (step + 4) }] }));
  const left = useAnimatedStyle(() => ({ color: interpolateColor(selected.value, [0, 1], [colors.deep, secondary]) }));
  const right = useAnimatedStyle(() => ({ color: interpolateColor(selected.value, [0, 1], [secondary, colors.deep]) }));
  return <View accessibilityRole="tablist" accessibilityLabel="Giriş seçenekleri" style={styles.modeRow}
    onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
    {step > 0 && <Animated.View pointerEvents="none" style={[styles.modeSelected, styles.pill, { width: step }, pill]} />}
    {loginModes.map(([value, label], index) => <PressableScale key={value} scaleTo={1} haptic="none" disableAnimation accessibilityRole="tab"
      accessibilityLabel={label} aria-selected={mode === value} accessibilityState={{ selected: mode === value }} onPress={() => onChange(value)} style={styles.mode}>
      <Animated.Text style={[styles.modeLabel, index === 0 ? left : right]}>{label}</Animated.Text>
    </PressableScale>)}
  </View>;
}

function ButtonLoader({ phase, label }: { phase: LoginPhase; label: string }) {
  const busyOpacity = useSharedValue(0);
  const checkOpacity = useSharedValue(0);
  useEffect(() => {
    busyOpacity.value = withTiming(phase === 'checking' ? 1 : 0, { duration: motion.fadeMs });
    checkOpacity.value = withTiming(phase === 'success' ? 1 : 0, { duration: motion.fadeMs });
  }, [busyOpacity, checkOpacity, phase]);
  const labelStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, busyOpacity.value + checkOpacity.value) }));
  const loading = useAnimatedStyle(() => ({ opacity: busyOpacity.value }));
  const success = useAnimatedStyle(() => ({ opacity: checkOpacity.value }));
  return <>
    <Animated.Text style={[styles.buttonText, labelStyle]}>{label}</Animated.Text>
    <Animated.View pointerEvents="none" style={[styles.buttonStatus, loading]}>
      <ActivityIndicator animating={phase !== 'idle'} color={ink} size="small" />
    </Animated.View>
    <Animated.View pointerEvents="none" style={[styles.buttonStatus, success]}><Icon name="check" color={ink} size={21} /></Animated.View>
  </>;
}

function AnimatedInput({ label, inputRef, accessory, onFocus, onBlur, room, ...props }: TextInputProps & {
  room?: boolean;
  label: string; inputRef?: React.Ref<ComponentRef<typeof TextInput>>; accessory?: ReactNode;
}) {
  const focus = useSharedValue(0);
  const focusMotion = useAnimatedStyle(() => ({ opacity: focus.value }));
  const glow = useAnimatedStyle(() => ({ opacity: focus.value * motion.focusGlow }));
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <View style={[styles.control, room && styles.roomField]}>
      <Animated.View pointerEvents="none" style={[styles.focusGlow, glow]} />
      <Animated.View pointerEvents="none" style={[styles.focusOutline, focusMotion]} />
      <TextInput {...props} ref={inputRef} accessibilityLabel={label} style={[styles.input, room && accessory != null && { letterSpacing: 1.2, fontFamily: type.strong }, props.multiline && { minHeight: 72, paddingVertical: 12, textAlignVertical: 'top' }]}
        placeholderTextColor={secondary} selectionColor={focusColor}
        onFocus={(event) => { focus.value = withTiming(1, { duration: motion.focusMs, reduceMotion: ReduceMotion.System }); onFocus?.(event); }}
        onBlur={(event) => { focus.value = withTiming(0, { duration: motion.focusMs, reduceMotion: ReduceMotion.System }); onBlur?.(event); }} />
      {accessory}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  touch: { minWidth: 44, minHeight: 44, overflow: 'hidden' },
  roomField: { backgroundColor: colors.white, borderColor: colors.edge, borderRadius: 17 },
  person: { flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  avatar: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.peach },
  plus: { position: 'absolute', bottom: -2, right: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.edge, justifyContent: 'center', alignItems: 'center' },
  join: { marginHorizontal: spacing.content },
  fill: { flex: 1 },
  preview: { paddingHorizontal: spacing.content, gap: 5 },
  previewActions: { flexDirection: 'row', gap: 8, marginTop: 7 },
  previewButton: { flex: 1, minHeight: 44, paddingHorizontal: 6, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  login: { flexGrow: 0, flexShrink: 1 },
  content: { padding: spacing.content, paddingBottom: 8, gap: 11 },
  compact: { paddingTop: 10, paddingBottom: 2, gap: 5 },
  google: { borderWidth: 1, borderColor: frosted ? glass.inputBorder : colors.edge, backgroundColor: frosted ? glass.google : colors.white, minHeight: 50, borderRadius: 26, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9, paddingHorizontal: 10 },
  googleLabel: { fontFamily: 'InterSemi', fontSize: 15, color: ink, flexShrink: 1 },
  signup: { minHeight: 44, marginBottom: 8, justifyContent: 'center', alignItems: 'center' },
  signupText: { color: frosted ? glass.signup : colors.deep, fontFamily: type.strong },
  intro: { gap: spacing.label, marginBottom: spacing.label },
  modeRow: { flexDirection: 'row', gap: 4, padding: 4, backgroundColor: colors.peach, borderRadius: 28, marginBottom: 8 },
  mode: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 24, paddingHorizontal: 4 },
  modeSelected: { backgroundColor: colors.white, boxShadow: '0 2px 5px rgba(90,43,14,0.09)' },
  pill: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: 24 },
  modeLabel: { color: secondary, fontFamily: type.strong, fontSize: 13, textAlign: 'center' },
  title: { fontFamily: type.strong, fontSize: size.heading, letterSpacing: -0.8, lineHeight: size.heading + 5, color: ink },
  body: { fontFamily: type.text, fontSize: size.body, lineHeight: 21, color: secondary },
  field: { gap: spacing.label },
  label: { fontFamily: type.strong, fontSize: size.body, color: ink },
  control: { minHeight: size.control, flexDirection: 'row', alignItems: 'center', borderRadius: fieldRadius, backgroundColor: frosted ? glass.input : colors.field, borderWidth: 1, borderColor: frosted ? glass.inputBorder : colors.edge },
  focusOutline: { ...StyleSheet.absoluteFill, margin: -1, borderRadius: fieldRadius, borderWidth: 1.5, borderColor: focusColor },
  focusGlow: { ...StyleSheet.absoluteFill, margin: -3, borderRadius: fieldRadius + 3, borderWidth: 3, borderColor: focusColor },
  input: { flex: 1, minWidth: 0, minHeight: size.control, paddingHorizontal: spacing.field, color: ink, fontFamily: type.text, fontSize: size.input },
  visibility: { width: size.control, height: size.control, alignItems: 'center', justifyContent: 'center' },
  error: { fontFamily: type.text, fontSize: size.body, color: colors.error },
  button: { minHeight: size.control, justifyContent: 'center', alignItems: 'center', ...ui.actionSurface, borderRadius: 27, marginTop: spacing.label, paddingHorizontal: spacing.field },
  buttonText: { fontFamily: type.strong, fontSize: size.input, textAlign: 'center', ...ui.actionText },
  buttonStatus: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
