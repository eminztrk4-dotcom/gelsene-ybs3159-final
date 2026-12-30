import { photoPath, uploadProfilePhoto, type ProfilePhoto } from '../profilePhoto';
import { authClient } from '../auth';

export type Room = { room_id: string; code: string; expires_at: string };
export type JoinedRoom = { room_id: string; user_id: string; nickname: string; about: string };
export type RoomPerson = { user_id: string; display_name: string; about: string };
export type RoomMessage = { id: number; sender_id: string; body: string; sent_at: string };
export type RoomFeedMessage = RoomMessage & { sender_name: string };
export type RoomActivityParticipant = { user_id: string; display_name: string };
export type RoomActivity = {
  id: string;
  organizer_id: string;
  organizer_name: string;
  title: string;
  details: string;
  slots_requested: number;
  joined_count: number;
  joined_by_me: boolean;
  published_at: string;
  expires_at: string;
  participants?: RoomActivityParticipant[];
};
export type RoomFeed = { messages: RoomFeedMessage[]; activities: RoomActivity[] };
export type RoomInboxIncoming = { id: number; sent_at: string };
export type RoomInboxSummaryItem = { person: RoomPerson; latest: RoomMessage; incoming: RoomInboxIncoming[] };
type RoomArgs = { target_room_id: string };
type ConversationArgs = RoomArgs & { peer_id: string };
type Functions = {
  demo_favorites: { args: { expected_user: string; item?: string; saved?: boolean }; result: string[] };
  demo_open_room: { args: Record<string, never>; result: Room };
  demo_join_room: { args: { room_code: string; nickname: string }; result: Pick<JoinedRoom, 'room_id' | 'user_id'> };
  demo_close_room: { args: RoomArgs; result: null };
  demo_presence: { args: RoomArgs & { online: boolean }; result: RoomPerson[] };
  demo_set_about: { args: RoomArgs & { profile_about: string }; result: null };
  demo_set_room_profile: { args: RoomArgs & { profile_name: string | null; profile_about: string }; result: RoomPerson };
  demo_conversation: { args: ConversationArgs & { before_id?: number }; result: RoomMessage[] };
  demo_inbox_summaries: { args: RoomArgs; result: RoomInboxSummaryItem[] };
  demo_send_message: { args: ConversationArgs & { message_body: string; client_request_id: string }; result: number };
  demo_room_feed: { args: RoomArgs; result: RoomFeed };
  demo_send_room_message: { args: RoomArgs & { message_body: string; client_request_id: string }; result: number };
  demo_activity_cover: { args: RoomArgs & { target_activity_id: string }; result: string | null };
  demo_create_room_activity: { args: RoomArgs & {
    activity_title: string; activity_cover: string; activity_details: string; slots_requested: number; client_request_id: string;
  }; result: string };
  demo_join_room_activity: { args: RoomArgs & { target_activity_id: string }; result: null };
  demo_leave_room_activity: { args: RoomArgs & { target_activity_id: string }; result: null };
  demo_cancel_room_activity: { args: RoomArgs & { target_activity_id: string }; result: null };
};

const errorMessages: Record<string, string> = {
  DEMO_PHOTO_UPLOAD_FAILED: 'Profil fotoğrafı yüklenemedi. Tekrar dene veya fotoğrafı kaldırıp odaya katıl.',
  DEMO_ROOM_UNAVAILABLE: 'Bu oda kapalı veya kodun süresi dolmuş. Organizatörden yeni kod iste.',
  DEMO_ROOM_FORBIDDEN: 'İşletme hesapları öğrenci odalarına katılamaz.',
  DEMO_ACCOUNT_REQUIRED: 'Etkinlik oluşturmak için gerçek bir Gelsene hesabıyla giriş yapmalısın.',
  DEMO_INVALID_INPUT: 'Girdiğin bilgileri kontrol edip tekrar dene.',
  DEMO_SESSION_REQUIRED: 'Oturumun sona erdi. Tekrar giriş yap.',
  DEMO_ORGANIZER_REQUIRED: 'Odayı yalnızca organizatör yönetebilir.',
  DEMO_MEMBER_UNAVAILABLE: 'Bu katılımcı artık odada erişilebilir değil.',
  DEMO_REQUEST_CONFLICT: 'Bu gönderim tekrar kullanılamıyor. Mesajını tekrar gönder.',
  DEMO_GUESTS_DISABLED: 'Misafir girişi şu anda kapalı. Organizatöre haber ver.',
  DEMO_RATE_LIMITED: 'Çok fazla deneme yapıldı. Biraz sonra tekrar dene.',
  DEMO_ACTIVITY_UNAVAILABLE: 'Bu planın süresi dolmuş veya plan artık erişilebilir değil.',
  DEMO_ACTIVITY_FULL: 'Bu planın kontenjanı doldu.',
  DEMO_FEATURE_UNAVAILABLE: 'Genel sohbet ve oda planları bağlantısı henüz hazır değil.',
};

export class DemoRoomError extends Error {
  constructor(readonly code: string) {
    super(errorMessages[code] ?? 'Bağlantı kurulamadı. Biraz sonra tekrar dene.');
  }
}

export async function demoRpc<K extends keyof Functions>(name: K, args: Functions[K]['args'], signal?: AbortSignal) {
  if (!authClient) throw new DemoRoomError('DEMO_SESSION_REQUIRED');
  const controller = new AbortController();
  const deadline = signal ? null : setTimeout(() => controller.abort(), 12000);
  try {
    const request = authClient.rpc(name, args);
    const { data, error } = await request.abortSignal(signal ?? controller.signal);
    if (error) throw new DemoRoomError(error.code === 'PGRST202' ? 'DEMO_FEATURE_UNAVAILABLE' : error.message);
    return data as Functions[K]['result'];
  } finally {
    if (deadline !== null) clearTimeout(deadline);
  }
}

let joinedRoom: JoinedRoom | null = null;
let hostedRoom: { owner: string; room: Room } | null = null;

export function guestRoom(userId: string) {
  return joinedRoom?.user_id === userId ? joinedRoom : null;
}

export function organizerRoom(userId: string) {
  return hostedRoom?.owner === userId ? hostedRoom.room : null;
}

export function rememberOrganizerRoom(userId: string, room: Room | null) {
  hostedRoom = room ? { owner: userId, room } : null;
}

export async function joinGuest(roomCode: string, nickname: string, about: string, photo: ProfilePhoto | null) {
  if (!authClient) throw new DemoRoomError('DEMO_SESSION_REQUIRED');
  const { data } = await authClient.auth.getSession();
  let user = data.session?.user;
  if (!user?.is_anonymous || user.user_metadata.demo_room_code !== roomCode) {
    const result = await authClient.auth.signInAnonymously({ options: { data: { demo_room_code: roomCode } } });
    if (result.error || !result.data.session) {
      const issue = result.error;
      const hookCode = issue?.message.match(/DEMO_[A-Z_]+/)?.[0];
      const code = hookCode ?? (issue?.status === 429 ? 'DEMO_RATE_LIMITED' :
        issue?.code === 'anonymous_provider_disabled' || issue?.code === 'signup_disabled' ? 'DEMO_GUESTS_DISABLED' :
          issue?.status === 403 ? 'DEMO_ROOM_UNAVAILABLE' : 'DEMO_CONNECTION');
      throw new DemoRoomError(code);
    }
    user = result.data.session.user;
  }
  const member = await demoRpc('demo_join_room', { room_code: roomCode, nickname });
  if (!member?.room_id || member.user_id !== user.id) throw new DemoRoomError('DEMO_SESSION_REQUIRED');
  if (photo) {
    try {
      await uploadProfilePhoto(photoPath(user.id, member.room_id), photo);
    } catch {
      throw new DemoRoomError('DEMO_PHOTO_UPLOAD_FAILED');
    }
  }
  if (about) await demoRpc('demo_set_about', { target_room_id: member.room_id, profile_about: about });
  joinedRoom = { ...member, nickname, about };
}

export function clearGuestRoom() {
  joinedRoom = null;
}

export function demoErrorMessage(error: unknown) {
  return error instanceof DemoRoomError ? error.message : 'Bağlantı kurulamadı. Biraz sonra tekrar dene.';
}
