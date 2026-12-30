import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

function preference(listen: (update: (value: boolean) => void) => (() => void) | undefined) {
  const subscribers = new Set<() => void>();
  let current: boolean | undefined;
  let stop: (() => void) | undefined;
  return {
    snapshot: () => current,
    subscribe(callback: () => void) {
      subscribers.add(callback);
      if (subscribers.size === 1) stop = listen((value) => {
        if (current === value) return;
        current = value;
        subscribers.forEach((notify) => notify());
      });
      return () => {
        subscribers.delete(callback);
        if (!subscribers.size) { stop?.(); stop = undefined; }
      };
    },
  };
}

function nativePreference(event: 'reduceMotionChanged' | 'screenReaderChanged', read: () => Promise<boolean>,
  update: (value: boolean) => void) {
  let live = true;
  const set = (value: boolean) => { if (live) update(value); };
  const subscription = AccessibilityInfo.addEventListener(event, set);
  void read().then(set).catch(() => {});
  return () => { live = false; subscription.remove(); };
}

const motionPreference = preference((update) => {
  if (Platform.OS !== 'web') {
    return nativePreference('reduceMotionChanged', () => AccessibilityInfo.isReduceMotionEnabled(), update);
  }
  if (typeof window === 'undefined' || !window.matchMedia) return;
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const change = () => update(media.matches);
  change();
  media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
});

const readerPreference = preference((update) => {
  if (Platform.OS === 'web') return;
  return nativePreference('screenReaderChanged', () => AccessibilityInfo.isScreenReaderEnabled(), update);
});

const serverSnapshot = () => undefined;

export function useReducedMotionLive() {
  const initial = useReducedMotion();
  return useSyncExternalStore(motionPreference.subscribe, motionPreference.snapshot, serverSnapshot) ?? initial;
}

export function useScreenReader() {
  return useSyncExternalStore(readerPreference.subscribe, readerPreference.snapshot, serverSnapshot) ?? false;
}
