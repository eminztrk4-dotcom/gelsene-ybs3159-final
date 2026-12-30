import { checkVenueVisibility } from './VenuePhoto';
import { Children, useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Platform, ScrollView } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { RailDragging } from './PressableScale';
import { ui } from './ui';

const gap = 12;
export const cardWidths = { social: 180, venue: 164 };

export function CardRail({ children, cardWidth, label }: {
  children: ReactNode; cardWidth: number; label: string;
}) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const step = cardWidth + gap;
  const dragging = useSharedValue(false);

  // Touch and trackpads use native scrolling. Enable mouse dragging in the Expo web preview.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node: unknown = ref.current?.getScrollableNode();
    if (!(node instanceof HTMLElement)) return;
    node.style.userSelect = 'none';
    node.style.scrollPaddingInline = '2px';
    let start: { x: number; y: number; offset: number } | undefined;
    let dragged = false;

    const down = (e: PointerEvent) => {
      dragged = false;
      dragging.value = false;
      if (e.pointerType === 'mouse' && e.button === 0) {
        start = { x: e.clientX, y: e.clientY, offset: node.scrollLeft };
      }
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerType !== 'mouse') return;
      const dx = e.clientX - start.x;
      if (!dragged) {
        if (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(e.clientY - start.y)) return;
        node.style.scrollSnapType = 'none';
        dragged = true;
        dragging.value = true;
      }
      node.scrollLeft = start.offset - dx;
    };
    const finish = () => {
      if (!start) return;
      const from = start.offset;
      start = undefined;
      if (!dragged) return;
      const dx = node.scrollLeft - from;
      const target = Math.abs(dx) < 20 ? from : dx > 0
        ? Math.ceil(node.scrollLeft / step) * step : Math.floor(node.scrollLeft / step) * step;
      node.style.scrollSnapType = 'x mandatory';
      node.scrollLeft = target;
    };
    const click = (e: MouseEvent) => {
      if (dragged && e.detail > 0) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
        dragging.value = false;
      }
    };
    const preventDrag = (e: DragEvent) => e.preventDefault();
    node.addEventListener('pointerdown', down, true);
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', finish, true);
    window.addEventListener('pointercancel', finish, true);
    window.addEventListener('blur', finish);
    node.addEventListener('dragstart', preventDrag);
    node.addEventListener('click', click, true);
    return () => {
      node.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', finish, true);
      window.removeEventListener('pointercancel', finish, true);
      window.removeEventListener('blur', finish);
      node.removeEventListener('dragstart', preventDrag);
      node.removeEventListener('click', click, true);
    };
  }, [dragging, step]);

  return <ScrollView onScroll={checkVenueVisibility} scrollEventThrottle={100} ref={ref} horizontal accessibilityLabel={label}
    style={Platform.OS === 'web' ? ui.webHorizontalScroll : undefined}
    onScrollBeginDrag={() => { dragging.value = true; }}
    onScrollEndDrag={() => { dragging.value = false; }}
    onMomentumScrollEnd={() => { dragging.value = false; }}
    nestedScrollEnabled directionalLockEnabled showsHorizontalScrollIndicator={false}
    pagingEnabled={Platform.OS === 'web'} snapToInterval={Platform.OS === 'web' ? undefined : step}
    snapToAlignment="start" decelerationRate="fast" keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ gap, paddingHorizontal: 2, paddingVertical: 6 }}>
    {Children.map(children, (child) => child == null ? null :
      <RailDragging.Provider value={dragging}>{child}</RailDragging.Provider>)}
  </ScrollView>;
}
