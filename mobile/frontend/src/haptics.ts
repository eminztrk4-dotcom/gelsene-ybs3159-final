import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

let enabled = true;
let last = 0;
export function setHapticsEnabled(value: boolean) { enabled = value; }
export function isHapticsEnabled() { return enabled; }

function feedback(play: () => Promise<void>, bypassThrottle = false) {
  const now = Date.now();
  if (!enabled || Platform.OS === 'web' || (!bypassThrottle && now - last < 80)) return;
  last = now;
  try { void play().catch(() => {}); } catch { /* Haptics may be unavailable. */ }
}
export const hapticLight = () => feedback(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
export const hapticMedium = () => feedback(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
export const hapticSelection = () => feedback(() => Haptics.selectionAsync());
export const hapticSuccess = () => feedback(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), true);
export const hapticError = () => feedback(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error), true);
