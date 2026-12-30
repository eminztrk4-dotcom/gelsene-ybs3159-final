# Gelsene

Bandırma’daki üniversite öğrencileri Gelsene ile etkinlikleri keşfedebilir, birlikte yapacakları aktiviteler için ilan açabilir ve yerel işletmelerin kampanyalarını inceleyebilir. CRM paneli, işletme ve toplulukların kampanya ve destek süreçlerini takip etmesine yardımcı olur.

[Web sitesini aç](https://gelsene-launch.vercel.app)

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

## Web sitesinden CRM’e

Yerel iletişim formu mesajı web sunucusuna iletir. Sunucu, test verisi onayını ve örnek adresi kontrol ederek CRM’in iletişim uç noktasına kaydı gönderir. Mesaj kaydını yalnızca yönetici yetkisiyle API üzerinden sorgulayabilirsiniz. Bu akış yerel teslim sürümünde çalışır. Yukarıdaki Vercel bağlantısı tanıtım içindir.

## Demo senaryosu

1. Yalnızca sentetik kayıtlar içeren demo ortamında örnek öğrenci hesabıyla oturum açın.
2. Mobil uygulamada bir demo odasında deneme etkinliği oluşturun. CRM yönetici panelindeki hareketlerde etkinliğin başlığını ve zamanını karşılaştırın.
3. Mobil asistanın metin kutusuna “Bandırma’da yarın yağmur ihtimali nedir?” yazın. Yanıtta hava verisinin kaynağını veya veriye erişilemediği bilgisini kontrol edin.
4. CRM analitik ekranında bir RFM hücresi seçin. Kullanıcı sayısı ile seçili gruptaki payını inceleyin.

## Yerel kurulum

Node.js 24.13 veya üzeri bir 24.x sürümü ve npm kullanın. Her bileşen için proje kökünden ayrı bir terminal açın.

### CRM

```sh
cd crm
npm ci
npm run dev
```

[Panel](http://127.0.0.1:5174/) ilk açılışta yerel veritabanını ve giriş bilgilerini oluşturur. Yönetici için admin, işletme için cafe, topluluk için community hesabını kullanın. Parolalar yalnızca yerel crm/.crm-local/ilk-giris.txt dosyasındadır. Bu klasörü paylaşmayın.

[Sentetik veri üreticisi](crm/data.ts) sabit bir başlangıç değeriyle 5.200 öğrenci profili üretir. [Veri kapsamı](crm/docs/synthetic-data.md) ve [CRM sunucusu](crm/server.ts) örnek kayıtların ve SQLite tablolarının nasıl oluşturulduğunu açıklar.

### Web sitesi

CRM çalışırken aşağıdaki komutu proje kökünde çalıştırın.

~~~sh
node web/serve.mjs
~~~

[Anasayfayı](http://127.0.0.1:4174/) ve [iletişim formunu](http://127.0.0.1:4174/iletisim.html) açın. Adres olarak demo@example.org yazın. Konu ve örnek mesaj girip test verisi kutusunu işaretleyin. Yönetici oturumunda /api/web-intake yanıtını kontrol edin. Yönetici arayüzünde iletişim mesajları henüz listelenmiyor. CRM kapalıysa form başarı bildirimi vermez. Yerel demo e-posta göndermez.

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
node -e "require('fs').copyFileSync('.env.example','.env',1)"
npm start
```

İlk kurulumda kopyalama komutundan sonra .env içindeki EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY alanlarını sadece test projesinin değerleriyle doldurun. Tekrar çalıştırırken kopyalamayı atlayın. Expo geliştirme sunucusunda uyumlu bir cihaz veya emülatör seçin.

### Entegrasyon için gerekenler

Boş bir Supabase test projesinde [SQL geçişlerini](mobile/backend/supabase/migrations) dosya adı sırasıyla uygulayın. Mobil asistan için gelsene-assistant fonksiyonunu yayımlayın ve GEMINI_API_KEY değerini yalnızca sunucu sırrı olarak tanımlayın. Asistan oturum gerektirir.

CRM akışı için sunucuda crm/.crm-local/app-activity.json dosyasını oluşturun. url, publishableKey ve readerToken alanlarını demo projesine göre ayarlayın. 64 karakterli rastgele okuyucu belirtecinin SHA-256 özetini demo_private.crm_reader tablosuna kaydedin. [Akışın kapsamı](mobile/backend/CRM_ACTIVITY.md) kayıt, oda etkinliği ve hikâye hareketlerini içerir. Gerçek hesapları bağlamayın.

Test projesinde oluşturduğunuz organizatörün Auth UUID değerini demo_private.organizer tablosundaki user_id ve mobil ortam ayarlarındaki EXPO_PUBLIC_ORGANIZER_ID için kullanın. Menü görünürlüğünü istemci, yetkileri sunucu belirler. [Oda kurulumu](mobile/backend/DEMO_ROOMS.md) misafir hesabı ve kayıt kuralının ayrıntılarını içerir.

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
