import { venuePhotos } from './venuePhotos';
import type { ImageSourcePropType } from 'react-native';
import { venues } from './venues';

export const categories = ['Etkinlik', 'Restoran', 'Kampanya', 'Topluluk', 'Taksi'] as const;
export type Category = typeof categories[number];
export const categoryTitles: Record<Category, string> = {
  Etkinlik: 'Etkinlikler', Restoran: 'Restoranlar', Kampanya: 'Kampanyalar',
  Topluluk: 'Topluluklar', Taksi: 'Ortak Taksi İlanları',
};

export const photos = {
  photoWalk: require('../assets/photo-walk.png') as ImageSourcePropType,
  event: require('../assets/home-event.jpg') as ImageSourcePropType,
  eventFestival: require('../assets/event-festival.jpg') as ImageSourcePropType,
  eventCoffeeWorkshop: require('../assets/event-coffee-workshop.jpg') as ImageSourcePropType,
  eventHiking: require('../assets/event-hiking.jpg') as ImageSourcePropType,
  eventOpenAirCinema: require('../assets/event-open-air-cinema.jpg') as ImageSourcePropType,
  eventArtWorkshop: require('../assets/event-art-workshop.jpg') as ImageSourcePropType,
  eventBeachYoga: require('../assets/event-beach-yoga.jpg') as ImageSourcePropType,
  eventTheatre: require('../assets/event-theatre.jpg') as ImageSourcePropType,
  eventCareerTech: require('../assets/event-career-tech.png') as ImageSourcePropType,
  eventGameNight: require('../assets/event-game-night.png') as ImageSourcePropType,
  profile: require('../assets/profile-avatar.jpg') as ImageSourcePropType,
  elif: require('../assets/social-elif.jpg') as ImageSourcePropType,
  mert: require('../assets/social-mert.jpg') as ImageSourcePropType,
  zeynep: require('../assets/social-zeynep.jpg') as ImageSourcePropType,
  bar: require('../assets/venue-bar.jpg') as ImageSourcePropType,
  coffee: require('../assets/venue-coffee.jpg') as ImageSourcePropType,
  food: require('../assets/venue-food.jpg') as ImageSourcePropType,
};

export type Listing = {
  id: string;
  category: Category;
  title: string;
  meta: string;
  tag: string;
  image: ImageSourcePropType;
  venue?: typeof venues[number];
  post?: { description: string } & ({ kind: 'personal'; contact: string } | { kind: 'community'; event: Listing });
};

const groups = ['Kafe', 'Restoran', 'Pub / Bar'].map(kind =>
  venues.filter(v => v.kind === kind && venuePhotos[v.coords]));
// Her türden birer mekân gösterirken rehberdeki grup içi sıralamayı koru.
const venueListings: Listing[] = Array.from({ length: Math.max(...groups.map(g => g.length)) },
  (_, i) => groups.flatMap(group => group.slice(i, i + 1))).flat().map(venue => ({
    id: 'venue-' + venue.coords, category: 'Restoran', title: venue.name, tag: venue.kind,
    meta: venue.kind + ' · ' + venue.address.split(',')[0], image: venuePhotos[venue.coords]!.image, venue,
  }));

const photoWalk: Listing = { id: 'yuruyus', category: 'Etkinlik', title: 'Fotoğraf Yürüyüşü', meta: 'Pazar · 10:00 · Üniversite, Bandırma', tag: 'Topluluk etkinliği', image: photos.photoWalk };

export const listings: Listing[] = [
  { id: 'brain-battle', category: 'Etkinlik', title: 'Brain Battle', meta: 'Boho Bandırma · 25 Aralık Cuma', tag: 'Yarışma', image: require('../assets/brain-battle.jpg') },
  { id: 'sahne', category: 'Etkinlik', title: 'Alternatif Sahne', meta: 'Bugün · 21:00 · Merkez, Bandırma', tag: 'Konser · Canlı müzik', image: require('../assets/posters/stage.png') },
  photoWalk,
  ...venueListings,
  { id: 'kahve', category: 'Kampanya', title: 'Öğrenciye kahve ikramı', meta: 'Bugün · Demo Müzik 23', tag: 'Örnek kampanya', image: require('../assets/ghost-coffee-story.jpg') },
  { id: 'menu', category: 'Kampanya', title: 'Menüde %15 indirim', meta: 'Öğrenci kartıyla · Demo Burger 01', tag: 'Örnek kampanya', image: venuePhotos['40.3440,27.9580']!.image },
  { id: 'fotograf', category: 'Topluluk', title: 'Üniversite Fotoğraf Topluluğu', meta: 'Yeni etkinlik · Fotoğraf yürüyüşü', tag: 'Fotoğraf', image: photos.photoWalk },
  { id: 'muzik', category: 'Topluluk', title: 'Bandırma Müzik Topluluğu', meta: 'Bu hafta 2 buluşma', tag: 'Müzik', image: photos.event },
  { id: 'taksi1', category: 'Taksi', title: 'Kampüsten Çarşıya yol arkadaşı', meta: 'Bugün · 18:30 · 2 boş yer', tag: 'Ortak taksi', image: photos.bar },
  { id: 'taksi2', category: 'Taksi', title: 'İskele yönüne ortak taksi', meta: 'Bugün · 20:00 · 1 boş yer', tag: 'Ortak yolculuk', image: photos.coffee },
];

export const social: Listing[] = [
  { id: 'zeynep', category: 'Topluluk', title: 'Konser arkadaşı arıyorum 🎶', meta: 'Zeynep · 2 saat önce', tag: 'Konser', image: require('../assets/posters/music.png'),
    post: { kind: 'personal', contact: 'Zeynep Demir', description: 'Konsere birlikte gidecek birini arıyorum. Öncesinde buluşup sahneye beraber geçebiliriz.' } },
  { id: 'mert', category: 'Topluluk', title: 'Bandırma’da kahve ve sohbet?', meta: 'Mert · 4 saat önce', tag: 'Kahve', image: require('../assets/posters/coffee.png'),
    post: { kind: 'personal', contact: 'Mert Kaya', description: 'Bandırma’da kahve içip sohbet etmek isteyen var mı? Mekânı birlikte seçelim.' } },
  { id: 'elif', category: 'Topluluk', title: 'Fotoğraf turu için ekip', meta: 'Elif · 6 saat önce', tag: 'Fotoğraf', image: require('../assets/posters/art.png'),
    post: { kind: 'personal', contact: 'Elif Yılmaz', description: 'Sahilde gün batımını fotoğraflamak için küçük bir ekip kuruyorum. Telefonla da katılabilirsin.' } },
  { id: 'photo-club', category: 'Topluluk', title: 'Pazar günü fotoğraf yürüyüşü', meta: 'Üniversite Fotoğraf Topluluğu · 8 saat önce', tag: 'Fotoğraf', image: require('../assets/posters/hike.png'),
    post: { kind: 'community', event: photoWalk, description: 'Pazar sabahı kampüste buluşup Bandırma’yı birlikte fotoğraflıyoruz. İlk kez katılacakları da bekliyoruz.' } },
];

export type Message = { text: string; time: string; mine: boolean };
export type Conversation = {
  name: string;
  kind: 'Özel' | 'Etkinlik' | 'Topluluk';
  unread: number;
  messages: Message[];
};

const conversationRows: [string, Conversation['kind'], number, string, string][] = [
  ['Zeynep Demir', 'Etkinlik', 2, 'Bugün konsere gidiyor musun?', '12:24'],
  ['Mert Kaya', 'Özel', 1, 'Bandırma’daki kafeye gelebilirim.', '11:46'],
  ['Rooftop Party Ekibi', 'Etkinlik', 3, 'Elif: Saat 20.00’da buluşuyoruz! 🎉', '10:32'],
  ['Elif Yılmaz', 'Özel', 0, 'Tamamdır, görüşürüz 😊', 'Dün'],
  ['Üniversite Fotoğraf Topluluğu', 'Topluluk', 0, 'Yeni etkinlik duyuruldu! 📸', 'Dün'],
  ['Ahmet Arslan', 'Özel', 0, 'Teşekkür ederim, süper olur.', 'Salı'],
  ['Bandırma Etkinlikleri', 'Etkinlik', 0, 'Bu hafta sonu 3 yeni etkinlik eklendi.', 'Salı'],
  ['Ceren Şahin', 'Topluluk', 0, 'Fotoğraf turuna katılıyor musun?', 'Pzt'],
  ['Oyun Grubu', 'Topluluk', 0, 'Mert: Bu akşam buluşalım mı?', 'Pzt'],
];

export const initialConversations = conversationRows.map(([name, kind, unread, text, time]) => ({
  name, kind, unread, messages: [{ text, time, mine: false }],
}));
export const lower = (value: string) => value.toLocaleLowerCase('tr-TR');
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2)
  .map((word) => word[0]).join('').toLocaleUpperCase('tr-TR');
