import { PressableScale } from './PressableScale';
import { motion } from './motion';
import { AnimatedHeart } from './AnimatedHeart';
import { hapticSelection, hapticLight } from './haptics';
import { VenuePhoto } from './VenuePhoto';
import { FeaturedPosterVideo } from './FeaturedPosterVideo';
import type { HomeTourTarget } from './HomeTour';
import { venueMapsUrl } from './venues';
import { PeachBackdrop } from './PeachBackdrop';
import { CardRail, cardWidths } from './CardRail';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Linking, Platform } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { ReduceMotion, FadeInRight, useAnimatedStyle, useSharedValue, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useReducedMotionLive } from './useReducedMotionLive';
import { AttentionGlyph, PressAccent, PressOverlay, rise, useHomeIntro } from './Reveal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { BackHandler, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CampaignStories, type BusinessStoryActions, type CampaignStoryState } from './CampaignStories';
import { categories, categoryTitles, listings, lower, social, type Category, type Listing } from './demo';
import { Button, Chips, Heading, Icon, IconButton, ListingRow, SectionTitle, Tag, colors, ui, SearchBox } from './ui';

const bandirmaCenter = { lat: 40.3522, lng: 27.9767 };
function distanceMeters(a: { lat: number; lng: number }, coords: string) {
  const [lat, lng] = coords.split(',').map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
  const rad = Math.PI / 180;
  const dLat = (lat - a.lat) * rad;
  const dLng = (lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export type Collection = Category | 'Mekânlar' | 'Sosyalleşme İlanları';
type OpenListing = (item: Listing) => void;
type Favorites = { saved: readonly string[]; onSave: (id: string) => void };
export type Filters = { category: string; time: string; distance: string };
export const defaultFilters: Filters = { category: 'Tümü', time: 'Tüm tarihler', distance: '10 km içinde' };
const filterCategories = ['Tümü', ...categories, 'Mekânlar'];

function matchesCategory(item: Listing, category: string) {
  if (category === 'Tümü') return true;
  if (category === 'Restoran') return item.venue?.kind === 'Restoran';
  if (category === 'Mekânlar') return !!item.venue && item.venue.kind !== 'Restoran';
  return item.category === category;
}

import { accents, CategoryIcon } from './CategoryIcon';

export function Home({ onOpen, onCollection, onSearch, onFilters, onFeatured, featuredOpen, saved, onSave, tourTarget, activityListings = [] }: {
  activityListings?: Listing[];
  onOpen: OpenListing; onCollection: (collection: Collection) => void;
  onSearch: () => void; onFilters: () => void;
  onFeatured: (listing: Listing) => void; featuredOpen: boolean;
  tourTarget?: (key: HomeTourTarget, view: ComponentRef<typeof View> | null) => void;
} & Favorites) {
  const firstVisit = useHomeIntro();
  // Web layout entrances can temporarily position rail children outside their row.
  const intro = firstVisit && !tourTarget && Platform.OS !== 'web';
  const featured = listings[0];
  const [place, date] = featured.meta.split(' · ');
  const [day, month, weekday] = date.split(' ');
  return <View style={ui.stack}>
    <Animated.View ref={(view: ComponentRef<typeof View> | null) => { tourTarget?.('featured', view); }} collapsable={false}
      style={styles.hero} entering={intro ? rise(0, 14) : undefined}>
      <Animated.Image accessible={false} source={featured.image} resizeMode="cover" style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]}
        entering={intro ? ZoomIn.duration(800).easing(motion.out).withInitialValues({ transform: [{ scale: 1.05 }] }) : undefined} />
      <FeaturedPosterVideo active={!featuredOpen} loop />
      <LinearGradient pointerEvents="none" colors={['#120C1800', '#120C18C9', '#120C18FA']}
        locations={[0, 0.54, 1]} style={styles.shade} />
      <View style={styles.heroTop}>
        <Animated.View style={styles.date} entering={intro ? ZoomIn.duration(380).withInitialValues({ transform: [{ scale: 0.9 }] }) : undefined}><Text style={styles.day}>{day}</Text><Text style={styles.month}>{month.slice(0, 3).toLocaleUpperCase('tr-TR')}</Text></Animated.View>
        <View style={styles.heroActions}>
          <View accessible accessibilityRole="image" accessibilityLabel="Öne çıkan etkinlik" style={styles.hotBadge}>
            <Ionicons name="sparkles-outline" size={24} color={colors.deep} />
          </View>
          <View style={styles.actionDivider} />
          <SaveButton featured item={featured} saved={saved} onSave={onSave} />
        </View>
      </View>
      <View style={styles.heroCaption}>
        <Animated.View style={styles.genre} entering={intro ? rise(55) : undefined}>
          <Icon name="award" size={13} color={colors.peach} />
          <Text style={styles.genreText}>{featured.tag}</Text>
        </Animated.View>
        <Animated.Text style={styles.eventName} entering={intro ? rise(110) : undefined}>{featured.title}</Animated.Text>
        <Animated.View style={styles.eventMeta} entering={intro ? rise(165) : undefined}>
          <View style={styles.info}><Icon name="map-pin" size={14} color={colors.peach} /><Text style={styles.infoText}>{place}</Text></View>
          {weekday && <View style={styles.info}><Icon name="calendar" size={14} color={colors.peach} /><Text style={styles.infoText}>{weekday}</Text></View>}
        </Animated.View>
        <Animated.View entering={intro ? rise(220) : undefined}>
        <PressableScale accessibilityRole="button" accessibilityLabel="Detaylar" haptic="light" scrollSafe pressedBackground="#FFDCCB" onPress={() => onFeatured(featured)} style={[styles.details]}>
          {(down) => <>
            <Text style={[ui.name, styles.detailsText]}>Detaylar</Text>
            <PressAccent down={down} y={-2}>
              <AttentionGlyph hint={intro}><Icon name="chevron-up" size={19} color={colors.deep} /></AttentionGlyph>
            </PressAccent>
          </>}
        </PressableScale>
        </Animated.View>
      </View>
    </Animated.View>
    <Animated.View ref={(view: ComponentRef<typeof View> | null) => { tourTarget?.('search', view); }} collapsable={false}
      entering={intro ? rise(140) : undefined} style={[ui.row, styles.homeSearchRow]}>
      <PressableScale accessibilityRole="button" accessibilityLabel="Etkinlik, mekân veya topluluk ara" scaleTo={motion.search} scrollSafe pressedBorder="#FF6B3566" onPress={onSearch} style={[styles.search, ui.flex]}>
        {(down) => <>
          <PressAccent down={down} scale={1.1}><Icon name="search" color={colors.muted} size={19} /></PressAccent>
          <Text style={[ui.meta, ui.flex]}>Etkinlik, mekân veya topluluk ara</Text>
        </>}
      </PressableScale>
      <FilterButton onPress={onFilters} />
    </Animated.View>
    <View ref={(view) => { tourTarget?.('categories', view); }} collapsable={false}>
      <CategoryTiles intro={intro} onSelect={onCollection} />
    </View>
    <Animated.View entering={intro ? rise(330) : undefined}>
      <SectionTitle title="Sosyalleşme ilanları" onOpen={() => onCollection('Sosyalleşme İlanları')} />
    </Animated.View>
    <View ref={(view) => { tourTarget?.('social', view); }} collapsable={false}>
    <CardRail label="Sosyalleşme ilanları" cardWidth={cardWidths.social}>
      {[...activityListings, ...social].map((item, index) => <Animated.View key={item.id} style={[styles.card, styles.socialCard]}
        entering={intro && index < 3 ? FadeInRight.delay(350 + index * 50).duration(420).easing(motion.out)
          .withInitialValues({ opacity: 0, transform: [{ translateX: 14 }] }) : undefined}>
        <PressableScale accessibilityRole="button" scaleTo={motion.card} scrollSafe onPress={() => onOpen(item)}
          style={[styles.socialCardContent]}>
          {(down) => <>
          <PressOverlay down={down} color={colors.peach} strength={0.35} />
          <PressAccent down={down} scale={1.04}>
            <Image source={item.image} resizeMode="contain" style={styles.socialPhoto} />
          </PressAccent>
          <View style={styles.itemPress}>
            <Text style={styles.cardTitle}>{item.title}</Text><Text style={ui.meta}>{item.meta}</Text>
          </View>
          </>}
        </PressableScale>
        <View style={styles.socialCardSave}>
          <SaveButton item={item} saved={saved} onSave={onSave} />
        </View>
      </Animated.View>)}
    </CardRail>
    </View>
    <SectionTitle title="Yakındaki mekânlar" onOpen={() => onCollection('Mekânlar')} />
    <CardRail label="Yakındaki mekânlar" cardWidth={cardWidths.venue}>
      {listings.filter((item) => item.category === 'Restoran').map((item) =>
        <PressableScale key={item.id} accessibilityRole="button" scaleTo={motion.card} scrollSafe haptic="light" onPress={() => onOpen(item)}
          style={[styles.card, styles.venueCard]}>
          {(down) => <>
          <PressAccent down={down} scale={1.04}><VenuePhoto item={item} style={styles.venuePhoto} /></PressAccent>
          <View style={styles.venueCopy}><Text numberOfLines={2} style={styles.cardTitle}>{item.title}</Text><Text numberOfLines={2} style={ui.meta}>{item.meta}</Text></View>
          </>}
        </PressableScale>)}
    </CardRail>
  </View>;
}

function FilterButton({ onPress }: { onPress: () => void }) {
  return <PressableScale accessibilityRole="button" accessibilityLabel="Filtreleri aç" scaleTo={motion.tile} haptic="light" pressedBackground={colors.peach} scrollSafe onPress={onPress}
    style={[styles.filters]}>
    {(down) => <PressAccent down={down} degrees={8}><Ionicons name="options-outline" size={23} color={colors.deep} /></PressAccent>}
  </PressableScale>;
}

function CategoryTiles({ onSelect, large = false, intro = false }: { onSelect: (category: Collection) => void; large?: boolean; intro?: boolean }) {
  if (!large) return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
    {categories.map((category, index) => {
      return <Animated.View key={category} entering={intro ? rise(180 + index * 40, 8, 400) : undefined}>
      <PressableScale accessibilityRole="button" scaleTo={motion.tile} scrollSafe onPress={() => onSelect(category)}
        style={styles.category} pressedOpacity={0.8}>
        <CategoryIcon category={category} />
        <Text style={styles.categoryLabel}>{category}</Text>
      </PressableScale>
      </Animated.View>;
    })}
  </ScrollView>;
  const groups = [...categories, 'Mekânlar'] as const;
  return <View style={ui.wrap}>{groups.map((category) => {
    const [icon] = accents[category];
    return <PressableScale key={category} accessibilityRole="button" scaleTo={motion.tile} scrollSafe onPress={() => onSelect(category)}
      style={styles.tile} pressedOpacity={0.8}>
      <PeachBackdrop compact />
      <Ionicons name={icon} color={colors.deep} size={27} />
      <Text style={styles.categoryLabel}>{category === 'Mekânlar' || category === 'Taksi' ? category : categoryTitles[category]}</Text>
    </PressableScale>;
  })}</View>;
}

function SaveButton({ item, saved, onSave, featured = false }: Favorites & { item: Listing; featured?: boolean }) {
  const active = saved.includes(item.id);
  return <PressableScale accessibilityRole="button" accessibilityState={{ selected: active }}
    accessibilityLabel={active ? 'Favorilerden çıkar' : 'Favoriye ekle'} scaleTo={1} scrollSafe={!featured} onPress={() => { (active ? hapticSelection : hapticLight)(); onSave(item.id); }}
    style={[styles.save, featured ? styles.heroSave : styles.softSave]}>
    {(down) => <AnimatedHeart active={active} featured={featured} down={down} color={featured ? '#D86B45' : colors.deep} emptyColor={featured ? '#D86B45' : colors.ink} />}
  </PressableScale>;
}

export function CollectionScreen({ collection, onBack, onOpen, campaignStories, businessCampaigns, businessStories, openCampaigns, activityListings = [] }: {
  activityListings?: Listing[];
  collection: Collection; onBack: () => void; onOpen: OpenListing; campaignStories: CampaignStoryState;
  businessCampaigns?: ReactNode;
  businessStories?: BusinessStoryActions;
  openCampaigns: () => void;
}) {
  const catalog = listings.filter((item) => matchesCategory(item, collection));
  const entries = collection === 'Sosyalleşme İlanları' ? [...activityListings, ...social] :
    collection === 'Etkinlik' ? [...activityListings, ...catalog] : catalog;
  const [tag, setTag] = useState('Tümü');
  const tags = [...new Set(entries.map((item) => item.tag))];
  return <View style={ui.stack}>
    <Heading title={categoryTitles[collection as Category] ?? collection} onBack={onBack} />
    {collection === 'Kampanya' && <CampaignStories state={campaignStories} onOpen={onOpen} business={businessStories} />}
    <Text style={ui.meta}>Bandırma’da sana yakın olanları keşfet.</Text>
    {collection === 'Etkinlik' && <Button label="Kampanyalar" secondary onPress={openCampaigns} />}
    {businessCampaigns}
    <Chips options={['Tümü', ...tags]} selected={tag} onSelect={setTag} />
    {entries.filter((item) => tag === 'Tümü' || item.tag === tag).map((item) =>
      <ListingRow key={item.id} item={item} onOpen={onOpen} />)}
  </View>;
}

const details: Record<Category, { action: string; description: string }> = {
  Etkinlik: { action: 'Etkinlikle ilgileniyorum', description: 'Tarih, saat ve konum bilgilerini inceleyerek buluşmanı planla.' },
  Restoran: { action: 'Mekânı incele', description: 'Bu örnek mekânın konumunu ve değerlendirmesini keşfet.' },
  Kampanya: { action: 'Fırsatı kaydet', description: 'Öğrencilere yönelik örnek kampanyanın koşullarını incele.' },
  Topluluk: { action: 'Topluluğu incele', description: 'Ortak ilgi alanlarına sahip öğrencileri ve buluşmaları keşfet.' },
  Taksi: { action: 'İlan sahibine mesaj gönder', description: 'Örnek ortak yolculuk ilanının saat ve boş yer bilgileri.' },
};

type SheetBlurTarget = RefObject<ComponentRef<typeof View> | null>;

export function ListingSheet({ item, saved, onSave, onClose, onPostAction, blurTarget }: Favorites & {
  item: Listing; onClose: () => void; onPostAction?: () => void; blurTarget: SheetBlurTarget;
}) {
  const [interested, setInterested] = useState(false);
  const [mapError, setMapError] = useState(false);
  const { venue, post } = item;
  function openMap() {
    if (!venue) return;
    setMapError(false);
    Linking.openURL(venueMapsUrl(venue))
      .catch(() => setMapError(true));
  }
  const [place, time] = item.meta.split(' · ');
  const detail = details[item.category];
  return <ExploreSheet onClose={onClose} bottomPadding={24} blurTarget={blurTarget}
    closeLabel={post ? 'İlanı kapat' : venue ? 'Mekân detaylarını kapat' : 'Etkinlik detaylarını kapat'}>
    {(close) => <>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={ui.stack} showsVerticalScrollIndicator={false}>
          {post && onPostAction ? <>
            <View style={[ui.row, { paddingRight: 52 }]}>
              <Image source={item.image} resizeMode="contain" style={styles.socialPhoto} />
              <View style={ui.flex}>
                <Text style={ui.name}>{post.kind === 'personal' ? post.contact : item.meta.split(' · ')[0]}</Text>
                <Text style={ui.meta}>{post.kind === 'personal' ? 'Şahsi ilan' : 'Topluluk ilanı'} · {item.meta.split(' · ')[1]}</Text>
              </View>
            </View>
            <View style={ui.between}>
              <Text accessibilityRole="header" style={[ui.section, ui.flex]}>{item.title}</Text>
              <SaveButton item={item} saved={saved} onSave={onSave} />
            </View>
            <Text style={ui.body}>{post.description}</Text>
            {post.kind === 'community' && <View style={styles.eventRow}>
              <Icon name="calendar" color={colors.deep} />
              <View style={ui.flex}><Text style={ui.name}>{post.event.title}</Text><Text style={ui.meta}>{post.event.meta}</Text></View>
            </View>}
            <Button label={post.kind === 'personal' ? 'Mesaj gönder' : 'Etkinliğe git'} onPress={() => close(onPostAction)} />
          </> : <>
          <View>{venue ? <VenuePhoto detail item={item} style={styles.eventPhoto} /> : item.id === listings[0].id ?
            <View style={[styles.eventPhoto, styles.eventPoster]}>
              <Image source={item.image} resizeMode="contain" style={[StyleSheet.absoluteFill, styles.eventPosterImage]} />
            </View> : <Image source={item.image} resizeMode="contain" style={[styles.eventPhoto, { height: 'auto', aspectRatio: item.id === 'sahne' ? 5 / 3 : 720 / 691 }]} />}
          </View>
          <View style={ui.between}>
            <View style={[ui.flex, ui.field]}>
              <Text accessibilityRole="header" style={ui.section}>{item.title}</Text>
              <Tag label={item.tag} />
            </View>
            <SaveButton item={item} saved={saved} onSave={onSave} />
          </View>
          {!venue && <Text style={ui.body}>{item.id === listings[0].id
            ? 'Brain Battle yarışması için 25 Aralık Cuma günü Boho Bandırma’da buluşuyoruz.'
            : detail.description}</Text>}
          {!venue && <View style={styles.eventRow}>
            <Icon name="calendar" color={colors.deep} size={18} />
            <View style={ui.flex}>
              <Text style={ui.meta}>Tarih</Text>
              <Text style={ui.name}>{time}</Text>
            </View>
          </View>}
          <View style={styles.eventRow}>
            <Icon name="map-pin" color={colors.deep} size={18} />
            <View style={ui.flex}>
              <Text style={ui.meta}>Konum</Text>
              <Text selectable style={ui.name}>{venue ? venue.address + ', Bandırma, Balıkesir' : place}</Text>
            </View>
          </View>
          {venue ? <Button label="Bandırma merkezini göster" onPress={openMap} /> :
            <Button label={interested ? 'İlgileniyorum · Demo' : detail.action} onPress={() => setInterested(!interested)} />}
          {mapError && <Text accessibilityRole="alert" style={ui.meta}>Şehir haritası açılamadı.</Text>}
          </>}
        </ScrollView>
        <View style={styles.eventClose}><IconButton icon="x" label="Kapat" onPress={() => close()} /></View>
    </>}
  </ExploreSheet>;
}

export function Detail({ item, onBack, saved, onSave, notify }: Favorites & {
  item: Listing; onBack: () => void; notify: (message: string) => void;
}) {
  const detail = details[item.category];
  return <View style={ui.stack}>
    <Heading title={item.category} onBack={onBack} />
    <Image source={item.image} style={ui.cover} accessibilityLabel={item.title + ' görseli'} />
    <View style={ui.card}>
      <View style={ui.between}>
        <Text style={[ui.section, ui.flex]}>{item.title}</Text>
        <SaveButton item={item} saved={saved} onSave={onSave} />
      </View>
      <Text style={ui.meta}>{item.meta}</Text>
      <Tag label={item.tag} /><Text style={ui.body}>{detail.description}</Text>
      <Button label={detail.action} onPress={() => notify(detail.action + ' · Demo')} />
    </View>
  </View>;
}

export function Discover({ autoFocusSearch = false, interests, query, setQuery, filters, setFilters, defaultDistance, onOpen, openFilters, campaignStories, businessStories }: {
  autoFocusSearch?: boolean; interests: string[]; query: string; setQuery: (query: string) => void; filters: Filters; setFilters: (filters: Filters) => void;
  defaultDistance: string;
  onOpen: OpenListing; openFilters: (category?: string) => void;
  campaignStories: CampaignStoryState;
  businessStories?: BusinessStoryActions;
}) {
  const reducedMotion = useReducedMotionLive();
  const normalized = lower(query.trim());
  const searchTerms = normalized.split(/\s+/).filter(Boolean);
  const browsing = !normalized && filters.category === 'Tümü';
  const selectCategory = (category: string) => setFilters({ ...filters, category });
  const results = [...listings, ...social].filter((item) => {
    const text = lower([item.title, item.meta, item.tag, item.category, item.venue?.name, item.venue?.address,
      item.post?.kind === 'community' ? item.post.event.title : undefined].filter(Boolean).join(' '));
    const parsedDistance = /([0-9]+) m\b/.exec(item.meta)?.[1];
    const distance = item.venue?.coords
      ? distanceMeters(bandirmaCenter, item.venue.coords)
      : parsedDistance !== undefined ? Number(parsedDistance) : undefined;
    return searchTerms.every((term) => text.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(term))) &&
      matchesCategory(item, filters.category) &&
      (filters.time === 'Tüm tarihler' || (filters.time === 'Bugün' ? text.includes('bugün') : /cumartesi|cts|pazar/.test(text))) &&
      (distance === undefined || distance <= parseInt(filters.distance, 10) * 1000);
  });
  return <View style={ui.stack}>
    <Heading title="Keşfet" />
    <View style={ui.row}>
      <View style={ui.flex}><SearchBox autoFocus={autoFocusSearch} compactPlaceholder="Keşfet’te ara" placeholder="Etkinlik, mekân veya topluluk ara" value={query} onChangeText={setQuery} /></View>
      <FilterButton onPress={() => openFilters()} />
    </View>
    {!!normalized && <Animated.View entering={reducedMotion || Platform.OS === 'web' ? undefined : rise(0, 6, motion.fadeShort)}>
      <Chips options={filterCategories} selected={filters.category} onSelect={selectCategory} />
    </Animated.View>}
    {browsing &&
      <CampaignStories inline state={campaignStories} onOpen={onOpen} business={businessStories} />}
    {browsing && <>
      {interests.length > 0 && <>
        <SectionTitle title="İlgi alanların" />
        <Chips options={interests} selected={query} onSelect={setQuery} />
      </>}
      <SectionTitle title="Kategorilere göre keşfet" />
      <CategoryTiles large onSelect={selectCategory} />
      <SectionTitle title="Popüler aramalar" />
      <Chips options={['Konser', 'Kahve', 'Söyleşi', 'Atölye', 'Sergi', 'Kampanya', 'Bar', 'Topluluk'].filter((topic) => !interests.includes(topic))}
        selected={query} onSelect={setQuery} />
    </>}
    <View style={[ui.between, Platform.OS === 'web' && styles.webResultsHeading]}>
      <Text accessibilityRole="header" style={ui.section}>{normalized ? 'Arama sonuçları' : browsing ? 'Yakınındaki keşifler' : categoryTitles[filters.category as Category] ?? filters.category}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Mesafe ve tarih filtrelerini aç" onPress={() => openFilters()} style={ui.chip}>
        <Text style={ui.accent}>Bandırma · {parseInt(filters.distance, 10)} km</Text>
      </Pressable>
    </View>
    <Text accessibilityLiveRegion="polite" style={ui.meta}>{results.length} sonuç</Text>
    {results.length ? results.map((item) => <ListingRow key={item.id} item={item} onOpen={onOpen} />) :
      <View style={ui.card}><Text style={ui.name}>Sonuç bulamadık</Text>
        <Text style={ui.meta}>Arama sözcüğünü veya filtreleri değiştirip tekrar dene.</Text>
        <Button label="Filtreleri temizle" secondary onPress={() => { setFilters({ ...defaultFilters, distance: defaultDistance + ' içinde' }); setQuery(''); }} />
      </View>}
  </View>;
}

export function FilterSheet({ filters, onClose, onApply, onClear, blurTarget }: {
  filters: Filters; onClose: () => void; onApply: (filters: Filters) => void; onClear: () => void; blurTarget: SheetBlurTarget;
}) {
  const [draft, setDraft] = useState(filters);
  const options: { key: keyof Filters; title: string; values: readonly string[] }[] = [
    { key: 'category', title: 'Kategori', values: filterCategories },
    { key: 'distance', title: 'Bu arama için mesafe', values: ['50 km içinde', '25 km içinde', '10 km içinde', '5 km içinde', '2 km içinde'] },
    { key: 'time', title: 'Tarih', values: ['Tüm tarihler', 'Bugün', 'Bu hafta sonu'] },
  ];
  return <ExploreSheet closeLabel="Filtreleri kapat" onClose={onClose} bottomPadding={16} blurTarget={blurTarget}>
    {(close) => <>
        <Heading title="Filtreler" action={<View style={ui.row}>
          <Pressable accessibilityRole="button" onPress={() => close(onClear)} style={styles.clearFilter}>
            <Text style={ui.accent}>Temizle</Text>
          </Pressable>
          <IconButton icon="x" label="Kapat" onPress={() => close()} />
        </View>} />
        <ScrollView style={{ flexShrink: 1, minHeight: 0 }} keyboardShouldPersistTaps="handled" contentContainerStyle={ui.stack}>
          {options.map(({ key, title, values }) => <View key={key} style={ui.field}>
            <Text style={ui.name}>{title}</Text>
            <Chips wrap options={values} selected={draft[key]} onSelect={(value) => setDraft({ ...draft, [key]: value })} />
          </View>)}
        </ScrollView>
        <Button label="Sonuçları göster" onPress={() => close(() => onApply(draft))} />
    </>}
  </ExploreSheet>;
}

function ExploreSheet({ onClose, closeLabel, bottomPadding, blurTarget, children }: {
  onClose: () => void;
  closeLabel: string;
  bottomPadding: number;
  blurTarget: SheetBlurTarget;
  children: (close: (after?: () => void) => void) => ReactNode;
}) {
  const { top, bottom } = useSafeAreaInsets();
  const reduced = useReducedMotionLive();
  const progress = useSharedValue(0);
  const dragY = useSharedValue(0);
  const startY = useSharedValue(0);
  const sheetHeight = useSharedValue(420);
  const closing = useRef(false);
  useEffect(() => {
    if (!closing.current) progress.value = withTiming(1, { duration: reduced ? 100 : 320, easing: motion.out });
  }, [progress, reduced]);
  const backdrop = useAnimatedStyle(() => ({
    opacity: progress.value * (1 - Math.min(Math.max(0, dragY.value) / sheetHeight.value, 1)),
  }));
  const panel = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (reduced ? 0 : 32 * (1 - progress.value)) + dragY.value }],
  }));

  function close(after = onClose, fromDrag = false, velocityY = 0) {
    if (closing.current) return;
    closing.current = true;
    if (fromDrag) {
      hapticLight();
      dragY.value = withSpring(sheetHeight.value, { ...motion.sheet, velocity: velocityY, overshootClamping: true, reduceMotion: ReduceMotion.System }, (done) => {
        if (done) scheduleOnRN(after);
      });
    } else {
      progress.value = withTiming(0, { duration: reduced ? 90 : 220, easing: motion.sheetEase }, (done) => {
        if (done) scheduleOnRN(after);
      });
    }
  }

  const closeRef = useRef(close);
  useEffect(() => { closeRef.current = close; });
  const dragDismiss = (velocityY: number) => closeRef.current(onClose, true, velocityY);
  const pan = Gesture.Pan().activeOffsetY([-6, 6]).failOffsetX([-24, 24])
    .onStart(() => { startY.value = dragY.value; })
    .onUpdate((event) => {
      const next = startY.value + event.translationY;
      dragY.value = next < 0 ? next * 0.2 : next;
    })
    .onEnd((event) => {
      if (dragY.value > 95 || event.velocityY > 500) {
        scheduleOnRN(dragDismiss, event.velocityY);
      } else {
        dragY.value = withSpring(0, { ...motion.sheet, velocity: event.velocityY, reduceMotion: ReduceMotion.System });
      }
    });
  useEffect(() => {
    if (Platform.OS === 'web') {
      const escape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); }
      };
      window.addEventListener('keydown', escape);
      return () => window.removeEventListener('keydown', escape);
    }
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      closeRef.current();
      return true;
    });
    return () => back.remove();
  }, []);

  const canBlur = Platform.OS !== 'android' || Number(Platform.Version) >= 31;
  return <View style={[StyleSheet.absoluteFill, styles.eventOverlay, { paddingTop: top }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, backdrop]}>
        {canBlur && <BlurView tint="light" intensity={26} blurTarget={blurTarget}
          blurMethod="dimezisBlurViewSdk31Plus" style={StyleSheet.absoluteFill} />}
        <View style={[StyleSheet.absoluteFill, styles.eventBackdrop]} />
      </Animated.View>
      <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} style={StyleSheet.absoluteFill} onPress={() => close()} />
      <Animated.View accessibilityViewIsModal onLayout={(event) => { sheetHeight.value = event.nativeEvent.layout.height; }}
        style={[styles.eventSheet, { paddingBottom: bottom + bottomPadding }, panel]}>
        <GestureDetector gesture={pan}>
          <View collapsable={false} accessibilityRole="adjustable" accessibilityLabel="Detay panelini sürükle"
            accessibilityHint="Aşağı sürükleyerek kapat"
            accessibilityActions={[{ name: 'escape', label: closeLabel }]}
            onAccessibilityAction={() => close()}
            style={styles.handleTouch}>
            <View style={styles.handle} />
          </View>
        </GestureDetector>
        {children(close)}
      </Animated.View>
  </View>;
}

const styles = StyleSheet.create({
  webResultsHeading: { flexWrap: 'wrap' },
  homeSearchRow: { marginBottom: 8 },
  search: { minHeight: 50, borderRadius: 26, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 15, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 9 },
  filters: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  categoryRow: { flexGrow: 1, justifyContent: 'space-between', gap: 5 },
  category: { minWidth: 54, gap: 6, alignItems: 'center' },
  categoryLabel: { fontFamily: 'InterSemi', fontSize: 12, lineHeight: 16, letterSpacing: -0.35, color: colors.ink },
  tile: { flexGrow: 1, flexBasis: '29%', minHeight: 94, alignItems: 'center', justifyContent: 'center', padding: 5, gap: 8, borderRadius: 23, overflow: 'hidden' },
  hero: { minHeight: 274, marginBottom: 8, backgroundColor: colors.ink, borderRadius: 28, overflow: 'hidden', justifyContent: 'space-between' },
  shade: { ...StyleSheet.absoluteFill, top: '15%' },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', padding: 15 },
  heroActions: { flexDirection: 'row', alignItems: 'center', borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)', backgroundColor: 'rgba(255,249,243,0.94)' },
  hotBadge: { width: 44, alignItems: 'center', justifyContent: 'center' },
  actionDivider: { height: 18, width: 1, backgroundColor: 'rgba(166,56,21,0.2)' },
  heroSave: { backgroundColor: 'transparent' },
  heroCaption: { padding: 16, paddingTop: 0, gap: 5 },
  genre: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#20151DD9', borderWidth: 1, borderColor: '#FFFFFF44', borderRadius: 18, paddingHorizontal: 10, paddingVertical: 5 },
  genreText: { fontFamily: 'InterSemi', fontSize: 12, color: colors.white },
  eventName: { fontFamily: 'InterBold', fontSize: 25, lineHeight: 31, color: colors.white, letterSpacing: -0.9 },
  eventMeta: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 },
  info: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' },
  infoText: { fontFamily: 'Inter', fontSize: 13, lineHeight: 19, color: colors.white, flexShrink: 1 },
  details: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, ...ui.actionSurface, minHeight: 48, marginTop: 9, borderRadius: 26 },
  detailsText: { color: colors.deep },
  date: { minWidth: 50, borderRadius: 17, backgroundColor: colors.white, alignItems: 'center', padding: 7 },
  day: { fontFamily: 'InterBold', fontSize: 21, lineHeight: 24, color: colors.ink },
  month: { fontFamily: 'InterBold', fontSize: 12, lineHeight: 16, letterSpacing: 0.6, color: colors.deep },
  save: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  softSave: { backgroundColor: colors.paper },
  card: { borderRadius: 25, backgroundColor: colors.white, boxShadow: '0 2px 7px rgba(25,25,29,0.07)' },
  socialCard: { width: cardWidths.social, flexShrink: 0, position: 'relative' },
  socialCardContent: { flex: 1, padding: 14, gap: 11 },
  socialCardSave: { position: 'absolute', top: 15, right: 14 },
  socialPhoto: { width: 100, height: 60, borderRadius: 11 },
  itemPress: { flex: 1, justifyContent: 'space-between', minHeight: 48, gap: 7 },
  cardTitle: { fontFamily: 'InterBold', fontSize: 16, lineHeight: 21, letterSpacing: -0.4, color: colors.ink },
  venueCard: { width: cardWidths.venue, padding: 7 },
  venueCopy: { padding: 5, paddingTop: 9, gap: 4 },
  venuePhoto: { width: '100%', height: 90, borderRadius: 19 },
  eventOverlay: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  eventBackdrop: { backgroundColor: '#19191D44' },
  eventSheet: { width: '100%', maxWidth: Platform.OS === 'web' ? 430 : 560, maxHeight: '80%', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 14, paddingTop: 10, gap: 10, backgroundColor: colors.white },
  eventClose: { position: 'absolute', right: 19, top: 29 },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderColor: colors.border, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#DCCFC6' },
  handleTouch: { height: 44, justifyContent: 'center' },
  eventPhoto: { width: '100%', aspectRatio: 1.8, borderRadius: 16 },
  eventPoster: { aspectRatio: Platform.OS === 'web' ? 16 / 9 : 720 / 691, overflow: 'hidden' },
  eventPosterImage: { width: '100%', height: '100%' },
  clearFilter: { minHeight: 44, justifyContent: 'center' },
});
