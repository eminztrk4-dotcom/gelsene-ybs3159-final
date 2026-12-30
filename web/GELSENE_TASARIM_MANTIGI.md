# GELSENE — Tasarım Mantığı

Bu dosya, GELSENE web sitesinin görsel kararlarını ve kullanıcıya vermesi gereken hissi ekip arkadaşlarına ve Codex'e aktarır. Yeni bir bölüm veya arayüz eklerken önce bu kuralları, sonra mevcut bileşenleri ve tasarım token'larını izle.

## 1. Ürünün özü

GELSENE, özellikle küçük ve orta ölçekli üniversite şehirlerinde gençlerin şehirdeki sosyal fırsatları bulmasına ve gerçek hayatta bir araya gelmesine yardımcı olan yerel sosyal keşif ürünüdür.

Kullanıcının temel sorusu: **“Bugün şehirde ne yapabilirim ve kiminle yapabilirim?”**

Ürün; etkinlikleri, yerel mekânları ve kampanyaları, öğrenci topluluklarını ve ortak aktivite arayan insanları tek bir şehir deneyiminde buluşturur. Marka tonu bir davettir: **“Şehirde hayat var. Gelsene.”** Samimi, enerjik, genç ve kapsayıcı olmalı; kurumsal belediye rehberi ya da yalnızca etkinlik listesi gibi görünmemelidir.

Başlangıç odağı Bandırma’dır. Ürün başka üniversite şehirlerine genişleyebilecek biçimde düşünülmelidir; şehir adı, içerik ve görseller tek bir şehre kalıcı olarak kilitlenmemelidir.

## 2. Ürün ile bu web sitesini ayır

Bu depo, mobil ürünün kendisi değil; GELSENE uygulamasını tanıtan, şu an “çok yakında” durumunda olan duyarlı bir ürün vitrinidir. Uygulama ekranları web sitesindeki SVG önizlemeleridir.

Proje belgesindeki özellikler ürün vizyonu veya değerlendirme adayıdır. Bir özelliği uygulamada çalışıyor gibi anlatma. Özellikle gerçek zamanlı taksi çağırma, sürücü eşleştirme ve ödeme kesinleşmiş ya da uygulanmış değildir. Mevcut sitede aynı rota özelliği, kullanıcıların yolculuk ilanlarını paylaşması olarak anlatılır ve GELSENE'nin taksi çağırmadığı açıkça belirtilir.

İlk sürüm için etkinlik keşfi, sosyalleşme ilanları, mekânlar ve yerel kampanyalar temel ürün adaylarıdır. Rezervasyon, uygulama içi ödeme, gelişmiş mesajlaşma, işletme panelleri ve kişiselleştirme gibi ileri özellikleri mevcut özellikmiş gibi sunma. Ürün kapsamı veya ana navigasyon kesinleşmiş değilse bunu karar verilmiş gibi yazma.

## 3. Görsel yön

### Renk ve yüzey

- Ana marka rengi canlı turuncu: `#FF6B35`. Davet, vurgu, aktif durum ve etkileşim noktalarını taşır.
- Koyu turuncu `#E95124`, etkileşim/hover gibi daha güçlü vurgular içindir.
- Ana web yüzeyi sıcak kırık beyazdır: `#FAF8F4`; kart ve açık yüzeylerde `#FFFDFA` ve yumuşak şeftali `#FFF0E9` kullanılır.
- Ana metin `#19191D`; ikincil metinler gri ve yeterli kontrastta kalır.
- İnce ayraçlar ve kenarlıklar sıcak, açık gri tonlarındadır. Saf beyaz/siyah kontrastını her yerde kullanma.
- Mor/pembe temayı ana marka teması olarak geri getirme. Proje belgesinde bu renklerin eski wireframe alternatifleri olduğu belirtilir.

Mevcut CSS token'ları `dist/css/styles.css` içindeki `:root` bölümündedir. Yeni renk veya tipografi kararı gerekiyorsa önce token ekle ya da mevcut token'ı kullan; aynı amaç için dağınık yeni değerler üretme.

### Tipografi

- Büyük, kısa ve afiş etkili başlıklar: Anton.
- Marka başlığı ve büyük metin hiyerarşisi: Manrope.
- Gövde metni ve arayüz etiketleri: DM Sans.
- Hero başlığındaki büyük “YAKINDA.” sözcüğü poster ölçeğinde ana görsel ankordur. Turuncu nokta, marka rengini tipografiye taşır.

Başlıklar kısa ve güçlü; açıklamalar sade ve rahat okunur olmalı. Küçük puntolu büyük harf etiketlerini yalnızca bölüm numarası, kategori veya kısa meta bilgi için kullan.

### Logo ve görseller

GELSENE işareti insanları ve topluluğu temsil eder. Küçük harfli “gelsene” wordmark'ı, turuncu sembolle birlikte kullanılır. Logo oranını, şeklini veya rengini keyfî biçimde değiştirme.

Görseller gerçek sosyal anları ve şehir yaşamını çağrıştırmalı: arkadaş grupları, etkinlikler, mekânlar, kampüs ve ortak rotalar. Görsel seçimi dekor değil, “burada bana uygun bir şey var” hissini kuran içeriktir. Mevcut görseller `dist/assets/` içindedir; yenisini eklerken doğru alt metin, kırpma ve mobil boyutu belirle.

## 4. Web sayfasının anlatı sırası

Mevcut tek sayfa, kullanıcıyı ürünün vaadinden kullanım fikrine doğru götürür:

1. **Açılış ve hero:** Marka sözü, “YAKINDA.” afiş başlığı ve telefon önizlemesiyle ilk birkaç saniyede GELSENE'nin ne olduğunu anlat. Açılış animasyonu atlanabilir olmalı.
2. **Telefon ekranı seçici:** Ana sayfa, Keşfet, Etkinlik ekle, Mesajlar ve Profil önizlemeleri, ürünün arayüz dilini gösterir. Bunlar vitrin ekranlarıdır; arka uç işlevi olduklarını iddia etme.
3. **Manifesto:** Şehrin sosyal hayatını keşfetmenin neden değerli olduğunu tek güçlü fikirle açıklar.
4. **Özellik hikâyeleri:** Etkinlikte buluşma, mekân/kampanya keşfi, topluluk ve ortak rota. Her kart bir ihtiyacı, kısa fayda cümlesini ve ilgili görseli eşleştirir.
5. **Nasıl çalışır?:** Üç basit adım: şehrini seç, ilgini çekene dokun, dışarıda görüş. Metin ile uygulama ekranı birlikte değişerek akışı somutlaştırır.
6. **Kapanış:** Aynı daveti ve marka sözünü tekrarlar; uygulama mağazalarını “çok yakında” diye gösterir.

Yeni bir bölüm eklerken bu akışı bozma: önce **ne vaat ediyoruz**, sonra **üründe bu nasıl görünür**, en son **kullanıcı ne yapabilir** sorularını yanıtla. Sayfayı özellik listesi ya da uzun proje sunumuna dönüştürme.

## 5. Hareket ve etkileşim mantığı

Hareket, şehirdeki canlılığı ve keşif hissini destekler; içeriğin önüne geçmez.

- Açılış mesajı ve hero elemanları yumuşak biçimde görünür; “GEÇ” kontrolü açılışı beklemeden geçer.
- Telefon modeli fare/dokunmatik sürükleme ile döner; seçilen sekme telefon ekranı SVG'sini ve sıra sayacını günceller.
- Özellik kartları kaydırıldıkça görünür; görsellerde hafif parallax kullanılır.
- Nasıl çalışır adımları aktif adımı ve ona bağlı telefon ekranını günceller.
- Kontroller klavyeyle kullanılabilir olmalı. Etkileşim durumları renk dışında da anlaşılmalı.
- `prefers-reduced-motion` ayarına uymalı; bu tercih açıkken zorunlu olmayan hareketleri azalt veya kaldır.
- Animasyon başarısız olsa bile temel metin, görsel ve sayfa gezinmesi kullanılabilir kalmalı. Hero telefonu başlatılamazsa yükleyici/fallback görünümü boş alan bırakmamalı.

Gerçek bir uygulama akışı olmayan mağaza rozetlerini aktif indirme bağlantısı gibi gösterme. Kullanıcıya sunulan kontrolün gerçekten çalışan bir sonucu olmalı.

## 6. Duyarlı tasarım ve erişilebilirlik

Ürün mobil öncelikli düşünülür; web vitrini ise geniş ekranda cesur ve editoryal, küçük ekranda tek kolonlu ve hızlı taranır olmalıdır. CSS'te yaklaşık `1180px`, `760px` ve `390px` eşikleri vardır; yeni kırılımlar eklemeden önce bu düzeni incele.

- Küçük ekranda metin ve telefon üst üste binmemeli; dev “YAKINDA.” başlığı içeriği veya kontrolleri kapatmamalı.
- Görsel oranları, kart sırası ve CTA'lar mobilde anlamını korumalı.
- Dokunma alanları rahat kullanılmalı; önemli metinler poster başlıkları kadar küçültülmemeli.
- Semantik başlık sırasını, `button`/`a` kullanımını, odak görünümünü ve açıklayıcı alt metinleri koru.
- Bilgi yalnızca animasyon, renk veya hover ile verilmemeli.

## 7. Codex için uygulama kuralları

1. Değişiklikten önce `dist/index.html`, `dist/css/styles.css`, `dist/js/main.js` ve gerekiyorsa `dist/js/screens.js` içindeki mevcut örüntüyü oku.
2. Tasarım dili değişikliği istenmedikçe renkleri, fontları, sıcak kırık beyaz zemini, tipografi ölçeğini ve bölüm sırasını koru.
3. Yeni içerikleri mevcut ürün kapsamına göre yaz. Gerçekleştirilmemiş işlev, kesin tarih, fiyat, taksi entegrasyonu veya mağaza yayını uydurma.
4. Yeni bileşeni mevcut token'lar ve arayüz davranışlarıyla kur; aynı işi yapan ikinci bir stil/etkileşim sistemi ekleme.
5. Sayfa statik ve bağımlılıksız bir vitrin olarak kalır. Gerekmedikçe framework, paket veya üçüncü taraf CDN ekleme. Three.js ve 3D telefon dosyaları yerel `dist/js/vendor/` ve `dist/assets/` altından yüklenir.
6. İçerik Türkçe ve doğal olmalı; kısa, davetkâr cümleleri tercih et. Arayüz kopyası uygulama davranışını doğru tarif etmelidir.
7. Değişiklik tüm sayfada tutarlı olmalı; yalnızca masaüstü ekran görüntüsüne göre çözüm üretme.

## 8. Kodda başvurulacak yerler

- `dist/index.html` — sayfa yapısı, Türkçe metinler, özellikler ve telefon sekmeleri.
- `dist/css/styles.css` — renk/font token'ları, hero, kartlar, hareketler ve responsive kurallar.
- `dist/js/main.js` — açılış, telefonun 3D etkileşimi, sekme seçimi, kaydırma hikâyesi ve görsel hareketleri.
- `dist/js/screens.js` — telefon ve hikâye bölümlerinde kullanılan SVG uygulama ekranları.
- `dist/assets/` — marka işaretleri, görsel içerikler ve yerel 3D telefon modeli.
- `README.md` ve `scripts/build.mjs` — yerel çalıştırma ve statik dağıtım akışı.

Bu tasarım notu, `GELSENE_PROJE_DOKUMANI_1-7.txt` içindeki ürün/marka çerçevesini ve mevcut web kodunun gerçek davranışlarını birlikte özetler. Proje belgesindeki “öneri”, “planlanan” veya “değerlendirilecek” özellikleri uygulanmış ürün kararı olarak yorumlama.
