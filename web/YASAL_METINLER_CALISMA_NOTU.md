# Gelsene Yasal Metinler — Ödev Senaryosu

## Bu belgenin statüsü

Bu içerik, Hermanos adlı beş kişilik öğrenci ekibinin Üretici Yapay Zekâ dersi final ödevi için hazırlanmış **varsayımsal ürün ve yasal metin taslağıdır**. Gerçek kullanıcıya açılmış/çalışan bir hizmetin veri akışlarını tarif ettiği veya hukuken yayıma hazır olduğu iddia edilmez. Uygulama kodu, backend ve sağlayıcı ayarları bu web deposunda bulunmadığından, ödev senaryosu için seçilen mimari varsayımlar ayrıca belirtilmiştir.

Mevcut web sitesi, uygulama çıktıktan sonra tanıtım ve yasal bilgilendirme sitesi olarak kullanılacak şekilde düşünülmüştür. Bu nedenle yasal metinlerin dili “yakında çıkacak vitrin” değil, aşağıdaki varsayımsal lansman ürünü içindir. Taslakta gerçek hayatta belirlenmesi gereken bir bilgi varsa onu sahte e-posta, adres, şirket veya kişi adıyla doldurmak yerine “ödev senaryosunda belirtilmemiş” diye işaretliyorum.

## Ödev için seçtiğim ürün senaryosu

Gelsene; Bandırma’dan başlayarak üniversite öğrencilerinin etkinlik, öğrenci topluluğu, şehirdeki kafe/mekân ve kampanyaları keşfetmesine, ortak aktivite arayan kişilerle tanışmasına ve etkinlik paylaşmasına yardımcı olan 18+ bir sosyal keşif uygulamasıdır. Üniversiteye bağlılık katılım şartı değildir; öğrenci olmayan yetişkinler de açık şehir etkinliklerini görebilir. Kampüs/topluluk içerikleri ilgili topluluğu temsil eden kullanıcılarca yayımlanır.

Ödevin örnek ilk sürümünde şu özellikler var kabul edilmiştir:

- E-posta ve parola ile hesap; görünen ad/kullanıcı adı, isteğe bağlı profil fotoğrafı, şehir, üniversite/topluluk ve ilgi alanları.
- Etkinlik, kafe/mekân, kampanya ve öğrenci topluluğu arama/keşfi.
- Kullanıcı veya topluluk adına etkinlik/sosyalleşme ilanı yayımlama ve etkinliklere katılım ilgisi bildirme.
- Bire bir ve topluluk sohbetleri.
- Kullanıcının seçtiği şehir/bölge üzerinden keşif. Cihazın kesin GPS konumu, arka planda konum takibi ve sürekli konum toplama yok.
- Profil, ilan ve etkinlik içeriğinin uygulamada görünür olması; özel sohbetlerin yalnızca sohbet üyelerine görünmesi.
- Profil fotoğrafı ve etkinlik görseli yükleme.
- Kullanıcıyı engelleme ve içerik/hesap şikâyeti; ekip moderasyonu.

Ödev senaryosunda **yok** kabul edilen özellikler: uygulama içi ödeme, rezervasyon, taksi çağırma/eşleştirme, ücretli reklam hedefleme, davranışsal reklam profili, kişiselleştirilmiş algoritmik akış ve kullanıcı mesajı/profilini üretici yapay zekâ hizmetine gönderme. Üretici yapay zekâ araçlarının ders kapsamında kod/ödev üretiminde kullanılması, son kullanıcı bilgisinin bir AI sağlayıcısına gönderildiği anlamına gelmez.

## Bu senaryodaki veri ve operasyon varsayımları

Bunlar ödev için belirlenmiş tasarım seçimleridir; mevcut kod deposunda doğrulanmış teknik olgular değildir.

| Konu | Ödev için seçilen varsayım |
|---|---|
| Yaş | 18+. Hesapta doğum tarihi tutulmaz; kullanıcı 18 yaşını doldurduğunu beyan eder. |
| Hesap | E-posta, parola özeti, görünen ad/kullanıcı adı; isteğe bağlı fotoğraf, şehir, topluluk/üniversite ve ilgi alanları. Telefon, cinsiyet, öğrenci belgesi ve kesin doğum tarihi istenmez. |
| Konum | Şehir/bölge kullanıcı tarafından seçilir; GPS izni istenmez. |
| İçerikler | Profil, etkinlik, sosyalleşme ilanı ve görseller uygulama kullanıcılarına gösterilir. Mesajları yalnızca sohbet katılımcıları görür. |
| Güvenlik kayıtları | Hesap güvenliği ve kötüye kullanım incelemesi için hesap/işlem zamanları ve asgari erişim kayıtları tutulabilir. Ham IP veya reklam cihaz kimliği için gereksiz saklama yapılmadığı varsayılır. |
| Moderasyon | Engelleme, şikâyet, içerik kaldırma ve hesap kısıtlama akışı vardır; beş kişilik ekip içinde nöbetçi sorumlulukla yürütülür. Sürekli/7×24 inceleme sözü verilmez. |
| Hesap silme | Kullanıcı uygulama içinden silme talebi başlatabilir. Aktif profil kaldırılır; ana sistemdeki kişisel veriler talep üzerine 30 gün içinde silinir/anonimleştirilir. Yedekler en geç 90 günlük döngüde üzerine yazılır. Yasal olarak tutulması gereken kayıtlar ayrılır. |
| Sağlayıcılar | Bulut/veritabanı, e-posta, push, harita ve hata analizi sağlayıcısı adı/bölgesi ödev malzemesinde belirlenmemiştir. Bu yüzden gerçek bir marka, ülke veya yurt dışı aktarımı olduğunu varsaymıyorum. Örnek metin, hizmet sağlayıcı kullanılması halinde bunun açıklanacağını söyler. |
| Hukuki taraf | Ürün sahibi/gerçek veri sorumlusu ödevde belirlenmemiştir. “Hermanos” öğrenci ekibinin adıdır, tüzel kişi değildir. Metinde Hermanos’u hukuki veri sorumlusu gibi göstermiyorum; bu alanı ödev simülasyonunda açıkça “senaryo gereği varsayımsal işletmeci” diye etiketliyorum. |
| İletişim | Gerçek e-posta/adres verilmediği için sahte iletişim bilgisi üretmiyorum. Metinlerde ödev tesliminde tamamlanması gereken açık bir iletişim alanı bırakılacak. |
| Demo verisi | Ekran görüntülerindeki kişi, mesaj, mekân, puan ve etkinlikler kurgusal demo içeriğidir; gerçek kişi verisi veya gerçek işletme onayı olduğu varsayılmaz. |
| Saklama sonu | Final projesi kapanırsa test hesapları, dosyalar ve veritabanı ekipçe silinir; gerçek lansmanda süre ve sorumlu yeniden teyit edilir. |

## Dört metinde kullanılacak yaklaşım

### KVKK Aydınlatma Metni

Veri kategorileri yukarıdaki ödev varsayımlarına göre yazılır; her veri için hesap açma, profil gösterme, keşif, kullanıcılar arası iletişim, etkinlik sunma, güvenlik/moderasyon veya yasal yükümlülük amaçlarından hangisine hizmet ettiği belirtilir. Hukuki sebep, diğer sosyal uygulamalardan kopyalanmaz; ödev taslağında amaçla sınırlı şekilde örneklenip gerçek işletmeci/hukukçu incelemesine bırakılır. Sağlayıcı adı, sunucu ülkesi ve yurt dışına aktarım konusunda elimizde veri olmadığı için olmuş gibi beyanda bulunulmaz. KVKK başvuru hakları ve yöntemi resmî mevzuatla karşılaştırılacak bir taslak olarak eklenir.

### Gizlilik Politikası

Kullanıcıya hangi bilgilerin profil/etkinlikte görünür, hangilerinin özel sohbet içinde kalır olduğu sade dille anlatılır. GPS, reklam profili veya AI'ye mesaj gönderimi olmadığı yalnızca seçtiğimiz ödev mimarisi için söylenir. Hesap kapatma/silme, topluluk moderasyonu, kurgusal olmayan içeriklerin görünürlüğü, sağlayıcılar ve değişiklik duyuruları anlatılır. Gerçek ürün farklı davranıyorsa bu beyanlar kullanılamaz.

### Kullanım Koşulları

Hizmetin sosyal keşif kapsamı, 18+ beyanı, kullanıcı içeriği sorumluluğu ve Gelsene'ye yalnızca hizmeti sunmak/göstermek için gereken sınırlı kullanım izni, yasak davranışlar, şikâyet ve ölçülü moderasyon, hesap kapatma ve etkinliklerin/çevrim dışı buluşmaların riskleri yazılır. Hermanos’un hukuki taraf olduğu ileri sürülmez; simülasyon olduğu açık kalır. Tüketici, sorumluluk ve uyuşmazlık hükümleri avukat onayı olmadan kesinleştirilmez.

### Topluluk Kuralları

Taciz, tehdit, ayrımcılık, sahte/yanıltıcı ilan, spam/dolandırıcılık, mahremiyet ihlali ve izinsiz içerik yasaklanır. Engelleme, şikâyet, içerik kaldırma ve itiraz olanağı varsayımsal ilk sürüm davranışı olarak belirtilir. Acil tehlikede yerel acil yardım birimlerine başvurulması, uygulamanın acil yardım hizmeti olmadığı söylenir.

## Doldurulmuş ilk tur cevapları (ödev senaryosu)

1. **Ürün kapsamı:** Evet, tarif doğru. İlk sürümde etkinlik/mekân/kampanya/topluluk keşfi, sosyalleşme ilanı, etkinlik oluşturma ve mesajlaşma var kabul ediyorum.
2. **Topluluk:** Öğrenci topluluğu temsilcisi profilini oluşturur ve etkinlik yayımlar; öğrenci e-postası doğrulaması ödev sürümünde yok.
3. **Kafeler:** Mekânlar keşif kartları ve kurgusal kampanyalarla listelenir; işletme paneli, rezervasyon, ücretli tanıtım ve işletme mesaj kutusu yok.
4. **İçerikler:** Profil ve isteğe bağlı fotoğraf, etkinlik/aktivite ilanı ve görsel, topluluk duyurusu ve özel mesaj var.
5. **Mesajlaşma:** Bire bir/grup sohbeti var kabul edildi; engelleme ve şikâyet akışları bulunuyor.
6. **Konum:** İlk sürümde şehir/bölge kullanıcıca seçiliyor; GPS ve uygulama kapalıyken konum alma yok.
7. **Yaş:** 18+ senaryosu seçildi; doğum tarihi yerine kullanıcı beyanı var.
8. **Ödeme/ulaşım/reklam/kişiselleştirme:** Yok.
9. **Üretici yapay zekâ:** Kullanıcıya dönük AI özelliği ve kullanıcı verisini AI hizmetine gönderme yok; AI yalnızca ders/uygulama geliştirme sürecinde kullanılabilir.
10. **Kayıt alanları:** E-posta, parola, kullanıcı adı/görünen ad zorunlu; fotoğraf, şehir, topluluk/üniversite ve ilgi alanları isteğe bağlı. Telefon, cinsiyet, doğum tarihi ve öğrenci belgesi yok.
11. **Görünürlük:** Profil ve ilanlar giriş yapmış kullanıcılara; şehir/topluluk içerikleri ilgili keşif alanında; özel mesajlar sadece sohbet üyelerine görünür.
12. **Konum reddi:** GPS izni olmadığı için reddetme durumu yok; şehir elle seçiliyor ve keşif tercihi olarak tutuluyor.
13. **Dosyalar:** Profil fotoğrafı ve etkinlik görseli yüklenebilir; kullanıcı kendi içeriğini silebilir. Dosya sağlayıcısı ödev senaryosunda isimlendirilmedi.
14. **Hesap silme:** Uygulama içi talep; ana sistemde 30 güne kadar silme/anonimleştirme, yedeklerde en fazla 90 gün kabul edildi.
15. **Demo:** Görsel ve listelerdeki tüm kişiler, sohbetler, kafe puanları ve örnek ilanlar kurgusaldır.
16. **Yayımlayan:** Ödevin sahibi beş kişilik Hermanos grubudur; bu, gerçek dünyada veri sorumlusu unvanı olarak belirlenmiş değildir. Senaryoda gerçek lansman öncesi bir işletmeci atanması gerekir.
17. **İletişim:** Gerçek kanal verilmedi. Taslakta e-posta/adres yer tutucusu ödev sunumunda “senaryo bilgisi eksik” olarak gösterilecek; gerçekmiş gibi kullanılmayacak.
18. **Mağazalar/tarih:** Gerçek mağaza kaydı ve yayın tarihi verilmedi; lansman tarihi ödevde belirlenmemiş.
19–20. **Teknik sağlayıcı/ülke:** Verilmedi; marka veya ülke uydurulmayacak. Yurt dışı aktarım hakkında kesin hüküm verilmeyecek.
21. **Web fontu/loglar:** Sitedeki Google Fonts bağlantısı mevcut; ödev senaryosunda bağlantıyı tutuyoruz ve üçüncü taraf font isteğini gizlilik bölümünde açıklarız. Hosting log ayrıntısı bilinmiyor.
22. **Ücret/pazarlama:** Kullanıcı/işletme ödemesi ve pazarlama e-postası yok kabul edildi.
23. **Moderasyon/sahiplik:** Beş öğrenci içinde dönüşümlü inceleme; ders sonrası işletmeci belirlenmemiş. Sürekli destek hizmeti vaadi yok.
24. **Kötüye kullanım:** Şikâyet/engelleme, içerik kaldırma, hesap kısıtlama ve itiraz akışı var kabul edildi; çalışma saatleri/yanıt süresi taahhüdü yok.

## Gerçek ürüne geçerken değişmesi gerekenler

Ödev için seçilen varsayımlar, gerçek uygulamayı yayımlamak için yeterli kanıt değildir. Halka açılmadan önce özellikle veri sorumlusunun hukuki kimliği ve adresi, iletişim kanalı, çalışan backend ve sağlayıcılar/ülkeler, mağaza veri güvenliği beyanları, her veri için işleme şartı, yedek silme süreleri, yaş politikası ve moderasyon kapasitesi teknik ekip ve Türkiye'de ilgili uzman hukukçu tarafından doğrulanmalıdır. Gerçek sistem bu varsayımlardan farklıysa yasal metinler ve ürün davranışı birlikte güncellenmelidir.

## Çalışma akışı

Bu varsayımlar `dist/js/legal-content.js` içine ödev taslağı olarak işlenecek; `dist/yasal.html` sayfasındaki uyarı metni bunun simülasyon ve hukuk incelemesi bekleyen taslak olduğunu açıkça söyleyecek. Gerçek adres/e-posta veya kurum unvanı uydurulmayacak. Sonraki aşamada ders sunumu için senaryo varsayımları ile gerçek lansmanda tamamlanması gereken bilgiler ayrı bir kontrol listesinde tutulacak.
