# Demo işletme kampanyaları

`demo_can_publish_campaign()` mevcut Supabase kullanıcısının yayın yetkisini döndürür. Yetkiyi yönetici `demo_private.business_publishers` tablosunda Auth kullanıcı UUID’siyle verir.

Oturum açmış kullanıcılar `demo_business_campaigns` tablosundan `id`, `title`, `offer`, `details`, `created_at` alanlarını okuyabilir. Onaylı işletme `title` (80), `offer` (100) ve `details` (500) alanlarıyla yeni kampanya ekleyebilir. Sahip ve yayın zamanı sunucuda belirlenir. Yetkisiz ekleme RLS tarafından reddedilir.

İşletme parolası yalnız Supabase Auth’ta tutulur. Uygulamada hesap geçişi mevcut oturumu kapatıp giriş ekranına döner.

## Kampanya hikâyesi ve özel mesaj

- Onaylı işletme önce özel `business-stories` alanına `<publisher_uuid>/<story_uuid>` yoluyla en fazla 5 MB JPEG, PNG veya WebP yükler. Sonra aynı UUID ile `demo_business_stories` tablosuna başlık ve koşulları yazar. Fotoğraf ve kayıt 24 saatlik yayın süresi boyunca oturum açanlara görünür.
- Katılımcılar `demo_business_story_likes` üzerinden yalnız kendi beğenilerini ekler ve kaldırır. `demo_business_story_likers(target_story)` ad ve kullanıcı UUID’sini yalnız hikâye sahibine döndürür.
- `demo_send_business_message(target_thread, target_story, message_body, message_id)` çağrısında iki hedeften tam biri gönderilir. İlk hikâye yanıtı işletmeyle ortak konuşmayı açar ve hikâyenin UUID’sini mesaja ekler. Sonraki mesajlar konuşma UUID’sini kullanır. Yalnız iki katılımcı `demo_business_threads` ve `demo_business_messages` üzerinden sohbeti okuyabilir. Hikâyenin süresi dolduğunda sohbet metni kalır ve hikâye önizlemesi kapanır.
- Genel oda sohbetinin okuma ve gönderme RPC’leri onaylı işletme hesabını reddeder.
