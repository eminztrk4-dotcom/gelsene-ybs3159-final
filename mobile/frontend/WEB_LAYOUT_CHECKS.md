# Mobil web yerleşim kontrolleri

Ekran, form, kaydırma ve animasyon değişikliklerinden sonra bunları yerel Expo web önizlemesinde kontrol et. Gerçek iPhone Safari testi yapılamadıysa hangi tarayıcı ve ölçülerle doğrulama yapıldığını belirt.

- **Dar ekranlar.** 320 ve 393 CSS piksel genişlikte ilk açılışı, sayfa yenilemesini ve sekme geçişini dene. Yatay kaydırma yalnızca çip ve kart şeritlerinde olmalı.
- **Keşfet.** Aramaya `brain` yaz, filtreleri kaydır ve aramayı temizle. Sonuç başlığı ve mesafe düğmesi filtrelerin altında kalmalı. Klavye açıkken ve kapandıktan sonra tekrar kontrol et.
- **Etkinlik formu.** Açıklama ve kontenjan alanlarını düzenle, kategori şeridini kaydır ve formun sonuna in. Alt gezinme form düğmelerini örtmemeli. Safari’nin üst ve alt çubukları açılıp kapandığında arka plan sayfa dışına taşmamalı.
- **Ortak bileşenler.** İç içe yatay şeritler web’de içerikleri kadar yükseklik ayırmalı. Sonradan eklenen satırların altında kalan metin animasyon sırasında da okunmalı. Metin alanlarında iPhone odağında yakınlaştırmayı önlemek için en az 16 px kullan ve kullanıcının yakınlaştırma özelliğini açık bırak.
- **Teslim öncesi.** `npm run typecheck` ve `npm test` çalıştır. Ekran yerleşimini tarayıcıda ayrıca gözle veya eleman konumlarını ölçerek doğrula.
