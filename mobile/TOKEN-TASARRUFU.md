# Gelsene — görevlerde token tasarrufu

Bu rehber kod değişikliği, hata ayıklama ve PR incelemesi sırasında Codex'in okuduğu içerik ve ürettiği çıktıyı sınırlamak içindir. Doğrulama kapsamını değişikliğin etkisine göre belirle. İlgili bölümü ihtiyaç duyduğunda aç.

## Kurulum

Bu dosyayı `TOKEN-TASARRUFU.md` adıyla repo kökünde tut. Otomatik okunan `AGENTS.md` dosyana şu kısa talimatı ekle:

> İlgili dosya ve satırlara odaklan, araç çıktılarını sınırla ve önce hedefli doğrulama yap. Birden fazla alanı etkileyen görevlerde, uzun hata ayıklamada veya kapsamlı PR incelemesinde `TOKEN-TASARRUFU.md` dosyasının ilgili bölümüne bak.

Küçük görevlerde yukarıdaki tek cümleyi uygula. Önceki bir karar veya yarım kalan iş gerekli olduğunda `MEMORY.md` dosyasına bak. Ürün kapsamı gerektiğinde `README.md` içindeki ilgili bölümü aç.

## 1. Görevin kapsamını belirle

- İstenen sonucu ve nasıl doğrulanacağını birer cümleyle belirle. Kullanıcı dosya, sayfa, hata veya PR verdiyse oradan başla.
- Basit görevlerde doğrudan ilerle. Birden fazla modül etkileniyorsa kısa bir plan yap ve ilk belirsizliği çöz.
- Küçük, geri alınabilir seçimlerde bağlamdan makul bir varsayım çıkar. Bir karar sonucu önemli ölçüde değiştiriyorsa tek bir odaklı soru sor.
- Yalnızca güncel bir dış bilgi veya kullanıcı isteği gerektiriyorsa internete başvur. Önce resmî kaynağın ilgili bölümünü oku.

## 2. Gerekli kodu bul ve parça parça oku

1. Dosya adını bilmiyorsan önce ilgili klasörde `rg --files <klasör>` ile dosyaları bul. Fonksiyon, hata metni veya ayırt edici bir sözcük varsa `rg -n -m 5 -- '<sözcük>' <klasör>` ile ara.
2. Eşleşmenin çevresini oku. Örneğin `rg -n -C 5 -m 3 -- '<sözcük>' <dosya>`. Davranışı anlamak için gerekirse fonksiyonun tamamına, çağıran koduna ve ilgili teste geç.
3. İlk arama sonuç vermezse sözcüğü veya dizini değiştir. Kapsamı bir adım genişlet. Yapılandırma, kilit dosyaları, üretilen dosyalar ve bağımlılık çıktıları yalnızca soruyla ilişkiliyse incelemeye girsin.
4. Uzun bir dosya ya da araç çıktısını ikinci kez açman gerekirse yalnızca yeni bilgi getirecek bölümü iste. Repo veya dosya listesini aynı görevde gereksiz yere yeniden toplama.

Komutlar yer tutucu içerir. Bunları gerçek yol ve sözcükle değiştir. Arama aracı yoksa kullanılan ortamın eşdeğerini seç.

## 3. Araç çıktılarını küçük tut

- Git işlemlerinde önce `git status --short` ve `git diff --stat` ile değişen alanı gör. Ardından `git diff -- <dosya>` ile ilgili farkı oku. Stage edilmiş fark gerekiyorsa `git diff --cached -- <dosya>` kullan.
- Uzun test ve sunucu loglarında çıkış kodunu, ilk anlamlı hata ile çevresindeki satırları ve son özeti al. Tam log gerekiyorsa geçici bir dosyada tut, yalnızca teşhis için gerekli kesitleri bağlama taşı.
- Bir API veya MCP çağrısı gerekiyorsa doğru repo, dosya, tarih, alan veya sonuç sayısı filtresini kullan. Belirli bir dosyayı okuyabiliyorsan tüm repo içeriğini isteme. Aynı veriyi araçlar arasında kopyalama.
- Tarayıcı işinde önce ilgili sayfa, öğe veya konsol hatasına bak. Yerleşim sorunu varsa ilgili görünümü ekran görüntüsüyle doğrula.
- Aynı başarısız komutu tekrar çalıştırmadan önce denemede neyin değiştiğini belirle. Benzer hata satırlarından bir temsilî örnek tut.

## 4. Değiştir ve değişikliğin etkisini doğrula

| İş | İlk doğrulama | Kapsamı genişletme ölçütü |
| --- | --- | --- |
| Markdown veya metin | Değişen bölüm, bağlantılar, Markdown biçimi ve dosya farkı | Dosya otomatik yayınlanıyorsa ilgili belge kontrolü |
| Tek sayfada görsel düzeltme | Etkilenen sayfayı ve ilgili ekran boyutunu aç | Ortak bileşen veya stil değiştiyse onu kullanan örnek sayfalar |
| Uygulama hatası | Hatayı normal girişten doğrula, düzelt ve aynı akışı tekrar dene | Veri veya ortak davranış etkileniyorsa ilgili entegrasyon senaryoları |
| Paylaşılan kod veya yapılandırma | Etkilenen modülün testleri ve gerekli lint ya da tip kontrolü | Birden çok modül etkileniyorsa ilgili paketlerin testleri veya derleme |
| PR incelemesi | İlk olarak PR amacı, değişen dosyalar ve diff, ardından ilgili çağrılar ve testler | Kırılma riski taşıyan çağıranlar ve sınır durumları |

- Repo hangi komutları sağlıyorsa onları kullan. Zorunlu CI kontrollerini ve görevin gerektirdiği testleri tamamla.
- Var olan kodu ve testleri yeniden kullan. İlgisiz biçimlendirme, dosya taşıma ve bağımlılık güncellemesi diff'i ve inceleme maliyetini büyütür.
- Son kontrolde kapsamı gör ve `git diff --check` ile boşluk hatalarını kontrol et. Davranışı ilgili test veya akışla doğrula. Çalıştırılamayan kritik kontrolü ve nedenini son mesajda belirt.
- Ekip akışında değişiklik geliştiricinin çalışma dalından `main` hedefli PR ile gider. Sedat inceleyip birleştirir.

## 5. Uzun görev ve devir

- Sonucu değiştiren bulguyu, gereken dosya yolunu ve sıradaki adımı kısa kaydet. Aynı noktayı ara güncellemede, hafızada ve son mesajda ayrıntılı biçimde çoğaltma.
- Yeni oturumda devam gerekecekse `MEMORY.md` içindeki eski notları güncelle. Kalıcı karar, açık engel veya sıradaki adım için en fazla beş kısa madde yeterli.
- Ara güncellemeyi yön değiştiğinde veya anlamlı bir bulgu çıktığında ver. Son mesajda ne değiştiğini, hangi kontrolün yapıldığını ve varsa kalan engeli yaz. İnceleme bulgularını dosya ve satırla belirt.

## Kısa görev isteği örneği

> Kampanya kartı mobilde taşıyor. İlgili bileşeni ve stilleri bul, taşmayı düzelt. Değişen görünümü 375 piksel genişlikte kontrol et. Sonuçta değişen dosyayı ve doğrulama sonucunu yaz.

## İncelenen örnekler

- OpenAI, otomatik yüklenen repo talimatlarını kısa tutmayı ve belgeleri göreve göre okumayı öneriyor. [Codex bağlam rehberi](https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra)
- Next.js, dosya ve desen bazlı test komutlarını tarif ediyor ve derleme kapsamını değişen bileşene göre belirliyor. [Next.js AGENTS.md](https://github.com/vercel/next.js/blob/canary/AGENTS.md#fast-local-development)
- Apache Airflow, test doğrulamasını PR'ın değiştirdiği davranışa bağlıyor. [Airflow AGENTS.md](https://github.com/apache/airflow/blob/main/AGENTS.md#testing-standards)
