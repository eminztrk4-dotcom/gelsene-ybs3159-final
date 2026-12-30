# Sınıf demosu oda sözleşmesi

Ekip mevcut Supabase e-posta ve parola oturumuyla giriş yapar. Organizatörün yetkisi `demo_private.organizer` tablosundaki Auth kullanıcı kimliğinden gelir. Mobil menüyü göstermek için aynı test kullanıcı kimliğini EXPO_PUBLIC_ORGANIZER_ID alanına yazın. Yetkiyi veritabanı denetler. Bir hesap silinip yeniden oluşturulursa yönetici yeni Auth kimliğini tanımlamalıdır.

Misafir için mobil istemci önce `auth.signInAnonymously({ options: { data: { demo_room_code: code } } })` çağırır. Ardından `demo_join_room` ile üyeliği kurar. Demo projesinde Supabase kayıt anahtarı misafir istemcisi için açık olmalıdır. Before User Created kuralı aynı anda etkin olmalı ve `demo_private.gate_guest_signup` işlevine bağlı olmalıdır. Bu kural geçerli oda kodu olmadan misafir hesabı açılmasını ve kod verilse bile herkese açık e-posta kaydını engeller.

## RPC çağrıları

Çağrılar proje publishable key ve kullanıcı oturum tokenıyla `POST /rest/v1/rpc/<fonksiyon>` üzerinden ya da Supabase istemcisinin `rpc()` metodu ile yapılır.

| Fonksiyon | Girdi | Başarılı sonuç |
| --- | --- | --- |
| `demo_open_room` | Boş nesne | `room_id` UUID, `code` 12 karakterli kod, `expires_at` saat dilimli tarih. Açık oda varsa aynı kod döner. Kod dört saat geçerlidir. |
| `demo_join_room` | `room_code` metin, `nickname` 2–40 karakter | `room_id` ve `user_id` UUID. Kodun harf büyüklüğü önemsizdir. Tekrar aynı oturumla katılmak ikinci üyelik oluşturmaz. |
| `demo_close_room` | `target_room_id` UUID | Boş yanıt. Aynı odayı tekrar kapatmak güvenlidir. |

Oda açma ve kapatma yalnızca kayıtlı organizatöre açıktır. Oturumsuz istekler API yetki kontrolünden geçemez. Fonksiyon doğrulama hataları `message` alanındaki sabit değerle ayrılır.

| HTTP | Mesaj | Mobil davranış |
| --- | --- | --- |
| 400 | `DEMO_INVALID_INPUT` | Oda kodu ve takma ad alanlarını düzeltmesini iste. |
| 401 | `DEMO_SESSION_REQUIRED` | Oturumu yenile veya yeniden giriş iste. |
| 403 | `DEMO_ORGANIZER_REQUIRED` | Oda yönetimi işlemini reddet. |
| 404 | `DEMO_ROOM_UNAVAILABLE` | Yeni kod istemesini söyle. |

## Mobil sıra

`frontend/app/login.tsx` ekranındaki mevcut tasarım ve ekip formu korunur. Sol seçenek ekip girişini, sağ seçenek oda kodu ve takma ad formunu gösterir. Ekip oturumunda kodun gösterimi oda açma çağrısını izler. Sağdaki form başarılı katılım tamamlanınca odaya geçer. Aktif kişiler, profil, Hakkında ve mesajlaşma için ayrı sözleşme gerekir.

## Doğrulama

`supabase/tests/demo_rooms.sql` boş ve izole Supabase veritabanında, migration sonrası çalıştırılır. Geçici organizatör ve misafir ekler, işlemleri geri alır. İzole test veritabanında organizatör ayarı boş olmalıdır.

## Aktif kişiler ve özel mesajlar

| Fonksiyon | Girdi | Başarılı sonuç |
| --- | --- | --- |
| `demo_presence` | `target_room_id` UUID, `online` boolean | `user_id`, `display_name` ve `about` alanları olan aktif kişi dizisi. Arayüz açıkken her 10 saniyede ve öne gelince `online: true` gönder. Arka plana geçerken veya çıkarken `false` gönder. Kesilen bağlantı 45 saniye sonra listeden düşer. |
| `demo_set_about` | `target_room_id` UUID, `profile_about` metin, en fazla 240 karakter | Boş yanıt. Yalnızca mevcut oturumun profili güncellenir. |
| `demo_set_room_profile` | `target_room_id` UUID, `profile_name` 2–40 karakter veya mevcut adı korumak için null, `profile_about` en fazla 240 karakter | `{ user_id, display_name, about }`. Oturum yalnızca kendi oda üyeliğini günceller. |
| `demo_conversation` | `target_room_id` UUID, `peer_id` UUID, isteğe bağlı `before_id` sayı | En fazla 50 mesaj. Mesajlar eskiden yeniye sıralanır. Her mesaj `id`, `sender_id`, `body`, `sent_at` içerir. Eski sayfa için görülen en küçük ID'yi kullan. |
| `demo_send_message` | `target_room_id` UUID, `peer_id` UUID, `message_body` metin (1–1000 karakter), `client_request_id` UUID | Mesaj kimliği. Başarısız veya belirsiz bağlantıda aynı içerik ve UUID ile tekrar dene. |

Aktif sayı dönen dizinin uzunluğudur ve kişinin kendisini de içerir. Listeyi açınca profil ve Hakkında bilgisini göster. Kendi satırında mesaj eylemi yerine profilini düzenleme eylemi gösterilebilir. Açık sohbeti yaklaşık 3 saniyede bir, ayrıca mesaj gönderilince yenile. `DEMO_ROOM_UNAVAILABLE` dönerse odayı ve sohbeti kapat. `DEMO_MEMBER_UNAVAILABLE` dönerse katılımcının artık erişilebilir olmadığını göster. `DEMO_REQUEST_CONFLICT` bir istek kimliği farklı içerik için tekrar kullanıldığında döner.

`supabase/tests/demo_room_social.sql` üyelik, aktif kişi sayısı, Hakkında, iki yönlü mesajlaşma, yinelenen istek ve sohbet gizliliğini rollback ile doğrular.

## Genel sohbet ve etkinlik planları

Tüm işlemler oda üyesinin Supabase oturumuyla `POST /rest/v1/rpc/<fonksiyon>` üzerinden çalışır. Gönderen, plan sahibi ve katılımcı kimliği oturumdan alınır.

| Fonksiyon | Girdi | Başarılı sonuç |
| --- | --- | --- |
| `demo_room_feed` | `target_room_id` UUID | `{ messages, activities }`. Mesajlar son 50 kaydı eskiden yeniye, etkinlikler süresi dolmamış planları yeniden eskiye döndürür. |
| `demo_send_room_message` | `target_room_id` UUID, `message_body` 1–1000 karakter, `client_request_id` UUID | Mesaj kimliği (sayı). |
| `demo_create_room_activity` | `target_room_id` UUID, `activity_title` 3–80 karakter, `activity_details` 0–300 karakter, `slots_requested` 1–100 tam sayı, `client_request_id` UUID, zorunlu `activity_cover` | Plan UUID’si. Afiş kodu (meet, sport, coffee, music, hike, game, art, cinema, book, bike) veya en fazla 5 MB JPEG/PNG base64 veri URI’si. |
| `demo_activity_cover` | `target_room_id` UUID, `target_activity_id` UUID | Aktif planın görseli. Sadece oda üyeleri okuyabilir. Önceki görselsiz planlar için null döner. |
| `demo_join_room_activity` | `target_room_id` UUID, `target_activity_id` UUID | Boş yanıt. Tekrar katılım kontenjan değiştirmez. |

Mesaj alanları `id`, `sender_id`, `sender_name`, `body` ve saat dilimli `sent_at`. Etkinlik alanları `id`, `organizer_id`, `organizer_name`, `title`, `details`, `slots_requested`, `joined_count`, `joined_by_me`, saat dilimli `published_at` ve `expires_at`. Aynı etkinlik dizisi genel sohbet ve Etkinlikler ekranını besler.

Plan yayınlandıktan 24 saat sonra listeden çıkar. Kontenjan plan sahibini hariç tutar. Belirsiz ağ sonucunda mesaj ya da plan için aynı içerik ve aynı istek UUID’si ile yeniden dene.

| HTTP | Mesaj | Mobil davranış |
| --- | --- | --- |
| 400 | `DEMO_INVALID_INPUT` | Formu düzeltmesini iste. Plan sahibinin kendi planında katılma düğmesini gösterme. |
| 404 | `DEMO_ROOM_UNAVAILABLE` | Aktif oda akışından çık. |
| 404 | `DEMO_ACTIVITY_UNAVAILABLE` | Plan listesini güncelle. |
| 409 | `DEMO_ACTIVITY_FULL` | Kontenjanın dolduğunu göster ve listeyi yenile. |
| 409 | `DEMO_REQUEST_CONFLICT` | Önceki istek kimliğinin farklı içerikle tekrar kullanıldığını bildir. |

Dört saatlik süre giriş koduna aittir. Organizatör süre dolunca oda açma RPC’sini tekrar çağırırsa mevcut odada yeni kod üretilir. Üyeler, planlar, genel sohbet ve özel sohbet aynı oda kimliğinde kalır. Organizatör odayı açıkça kapattığında tüm oda işlemleri erişimi reddeder.

`supabase/tests/demo_room_activity.sql` tek işlemde oda dışı erişim, kod süresi, mevcut üyelik, yeni kodun aynı odayı koruması, idempotent gönderim, süresi dolmuş plan ve kontenjan davranışını doğrular.

## Profil fotoğrafları

Odaya katılan istemci önce mevcut `demo_join_room` çağrısını yapar ve isteğe bağlı tanıtım için `demo_set_about` kullanır. Tanıtım `demo_presence` yanıtındaki `about` alanından okunur.

Özel `profile-photos` bucket’ı JPEG, PNG ve WebP kabul eder. Dosya sınırı 5 MiB’dir. Hesap fotoğrafı `accounts/<user_id>`, oda fotoğrafı `rooms/<room_id>/<user_id>` yoluna yazılır. Hesap fotoğrafına yalnızca hesap sahibi erişebilir. Oda fotoğrafına açık odanın üyeleri erişebilir ve yalnızca sahibi fotoğrafı değiştirebilir. İstemci fotoğrafı beş dakika geçerli imzalı URL ile gösterir. Oda kapanınca yeni imzalı URL alınamaz. Daha önce alınan URL kendi süresi dolana kadar çalışabilir.

Yerel migration bucket ve politikaları ekler. Geri almadan önce bucket içeriği Storage API üzerinden taşınmalı veya silinmelidir. Oda kapanışı nesneleri silmez.
