# GELSENE CRM – Tüm Analitik Sayfaları ve RFM Analizi Entegrasyonu

## 1. Proje hakkında ve çalışma biçimi

GELSENE, kullanıcıların şehirdeki etkinlikleri keşfedebildiği, üniversite topluluklarının etkinliklerini takip edebildiği ve yerel işletmelerin kampanyalarından yararlanabildiği bir uygulamadır.

Mevcut CRM panelinin **bütün analitik alanlarını** kapsamlı, modern, grafik ağırlıklı ve etkileşimli hale getir. Bu kapsam yalnızca RFM sayfası değildir: Genel Bakış, yönetici analitiği, İşlemler, Pazarlama, Hizmet/Destek, topluluk sahibi analitiği, işletme sahibi kampanya analitiği ve ilgili Görev/Yetki özetleri dahildir.

Önce projenin dosya yapısını, kullanılan teknolojileri, mevcut bileşenleri, veri modellerini, rol kapsamlarını ve tasarım sistemini incele. Mevcut çalışan özellikleri bozma; aynı metrik için ikinci, tutarsız bir hesaplama oluşturma. Mevcut grafikleri ve işlevleri geliştir, eksik gereksinimleri tamamla. Bir özelliğin verisi yoksa sahte veri üretmek yerine veri sınırını ve uygun boş durumu göster.

Bu CRM şu anda tek üniversite kapsamındadır. Üniversite 1/2 seçimi veya çoklu üniversite filtresi ekleme. Arayüz Türkçe olmalıdır.

## 2. Analitik veri ve metrik ilkeleri

- Tarih filtresi bulunan analitiklerde seçilen tarih aralığını tüm ilgili KPI, grafik, tablo ve dışa aktarımlara tutarlı biçimde uygula. Filtrenin hangi verilere uygulandığını başlık veya alt açıklamada belirt.
- Önceki dönem karşılaştırması aynı uzunluktaki, hemen önceki tarih aralığından hesaplanmalıdır. Gerçek geçmiş veri yoksa değişim yüzdesi, sparkline veya geçmiş trend uydurma.
- Benzersiz kullanıcı sayısı ile olay/kayıt sayısını ayır. Aynı kişiyi kullanıcı metriğinde birden fazla sayma.
- Katılım talebi bir niyet kaydıdır; gerçekleşmiş katılım olarak raporlama. Doğrulanmış katılımı yalnızca `attendance_confirmed` kayıtlarından hesapla.
- Kampanya görüntülenmesi, tıklama, kaydetme ve gerçekten kullanım olaylarını ayrı tut. Kampanya ilgisini satış veya gelir sayma.
- Gelir, kâr veya kullanıcı edinme maliyeti için güvenilir atıf ve finansal kayıt yoksa sayı gösterme; “Atıf verisi yok” veya “Uygulanamaz” yaz.
- Yalnızca geçerli durumdaki kayıtları ilgili metriklere dahil et. İptal/tekrar/başarısız durumları mevcut modelde tanımlıysa uygun şekilde hariç tut veya ayrı raporla.
- Kullanıcıya gösterilen etiketler Türkçe ve anlaşılır olsun. Teknik olay kodlarını tek başına arayüzde gösterme.
- Mock/sentetik kayıtları gerçek üretim verisi gibi tanıtma. Gerekli yerde demo/sentetik veri notu ekle.

## 3. RFM analiz mantığı

Klasik RFM analizindeki Monetary kriteri parasal harcamayı ifade eder. GELSENE doğrudan satış odaklı olmadığı için Monetary kriterini **ağırlıklı etkileşim değeri** olarak uyarla.

- **R (Recency):** Kullanıcının son anlamlı etkileşiminden bu yana geçen süre.
- **F (Frequency):** Kullanıcının belirli bir zaman aralığındaki anlamlı etkileşim sıklığı.
- **M (Monetary / Engagement Value):** Kullanıcının gerçekleştirdiği anlamlı etkileşimlerin toplam ağırlıklı değeri. Bu puan parasal harcama değildir.

Her kriter 1 ile 5 arasında puanlanmalı ve her kullanıcı için R, F, M sırasıyla üç haneli RFM kodu oluşturulmalıdır (ör. 555, 453, 211).

### Recency puanlaması

| Son anlamlı etkileşim | Puan |
|---|---:|
| 0–3 gün | 5 |
| 4–7 gün | 4 |
| 8–14 gün | 3 |
| 15–30 gün | 2 |
| 30 günden fazla veya hiç yok | 1 |

### Frequency puanlaması

Varsayılan pencere son 30 gündür. Tarih filtresiyle pencere değişiyorsa kullanıcıya göster ve aynı pencereyi tutarlı kullan.

| Anlamlı etkileşim sayısı | Puan |
|---|---:|
| 20 ve üzeri | 5 |
| 15–19 | 4 |
| 10–14 | 3 |
| 5–9 | 2 |
| 0–4 | 1 |

### Etkileşim değerleri

| Kullanıcı davranışı | Ağırlık |
|---|---:|
| Kampanya görüntüleme | +1 |
| Etkinlik görüntüleme | +1 |
| Etkinliği favorilere ekleme | +2 |
| Kampanyayı kaydetme | +2 |
| Topluluğu takip etme | +3 |
| Etkinliğe katılım kaydı | +5 |
| Kampanyadan gerçekten yararlanma | +10 |
| Doğrulanmış etkinlik katılımı | +10 |

### M puanlaması

| Toplam ağırlıklı etkileşim değeri | Puan |
|---|---:|
| 80 ve üzeri | 5 |
| 60–79 | 4 |
| 40–59 | 3 |
| 20–39 | 2 |
| 0–19 | 1 |

Puan eşiklerini ve olay ağırlıklarını tek bir merkezi, değiştirilebilir yapılandırmada tut. Hesaplamaları yeniden kullanılabilir fonksiyonlara ayır. Tekrarlanan görüntülemelerin veya yapay olayların kullanıcı puanını gereksiz yükseltmesini engelle. Üründeki mevcut puanlama farklıysa önce mevcut modeli incele; tanımı sessizce değiştirme, farklılığı ve etkisini açıkça belirt.

## 4. Kullanıcı segmentasyonu

Kullanıcıları aşağıdaki segmentlere ayır:

- Şampiyonlar
- Sadık kullanıcılar
- Potansiyel sadık kullanıcılar
- Yeni kullanıcılar
- Risk altındaki kullanıcılar
- Pasif kullanıcılar
- Geliştirilebilir kullanıcılar

Her segmentin sabit bir rengi, kısa açıklaması ve önerilen pazarlama aksiyonu olsun. Segment kuralları yalnızca örnek RFM kodlarına bağlanmasın. Tüm olası puanları kapsayan, çakışmayan ve önceliği belgelenmiş algoritma oluştur. Yeni kullanıcı için hesap açılış tarihini; risk segmenti için mevcutsa önceki dönem etkileşimlerini hesaba kat.

Öneri örnekleri: Şampiyonlar için özel kampanya; sadık kullanıcılar için ödül; potansiyel sadıklar için kişiselleştirilmiş öneri; yeni kullanıcılar için hoş geldin akışı; risk altındakiler için geri kazanım önerisi; pasif kullanıcılar için yeniden aktivasyon. Bunlar yalnızca öneri olarak gösterilmeli; kullanıcının açık onayı olmadan kampanya/bildirim gönderilmemelidir.

## 5. CRM analitik sayfaları

### 5.1. Genel Bakış / yönetici analitiği

Genel Bakışta seçili dönemin özeti ve karar vermeye yarayan grafikler bulunsun. Mevcut uygulamadaki ana kapsamı koruyarak aşağıdakileri aynı veri ve filtrelerden hesapla:

- Kayıtlı ve aktif kullanıcılar, anlamlı etkileşimler, yeni kullanıcılar ve önceki döneme göre değişim.
- Zaman içindeki etkileşim eğilimi ile yeni ve aktif kullanıcı eğilimi.
- İçerik/etkileşim türü dağılımı ve tekrar kullanım.
- RFM segment büyüklükleri veya ilgili segment özeti.
- Kampanya görüntülenmesi ve kullanımı; görüntülenme ile kullanım açıkça ayrılsın.
- Yönetici yetkisinde topluluk ve işletme kapsamındaki genel toplulaştırmalar. Tek üniversite olduğu için üniversite karşılaştırması gösterme.

Grafiklerde seçili tarih aralığı, kapsam, birimler ve seri adları anlaşılır olsun. Aynı kullanıcıyı tekil kullanıcı metriğinde; olayları ise olay sayısında say. Son etkileşim tablosu varsayılan kapalı olsun.

### 5.2. Ayrı RFM Analizi sayfası

CRM sidebar’ında “RFM Analizi” adlı ayrı sayfa bulunmalıdır. Bu sayfa aşağıdaki RFM görsellerini ve kontrollerini içerir. Mevcut RFM ekranı varsa yeniden kopyalama; eksik parçaları tamamla ve mevcut hesaplarla tutarlı hale getir.

Sayfa üstünde tarih aralığı, segment ve role uygun filtreler olsun. Filtre değişince ilgili KPI, grafik ve kullanıcı listesi beraber güncellensin.

#### 5.2.1. KPI kartları

1. Analiz edilen toplam kullanıcı sayısı
2. Şampiyon kullanıcı sayısı
3. Risk altındaki kullanıcı sayısı
4. Ortalama RFM puanı (5 üzerinden)

Kartlarda değer, önceki döneme göre değişim, yön göstergesi ve anlamlı açıklama bulunsun. Sparkline ve değişim yalnızca gerçek karşılaştırılabilir geçmiş veriden üretilebilir. Gerçek veri yoksa gizle veya “Karşılaştırma verisi yok” de. KPI kartı tıklaması ilgili kullanıcıları filtrelemelidir. Tooltip/focus açıklaması klavye ve dokunmatik kullanımda da erişilebilir olmalıdır.

#### 5.2.2. Kullanıcı segment dağılımı

Modern donut grafikle bütün segmentleri tutarlı renklerle göster. Merkezde toplam kullanıcı sayısı; legend veya tooltip’te segment adı, adet ve toplam içindeki yüzde bulunsun. Dilim/legend etkileşimi seçili segmenti filtrelesin. Klavye erişimi, focus ve empty state sağla. Animasyon kısa ve ölçülü olsun.

#### 5.2.3. Etkileşimli RFM heatmap

Heatmap ana görsellerden biri olsun; klasik tablo gibi görünmesin.

- 5×5 matris: X ekseni Frequency 1–5; Y ekseni Recency 1–5.
- Her hücre ilgili R/F puanındaki kullanıcı adedini göstersin; renk yoğunluğu adetle ölçeklensin.
- M puanı 1–5 filtresi; yoğunluk ve baskın segment görünümü arasında segmented control.
- Hücreler aralıklı, yuvarlak köşeli ve responsive; sade eksenler ve renk yoğunluğu açıklaması olsun.
- Hover/focus açıklamasında R, F, kullanıcı sayısı, toplam içindeki oran, ortalama M ve baskın segment bulunsun.
- Hücre seçimi kullanıcı tablosunu filtrelesin; seçili hücre ayırt edilsin; seçim ve filtreler sıfırlanabilsin.
- Tarih ve M filtresi değişince heatmap yeniden hesaplansın.
- Boş hücreler anlaşılır ve yanıltıcı olmayan biçimde gösterilsin.
- Klavye ile hücreler arasında gezinme ve erişilebilir açıklama sağla.

#### 5.2.4. Segmentlerin zamana göre değişimi

Çok serili çizgi veya yığılmış alan grafiğiyle kullanıcı segmentlerinin gerçek zamandaki değişimini göster. Günlük, haftalık, aylık görünüm; seri açma/kapatma; okunaklı tooltip ve geçerli dönem karşılaştırması sağla. Risk altındaki ve sadık kullanıcıların seyri görülebilsin.

Geçmiş değerleri yalnızca geçmiş olaylardan doğru şekilde yeniden hesaplanabiliyorsa ya da kayıtlı RFM snapshot’ları varsa göster. Güncel verilerden geçmiş trend uydurma. Gerçek geçmiş bulunmuyorsa eksikliği belirt ve bu grafiği sahte serilerle doldurma.

#### 5.2.5. Ortalama R/F/M

R, F ve M ortalamalarını yatay grafikle göster; ölçek 0–5 veya 1–5 olarak açıkça etiketlensin ve sabit kalsın. Önceki dönem karşılaştırması ancak gerçek geçmiş veri varsa yapılsın.

#### 5.2.6. Kullanıcı segment tablosu ve detay

Tablo sütunları: kullanıcı adı/ID, son anlamlı aktivite, etkileşim sayısı, toplam ağırlıklı etkileşim değeri, R, F, M, RFM kodu ve segment. Arama, sıralama, sayfalama ve segment filtresi sun. Grafiklerden gelen seçimler tabloya uygulansın.

Kullanıcı satırından role uygun Customer 360° detayına gidilebilsin. Aktivite geçmişi ve hassas/özel içerik için mevcut izinleri ve veri minimizasyonunu koru. Gerekli olmayan kişisel detayları analitik tabloda açığa çıkarma.

### 5.3. İşlemler / etkileşim günlüğü

İşlemler ekranında aşağıdaki kavramları ayrı KPI’lar olarak göster:

- Nitelikli/anlamlı olay
- Favori (fiziksel ziyaret anlamına gelmediği açıkça yazılsın)
- Katılım talebi (niyet kaydı)
- Doğrulanmış katılım (yalnızca doğrulanmış kayıt)

Tarih ve kanal filtreleri KPI, tablo ve dışa aktarıma tutarlı uygulanmalı. Kayıt tablosunda anlaşılır kullanıcı, içerik, kanal, etkileşim türü, tarih ve durum göster. Teknik kayıt kimliği ikincil bilgi olsun. “Geçerli olaylar” listesi varsayılan kapalı gelsin; “Etkileşim kayıtlarını göster” kontrolünde kayıt sayısı bulunsun. Arama alanı detay açılmadan erişilebilir olsun ve liste güncellenince açılır alan yapısı kaybolmasın.

### 5.4. Pazarlama / kampanya analitiği

- Görüntüleme, tıklama, kaydetme ve kullanım olaylarını ayrı ölç.
- Seçili döneme ait aylık gideri kayıtlı kampanya giderlerinden hesapla ve para birimini TL olarak göster.
- Gelir, kâr ve edinim maliyeti için doğrulanmış atıf yoksa hesaplama yapma; “Atıf verisi yok” veya “Uygulanamaz” göster.
- Kampanya performans grafikleri ve özetleri rolün kendi kampanyalarıyla sınırlı olmalı.
- Kampanya detay tablosu varsayılan kapalı olsun; “Kampanya performans kayıtlarını göster” eylemi ve satır sayısı belirgin olsun.
- Filtre ve kampanya oluşturma eylemleri ayrıntı tablosu kapalı olsa da kullanılabilsin. Gönderim yapılmadan önce kullanıcı onayı alınsın.

### 5.5. Topluluk sahibi analitiği

Topluluk sahibi yalnızca kendi topluluğunun etkinlik ve takip verisini görsün. Özet KPI’lar takipçiler, yayındaki etkinlikler, katılım talepleri, doğrulanmış katılımcılar ve uygun katılım oranını kapsasın. Talep ve doğrulanmış katılımı ayır.

- Takipçi/katılımcı zaman eğilimi ve seçilen tarih aralığıyla uyumlu olsun.
- **En çok katılım alan etkinlikler** grafiği sıralı yatay çubuk grafik olsun. Etkinlik başlığı dikey listede, benzersiz doğrulanmış katılımcı sayısı çubuğun ucunda “kişi” birimiyle gösterilsin. En çok katılımlı etkinlik üstte olsun; en fazla beş etkinlik göster. Sıfır katılımlı kayıtları en üsttekilerle karıştırma; seçilen kapsamda doğrulanmış katılım yoksa açık empty state göster.
- Son etkinlik etkileşimleri tablosu varsayılan kapalı olsun ve yalnızca kendi etkinliklerinin kayıtlarını açsın.

### 5.6. İşletme sahibi analitiği

İşletme sahibi yalnızca kendi kampanya, gider ve etkileşimlerini görsün. Görüntülenme ve kullanım ayrı gösterilsin; kullanım oranının pay/payda tanımı açıklansın. Kampanya başına performans grafiği en yüksek değerden düşüğe sıralanabilir; başlık, metrik ve tarih kapsamı belirgin olsun. Kampanya detay tablosu varsayılan kapalı gelsin.

### 5.7. Hizmet / Destek analitiği

Hizmet/Destek ekranında açık/aktif kayıt, çözülen, yüksek öncelikli kayıt ve ortalama çözüm süresi KPI’ları mevcut ticket verilerinden hesaplansın.

- Talep kategorilerini ticket kayıtlarından say.
- **En çok talep alınan kategori** için sıralı yatay çubuk grafik kullan: kategori adları dikey eksende/listede, destek talebi sayısı yatay uzunlukta; en yüksek kategori üstte. Her çubukta sayı ve birim bulunsun.
- Sıralama ve sayım gerçekten kategori alanına dayansın; toplam kapsam (tüm kayıtlar veya filtreli kayıtlar) grafiğin başlığı/açıklamasında yazsın.
- Boş veya tek kategorili veri durumu düzgün görünmeli; çubuk ölçeği sıfır/tek değerlerde doğru davranmalı.
- Durum filtresi grafiğe de uygulanacaksa bunu açıkça belirt; aksi halde grafik tüm kapsamdaki kategorileri, tablo filtresi yalnızca tabloyu etkilesin ve bu farkı UI’da açıkla.
- Destek kayıt tablosu varsayılan kapalı; durum filtresi ve yeni talep eylemi görünür kalmalı. “Destek kayıtlarını göster” kontrolünde kayıt adedi yazsın.

### 5.8. Görev ve Yetki analitiği/özeti

Rol matrisi, görev kuyruğu ve yönetim işlem izi ayrı bölümler olmalı. Büyük detay tabloları varsayılan kapalı gelsin; sırasıyla “Rol erişimlerini göster”, “Görev listesini göster” ve “Yönetim işlem geçmişini göster” kontrolleri kullanılsın. Görev oluşturma eylemi görünür ve kullanılabilir kalsın. Yetki kontrolü yalnızca arayüzde gizlemeyle sınırlı kalmasın; sunucu/API katmanında da rol ve sahiplik doğrulaması uygula.

## 6. Rol bazlı veri erişimi

### Yönetici

Yetkili olduğu genel analitikleri, kullanıcı segmentlerini ve toplulaştırılmış kampanya/topluluk performansını görebilir. Yönetici filtreleri partner kapsamını değiştirebilir; tek üniversite sabit kapsamdır.

### İşletme sahibi

Yalnızca kendi işletmesinin kampanya, gider ve bu kampanyalarla ilişkili izinli etkileşim verisini görebilir. Başka işletmenin veya topluluğun özel verisine erişemez.

### Topluluk sahibi

Yalnızca kendi topluluğunun etkinlik, takip, katılım talebi ve doğrulanmış katılım verisini görebilir. Başka topluluğun veya işletmenin özel verisine erişemez.

Rol ve sahiplik sınırı KPI’lara, grafiklere, tablolara, arama sonuçlarına, kullanıcı detayına ve dışa aktarımlara uygulanmalıdır. Yetki yalnızca frontend’de kontrol edilmesin; API/server katmanında da zorunlu olarak denetlensin.

## 7. Detay tabloları ve açılır kontroller için ortak UX

Tüm analitik sayfalarda önce kısa özet, KPI ve grafikler görünsün. Uzun kayıt tabloları, kullanıcı segment listeleri, audit kayıtları ve satır satır ayrıntılar ilk açılışta görünmesin. Kullanıcı talep ettiğinde açılabilsin.

- Ayrıntı alanı için native `<details>/<summary>` veya mevcut projeyle uyumlu erişilebilir disclosure bileşeni kullan.
- Eylem metni neyin açılacağını açıkça söylesin: “Öğrenci listesini göster”, “Etkileşim kayıtlarını göster” gibi belirsiz “Göster” yazısından kaçın.
- Açma kontrolü küçük alt metin gibi kalmasın; belirgin buton hissi, ikon, en az 44px dokunma hedefi, hover/focus/expanded durumu ve okunaklı yazı boyutu kullansın.
- Mümkünse bulunan/gösterilecek kayıt sayısını kontrolün yanında göster.
- Arama, filtre, yeni kayıt/görev gibi ana kontroller ayrıntı kapalıyken de erişilebilir olsun.
- Açık tablo mobil ekranda kullanılabilir ve klavyeyle gezilebilir olsun.
- Aynı sayfada filtre/arama tablosu yeniden çizdiğinde kullanıcı disclosure’ı açmışsa mümkün olduğunca açık kalmalı; olay bağlayıcıları ve arama bozulmamalı.
- Grafikler detay tablolarını gereksiz tekrar etmesin. Özet grafik görünür, kayıt seviyesi ayrıntı isteğe bağlı olmalıdır.

## 8. Genel UI/UX gereksinimleri

- Modern SaaS CRM yaklaşımı kullan, mevcut GELSENE tasarım dilini koru.
- Metin ve ham tablo yığınları yerine görsel hiyerarşisi olan KPI ve grafiklere öncelik ver.
- Gereksiz renk, gradient, gölge ve uzun animasyondan kaçın; renkleri anlamlı ve tutarlı kullan.
- Grafik adı, eksen/ölçek, birim, tarih aralığı ve veri kapsamı anlaşılır olsun.
- Sıralı yatay bar grafiklerde en yüksek değer üstte olsun; çubuklar karşılaştırılabilir tek ölçek kullansın, değer etiketi görünsün ve uzun kategori adları erişilebilir kalsın.
- Hover, focus, selected ve disabled durumları belirgin olsun. Tooltip yalnızca mouse hover’a bağlı kalmasın.
- Donut, heatmap ve çizgi grafiklerde uygun klavye erişimi ve metinsel/ARIA açıklama sağla.
- Tarih, kanal, rol, segment ve durum filtrelerinin kapsamını açıkça göster.
- Responsive masaüstü, tablet ve mobil düzeni sağla.
- Boş, yükleniyor ve hata durumlarını tasarla; veri eksikken anlamsız sıfır grafik çizme.
- Grafikler arası seçim/filtre senkronizasyonu varsa tutarlı ve sıfırlanabilir yap.

## 9. Teknik gereksinimler

- Mevcut teknoloji yığınına uy.
- Projede grafik kütüphanesi varsa öncelikle onu kullan; yoksa mevcut grafik altyapısını incele ve gerekmedikçe yeni bağımlılık ekleme.
- RFM ve analitik hesaplarını tekrar kullanılabilir, merkezi ve belgelenmiş fonksiyonlara ayır.
- UI bileşenlerini modüler ve sürdürülebilir geliştir.
- RFM hesaplama/segmentasyon, kategori sayımları, tarih aralığı karşılaştırmaları ve rol bazlı veri izolasyonu için mevcut test altyapısıyla doğrulama yap.
- Filtrelerin KPI, grafik, tablo ve dışa aktarımlarla senkron olmasını sağla.
- Backend bağlantısı olmayan yerlerde demo/mock veriyi açıkça işaretle ve gelecekte API’ye bağlanabilir model kullan.
- RFM snapshot’ı ve gerçek tarihsel veri bulunmuyorsa mock geçmiş üretme.
- CSV dışa aktarma mevcutsa aynı rol, tarih ve filtre kapsamını uygula.

## 10. Beklenen sonuç ve tamamlanma ölçütleri

Statik bir taslakla yetinme. Analitik sayfalardaki hesaplar, filtreler, grafikler, detay açma kontrolleri ve rol kapsamları mevcut uygulamanın gerçek veri akışıyla çalışmalıdır.

İş tamamlandığında:

1. Genel Bakış, RFM, İşlemler, Pazarlama, Hizmet/Destek, topluluk ve işletme analitikleri tutarlı veri ve filtre kapsamına sahip olmalı.
2. RFM heatmap’i 25 hücreli, etkileşimli, erişilebilir ve sahte geçmiş kullanmayan bir bileşen olmalı.
3. Destek kategorisi ve topluluk etkinliği sıralı yatay grafikleri büyükten küçüğe doğru sayım göstermeli; metrikleri birbirinden ayırmalı.
4. Uzun ayrıntı tabloları varsayılan kapalı ve belirgin modern kontrollerle isteğe bağlı olmalı.
5. Yetki ve sahiplik sınırları API/server tarafında da uygulanmalı.
6. Satış, gelir, katılım ve geçmiş trendi verinin kanıtlamadığı yerde uydurulmamalı.
7. Projeyi derle/çalıştır, karşılaşılan hataları gider ve hangi gereksinimlerin gerçek backend/veri yokluğu nedeniyle tamamlanamadığını açıkça raporla.
