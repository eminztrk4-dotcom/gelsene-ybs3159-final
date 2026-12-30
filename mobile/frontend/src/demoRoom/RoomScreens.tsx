import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, Share, Text, View } from 'react-native';
import { ProfileAvatar, showProfilePhoto, useRoomPersonPhoto } from '../profilePhoto';
import { Button, Field, Heading, colors, ui } from '../ui';
import { type RoomPerson } from './api';
import type { DemoRoomState } from './useDemoRoom';

type Back = { onBack: () => void };

export function RoomPeople({ room, userId, onBack, openPerson, onAbout, onManage }: Back & {
  room: DemoRoomState; userId: string; openPerson: (person: RoomPerson) => void; onAbout: () => void;
  onManage?: () => void;
}) {
  return <View style={ui.stack}>
    <Heading title="Aktif kişiler" onBack={onBack} />
    {onManage && <Button label="Oda kodunu göster" secondary onPress={onManage} />}
    {room.presenceError !== '' ? <Text accessibilityRole="alert" style={ui.error}>{room.presenceError}</Text> :
      room.people === null ? <ActivityIndicator accessibilityLabel="Aktif kişiler yükleniyor" color={colors.deep} /> :
        room.people.length === 0 ? <Text style={ui.meta}>Şu anda aktif kişi yok.</Text> :
          room.people.map((person) => <View key={person.user_id} style={[ui.card, ui.row]}>
            {room.roomId && <RoomPersonAvatar roomId={room.roomId} person={person} />}
            <View style={ui.flex}>
              <Text numberOfLines={2} style={ui.name}>{person.display_name}</Text>
              {person.about !== '' && <Text numberOfLines={2} style={ui.meta}>{person.about}</Text>}
            </View>
            <Button label={person.user_id === userId ? 'Düzenle' : 'Profil'} secondary
              onPress={() => person.user_id === userId ? onAbout() : openPerson(person)} />
          </View>)}
  </View>;
}

function RoomPersonAvatar({ roomId, person }: { roomId: string; person: RoomPerson }) {
  const photo = useRoomPersonPhoto(person.user_id, roomId);
  const avatar = <ProfileAvatar uri={photo} size={46} name={person.display_name} />;
  return photo
    ? <Pressable accessibilityRole="button" accessibilityLabel={person.display_name + ' fotoğrafını büyüt'}
        style={ui.avatar} onPress={() => showProfilePhoto(photo, person.display_name)}>{avatar}</Pressable>
    : <View style={ui.avatar}>{avatar}</View>;
}

export function RoomPersonProfile({ roomId, person, onBack, onMessage }: Back & { roomId: string; person: RoomPerson; onMessage: () => void }) {
  return <View style={ui.stack}>
    <Heading title="Katılımcı profili" onBack={onBack} />
    <View style={ui.card}>
      <View style={ui.row}>
        <RoomPersonAvatar roomId={roomId} person={person} />
        <Text style={[ui.section, ui.flex]}>{person.display_name}</Text>
      </View>
      <Text style={ui.name}>Hakkında</Text>
      <Text style={ui.body}>{person.about || 'Henüz bir açıklama eklenmedi.'}</Text>
      <Button label="Mesaj gönder" onPress={onMessage} />
    </View>
  </View>;
}

export function RoomAbout({ room, userId, onBack }: Back & { room: DemoRoomState; userId: string }) {
  const current = room.people?.find((person) => person.user_id === userId);
  const [about, setAbout] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const savedValue = current?.about ?? room.guest?.about ?? '';
  const savedName = current?.display_name ?? room.guest?.nickname ?? '';
  const value = about ?? savedValue;
  const displayName = name ?? savedName;
  const dirty = !busy && ((about !== null && about.trim() !== savedValue.trim()) ||
    (name !== null && name.trim() !== savedName));
  function handleBack() {
    if (!dirty) { onBack(); return; }
    if (Platform.OS === 'web') {
      if (window.confirm('Kaydedilmemiş değişiklikler silinsin mi?')) onBack();
      return;
    }
    Alert.alert('Değişiklikler silinsin mi?', 'Oda profilindeki değişiklikler kaydedilmedi.', [
      { text: 'Kal', style: 'cancel' },
      { text: 'Çık', style: 'destructive', onPress: onBack },
    ]);
  }
  async function save() {
    if (busy) return;
    const nextName = room.guest ? displayName.trim() : null;
    if (nextName !== null && (nextName.length < 2 || nextName.length > 40)) {
      setFailed(true);
      setMessage('Oda adın 2–40 karakter olmalı.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const updated = await room.saveRoomProfile(nextName, value.trim());
      if (!mounted.current) return;
      setAbout(updated.about);
      if (room.guest) setName(updated.display_name);
      setFailed(false);
      setMessage('Oda profilin kaydedildi.');
    } catch (error) {
      if (!mounted.current) return;
      setFailed(true);
      setMessage(room.handleRoomError(error));
    } finally {
      if (mounted.current) setBusy(false);
    }
  }
  return <View style={ui.stack}>
    <Heading title={room.guest ? 'Oda profili' : 'Hakkında'} onBack={handleBack} />
    <View style={ui.card}>
      {room.guest && <Field label="Görünen ad" placeholder="Odadaki adın" maxLength={40}
        editable={!busy} value={displayName} onChangeText={setName} />}
      <Field label="Hakkında" placeholder="Kendini birkaç cümleyle tanıt" multiline maxLength={240}
        editable={!busy} value={value} onChangeText={setAbout} />
      <Text style={ui.meta}>{value.length}/240</Text>
      {busy ? <ActivityIndicator accessibilityLabel="Oda profili kaydediliyor" color={colors.deep} /> :
        <Button label="Kaydet" onPress={save} />}
      {message !== '' && <Text accessibilityRole={failed ? 'alert' : undefined} accessibilityLiveRegion="polite"
        style={failed ? ui.error : ui.meta}>{message}</Text>}
    </View>
  </View>;
}

export function RoomManager({ room, onBack }: Back & { room: DemoRoomState }) {
  const [shareError, setShareError] = useState('');
  const [confirmClose, setConfirmClose] = useState(false);
  const [closed, setClosed] = useState(false);
  const [now, setNow] = useState(Date.now);
  const hosted = room.hosted;
  const expiresAt = hosted ? Date.parse(hosted.expires_at) : null;
  const expired = expiresAt !== null && expiresAt <= now;
  useEffect(() => {
    const current = Date.now();
    setNow(current);
    if (expiresAt === null || expiresAt <= current) return;
    const timer = setTimeout(() => setNow(Date.now()), expiresAt - current);
    return () => clearTimeout(timer);
  }, [expiresAt]);
  async function share() {
    if (!hosted || Date.parse(hosted.expires_at) <= Date.now()) return;
    setShareError('');
    try {
      await Share.share({ message: `Gelsene sınıf demosu oda kodu: ${hosted.code}` });
    } catch {
      setShareError('Paylaşım açılamadı. Oda kodunu seçip kopyalayabilirsin.');
    }
  }
  return <View style={ui.stack}>
    <Heading title="Demo odası" onBack={onBack} />
    <View style={ui.card}>
      {hosted ? <>
        <Text style={ui.meta}>Oda kodu</Text>
        <Text selectable style={ui.title}>{hosted.code}</Text>
        <Text style={ui.meta}>Geçerlilik sonu · {new Date(hosted.expires_at).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' })}</Text>
        {expired ? <Text style={ui.meta}>Kodun süresi doldu. Mevcut katılımcılar, mesajlar ve planlar odada duruyor.</Text> :
          <Button label="Kodu paylaş" secondary onPress={share} />}
      </> : closed ? <Text accessibilityRole="alert" style={ui.body}>Oda kapandı.</Text> :
        <Text style={ui.body}>Katılımcıların takma adla giriş yapması için dört saat geçerli bir oda kodu aç.</Text>}
      {room.busy ? <ActivityIndicator accessibilityLabel="Oda durumu güncelleniyor" color={colors.deep} /> :
        hosted && confirmClose ? <>
          <Text style={ui.body}>Odayı kapattığında katılımcılar odadan ayrılır.</Text>
          <Button label="Odayı kapatmayı onayla" onPress={async () => {
            if (await room.changeRoom('close')) {
              setClosed(true);
              setConfirmClose(false);
            }
          }} />
          <Button label="Vazgeç" secondary onPress={() => setConfirmClose(false)} />
        </> : <>
          {(!hosted || expired) && <Button label={hosted ? 'Yeni kod üret' : 'Oda kodu aç'} onPress={() => { void room.changeRoom('open'); }} />}
          {hosted && <Button label="Odayı kapat" secondary onPress={() => setConfirmClose(true)} />}
        </>}
      {(room.actionError || shareError) !== '' &&
        <Text accessibilityRole="alert" style={ui.error}>{room.actionError || shareError}</Text>}
    </View>
  </View>;
}
