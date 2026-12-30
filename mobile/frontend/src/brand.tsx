import { Text } from 'react-native';

const brandFont = { fontFamily: 'InterSemi' };

export function wordmark(fontSize: number) {
  return { ...brandFont, fontSize, letterSpacing: -2 * fontSize / 31 };
}

// Preserve surrounding text styles when the brand appears inside a sentence.
export function BrandText({ children }: { children: string }) {
  return children.split(/(\bGelsene\b)/i).map((part, i) =>
    i % 2 ? <Text key={i} style={brandFont}>{part}</Text> : part
  );
}
