# Bandırma pilotu sentetik veri

Dönem 1 Ocak – 31 Ekim 2026. Seed 20261015. Pilot tek üniversite, 24 işletme, 33 topluluk ve 5.200 sentetik öğrenciden oluşur. Varsayılan görünüm 2–31 Ekim tarihlerini kapsar. Etkinlik, kampanya ve topluluk etkileşimleri sahip oldukları içerik/partner kimliğiyle ilişkilidir. Topluluk takipleri `follow` olayıyla temsil edilir.

Kampanya olayları kampanya başlangıcından ve öğrencinin kayıt tarihinden sonra üretilir. Görüntüleme, tıklama, kaydetme ve kullanım ayrı olaylardır. Kampanya gideri kuruş olarak tutulur. Belgelenmiş gelir ve edinim atıf kaydı bu veri setinde yer almıyor. Yönetici tüm pilot verisini görür. Kafe ve topluluk hesaplarının API yanıtları kendi `partnerId` kapsamındaki içerik ve etkileşimlerle sınırlandırılır. Rol seçimi her değişimde parola ile yeniden giriş ister.

RFM'deki M parasal değildir. Etkinlik ve kampanya etkileşimlerine merkezi ağırlıklar atanır. R, F ve M puanları açıklanan sabit 1–5 eşiklerinden hesaplanır. Demo olayları kullanıcı etkinlik eğilimi, etkileşim türü, kanal, kampanya sonucu, destek kategorisi ve önceliği bakımından ağırlıklı dağıtılır; gerçek kullanıcı verisi değildir.

Veri Kalitesi ekranı anahtarları, ilişkileri, tarihleri, destek geçmişini ve pilot sayılarını PASS/FAIL olarak gösterir. Proje mevcut TypeScript ve Vite tabanını kullanır.
