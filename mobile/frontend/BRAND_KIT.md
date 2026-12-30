# Gelsene Mobil Uygulama Marka Referansı

Bu belge mobil uygulama arayüzü içindir. Kaynak marka kitinden yalnızca logo, renk paleti ve tipografi bilgileri alınmıştır. Web/landing page ölçüleri ve Bandırma temalı görsel dil bu belgeye dahil değildir.

## Logo

Logo, birbirine yönelen üç soyut insan figürünü ve aralarındaki negatif alanda oluşan G harfini kullanır. Bir araya gelmeyi ve gerçek bağ kurmayı temsil eder.

### Mobil kullanım kuralları

- Orijinal oranı ve iç boşlukları koru; logoyu yeniden çizme.
- Simgenin çevresinde, simge yüksekliğinin en az `%12`si kadar güvenli alan bırak.
- Logoya yeni çizgi, kontur, gradient veya filtre ekleme.
- Fotoğraf üzerinde kullanılacaksa okunaklı, açık renkli bir zemin sağla.
- Uygulama ikonu ve küçük alanlarda simgeyi kullan; marka adı gerekiyorsa ayrı wordmark kullan.
- Kaynak kitte orijinal logo `assets/images/logo.png` olarak belirtilmiştir. Uygulama varlıklarına eklenirken bu orijinal dosya kullanılmalıdır.

## Renk paleti

| Renk | HEX | Mobil kullanım |
|---|---|---|
| Marka turuncusu | `#FF6B35` | Birincil butonlar, ikonlar ve geniş vurgu alanları |
| Yumuşak vurgu | `#FFE8DD` | Kartlar, rozetler ve hafif vurgu yüzeyleri |
| Açık zemin | `#FAF9F6` | Açık tema ekran zemini ve kart yüzeyleri |
| Koyu metin | `#19191D` | Başlıklar, gövde metni ve koyu tema yüzeyleri |
| Erişilebilir vurgu | `#A63815` | Açık zemin üzerindeki küçük turuncu metinler ve ikonlar |

### Kontrast

Kaynak kit, normal metin için en az `4.5:1` kontrast hedefi verir. Belgede listelenen oranlar:

| Ön plan / arka plan | Kontrast | Kullanım |
|---|---:|---|
| `#FF6B35` / koyu zemin | `6.18:1` | Uygun |
| `#A63815` / açık zemin | `6.24:1` | Uygun (`#FFE8DD` üzerinde `5.58:1`) |
| `#FF6B35` / açık zemin | `2.69:1` | Normal metinde kullanma; dekoratif vurgu olarak kullanılabilir |

> **Not:** Mevcut mobil uygulamada daha yüksek kontrast sağladığı için `#B2431A` yerine `#A63815` benimsenmiştir (`#FAF9F6` üzerinde `6.24:1`, `#FFE8DD` üzerinde `5.58:1`).

## Mobil tipografi

### Font aileleri

| Rol | Font | Ağırlık |
|---|---|---:|
| Ekran başlığı ve kısa vurucu başlık | Barlow Condensed | 800 |
| Gövde ve arayüz | Inter | 400, 500, 600, 700 |

### Mobil punto ölçeği

Ölçüler mobil tasarımda kullanılan mantıksal `px` değerleridir; fiziksel ekran pikseli değildir. Uygulama kodunda React Native `fontSize` veya Flutter `TextStyle.fontSize` alanına aynı sayısal değer yazılır; platform bunu ekran yoğunluğuna göre ölçekler.

| Metin rolü | Boyut | Önerilen satır yüksekliği | Font |
|---|---:|---:|---|
| Vurucu ekran başlığı | `32 px` | `38 px` | Barlow Condensed 800 |
| Standart ekran başlığı | `28 px` | `34 px` | Barlow Condensed 800 |
| Bölüm başlığı | `22 px` | `28 px` | Inter 700 |
| Kart başlığı | `18 px` | `24 px` | Inter 600 veya 700 |
| Gövde metni | `16 px` | `24 px` | Inter 400 |
| İkincil metin | `14 px` | `20 px` | Inter 400 veya 500 |
| Açıklama / küçük etiket | `12 px` | `16 px` | Inter 500 veya 600 |
| Buton metni | `16 px` | `20 px` | Inter 600 |

- `12 px` altına inme; kritik bilgileri küçük metinle verme.
- Metinleri küçük telefonlarda da taşmayacak şekilde esnet; başlıkları gerektiğinde birden fazla satıra böl.
- Erişilebilirlik için sistem yazı boyutu büyütmesini destekle; sabit yükseklikli metin alanlarından kaçın.
- Türkçe karakterleri ve farklı sistem yazı boyutlarını kontrol et.

## Mobil klavye ve form davranışı

- Form alanına dokunulduğunda işletim sisteminin yerel klavyesini kullan; özel klavye tasarlama.
- Klavye açılınca ekran içeriğini klavye yüksekliğine göre yeniden düzenle. Odaktaki alan, hata mesajı ve varsa devam/gönder butonu klavyenin arkasında kalmamalı.
- Uzun formları dikey kaydırılabilir yap; odak değişince sıradaki alanı görünür alana kaydır. Klavye açılıp kapanırken içerik sıçraması veya kesilme olmamalı.
- Her alan için uygun klavye türünü seç: e-posta alanında e-posta, telefon alanında telefon, sayısal girişte sayı klavyesi. Büyük/küçük harf ve otomatik düzeltme ayarlarını alanın amacına göre belirle.
- Alanlar arasında klavyedeki `İleri`/`Next` eylemiyle geçiş sağla; son alanda `Bitti`/`Done` veya formu gönderme eylemi göster.
- Çok satırlı metin alanlarında satır sonuna izin ver; klavyeyi kapatmak için kullanıcıya doğal bir yol sun.
- Klavye açıldığında güvenli alanları ve alt gezinme çubuğunu hesaba kat; Android ve iOS'ta ayrı ayrı kontrol et.
- Odak, yazım, hata ve devre dışı durumlarını markanın renkleriyle göster; metin ve imleç kontrastını okunaklı tut.

- [Barlow Condensed — Google Fonts](https://fonts.google.com/specimen/Barlow+Condensed)
- [Inter — Google Fonts](https://fonts.google.com/specimen/Inter)

> Kaynak: `GELSENE_Marka_Kiti.pdf`, logo, renk ve tipografi bölümleri. Kaynaktaki web tipi ölçeği mobil tasarıma taşınmamış, mobil kullanım için yeniden düzenlenmiştir.
