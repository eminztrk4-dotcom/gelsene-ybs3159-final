import { Easing } from 'react-native-reanimated';

export const motion = {
  button: 0.97, secondaryButton: 0.98, card: 0.975, tile: 0.92, tabIcon: 0.88,
  chip: 0.95, heart: 0.82, fabAdd: 0.92, search: 0.985, hover: 1.015,
  pressIn: 90, fadeShort: 180, fadeMedium: 240, reveal: 280, toastIn: 240, toastOut: 160,
  stagger: 55, scrollDelay: 60,
  press: { duration: 220, dampingRatio: 0.9, overshootClamping: true },
  pop: { duration: 380, dampingRatio: 0.55 },
  settle: { duration: 400, dampingRatio: 1, overshootClamping: true },
  sheet: { duration: 300, dampingRatio: 0.8 },
  lens: { duration: 280, dampingRatio: 0.92, overshootClamping: true },
  out: Easing.bezier(0.22, 1, 0.36, 1),
  inOut: Easing.bezier(0.77, 0, 0.175, 1),
  sheetEase: Easing.bezier(0.32, 0.72, 0, 1),
} as const;
