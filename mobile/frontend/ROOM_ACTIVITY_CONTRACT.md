# Oda genel sohbeti ve etkinlik planları

Bu RPC'ler Supabase demo ortamında 20261216003609 migration'ıyla yayımlandı. Expo uygulaması mevcut oda oturumunu kullanır.

| RPC | Girdi | Başarılı yanıt |
| --- | --- | --- |
| `demo_room_feed` | `target_room_id` UUID | `{ messages: RoomFeedMessage[], activities: RoomActivity[] }`. Mesajlar son 50 kayıt, planlar oda için henüz süresi dolmamış kayıtlar. |
| `demo_send_room_message` | `target_room_id` UUID, `message_body` metin (1–1000), `client_request_id` UUID | Mesaj kimliği. Aynı kullanıcı, içerik ve istek kimliğiyle tekrar gönderim aynı sonucu döndürür. |
| `demo_create_room_activity` | `target_room_id` UUID, `activity_title` metin (3–80), `activity_details` metin (0–300), `slots_requested` tam sayı (1–100), `client_request_id` UUID | Oluşturulan planın UUID'si. Aynı istek tekrar geldiğinde ikinci plan oluşturulmaz. |
| `demo_join_room_activity` | `target_room_id` UUID, `target_activity_id` UUID | Boş yanıt. Aynı katılımcı tekrar katıldığında kontenjan ikinci kez azalmaz. |

`RoomFeedMessage` alanları `id` (sayı), `sender_id` (UUID), `sender_name` (metin), `body` (metin) ve `sent_at` (ISO 8601).

`RoomActivity` alanları `id` (UUID), `organizer_id` (UUID), `organizer_name` (metin), `title` ve `details` (metin), `slots_requested` ve `joined_count` (sayı), `joined_by_me` (boolean), `published_at` ve `expires_at` (ISO 8601).

- Oda kimliğini ve aktif üyeliği her istekte sunucuda doğrula. Gönderen, düzenleyen ve katılımcı kimliklerini oturumdan al.
- Kontenjan, düzenleyen dışında aranan kişi sayısıdır. Katılım sırasında planı kilitle ve kapasiteyi, sürenin dolmadığını ve katılımcı benzersizliğini aynı işlemde doğrula.
- Sunucu, yayın anından 24 saat sonrasını `expires_at` olarak belirler. Süresi dolmuş planlar akıştan çıkar ve yeni katılım kabul etmez.
- Dört saatlik süre oda koduna aittir. Kod dolduğunda önceden katılmış üyelerin erişimi sürer. Organizatör yeni kod ürettiğinde oda kimliği ve planlar korunur. Organizatör odayı açıkça kapattığında mevcut oda kapatma davranışı uygulanır.
- Supabase hatalarında `DEMO_ROOM_UNAVAILABLE`, `DEMO_INVALID_INPUT`, `DEMO_REQUEST_CONFLICT`, `DEMO_ACTIVITY_UNAVAILABLE` ve `DEMO_ACTIVITY_FULL` kodlarını kullan. Düzenleyenin kendi planına katılımı sunucuda reddedilir.

Doğrulama için aynı odadan iki test hesabı kullan. Bir cihazda metin ve 1 kişilik plan yayınla. İkinci cihazdan planın hem genel sohbette hem Etkinlikler ekranında belirdiğini ve aynı hesabın iki kez kontenjan tüketemediğini kontrol et. Son yer için eşzamanlı istek ve süresi dolmuş plana katılımı backend testinde dene.
