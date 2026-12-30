# Gelsene CRM uygulama akışı

CRM sunucusu, Supabase REST üzerinden `demo_crm_activity(reader_token text)` çağırır. Son 100 işlemi tarih sırasıyla, sınırlı bir alan kümesiyle döndürür. Uygulama istemcileri mevcut kayıt ve yayın akışlarını kullanır.

| Tür | Kaynak | CRM içeriği |
| --- | --- | --- |
| `registration` | `auth.users` | Mobilde e-postayla oluşturulan hesap, e-posta doğrulama durumu |
| `activity` | `demo_private.activities` | Yayınlanan oda etkinliği, düzenleyen, durum |
| `story` | `public.demo_business_stories` | Hikâye başlığı, yayıncı, güncel durum |

Okuyucu belirteci CRM sunucusunda saklanır. Veritabanındaki `demo_private.crm_reader` yalnızca SHA-256 özetini içerir. Yapılandırma yerel `.crm-local/app-activity.json` dosyasındadır ve Git'e eklenmez. CRM, kendi yönetici oturumu olmayan tarayıcılara bu akışı sunmaz.

Akış mevcut kayıtları salt okunur sorgular. Kaynaktan silinen kayıtlar akıştan düşer. Kayıt parolaları, belgeler, özel mesajlar ve hikâye görselleri bu akışta bulunmaz.
