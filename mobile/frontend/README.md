# Frontend — Gelsene mobil uygulaması

Bu klasör Gelsene'nin React Native, Expo ve TypeScript ile geliştirilen iOS ve Android uygulamasını içerir. Mevcut mobil prototip, ilan ve etkinlik keşfi, etkinlik önizlemesi, yerel demo sohbetleri ve profil ayarlarını örnek verilerle çalıştırır.

Genel ürün kapsamı için [PROJECT_OVERVIEW.md](../PROJECT_OVERVIEW.md), logo, renk, tipografi ve klavye kuralları için [BRAND_KIT.md](./BRAND_KIT.md) kullanın.

## Tasarım ve görselleştirme araçları

[Skill dosyaları](.agents/skills/) projeyle birlikte gelir. Yapay zekânın her görevde hangi rehberleri kullanacağı [frontend talimatlarında](AGENTS.md) belirtilmiştir.

| Kaynak sürümü | Kullanım |
| --- | --- |
| [Emil Kowalski](https://github.com/emilkowalski/skills/tree/8660acef2380863cd8a6f40febd208e4f396d0d2) | 22 rehber. Mobil etkileşimler, Expo animasyonları, hareket ve arayüz incelemesi |
| [Diagram Design](https://github.com/cathrynlavery/diagram-design/tree/649625125295c9befca4151a6c06838d2f735fd4) | Gelsene renkleriyle kullanıcı yolculukları ve akış şemaları |
| [Archify](https://github.com/tt-a1i/archify/tree/3383334ae2d443457af080e4f611e94c26cf12a6) | Mimari ve veri akışı diyagramları, Archify PR ile değişiklik anlatımı |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill/tree/952435f63acece7d2fcb4b4d3c1786c1c43603e0) | Görsel hiyerarşi, tipografi ve yerleşim değerlendirmesi |
| [Frontend Slides](https://github.com/zarazhangrui/frontend-slides/tree/9906a34d640d2111f724544cbc50f7f130569ae1) | Bağımsız HTML sunumları ve ürün tanıtımları |

Her paketin kullanım açıklaması kendi `SKILL.md` dosyasındadır. Komut veya dışa aktarma gerektiren görevlerde ilgili aracın bağımlılıklarına bakın. Bu araçları mobil uygulama içinden içe aktarmayın.

## UI UX Pro Max

Frontend görevlerinde yapay zekâ [çalışma kurallarını](AGENTS.md) izleyerek [UI UX Pro Max](.agents/skills/ui-ux-pro-max/SKILL.md) kullanır. Arama aracı geliştirme sırasında yerel verileri tarar. Mobil uygulamaya Python bağımlılığı eklemez.

Python 3 ile `frontend/` dizininden çalıştırın. Örneğin ilan formunda klavye ve odak davranışı için ilk iki aramayı, yeni bir keşif ekranı için üçüncü aramayı kullanın. Arama terimlerini göreve göre değiştirin.

```sh
python -B .agents/skills/ui-ux-pro-max/scripts/search.py "keyboard form focus" --stack react-native
python -B .agents/skills/ui-ux-pro-max/scripts/search.py "form error touch accessibility" --domain ux
python -B .agents/skills/ui-ux-pro-max/scripts/search.py "student social discovery events mobile" --design-system -p Gelsene
```

Örneğin ilan formunda klavye açılınca odaktaki alanı görünür konuma kaydırın. Gönderme hatasında girilen metni koruyun ve hatayı alanın yanında açıklayın. Renk ve tipografi seçiminde [Gelsene marka rehberini](BRAND_KIT.md) esas alın.

Paket [dc79809 sürümünden](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/dc798091282c826f85948d65968ac75492e62b9d/.claude/skills/ui-ux-pro-max) alınmıştır. [MIT lisansı](.agents/skills/ui-ux-pro-max/LICENSE) paketle birlikte saklanır.

## Uygulamanın amacı

Gelsene, ilk olarak Bandırma'daki üniversite öğrencilerinin etkinlikleri, toplulukları, yerel mekânları ve öğrenci kampanyalarını keşfetmesini; ortak ilgi alanlarındaki kişilerle gerçek hayatta buluşma planlamasını sağlar. Özellikler planlama aşamasındadır; henüz kararlaştırılmayan davranışları kesinleşmiş ürün kararı gibi uygulamayın.

## Navigasyon ve ekran alanları

Planlanan alt navigasyon: **Ana Sayfa · Keşfet · Oluştur · Mesajlar · Profil**. Son navigasyon düzeni tasarım aşamasında değişebilir.

### Ana Sayfa

- Seçili şehir için öne çıkan etkinlikler.
- Sosyalleşme ilanları ve yakındaki mekânlar.
- Etkinlik, mekân ve topluluk aramasına hızlı erişim.
- Etkinlik, restoran, kampanya, topluluk ve ortak taksi kategorileri.

### Keşfet

Etkinlik, topluluk, mekân ve kampanya sonuçları; kategori ve konum filtreleri; popüler aramalar. Konum izni verilmezse şehir seçimi gibi izin gerektirmeyen keşif yolu kullanılabilir olmalıdır.

### Etkinlik ve topluluk

Etkinlik listesi ve detayında tarih, saat, yer, düzenleyen, açıklama ve varsa katılım bilgisi gösterilir. Favoriye ekleme ve katılım akışları ürün kapsamına göre uygulanır. Herkese açık etkinlikleri görmek için bir topluluğu takip etme zorunluluğu yoktur; takip ve bildirim tercihleri kullanıcı kontrolündedir.

### Oluşturma akışları

- **Etkinlik:** Başlık, açıklama, kategori, kapak görseli, tarih/saat, konum ve düzenleyen. Ücret ve katılımcı sınırı gibi alanlar kesin gereksinim değildir.
- **Sosyalleşme ilanı:** Aktivite, açıklama, zaman ve genel buluşma noktası; varsa kişi sınırı ve katılım isteği.
- **Ortak taksi ilanı:** Aynı yöne ve yakın saatlerde gitmek isteyen kişilerin birbirini bulması için başlangıç/varış, zaman ve kişi sayısı. Bu özellik taksi çağırmaz, sürücü eşleştirmez ve ödeme almaz.

Etkinlik ve ilan yayınlama yetkileri, onay/moderasyon süreçleri ve bazı form alanları henüz belirlenmemiştir. Gerçek endpoint ve ürün kuralları tanımlanmadan istemci tarafında varsayım üretmeyin.

### Mekânlar, kampanyalar, mesajlar ve profil

- **Mekânlar/kampanyalar:** Fotoğraf, kategori, mesafe, değerlendirme ve açıkça belirtilmiş kampanya koşulları.
- **Mesajlar:** Planlanan konuşma listesi, kişi/grup bilgisi ve okunmamış durumu. Gerçek zamanlı mesajlaşma ilk sürüm için kesin değildir.
- **Profil/ayarlar:** Avatar, kullanıcı adı, biyografi, şehir/üniversite ve ilgi alanları; gizlilik, güvenlik, bildirim ve konum tercihleri.

## Teknik sınırlar

- Frontend görevi sırasında yalnızca `frontend/` altındaki dosyaları değiştirin. Backend kodu, yapılandırması veya veritabanı dosyalarını değiştirmeyin.
- Backend API sözleşmesinin sahibidir; mobil istemci belgelenmiş istek/yanıtları tüketir. Gerekli alan veya davranış yoksa önce root `AGENTS.md` ve [backend rehberindeki](../backend/README.md) koordinasyon kurallarını izleyin.
- Endpoint, alan adı veya hata biçimi uydurmayın. UI ihtiyacını, gönderilecek alanları ve beklenen yanıtı açıklayıp API değişikliği talep edin.
- Sunucudan gelen veriyi, form taslağını ve geçici UI durumunu ayrı yönetin. Backend sözleşmesi olmadan yerel depolamayı sunucu verisinin kalıcı kaynağı yapmayın.
- Kimlik doğrulama anahtarlarını, parolaları veya gerçek `.env` dosyalarını kaynak koda/repoya eklemeyin.

## Önerilen kod alanları

Uygulama iskeleti oluşturulduğunda aşağıdaki yapı başlangıç noktası olabilir; klasörleri şimdiden var kabul etmeyin.

```text
frontend/
  src/
    app/            # uygulama başlangıcı ve navigasyon
    features/       # auth, events, discovery, places, listings, messages, profile
    components/     # ortak arayüz bileşenleri
    services/       # API istemcisi ve dış servis adaptörleri
    theme/          # renk, tipografi, boşluk ve tema
    types/          # frontend tipleri
```

Özelliğe ait ekran, bileşen ve servisleri birlikte tutun. Gerçek tekrar oluşmadan genel amaçlı soyutlama eklemeyin. Backend veri tiplerini frontend'e kopyalayarak birbirinden bağımsız ikinci bir API sözleşmesi yaratmayın.

## Mobil arayüz standartları

- Logo ve renkleri, Barlow Condensed/Inter fontlarını ve mobil ölçüleri `BRAND_KIT.md` dosyasına göre kullanın.
- Mantıksal mobil font ölçüleri: vurucu başlık `32 px`, ekran başlığı `28 px`, bölüm `22 px`, kart `18 px`, gövde `16 px`, ikincil `14 px`, küçük etiket en az `12 px`.
- Küçük telefonlarda metin taşmamalı; uzun sayfalar kaydırılabilmelidir. Sistem yazı boyutunun büyümesini destekleyin.
- Klavye açıldığında odaktaki alan, hata mesajı ve devam/gönder eylemi görünür kalsın. Uzun formlarda odaklanan alanı kaydırarak görünür yapın. E-posta, telefon ve sayı girişinde uygun klavye; alanlar arasında İleri, son alanda Bitti davranışı kullanın.
- iOS ve Android'de güvenli alanları, klavye yüksekliğini, alt navigasyonu ve klavye açılıp kapanırken oluşan kaymayı ayrı kontrol edin.
- Konum, bildirim veya fotoğraf iznini ihtiyaç anında ve nedenini açıklayarak isteyin. İzin reddedilse de uygulamanın temel akışı kullanılabilir kalsın.
- Yükleniyor, boş, hata, çevrimdışı ve yeniden deneme durumlarını tasarlayın. Hata mesajlarını yalnızca renk ile anlatmayın.
- Ekran okuyucu etiketlerini, odak sırasını, yeterli kontrastı, dokunma hedeflerini ve Türkçe karakterleri kontrol edin.

## Kalite ve çalıştırma

Repo kökünden çalıştır:

```sh
cd frontend
npm ci
npm start
```

Bilgisayar ve telefonu aynı Wi-Fi ağına bağla. SDK 58 ile uyumlu Expo Go sürümünü kullan. Android'de Expo Go'nun QR tarayıcısını, iPhone'da Kamerayı aç. iPhone'da Expo Go ile Expo CLI aynı Expo hesabına giriş yapmış olmalı. Bilgisayarda arayüzü açmak için Expo terminalinde `w` tuşuna bas.

Tip kontrolü için `npm run typecheck`, Android ve iOS paketlemesini denetlemek için `npx expo export --platform android --platform ios` çalıştır. Favoriler, mesajlar ve profil tercihleri uygulamanın mevcut oturumu boyunca bellekte saklanır. Ortak API ve veritabanı entegrasyonu ayrı bir geliştirme adımıdır.

### Üye ve işletme kaydı

Backend bağlantısı olmadan ana sayfayı yerel önizleme için açmak üzere `.env.local` içine `EXPO_PUBLIC_LOCAL_HOME=1` ekleyin ve Expo'yu yeniden başlatın. Bu yerel kullanıcı yalnızca örnek verilerle gezinir; oturum açma, kayıt ve sunucuya yazma yapmaz.

Yerel form denemesi için `.env.local` içinde `EXPO_PUBLIC_LOCAL_DEMO=1` kullan. Bu modda Google ve parola girişi devre dışı kalır. Kayıt ekranı örnek bilgilerle önizleme sunar. Hesap açmaz ve belge göndermez. Gerçek öğrenci belgesi kullanma.

Üyeler normal bir e-posta ve şifre veya Google oturumu ile başlar. Öğrenci e-postası aranmaz. Ad, üniversite ve şehir bilgilerinden sonra öğrenci belgesi ve inceleme onayı gerekir. İşletme akışı işletme adı, kategori, yetkili adı, şehir ve ilçe ister. Google girişi ilk adımı atlar. Supabase e-posta onayı istiyorsa bağlantıyı açtıktan sonra giriş yaparak kayıt tamamlanır. Belge cihazda saklanmadığı için tekrar seçilir.

#### Canlı ortam için backend ve kimlik sağlayıcı gereksinimleri

- Sınıf demosunun misafir kayıt kuralını koru. Ürün ortamında üye ve işletme kayıtlarını destekleyen ayrı bir Supabase yapılandırması gerekir. Sunucuda da en az 8 karakter, büyük ve küçük harf ve rakam kuralını uygula.
- [Google sağlayıcısını](https://supabase.com/docs/guides/auth/social-login/auth-google) etkinleştir. Google konsolunda Supabase Auth dönüş adresini tanımla. Supabase yönlendirme listesine `gelsene://auth-callback` ve web test ortamının tam `/auth-callback` adresini ekle. Özel URL şemasını mobil geliştirme derlemesinde dene. OAuth sırlarını mobil pakete ekleme.
- [Özel Storage alanı](https://supabase.com/docs/guides/storage/buckets/fundamentals) ve erişim kuralları test edilene kadar `EXPO_PUBLIC_STUDENT_DOCUMENT_BUCKET` boş kalsın. Yalnızca oturum açmış kalıcı hesabın kendi `<kullanıcı UUID>/<rastgele UUID>.<uzantı>` yoluna yeni dosya eklemesine izin ver. Listeleme ve okumayı yetkili inceleyenlerle sınırla. Dosya türünü ve 5 MB sınırını sunucuda da doğrula. Saklama süresi, silme, aydınlatma metni ve yarım kalan yüklemelerin temizliği canlı kullanımdan önce belirlenmeli.
- `registration_kind` ve `onboarding_complete` istemcinin değiştirebildiği form alanlarıdır. Yetki kararlarında kullanma. Öğrenci doğrulaması ve işletme yetkisi için sunucu tarafında ayrı inceleme ve onay gerekir. Formun tamamlanması yalnızca standart uygulama görünümünü açar.

### Ekip demosu girişi

`.env.example` dosyasını `.env.local` olarak kopyala. Demo Supabase projesinin URL'sini ve `sb_publishable_` ile başlayan istemci anahtarını gir, ardından Expo'yu yeniden başlat. Bu değişkenler mobil pakete dahil edilir. Yönetici anahtarları ve veritabanı parolası burada kullanılmaz.

Ekip hesapları e-posta ve şifreyle oturum açar. Organizatör uygulamadan dört saatlik oda kodu açar. Misafir girişi Supabase Before User Created kuralıyla geçerli oda koduna bağlanır ve ardından `demo_join_room` üyeliği doğrular. Auth kayıt ayarı ve anonim giriş, yalnızca bu sunucu kuralının etkin olduğu demo ortamında açık tutulur. Genel e-posta kaydı sunucu kuralıyla engellenir.

Oda üyeleri ana sayfadaki **Aktif kişiler** düğmesinden katılımcı profillerini ve özel sohbeti açabilir. Oda ve oturum bilgileri bu demo için uygulamanın mevcut oturumunda tutulur.

Öğrenci doğrulama belgelerini uygulama loglarına, analitik olaylarına veya gereksiz yerel önbelleğe yazmayın. Doğrulama biçimi ve belge saklama süreci kesinleşmeden bu verileri işleyen ekran/servis geliştirmeyin.
