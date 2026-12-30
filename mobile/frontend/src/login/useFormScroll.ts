import { type ComponentRef, useCallback, useEffect, useRef } from 'react';
import { Keyboard, Platform, ScrollView, TextInput, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

// The frame already reserves keyboard space. Scroll only within its remaining viewport.
export function useFormScroll() {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const frame = useRef<number | null>(null);
  const reveal = useCallback(() => {
    if (Platform.OS === 'web') return;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const input = TextInput.State.currentlyFocusedInput();
      if (!input) return;
      ref.current?.measureInWindow((_, top, __, height) => {
        input.measureInWindow((_, y, __, h) => {
          if (!h || !height || input !== TextInput.State.currentlyFocusedInput()) return;
          const delta = y < top + 8 ? y - top - 8 : Math.max(0, y + h + 8 - top - height);
          if (Math.abs(delta) > 1) ref.current?.scrollTo({ y: Math.max(0, offset.current + delta), animated: true });
        });
      });
    });
  }, []);
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', reveal);
    return () => {
      subscription.remove();
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [reveal]);
  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    offset.current = event.nativeEvent.contentOffset.y;
  }
  return { scrollProps: { ref, onScroll, scrollEventThrottle: 16 }, reveal };
}
