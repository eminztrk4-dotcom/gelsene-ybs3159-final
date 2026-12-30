import { useFavorites } from './useFavorites';
import { PressableScale } from './PressableScale';
import { motion } from './motion';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { AttentionGlyph, Indicator, LiveDot, PressAccent, rise, TabGlyph, toastIn, toastOut } from './Reveal';
import { useReducedMotionLive } from './useReducedMotionLive';
import { WelcomeVideo, welcomeVideoVersion } from './WelcomeVideo';
import { HomeTour, type HomeTourTarget, type HomeTourTargets } from './HomeTour';
import { checkVenueVisibility } from './VenuePhoto';
import { AssistantChat, type AssistantMessage, type VenuePreference, venueMatchesPreference } from './AssistantChat';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurTargetView } from 'expo-blur';
import { GlassTabBar } from './GlassTabBar';
import { hapticLight, hapticSelection, setHapticsEnabled } from './haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { wordmark } from './brand';
import { Registration } from './login/Registration';
import { needsRegistration } from './login/registrationRules';
import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import {
  AppState, BackHandler, Image, Keyboard, Platform, Pressable,
  RefreshControl, ScrollView, StyleSheet, Text, View, type DimensionValue,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CollectionScreen, Detail, Discover, FilterSheet, Home, ListingSheet, defaultFilters, type Collection } from './Explore';
import { CreateEvent } from './CreateEvent';
import { EventExitDialog } from './EventExitDialog';
import { useEventExitGuard } from './useEventExitGuard';
import { Messages, NewChat, Thread } from './Messages';
import { Profile, SettingScreen, initialProfile, eventLabels, type Setting } from './Profile';
import { JoinedEvents } from './JoinedEvents';
import { HostedEvents } from './HostedEvents';
import { initialConversations, listings, type Conversation, type Listing } from './demo';
import { Button, Heading, Icon, IconButton, colors, shadows, ui, type IconName } from './ui';
import { photoPath, ProfilePhotoPreview } from './profilePhoto';
import { authClient } from './auth';
import { liveStory, useCampaignStories, type BusinessStoryActions } from './CampaignStories';
import { BusinessCampaigns, BusinessProfile, useBusinessPublisher } from './BusinessCampaigns';
import { BusinessConversation, BusinessInbox } from './BusinessMessages';
import { readStories, useCampaignQuery, type RemoteStory } from './businessStoriesApi';
import type { Session, User } from '@supabase/supabase-js';
import { guestRoom, type RoomPerson } from './demoRoom/api';
import { useDemoRoom, type DemoRoomState } from './demoRoom/useDemoRoom';
import { RoomAbout, RoomManager, RoomPeople, RoomPersonProfile } from './demoRoom/RoomScreens';
import { RoomThread } from './demoRoom/RoomThread';
import { RoomInbox } from './demoRoom/RoomInbox';
import { BakBi } from './demoRoom/BakBi';
import { useRoomInbox } from './demoRoom/useRoomInbox';
import { RoomGlobal, RoomPlanDetails, RoomPlanForm } from './demoRoom/RoomGlobal';
import { useRoomFeed } from './demoRoom/useRoomFeed';
import { useActivityListings } from './demoRoom/useActivityListings';

const tabs = [
  ['home', 'Ana Sayfa', 'home'], ['discover', 'Keşfet', 'search'], ['create', 'Etkinlik ekle', 'plus'],
  ['messages', 'Mesajlar', 'message-circle'], ['profile', 'Profil', 'user'],
] as const satisfies ReadonlyArray<readonly [string, string, IconName]>;
const wallpaper = require('../assets/images/gelsene-waves.png');
const wallpaperHeight = 900;
const localHome = process.env.EXPO_PUBLIC_LOCAL_HOME === '1';
const localUser = {
  id: 'local-preview-user', email: 'local@gelsene.test', is_anonymous: false,
  user_metadata: { full_name: 'Gelsene üyesi', city: 'Bandırma' }, app_metadata: {},
} as unknown as User;
type Tab = typeof tabs[number][0];
type Route =
  | { name: Tab | 'new-chat' | 'room-people' | 'room-about' | 'room-manager' | 'room-global' | 'room-plan-create' }
  | { name: 'collection'; collection: Collection }
  | { name: 'detail'; item: Listing }
  | { name: 'thread'; contact: string }
  | { name: 'setting'; setting: Setting }
  | { name: 'room-plan'; id: string }
  | { name: 'profile-events'; kind: keyof typeof eventLabels }
  | { name: 'business-thread'; id: string | null; story: RemoteStory | null; title: string }
  | { name: 'room-person' | 'room-thread'; person: RoomPerson };

let lastTeamEmail = '';

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(authClient ? undefined : null);
  const [switchEmail, setSwitchEmail] = useState('');
  const [introSeenFor, setIntroSeenFor] = useState('');
  const [tourFor, setTourFor] = useState('');
  useEffect(() => {
    void AsyncStorage.getItem('gelsene:haptics-enabled').then((value) => {
      if (value === '0') setHapticsEnabled(false);
    }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!authClient) return;
    const client = authClient;
    const { data } = client.auth.onAuthStateChange((event, current) => {
      if (event === 'SIGNED_OUT') { setIntroSeenFor(''); setTourFor(''); }
      setSession(current);
    });
    const subscription = Platform.OS === 'web' ? null : AppState.addEventListener('change', (state) => {
      if (state === 'active') void client.auth.startAutoRefresh();
      else void client.auth.stopAutoRefresh();
    });
    return () => {
      data.subscription.unsubscribe();
      subscription?.remove();
    };
  }, []);
  const client = authClient;
  if (session === undefined) return <View style={styles.loading} />;
  if (!client && localHome) return <RoomSession user={localUser}>{(demoRoom) =>
    <><StatusBar style="dark" /><Gelsene user={localUser} demoRoom={demoRoom}
      onSignOut={async () => ({ error: null })} /></>
  }</RoomSession>;
  if (!session || !client || (session.user.is_anonymous && !guestRoom(session.user.id))) {
    return <Redirect href={switchEmail ? { pathname: '/login', params: { switchEmail } } : '/login'} />;
  }
  if (needsRegistration(session.user)) return <Registration key={session.user.id} user={session.user}
    onExit={() => { void client.auth.signOut({ scope: 'local' }); }} />;
  const signInKey = `${welcomeVideoVersion}:${session.user.id}:${session.user.last_sign_in_at ?? ''}`;
  return <RoomSession key={session.user.id} user={session.user}>{(demoRoom) => introSeenFor !== signInKey
    ? <WelcomeVideo key={signInKey} userId={session.user.id} onContinue={(withTour) => {
      if (withTour) setTourFor(signInKey);
      setIntroSeenFor(signInKey);
    }} />
    : <><StatusBar style="dark" /><Gelsene user={session.user} demoRoom={demoRoom}
    tourActive={tourFor === signInKey} onTourFinished={() => setTourFor('')}
    onSignOut={(target) => {
      if (target === 'business') lastTeamEmail = session.user.email ?? '';
      else if (target !== 'team') lastTeamEmail = '';
      setSwitchEmail(target === 'team' ? lastTeamEmail : '');
      return client.auth.signOut({ scope: 'local' });
    }} /></>
  }</RoomSession>;
}

type SwitchTarget = 'team' | 'business';

function RoomSession({ user, children }: { user: User; children: (room: DemoRoomState) => ReactNode }) {
  const demoRoom = useDemoRoom(user);
  if (demoRoom.guestEnded) return <Redirect href={{ pathname: '/login', params: { roomEnded: '1' } }} />;
  return children(demoRoom);
}

function Gelsene({ user, demoRoom, onSignOut, tourActive = false, onTourFinished }: {
  user: User; onSignOut: (target?: SwitchTarget) => Promise<{ error: unknown }>;
  demoRoom: DemoRoomState;
  tourActive?: boolean; onTourFinished?: () => void;
}) {
  const campaignStories = useCampaignStories();
  const { allowed: business, profile: businessProfile } = useBusinessPublisher();
  const [routes, setRoutes] = useState<Route[]>([{ name: 'home' }]);
  const [filters, setFilters] = useState(defaultFilters);
  const [filterDraft, setFilterDraft] = useState<typeof defaultFilters | null>(null);
  const reducedMotion = useReducedMotionLive();
  const [bellTaps, setBellTaps] = useState(0);
  const [tabTaps, setTabTaps] = useState(0);
  function openFilters(category = filters.category) {
    Keyboard.dismiss();
    setFilterDraft({ ...filters, category });
  }
  const [sheetItem, setSheetItem] = useState<Listing | null>(null);
  const [query, setQuery] = useState('');
  const [focusDiscoverSearch, setFocusDiscoverSearch] = useState(false);
  const [messageQuery, setMessageQuery] = useState('');
  const [messageFilter, setMessageFilter] = useState('Tümü');
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
  const [businessTab, setBusinessTab] = useState(false);
  const [assistantTab, setAssistantTab] = useState(false);
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([]);
  const metadata = user.user_metadata;
  const profileText = (key: string, fallback: string) => typeof metadata[key] === 'string' && metadata[key].trim() ? metadata[key].trim() : fallback;
  const [profile, setProfile] = useState(() => demoRoom.guest
    ? { ...initialProfile, name: demoRoom.guest.nickname, username: '', email: '' }
    : {
      ...initialProfile, email: user.email ?? '',
      name: profileText('business_name', profileText('full_name', 'Gelsene üyesi')),
      username: profileText('username', ''), university: profileText('university', ''), city: profileText('city', 'Bandırma'),
    });
  const roomPerson = demoRoom.people?.find((person) => person.user_id === user.id);
  const visibleProfile = {
    ...profile,
    name: demoRoom.guest ? roomPerson?.display_name ?? demoRoom.guest.nickname : profile.name,
    distance: filters.distance.split(' içinde')[0],
    bio: demoRoom.guest ? roomPerson?.about ?? demoRoom.guest.about : profile.bio,
  };
  const [notification, setNotification] = useState<{ message: string; title?: string } | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const leaving = useRef(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollOffsets = useRef<Record<string, number>>({});
  const currentScrollY = useRef(0);
  const [refreshing, setRefreshing] = useState(false);
  const tourScrollY = useRef(0);
  const tourTargets = useRef<Partial<HomeTourTargets>>({});
  function registerTourTarget(key: HomeTourTarget, target: ComponentRef<typeof View> | null) {
    tourTargets.current[key] = target;
  }
  const sheetBlurTarget = useRef<ComponentRef<typeof View>>(null);
  const tabBlurTarget = useRef<ComponentRef<typeof View>>(null);
  const route = routes[routes.length - 1];
  const eventExit = useEventExitGuard(route.name === 'create');
  const storyFeed = useCampaignQuery(readStories, [], route.name === 'discover' || route.name === 'business-thread' ||
    (route.name === 'profile-events' && route.kind === 'favorites') ||
    (route.name === 'collection' && route.collection === 'Kampanya'));
  const businessStories: BusinessStoryActions = {
    stories: storyFeed.data, userId: user.id, canPublish: business, feedError: storyFeed.error, refresh: storyFeed.refresh,
    onReply: (story) => open({ name: 'business-thread', id: null, story, title: story.publisher_name || 'İşletme' }),
  };
  const inbox = useRoomInbox(demoRoom.roomId, user.id, demoRoom.people,
    route.name === 'room-thread' ? route.person.user_id : null, demoRoom.handleRoomError);
  const useFeedHere = route.name === 'home' || route.name === 'room-global' || route.name === 'room-plan-create' || route.name === 'room-plan' ||
    route.name === 'profile-events' || route.name === 'create' || (route.name === 'collection' && (route.collection === 'Etkinlik' || route.collection === 'Sosyalleşme İlanları'));
  const feed = useRoomFeed(demoRoom.roomId, useFeedHere, demoRoom.handleRoomError);
  const activityListings = useActivityListings(demoRoom.roomId, feed.activities);
  const tab = [...routes].reverse().find((entry) => tabs.some(([name]) => entry.name === name))?.name ?? 'home';

  useEffect(() => {
    if (tab !== 'discover') setQuery('');
  }, [tab]);

  function updateSearchQuery(value: string) {
    setQuery(value);
    if (!value.trim()) {
      setFilters((current) => ({ ...current, category: defaultFilters.category }));
    }
    currentScrollY.current = 0;
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  function updateSearchFilters(next: typeof filters) {
    setFilters(next);
    currentScrollY.current = 0;
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  const { saved, onSave, loading: loadingFavorites } = useFavorites(user.id, notify);
  function notify(message: string, duration = 2600, title?: string) {
    clearTimeout(timer.current);
    setNotification({ message, title });
    timer.current = setTimeout(() => setNotification(null), duration);
  }
  function open(next: Route) {
    Keyboard.dismiss();
    eventExit.requestExit(() => {
      scrollOffsets.current[`${route.name}:${routes.length}`] = currentScrollY.current;
      setRoutes((current) => [...current, next]);
    });
  }
  function selectTab(name: Tab, published = false) {
    if (route.name === 'create' && name === 'create') return;
    Keyboard.dismiss();
    eventExit.requestExit(() => {
      setFocusDiscoverSearch(false);
      scrollOffsets.current = {};
      currentScrollY.current = 0;
      setRoutes(name === 'home' ? [{ name }] : [{ name: 'home' }, { name }]);
    }, published);
  }
  useEffect(() => {
    const savedY = scrollOffsets.current[`${route.name}:${routes.length}`] ?? 0;
    currentScrollY.current = savedY;
    const frame = requestAnimationFrame(() => {
      scroll.current?.scrollTo({ y: savedY, animated: false });
    });
    return () => cancelAnimationFrame(frame);
  }, [route.name, routes.length]);
  function back() {
    Keyboard.dismiss();
    eventExit.requestExit(() => setRoutes((current) => current.length > 1 ? current.slice(0, -1) : current));
  }
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (routes.length <= 1) return false;
      back();
      return true;
    });
    return () => subscription.remove();
  }, [routes]);
  useEffect(() => {
    const opened = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboardVisible(true));
    const closed = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      opened.remove();
      closed.remove();
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (demoRoom.roomId) return;
    setRoutes((current) => {
      const index = current.findIndex((entry) => entry.name.startsWith('room-') && entry.name !== 'room-manager');
      return index > 0 ? current.slice(0, index) : current;
    });
  }, [demoRoom.roomId]);

  async function leave(target?: SwitchTarget) {
    if (leaving.current) return;
    leaving.current = true;
    try {
      await demoRoom.markOffline();
      const result = await onSignOut(target);
      if (result.error) throw result.error;
      demoRoom.clearGuestSession();
    } catch {
      demoRoom.resumePresence();
      notify('Çıkış yapılamadı. Tekrar dene.');
    } finally {
      leaving.current = false;
    }
  }

  function openConversation(name: string) {
    setConversations((current) => current.some((entry) => entry.name === name)
      ? current.map((entry) => entry.name === name ? { ...entry, unread: 0 } : entry)
      : [{ name, kind: 'Özel', unread: 0, messages: [] }, ...current]);
    Keyboard.dismiss();
    setRoutes((current) => [...(current.at(-1)?.name === 'new-chat' ? current.slice(0, -1) : current), { name: 'thread', contact: name }]);
  }
  function sendMessage(name: string, text: string) {
    const time = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    setConversations((current) => {
      const match = current.find((entry) => entry.name === name);
      if (!match) return current;
      return [{ ...match, messages: [...match.messages, { text, time, mine: true }] },
        ...current.filter((entry) => entry.name !== name)];
    });
  }
  const onCollection = (collection: Collection) => open({ name: 'collection', collection });
  const onOpen = (item: Listing) => activityListings.some(activity => activity.id === item.id)
    ? openRoomPlan(item.id) : item.venue || item.post ? setSheetItem(item) : open({ name: 'detail', item });
  function recommendVenue(preferences: VenuePreference[]) {
    const candidates = listings.filter((item) => item.venue
      && preferences.some((preference) => venueMatchesPreference(item.venue!, preference)));
    if (!candidates.length) {
      notify('Seçtiğin ölçütlere uygun kayıtlı mekân bulamadık. Başka bir tercih deneyebilirsin.');
      return false;
    }
    setSheetItem(candidates[Math.floor(Math.random() * candidates.length)]);
    return true;
  }
  const openRoomManager = () => open({ name: 'room-manager' });
  const openAbout = () => open({ name: 'room-about' });
  const openPeople = () => open({ name: 'room-people' });
  const openRoomPerson = (person: RoomPerson) => person.user_id === user.id ? openAbout() : open({ name: 'room-person', person });
  const openRoomPlan = (id: string) => open({ name: 'room-plan', id });
  const roomPeople = () => <RoomPeople room={demoRoom} userId={user.id} onBack={back}
    openPerson={openRoomPerson} onAbout={openAbout}
    onManage={demoRoom.canManage ? openRoomManager : undefined} />;
  const peopleLabel = demoRoom.people === null ? 'Aktif kişiler' : `Aktif kişiler · ${demoRoom.people.length}`;
  const activeCount = demoRoom.people?.length;


  let screen;
  let thread;
  switch (route.name) {
    case 'home':
      screen = <Home activityListings={activityListings} onOpen={onOpen} onFeatured={setSheetItem} featuredOpen={sheetItem?.id === listings[0].id}
        tourTarget={tourActive ? registerTourTarget : undefined}
        saved={saved} onSave={onSave} onCollection={onCollection}
        onSearch={() => { selectTab('discover'); setFocusDiscoverSearch(true); }} onFilters={() => { selectTab('discover'); openFilters(); }} />;
      break;
    case 'discover':
      screen = <Discover autoFocusSearch={focusDiscoverSearch} interests={profile.interests} query={query} setQuery={updateSearchQuery} filters={filters} setFilters={updateSearchFilters} defaultDistance={profile.distance}
        onOpen={onOpen} openFilters={openFilters} campaignStories={campaignStories}
        businessStories={businessStories} />;
      break;
    case 'collection':
      screen = <CollectionScreen activityListings={activityListings} collection={route.collection} onBack={back} onOpen={onOpen} campaignStories={campaignStories}
        businessCampaigns={route.collection === 'Kampanya' ? <BusinessCampaigns canPublish={business} /> : undefined}
        businessStories={businessStories}
        openCampaigns={() => onCollection('Kampanya')} />;
      break;
    case 'detail':
      screen = <Detail item={route.item} onBack={back} saved={saved} onSave={onSave} notify={notify} />;
      break;
    case 'create':
      screen = <CreateEvent
        onDirtyChange={eventExit.setDirty}
        personalName={visibleProfile.name} communityRoles={user.is_anonymous ? undefined : user.app_metadata?.community_roles}
        guest={user.is_anonymous} business={business}
        roomPublish={!user.is_anonymous && demoRoom.roomId && !business ? {
          ready: feed.ready,
          busy: feed.action === 'publish',
          error: feed.actionError,
          publish: async (input) => {
            const ok = await feed.publish(input);
            if (ok) {
              notify('Etkinliğin başarıyla oluşturuldu.', 2000);
              selectTab('home', true);
            }
            return ok;
          },
        } : undefined}
        onModeChange={() => { Keyboard.dismiss(); scroll.current?.scrollTo({ y: 0, animated: false }); }} />;
      break;
    case 'messages':
      screen = <View style={[ui.stack, assistantTab && styles.assistantScreen]}>
        <View accessibilityRole="tablist" accessibilityLabel="Sohbet sekmeleri" style={styles.chatTabs}>
          {['Sohbetler', 'Asistan'].map((label, index) => {
            const selected = assistantTab === (index === 1);
            return <PressableScale key={label} accessibilityRole="tab" aria-selected={selected} accessibilityState={{ selected }}
              haptic={selected ? 'none' : 'selection'} scaleTo={motion.chip}
              onPress={() => { Keyboard.dismiss(); setAssistantTab(index === 1); scroll.current?.scrollTo({ y: 0, animated: false }); }}
              style={[styles.chatTab, selected && styles.chatTabSelected]}>
              <Icon name={index === 0 ? 'message-circle' : 'star'} color={selected ? colors.deep : colors.muted} size={15} />
              <Text style={selected ? styles.chatTabTextSelected : styles.chatTabText}>{label}</Text>
            </PressableScale>;
          })}
        </View>
        <View style={!assistantTab ? { display: 'none' } : styles.assistantFlex}>
          <AssistantChat messages={assistantMessages} setMessages={setAssistantMessages} onRecommendVenue={recommendVenue} />
        </View>
        {!assistantTab && <>
        {(business || !demoRoom.roomId) && <BusinessInbox userId={user.id} openThread={(id, title) => open({ name: 'business-thread', id, story: null, title })} />}
        {!business && (demoRoom.roomId ? <RoomInbox roomId={demoRoom.roomId} previews={profile.previews} locale={profile.language === 'English' ? 'en-US' : 'tr-TR'} inbox={inbox} userId={user.id} openPeople={openPeople}
        openGlobal={() => open({ name: 'room-global' })}
        businessTab={businessTab} setBusinessTab={setBusinessTab}
        businessInbox={<BusinessInbox openCampaigns={() => onCollection('Kampanya')} userId={user.id} openThread={(id, title) => open({ name: 'business-thread', id, story: null, title })} />}
        openThread={(person) => open({ name: 'room-thread', person })} /> :
        <Messages previews={profile.previews} conversations={conversations} query={messageQuery} setQuery={setMessageQuery} filter={messageFilter}
        setFilter={setMessageFilter} onNew={() => open({ name: 'new-chat' })} onOpen={openConversation} />)}
        </>}
      </View>;
      break;
    case 'business-thread':
      thread = <BusinessConversation key={route.id ?? route.story?.id} initialThread={route.id} initialStory={route.story}
        title={route.title} business={businessStories} onBack={back} />;
      break;
    case 'new-chat':
      screen = <NewChat onBack={back} onOpen={openConversation} />;
      break;
    case 'thread': {
      const conversation = conversations.find((entry) => entry.name === route.contact);
      if (conversation) thread = <Thread key={route.contact} conversation={conversation} onBack={back}
        send={(text) => sendMessage(route.contact, text)} />;
      else screen = <View style={ui.stack}>
        <Heading title={route.contact} onBack={back} />
        <View style={ui.card}>
          <Text style={ui.meta}>Bu sohbet bulunamadı.</Text>
          <Button label="Geri dön" secondary onPress={back} />
        </View>
      </View>;
      break;
    }
    case 'profile-events': {
      const joined = route.kind !== 'hosted';
      const activities = feed.activities.filter(item => joined ? route.kind === 'favorites' || item.joined_by_me : item.organizer_id === user.id);
      if (joined) {
        screen = <JoinedEvents key={route.kind} favorites={saved} onSave={onSave} onOpen={onOpen}
          favoritesPage={route.kind === 'favorites'} loadingFavorites={loadingFavorites}
          campaigns={storyFeed.data.filter(story => Date.parse(story.expires_at) > Date.now()).map(story => liveStory(story).listing)} activities={activities} userId={user.id} now={feed.now}
          pending={!!demoRoom.roomId && feed.pending} error={demoRoom.roomId ? feed.error : ''}
          retry={feed.refresh} openPlan={openRoomPlan} onBack={back}
          onLeave={(id) => { void feed.leave(id); }}
          leavingId={feed.action?.startsWith('leave:') ? feed.action.slice(6) : null} />;
        break;
      }
      screen = <HostedEvents saved={saved} onSave={onSave} onBack={back} roomId={demoRoom.roomId} activities={activities}
        feed={feed} userId={user.id} openPlan={openRoomPlan} />;
      break;
    }
    case 'profile':
      if (business) {
        screen = <BusinessProfile profile={businessProfile} openCampaigns={() => onCollection('Kampanya')}
          signOut={() => void leave()} switchAccount={() => void leave('team')} />;
        break;
      }
      screen = <View style={ui.stack}>
        {demoRoom.canManage && <Button label="Demo odası" secondary onPress={openRoomManager} />}
        {!demoRoom.guest && demoRoom.roomId && <Button label="Oda profili · Hakkında" secondary onPress={openAbout} />}
        <Profile photoKey={photoPath(user.id, demoRoom.guest?.room_id)} profile={visibleProfile} guest={!!demoRoom.guest} peopleLabel={peopleLabel} onPeople={openPeople}
          onEvents={(kind) => open({ name: 'profile-events', kind })}
          openSetting={(setting) => open({ name: 'setting', setting })} onSignOut={() => void leave()} />
        {demoRoom.canManage && <Button label="Hesap değiştir" secondary onPress={() => void leave('business')} />}
      </View>;
      break;
    case 'setting':
      screen = <SettingScreen photoKey={photoPath(user.id, demoRoom.guest?.room_id)} key={route.setting} profile={visibleProfile} setting={route.setting} onBack={back}
        onOpenSetting={(setting) => open({ name: 'setting', setting })}
        onSignOut={() => void leave()}
        room={demoRoom.guest ? { editAbout: openAbout } : undefined}
        sound={demoRoom.roomId ? { enabled: inbox.soundEnabled, toggle: inbox.toggleSound } : undefined}
        onSave={(next) => {
          setProfile(next);
          if (route.setting === 'Konum tercihleri') setFilters((old) => ({ ...old, distance: next.distance + ' içinde' }));
        }} notify={notify} />;
      break;
    case 'room-people':
      if (demoRoom.roomId) screen = roomPeople();
      break;
    case 'room-manager':
      if (demoRoom.canManage) screen = <RoomManager room={demoRoom} onBack={back} />;
      break;
    case 'room-about':
      if (demoRoom.roomId) screen = <RoomAbout room={demoRoom} userId={user.id} onBack={back} />;
      break;
    case 'room-person':
      if (demoRoom.roomId) screen = <RoomPersonProfile roomId={demoRoom.roomId}
        person={demoRoom.people?.find((entry) => entry.user_id === route.person.user_id) ?? route.person}
        onBack={back} onMessage={() => open({ name: 'room-thread', person: route.person })} />;
      break;
    case 'room-thread':
      if (demoRoom.roomId) thread = <RoomThread key={route.person.user_id} roomId={demoRoom.roomId} userId={user.id}
        peer={route.person} onBack={back} onError={demoRoom.handleRoomError}
        onLivePage={(messages) => inbox.acceptPage(route.person, messages)} />;
      break;
    case 'room-global':
      if (demoRoom.roomId && !business) thread = <RoomGlobal roomId={demoRoom.roomId} feed={feed} userId={user.id} people={demoRoom.people} peopleError={demoRoom.presenceError}
        goBack={back} openPerson={openRoomPerson} openPeople={openPeople}
        canCreate={!user.is_anonymous}
        openPlan={openRoomPlan} createPlan={() => open({ name: 'room-plan-create' })} />;
      break;
    case 'room-plan-create':
      if (demoRoom.roomId) screen = <RoomPlanForm feed={feed} goBack={back} canCreate={!user.is_anonymous} />;
      break;
    case 'room-plan':
      if (demoRoom.roomId) screen = <RoomPlanDetails roomId={demoRoom.roomId} feed={feed} userId={user.id} id={route.id} saved={saved} onSave={onSave} goBack={back} />;
      break;
  }

  const Background = Platform.OS === 'android' && Number(Platform.Version) >= 31 ? BlurTargetView : View;
  const sheetVisible = !!(sheetItem || filterDraft || tourActive || eventExit.pendingExit);
  return <View style={[styles.safe, Platform.OS === 'web' && styles.webFrame]}>
    <Background ref={sheetBlurTarget} style={ui.flex} accessibilityElementsHidden={sheetVisible} aria-hidden={sheetVisible}
      importantForAccessibility={sheetVisible ? 'no-hide-descendants' : 'auto'}>
    <SafeAreaView style={styles.safe}>
    <Background ref={tabBlurTarget} pointerEvents="none"
      style={[StyleSheet.absoluteFill, Platform.OS === 'web' && styles.webWallpaperClip]}>
      <Image accessible={false} source={wallpaper}
        resizeMode="stretch" style={styles.waves} />
    </Background>
    <View style={styles.shell}>
    <KeyboardAvoidingView style={ui.flex} behavior="padding" enabled={Platform.OS !== 'web'}>
      {!thread && <View style={styles.topbar}>
        <PressableScale accessibilityRole="button" accessibilityLabel="Gelsene ana sayfa" onPress={() => selectTab('home')} pressedOpacity={0.8} style={styles.brandButton}>
          <Text style={styles.brand}>gelsene</Text>
        </PressableScale>
        <View ref={(view) => { registerTourTarget('quick', view); }} collapsable={false} style={styles.headerActions}>
          {route.name === 'home' && <>
            {demoRoom.roomId ? <PressableScale accessibilityRole="button" accessibilityLabel={peopleLabel}
              haptic="selection" onPress={openPeople} style={[ui.iconButton, styles.people]}>
              <LiveDot style={styles.live} />
              <Animated.Text key={activeCount ?? 'pending'} entering={reducedMotion ? undefined : rise(0, 5, 180)} style={styles.count}>{activeCount ?? '…'}</Animated.Text>
            </PressableScale> : demoRoom.canManage && <IconButton icon="users" label="Demo odası" onPress={openRoomManager} />}
            <PressableScale accessibilityRole="button" accessibilityLabel="Etkinlikler" scaleTo={motion.tile} onPress={() => onCollection('Etkinlik')}
              style={[ui.iconButton]}>
              <Ionicons name="ticket-outline" size={22} color={colors.deep} />
            </PressableScale>
          </>}
          <PressableScale accessibilityLabel="Bildirimler" scaleTo={motion.tile} style={ui.iconButton}
            onPress={() => { setBellTaps((count) => count + 1); notify('Şu an yeni bir bildirimin yok.', 4000, 'Her şey güncel'); }}>
            <AttentionGlyph trigger={bellTaps}><Icon name="bell" color={colors.deep} /></AttentionGlyph>
          </PressableScale>
        </View>
      </View>}
      {thread ?? <Animated.ScrollView onScroll={(event) => {
        const y = event.nativeEvent.contentOffset.y;
        currentScrollY.current = y;
        if (tourActive) tourScrollY.current = y;
        checkVenueVisibility();
      }} scrollEventThrottle={tourActive ? 16 : 100} key={route.name + routes.length} ref={scroll}
        style={[ui.flex, Platform.OS === 'web' && styles.webContentScroll]} showsVerticalScrollIndicator={false}
        refreshControl={route.name === 'discover' || route.name === 'collection' || route.name === 'profile-events' || route.name === 'room-people'
          ? <RefreshControl refreshing={refreshing} tintColor={colors.orangeControl} colors={[colors.orangeControl]}
            onRefresh={() => {
              hapticSelection();
              setRefreshing(true);
              if (route.name === 'discover' || route.name === 'collection') storyFeed.refresh();
              if (route.name === 'collection' || route.name === 'profile-events') feed.refresh();
              setTimeout(() => setRefreshing(false), 550);
            }} /> : undefined}
        contentContainerStyle={[styles.content, route.name === 'messages' && assistantTab && styles.assistantContent]} keyboardShouldPersistTaps="handled">
        {tabs.some(([name]) => name === route.name) ? screen : <View>{screen}</View>}
      </Animated.ScrollView>}
      {notification && <Animated.View style={[styles.toast, notification.title && styles.notificationToast]} pointerEvents="none" entering={reducedMotion ? FadeIn.duration(100) : toastIn}
        exiting={reducedMotion ? FadeOut.duration(100) : toastOut}>
        {notification.title ? <>
          <View style={styles.notificationIcon} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Icon name="bell" size={22} color={colors.deep} />
          </View>
          <View style={styles.notificationCopy} accessible accessibilityLiveRegion="polite"
            accessibilityLabel={`${notification.title}. ${notification.message}`}>
            <Text style={styles.notificationTitle}>{notification.title}</Text>
            <Text style={styles.notificationMessage}>{notification.message}</Text>
          </View>
        </> : <Text accessibilityLiveRegion="polite" style={styles.toastText}>{notification.message}</Text>}
      </Animated.View>}
    </KeyboardAvoidingView>
      {!keyboardVisible && !assistantTab && !business && route.name === 'messages' &&
        <BakBi key={demoRoom.roomId ?? user.id} roomId={demoRoom.roomId} userId={user.id}
          onManageRoom={demoRoom.canManage ? openRoomManager : undefined} />}
      {!keyboardVisible && <GlassTabBar blurTarget={tabBlurTarget} count={tabs.length}
        tourRef={(view) => { registerTourTarget('navigation', view); }}
        wallpaper={wallpaper} wallpaperHeight={wallpaperHeight}
        activeIndex={tabs.findIndex(([name]) => name === tab)}
        onSelect={(index) => {
          const name = tabs[index][0];
          if (name === 'create') hapticLight();
          else if (tab !== name) hapticSelection();
          if (tab === name) setTabTaps((count) => count + 1);
          selectTab(name);
        }}>
        {(tap) => tabs.map(([name, label, icon], index) => <PressableScale key={name} accessibilityRole="tab"
          accessibilityLabel={name === 'messages' && profile.messageAlerts && inbox.unread ? `${label}, ${inbox.unread} yeni mesaj` : label}
          accessibilityState={{ selected: tab === name }}
          scaleTo={name === 'create' ? motion.fabAdd : motion.tabIcon}
          onPress={() => tap(index)} style={styles.tab}>
          {(down) => name === 'create' ? (
            <View style={[styles.add, tab === name && styles.addSelected]}>
              <PressAccent down={down} degrees={90}><Ionicons name="add" size={32} color={colors.deep} /></PressAccent>
            </View>
          ) : (
            <View style={styles.tabIcon}>
              <TabGlyph selected={tab === name} taps={tab === name ? tabTaps : 0}
                inactive={<Icon name={icon} size={23} color={colors.muted} />}
                active={<Icon name={icon} size={23} color={colors.deep} />} />
              {name === 'messages' && <Indicator style={styles.unreadDot} value={profile.messageAlerts ? inbox.unread : 0} />}
            </View>
          )}
        </PressableScale>)}
      </GlassTabBar>}
    </View>
    </SafeAreaView>
    </Background>
    {tourActive && onTourFinished && <HomeTour targets={tourTargets} scroll={scroll} scrollY={tourScrollY}
      onFinished={() => {
        scroll.current?.scrollTo({ y: 0, animated: false });
        currentScrollY.current = 0;
        tourScrollY.current = 0;
        onTourFinished();
      }} />}
    <ProfilePhotoPreview />
    {!!eventExit.pendingExit && <EventExitDialog onStay={eventExit.cancelExit} onDiscard={eventExit.confirmExit} />}
    {sheetItem && <ListingSheet key={sheetItem.id} item={sheetItem} blurTarget={sheetBlurTarget}
      saved={saved} onSave={onSave} onClose={() => setSheetItem(null)}
      onPostAction={() => {
        const post = sheetItem.post;
        if (!post) return;
        setSheetItem(null);
        if (post.kind === 'personal') openConversation(post.contact);
        else onOpen(post.event);
      }} />}
    {filterDraft && <FilterSheet filters={filterDraft} blurTarget={sheetBlurTarget} onClose={() => setFilterDraft(null)}
      onApply={(next) => { updateSearchFilters(next); setFilterDraft(null); }}
      onClear={() => { updateSearchFilters({ ...defaultFilters, distance: profile.distance + ' içinde' }); setQuery(''); setFilterDraft(null); }} />}
  </View>;
}

const styles = StyleSheet.create({
  unreadDot: { position: 'absolute', right: 3, top: 4, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.orangeControl, borderWidth: 1.5, borderColor: colors.white },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.paper },
  safe: { flex: 1, backgroundColor: '#FFF9F5' },
  webFrame: { minHeight: 0, maxHeight: '100dvh' as DimensionValue, overflow: 'hidden' },
  webWallpaperClip: { overflow: 'hidden' },
  webContentScroll: { minHeight: 0, minWidth: 0 },
  waves: { width: '100%', height: wallpaperHeight },
  shell: { width: '100%', maxWidth: 560, alignSelf: 'center', flex: 1 },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 5 },
  brandButton: { minHeight: 48, justifyContent: 'center', flexShrink: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  people: { flexDirection: 'row', width: 'auto', minWidth: 52, paddingHorizontal: 10, gap: 4 },
  count: { fontFamily: 'InterSemi', fontSize: 15, color: colors.ink },
  live: { width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: '#DBF6E8', backgroundColor: '#119E61' },
  brand: { ...wordmark(31), color: colors.ink },
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20 },
  assistantContent: { flexGrow: 1 },
  assistantScreen: { flexGrow: 1 },
  assistantFlex: { flex: 1 },
  chatTabs: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 6, padding: 4, borderRadius: 24, backgroundColor: '#FFFDFC', borderWidth: 1, borderColor: colors.border },
  chatTab: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 13, borderRadius: 20, backgroundColor: 'transparent' },
  chatTabSelected: { backgroundColor: colors.peach },
  chatTabText: { fontFamily: 'Inter', fontSize: 12, color: colors.muted },
  chatTabTextSelected: { fontFamily: 'InterSemi', fontSize: 12, color: colors.deep },
  tab: { flex: 1, minHeight: 68, alignItems: 'center', justifyContent: 'center' },
  tabIcon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  add: {
    width: 48, height: 48, borderRadius: 24, ...ui.actionSurface,
    alignItems: 'center', justifyContent: 'center',
  },
  addSelected: { backgroundColor: '#FFD0B5', borderWidth: 2 },
  toast: { alignSelf: 'center', maxWidth: '92%', margin: 8, borderRadius: 14, backgroundColor: colors.ink, paddingHorizontal: 13, paddingVertical: 9 },
  toastText: { color: colors.white, fontFamily: 'Inter', fontSize: 14, textAlign: 'center' },
  notificationToast: {
    width: '92%', flexDirection: 'row', alignItems: 'center', gap: 12,
    borderRadius: 24, borderWidth: 1, borderColor: colors.peach,
    backgroundColor: colors.paper, padding: 16, boxShadow: shadows.soft,
  },
  notificationIcon: { width: 48, height: 48, borderRadius: 18, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  notificationCopy: { flex: 1, gap: 4 },
  notificationTitle: { fontFamily: 'InterSemi', fontSize: 16, lineHeight: 22, color: colors.ink },
  notificationMessage: { fontFamily: 'Inter', fontSize: 14, lineHeight: 20, color: colors.muted },
});
