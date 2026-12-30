# Demo güncellemeleri

## Eyüp'ün frontend değişiklikleri

- Keşfet araması her arama kelimesini ayrı eşleştirir. Mekân adı ve topluluk etkinliği başlığı da aramaya katılır. Kaydırma ve kategori filtreleri arama sırasında görünür.
- Etkinlik formunda kontenjan elle düzenlenebilir. Geçmiş tarih uyarısı tarih alanında görünür. Kaydedilmemiş formdan çıkmadan önce onay alınır ve başarılı yayından sonra form durumu temizlenir.
- Bildirim kartı, varsayılan keşif mesafesi ve ilgili profil ayarları güncellendi.

## Sunumda kullanılan diğer değişiklikler

- Bak Bi açılışındaki iki video yerine çizim katmanlarıyla animasyonlu kartlar kullanılıyor. İkinci kart mevcut fotoğraf çekme akışına bağlı.
- Mobil web’de filtreler ve başlıklar ayrı satırlarda, etkinlik formu kendi kaydırma alanında kalıyor. [Web kontrol adımları](WEB_LAYOUT_CHECKS.md)
- CRM canlı akışı mobil uygulamayı yeniden yapılandırmadan Supabase’den kayıt, etkinlik ve işletme hikâyesi bilgilerini okuyabiliyor. [Backend sözleşmesi](../backend/CRM_ACTIVITY.md)
