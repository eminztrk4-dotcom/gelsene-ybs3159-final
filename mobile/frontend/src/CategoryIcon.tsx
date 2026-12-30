import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { colors } from './ui';

export const accents = {
  Mekânlar: ['location', '#E1EEFF', '#3764AA'],
  Etkinlik: ['calendar', colors.peach, '#DE501F'],
  Restoran: ['cafe', '#E0F3EA', '#24765C'],
  Kampanya: ['pricetags', '#EEE7FF', '#7651C9'],
  Topluluk: ['people', '#FFE5ED', '#CF4777'],
  Taksi: ['car-sport', '#FFF0C7', '#A56509'],
  Buluşma: ['chatbubbles', '#E0F3EA', '#24765C'],
  Profil: ['person', '#E0F3EA', '#24765C'],
} as const;

export function CategoryIcon({ category }: { category: keyof typeof accents }) {
  const [icon, backgroundColor, color] = accents[category];
  return <View style={{ width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor }}>
    <Ionicons name={icon} size={26} color={color} />
  </View>;
}
