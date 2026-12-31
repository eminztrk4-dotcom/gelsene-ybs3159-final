# Gelsene

Bandırma’daki üniversite öğrencileri Gelsene ile etkinlikleri keşfedebilir, birlikte yapacakları aktiviteler için ilan açabilir ve yerel işletmelerin kampanyalarını inceleyebilir. CRM paneli, işletme ve toplulukların kampanya ve destek süreçlerini takip etmesine yardımcı olur.

[Web sitesini aç](https://gelsene-launch.vercel.app)

[Gelsene tanıtım videosunu YouTube’da izle](https://youtu.be/Zj6Bf-9uM5E)

## Ekip

| Ekip üyesi | Katkı |
| --- | --- |
| Emre | Ürün sahipliği ve arayüz tasarımı |
| Sedat | Backend ve mobil uygulama geliştirme |
| Eyüp | Web sitesi geliştirme, CRM’in ilk kurulumu ve mobil arayüz iyileştirmeleri |
| Sair | Kullanıcı deneyimi ve arayüz tasarımı |
| Emin Öztürk | Pazar ve rakip araştırması, SWOT ve TOWS analizleri, raporlama ve proje dokümantasyonu |

## Uygulamalar ve veri akışı

- Mobil istemci React Native, Expo ve TypeScript kullanır.
- Gelsene Asistanı mobil uygulamada çalışır. Serbest metin soruları Supabase üzerinden Gemini’ye iletilir. Bandırma için hava durumu bilgisi Open-Meteo’dan alınır. Hazır soruların yanıtları ve mekân tercihlerini eşleştirme kuralları mobil istemcide tanımlıdır.
- CRM, React ve Tailwind arayüzü ile Node.js ve TypeScript sunucusunu kullanır. Web formları ve yönetim işlemleri SQLite’ta saklanır. Yönetici panelindeki uygulama hareketleri Supabase’den salt okunur biçimde alınır.

## Güvenli demo ortamı ve erişim bilgileri

Yalnızca sentetik veriler kullanın. [Canlı tanıtım sitesini](https://gelsene-launch.vercel.app) oturum açmadan inceleyebilirsiniz. Formu test etmek için aşağıdaki yerel sürümü kullanın. Canlı siteye deneme mesajı göndermeyin.

### Yerel demo

[Kurulum adımlarını](#yerel-kurulum) izleyin. CRM, yerel web formu ve masaüstü katalog araması için Supabase hesabı veya Gemini anahtarı gerekmez.

| Uygulama | Deneme adımı | Beklenen sonuç |
| --- | --- | --- |
| [CRM](http://127.0.0.1:5174/) | Yönetici olarak Analitik ekranında bir RFM hücresi seçin. | Seçilen segmentin kullanıcı sayısı ve oranı görünür. M değeri ağırlıklı etkileşim puanıdır. |
| [Web iletişim formu](http://127.0.0.1:4174/iletisim.html) | `demo@example.org`, “YBS3159 Final Testi” ve “Bu bir deneme mesajıdır.” girin. Test verisi kutusunu işaretleyip gönderin. | Başarı bildirimi gelir. Aynı tarayıcıda yönetici oturumuyla [CRM kayıtlarını](http://127.0.0.1:5174/api/web-intake) açıp konuyu arayın. |
| Masaüstü asistanı | **Yerel arama** bölümünde “kahve indirimi” aratın. | Paketle gelen katalogda “Öğrenci kahve indirimi” ilanı (`L0066`) görünür. |

#### CRM hesapları

İlk kurulumda sunucu her hesap için ayrı bir rastgele parola üretir. Bu bilgisayarda `crm/.crm-local/ilk-giris.txt` dosyasını açın. Giriş ekranında rolü seçip o hesaba ait parolayla oturum açın. Rol değiştirmek için çıkış yapın.

| Rol | Kullanıcı adı | Denenecek özellik |
| --- | --- | --- |
| Yönetici | `admin` | Analitik, destek kayıtları ve uygulama akışı |
| İşletme | `cafe` | Kampanyalar ve müşteri analizleri |
| Topluluk | `community` | Etkinlikler ve duyurular |

[Veri üreticisi](crm/data.ts) 5.200 sentetik öğrenci profilini otomatik oluşturur. Ayrı bir veri yükleme adımı gerekmez. Parolaları, oda kodlarını, `.env` dosyalarını ve `crm/.crm-local/` klasörünü paylaşmayın.

### Mobil önizleme ve bağlantılı demo

**Yerel önizleme.** Supabase bağlantısı olmadan [örnek verileri](mobile/frontend/src/demo.ts) incelemek için aşağıdaki mobil kurulumda yerel önizlemeyi seçin. Bu modda CRM senkronizasyonu ve Gemini yanıtları sınanamaz.

**Misafir girişi.** Hazır öğrenci hesabı yoktur. Bağlantılı demoda ekipten test sırasında geçerli bir oda kodu alın. **Oda koduyla katıl** seçeneğinde 12 karakterli kodu ve kurgusal bir takma adı girin. Kod oluşturulduktan sonra dört saat geçerlidir. Misafirler parola girmeden mevcut etkinliklere katılabilir. Yeni etkinlik oluşturmak için yetkili bir test hesabı gerekir.

**Mobil → CRM.** Aynı Supabase test projesine bağlı yetkili bir hesapla odada bir deneme etkinliği oluşturun. CRM’de **Yönetici → Uygulama Akışı** ekranından başlığı ve zamanı karşılaştırın. Bu akış için aşağıdaki okuyucu yapılandırması gerekir.

**Gemini.** Mobilde etkin bir test oturumunda **Mesajlar → Asistan** ekranına “Bandırma’da bugün hava nasıl?” yazın. Masaüstünde **Gemini ile sor** seçeneğini kullanın. Masaüstü için aynı test projesinde e-posta ve parolayla giriş yapabilen ayrı bir test hesabı gerekir. Oda kodu bu giriş için kullanılamaz.

## Yerel kurulum

Node.js 24.13 veya üzeri bir 24.x sürümü ve npm kullanın. Her bileşen için proje kökünden ayrı bir terminal açın.

### CRM

```sh
cd crm
npm ci
npm run dev
```

[Paneli açın](http://127.0.0.1:5174/) ve [CRM hesapları](#crm-hesapları) bölümündeki adımlarla giriş yapın. [Veri kapsamı](crm/docs/synthetic-data.md) ve [CRM sunucusu](crm/server.ts) örnek kayıtların ve SQLite tablolarının nasıl oluşturulduğunu açıklar.

### Web sitesi

CRM çalışırken aşağıdaki komutu proje kökünde çalıştırın.

~~~sh
node web/serve.mjs
~~~

[Ana sayfayı](http://127.0.0.1:4174/) açın. Yerel form mesajı web sunucusu üzerinden CRM’e iletir ve e-posta göndermez. CRM kapalıysa kayıt başarısız olur. Mesajlar yönetici arayüzünde listelenmediği için kaydı [yönetici API’sinden](http://127.0.0.1:5174/api/web-intake) kontrol edin.

### Masaüstü asistanı

Python 3.10 veya üzeri ve Tkinter gerekir. Katalog projeye dahildir. İlk komut CRM’de yayımlanmış sentetik ilanlardan kataloğu yeniden oluşturur. İkinci komut pencereyi açar.

~~~sh
node desktop/export.mjs
python desktop/assistant.py
~~~

Yerel aramada “kahve indirimi” yazın. TF-IDF ve kosinüs benzerliği ile sıralanan sonuçlar CRM ilan kodunu içerir. Katalog dışa aktarıldığı anın verisini kullanır. Gemini sekmesinde mobil uygulamayla aynı Supabase test projesi ve e-posta ile giriş yapabilen bir demo hesabı gerekir. Parola dosyaya kaydedilmez.

### Mobil uygulama

```sh
cd mobile/frontend
npm ci
```

Expo’yu başlatmadan önce iki seçenekten birini uygulayın.

- **Yerel önizleme** için Supabase URL ve anahtarını boş bırakın. `mobile/frontend/.env.local` dosyasına `EXPO_PUBLIC_LOCAL_HOME=1` satırını ekleyin.
- **Bağlantılı demo** için yerel önizleme ayarını kaldırın. İlk kurulumda `mobile/frontend/.env.example` dosyasını aynı klasöre `.env` adıyla kopyalayın. `EXPO_PUBLIC_SUPABASE_URL` ve `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` alanlarına test projesinin değerlerini girin. Masaüstü asistanı da bu dosyayı okur.

Aynı terminalde `npm start` çalıştırın. Expo SDK 58 ile uyumlu bir cihaz veya emülatör seçin. Web önizlemesi için terminalde `w` tuşuna basın.

### Entegrasyon için gerekenler

Boş bir Supabase test projesinde [SQL geçişlerini](mobile/backend/supabase/migrations) dosya adı sırasıyla uygulayın. Misafir erişimi için anonim girişi etkinleştirin ve **Before User Created** kuralını `demo_private.gate_guest_signup` işlevine bağlayın. Mobil asistan için gelsene-assistant fonksiyonunu yayımlayın ve GEMINI_API_KEY değerini yalnızca sunucu sırrı olarak tanımlayın. Asistan oturum gerektirir.

CRM akışı için sunucuda crm/.crm-local/app-activity.json dosyasını oluşturun. url, publishableKey ve readerToken alanlarını demo projesine göre ayarlayın. 64 karakterli rastgele okuyucu belirtecinin SHA-256 özetini demo_private.crm_reader tablosuna kaydedin. [Akışın kapsamı](mobile/backend/CRM_ACTIVITY.md) kayıt, oda etkinliği ve hikâye hareketlerini içerir. Gerçek hesapları bağlamayın.

Test projesinde oluşturduğunuz organizatörün Auth UUID değerini demo_private.organizer tablosundaki user_id ve mobil ortam ayarlarındaki EXPO_PUBLIC_ORGANIZER_ID için kullanın. Menü görünürlüğünü istemci, yetkileri sunucu belirler. [Oda kurulumu](mobile/backend/DEMO_ROOMS.md) misafir hesabı ve kayıt kuralının ayrıntılarını içerir.

## Veritabanı şemaları

- [CRM veritabanı (SQLite)](docs/images/gelsene-crm-sqlite-dark.svg) · [Tabloları oluşturan sunucu kodu](crm/server.ts)
- [Mobil uygulama veritabanı (Supabase / PostgreSQL)](docs/images/veritabani.svg) · [SQL geçişleri](mobile/backend/supabase/migrations/)

## Ekranlar

### Tanıtım sitesi

![Yerel web ana sayfası](docs/images/web.png)

### CRM

![Sentetik verilerle yönetici paneli](docs/images/crm.png)

### Masaüstü asistanı

![CRM ilanlarında yerel arama](docs/images/masaustu.png)

### Mobil uygulama

Tanıtım sitesinde bulunan mobil ekran önizlemeleri

| Ana sayfa | Keşfet | Etkinlik oluşturma |
| --- | --- | --- |
| ![Ana sayfa](web/dist/assets/phone-screens/home.png) | ![Keşfet](web/dist/assets/phone-screens/search.png) | ![Etkinlik oluşturma](web/dist/assets/phone-screens/create.png) |

## Testler

Proje kökünde Node.js ile çalıştırın. Mobil testler için önce mobil bağımlılıkları kurun.

~~~sh
node --test crm/*.test.ts crm/demo.test.mjs
cd mobile/frontend
npm test
~~~

Entegrasyon testi geçici bir SQLite veritabanında yerel web formunu, test adresi denetimini ve rol kısıtlarını sınar. Canlı Supabase veya Gemini bağlantısı bu testin kapsamı dışındadır.

## Belgeler

[İstem kitapçığı](docs/istem-kitapcigi.md) · [PDF sürümü](docs/Gelsene_CO_STAR.pdf)
