# Backend API — Gelsene

Bu klasör Gelsene mobil uygulamasının sunucu tarafını barındırır. Başlangıç teknik tercihleri Node.js, NestJS ve TypeScript; veri katmanı PostgreSQL ve Prisma'dır. Bunlar başlangıç tercihleridir, tamamlanmış kurulumun kanıtı değildir. Backend iskeleti henüz repoda bulunmadığından bu README hedef sorumlulukları ve entegrasyon kurallarını açıklar; gerçek modüller ve çalıştırma komutları eklendikçe güncellenmelidir.

Ürün kapsamı için [PROJECT_OVERVIEW.md](../PROJECT_OVERVIEW.md), repo genelindeki geliştirme sınırları için [README.md](../README.md) ve [AGENTS.md](../AGENTS.md) dosyalarını okuyun.

## Backend'in rolü

Backend mobil uygulamanın kullandığı verinin ve iş kurallarının tek kaynağıdır. Kimlik doğrulama/yetkilendirme, şehir ve öğrenci profili, etkinlik ve topluluk içeriği, mekân/kampanya bilgisi, sosyalleşme ve ortak taksi ilanları, mesajlaşma (kapsama alınırsa), moderasyon ve bildirim ihtiyaçları bu tarafta ele alınır.

Mobil uygulama yalnızca arayüz ve istemci akışını sağlar; güvenlik, sahiplik, katılım izni veya iş kuralı kontrolleri yalnızca istemciye bırakılmaz.

## Ürün alanları ve olası modüller

Aşağıdaki liste planlanan domain sınırları için öneridir; kesinleşmiş veritabanı şeması veya tamamlanmış özellik listesi değildir.

- **Hesap ve profil:** Kullanıcı hesabı, profil bilgileri, şehir/üniversite ve ilgi alanları.
- **Öğrenci doğrulama:** Öğrenci statüsünün doğrulanması. Belge yükleme yönteminin, yetkili erişiminin, saklama/silme süresinin ve KVKK gerekliliklerinin kararı verilmeden hassas belge toplamayın.
- **Şehir ve keşif:** Şehir, topluluk, etkinlik, mekân ve kampanyaların filtrelenmesi/listelemesi.
- **Etkinlik ve topluluk:** Düzenleyen, yayın durumu, etkinlik bilgileri ve topluluk takibi/bildirim tercihleri.
- **Sosyalleşme ilanları:** Aktivite planı, zaman, genel buluşma noktası, ilan sahibi ve katılım istekleri.
- **Ortak taksi ilanları:** Aynı yöne gidecek kullanıcıların ilan üzerinden birbirini bulması ve katılım isteği. Ürün taksi çağırmaz, sürücü eşleştirmez, yolculuk sağlamaz, ücret garantisi vermez veya ödeme almaz.
- **Mekân ve kampanya:** Yerel işletme/mekân bilgisi, kampanya koşulları ve geçerlilik süresi.
- **Mesajlaşma, bildirim ve moderasyon:** Ürün kapsamı ve ilk sürüm önceliği ekipçe kararlaştırıldığında ayrı modüller olarak ele alınabilir.

Bir domain modülü uygulanmadan önce kullanıcı rolleri, sahiplik, yayınlama/katılım durumları, silme ve moderasyon kuralları belirlenmelidir. Planlanan özellikleri API'de varmış gibi yayınlamayın.

## API sözleşmesi ve mobil istemci

Backend, mobil istemcinin kullanacağı API sözleşmesini tanımlar. Henüz endpoint ve payload standardı belirlenmemiştir; gereksinim ortaya çıktığında istemci ekibiyle birlikte netleştirin. API büyüdüğünde OpenAPI belgelendirmesi başlangıç planıdır.

Her API değişikliğinde frontend ekibiyle en az şunları paylaşın:

- İstek yöntemi ve yolu; kimlik doğrulama ve gerekli rol/izin.
- İstek alanları: tip, zorunluluk, sınırlar, varsayılanlar ve doğrulama kuralları.
- Başarılı yanıtın alanları, null olabilen değerler ve ilgili durum/geçiş kuralları.
- Hata durumları: HTTP durumu, sabit hata kodu ve güvenli istemci davranışı.
- Listeleme varsa sayfalama, sıralama ve filtreleme biçimi.
- Değişikliğin mobil ekran/akışa etkisi, geriye uyumluluk ve geçiş planı.

İstemcinin ekranda kullanacağı metinleri yalnızca sunucu hata cümlelerine bağlamayın; stabil hata kodu sağlayın. Tarih/saat ve şehir yerel saat dilimi açıkça tanımlanmalıdır. API biçimi kararlaştırılmadan alan adı, route, rol veya enum değeri varsaymayın.

### Domain kuralları

- Topluluk takibi herkese açık etkinlikleri keşfetmenin ön koşulu olmamalıdır.
- Bir kullanıcının başka kullanıcıya ait ilanı değiştirme, silme, katılım isteğini onaylama veya içeriği yönetme yetkisi sunucu tarafında denetlenmelidir.
- Ortak taksi ilanlarında kesin ev/özel adresi herkese açmayın; kamusal buluşma noktalarını ve katılımcı görünürlüğünü tercih edin. Katılım onayı, ilan durumu, engelleme ve şikâyet kuralları tanımlanmalıdır.
- Mekân kampanyalarının geçerlilik koşulları ve tarihleri API'den tutarlı biçimde sunulmalıdır.
- Mesajlaşma ve bildirimlerin veri kapsamı, erişim yetkisi ve saklama kuralları özelliğe başlamadan önce belirlenmelidir.

## Güvenlik ve veri koruma

- Her istekte kimlik doğrulamasını ve kaynak bazlı yetkiyi kontrol edin; kullanıcı kimliği/rolünü istemciden gelen güvenilir bir değer saymayın.
- Öğrenci doğrulama belgeleri hassas kişisel veridir. Veri minimizasyonu uygulayın; kimin eriştiğini, neden saklandığını, ne zaman silineceğini ve doğrulama sonrası gerekip gerekmediğini belirleyin. Bu kararlar olmadan belge akışını uygulamayın.
- Konum verisini yalnızca özellik için gerekli hassasiyette ve süre boyunca tutun. Özel adresleri açık API yanıtlarına veya genel arama sonuçlarına koymayın.
- Kullanıcı metnini, görsellerini ve ilanlarını güvenli doğrulayın. Şikâyet, engelleme ve moderasyon akışlarını tanımlayın.
- Parola, erişim belirteci, API anahtarı veya gerçek `.env` dosyasını repoya eklemeyin. Gerekli yapılandırmayı yalnızca gizli olmayan örnek değerlerle `.env.example` dosyasında belgeleyin.
- Dosya yüklemelerinde içerik türü/boyut sınırı, erişim kontrolü, zararlı içerik kontrolü ve saklama süresini belirleyin.
- Kimlik doğrulama, kayıt, ilan oluşturma ve mesajlaşma gibi uçlarda kötüye kullanımı önleme gereksinimlerini değerlendirin.

## Veri katmanı ve değişiklikler

PostgreSQL ve Prisma başlangıç tercihleridir. Model ve tablo isimleri, ilişkiler, silme politikaları ve tenant/rol ihtiyacı gerçek iş kuralları netleşince belirlenmelidir; bu README kesin şema tanımlamaz.

- Şema değişikliklerini sürümlü migration ile yapın; mevcut migration'ları düzenleyerek geçmişi yeniden yazmayın.
- Veritabanı kısıtları ve transaction'ları, eşzamanlı katılım veya ilan güncellemesi gibi tutarlılık gerektiren akışlarda değerlendirin.
- Üretim verisini geliştirme veya test ortamına kopyalamayın. Seed verileri açıkça sahte olmalıdır.
- Kullanıcı silme, içerik silme ve doğrulama belgesi silme davranışları için ürün/gizlilik kuralı tanımlayın.

## Önerilen kod alanları

Uygulama iskeleti geldiğinde modüller iş alanına göre gruplanabilir. Bu örnek hedef yapıdır, mevcut dosya ağacı değildir.

```text
backend/
  src/
    modules/        # auth, users, events, communities, places, listings, moderation
    common/         # guards, filters, pipes, shared helpers
    config/         # validated environment configuration
    database/       # Prisma client and database integration
  prisma/           # schema and versioned migrations
  test/             # integration/e2e tests, when configured
```

NestJS modülleri API alanlarına göre izole edin. Controller giriş/yanıt katmanını, service iş kurallarını, Prisma erişimini repository/data katmanını ifade edebilir; basit bir modül için gereksiz katman yaratmayın. Modüller arası bağımlılıkları tek yönlü ve açık tutun.

## Geliştirme, test ve dağıtım

Bu README hazırlanırken backend uygulama iskeleti, `package.json`, Prisma şeması ve doğrulanmış komutlar depoda yoktur. Gerçek dosyalar eklendiğinde kurulum, migration, çalıştırma, lint, test ve build komutlarını buraya yazın. Çalışmayan veya var olmayan komutları önermeyin.

Backend kodu eklendiğinde en azından etkilenen iş kuralları ve yetki kontrolleri için test yazın. API değişikliklerini örnek istek/yanıt ve hata durumlarıyla doğrulayın; frontend'in kullandığı sözleşme değişiyorsa aynı görevde koordine edin.

## Çalışma sınırı

Backend görevlerinde yalnızca `backend/` altındaki dosyaları değiştirin. `frontend/` koduna veya tasarımına dokunmayın. Mobil istemcide karşılığı olmayan bir API ihtiyacı varsa route/payload gereksinimini belirtin ve frontend'i tek taraflı değiştirmeyin. Ortak sözleşme değişikliklerini root `AGENTS.md` akışına göre koordine edin.
