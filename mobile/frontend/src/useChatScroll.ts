import { useRef, type ComponentRef } from 'react';
import type { ScrollView, ScrollViewProps } from 'react-native';

export function useChatScroll() {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const nearEnd = useRef(true);

  function followEnd() {
    if (nearEnd.current) ref.current?.scrollToEnd({ animated: false });
  }

  const onScroll: ScrollViewProps['onScroll'] = ({ nativeEvent }) => {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
    nearEnd.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 60;
  };

  return { ref, onScroll, scrollEventThrottle: 16, onLayout: followEnd, onContentSizeChange: followEnd };
}
