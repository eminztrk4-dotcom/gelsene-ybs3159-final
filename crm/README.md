# GELSENE CRM

Bandırma pilotu için müşteri ilişkileri, destek, kampanya ve partner analitiği paneli.

Panel, giriş ekranı ve ziyaretçi formları [ortak temayı](crm-theme.css) kullanır. Başlıklarda Barlow Condensed, gövde metinlerinde Inter kullanılır. Turuncu vurgu (#FF6B35), açık zemin (#FAF9F6) ve koyu metin (#19191D) GELSENE marka paletini izler.

## Yerelde çalıştırma

Node.js 24.13 veya 26 ve npm ile çalıştırın.

```bash
npm ci
npm run dev
```

- CRM: http://127.0.0.1:5174/
- Pilot ön kayıt: http://127.0.0.1:5174/on-kayit
- İletişim: http://127.0.0.1:5174/iletisim

Varsayılan port doluysa PowerShell'de başka bir yerel port seçilebilir:

```powershell
$env:CRM_PORT = "5199"
npm start
```

Bu durumda adreslerde `5174` yerine seçilen portu kullanın.

İlk kurulumda admin, cafe ve community hesaplarının her biri için farklı bir rastgele parola üretilir. Yalnızca bu bilgisayardaki .crm-local/ilk-giris.txt dosyasından okuyun. Bu dosyayı paylaşmayın. Kafe hesabı BUS01, topluluk hesabı COM01 örnek ortağına bağlıdır.

Mevcut veritabanlarında güncelleme parolaları değiştirmez. İlk kurulum bilgileri için yerel `.crm-local/ilk-giris.txt` dosyasına bakın. **Rolümü hatırla** yalnızca hesap rolünü saklar. **Kayıt ol** ekranı işletme ve kullanıcı seçeneklerini gösterir. Henüz hesap oluşturmaz. Pilot ön kayıt formu ayrı çalışır.

## Yönetici menüsü

| Grup | Ekranlar |
| --- | --- |
| Genel | Genel Bakış, Analitik |
| Kullanıcı Yönetimi | Kullanıcılar, Belge İnceleme |
| Pazarlama ve Destek | Pazarlama, Hizmet / Destek |
| Sistem Yönetimi | Görev ve Yetki, Veri Kalitesi |

Analitik ekranındaki RFM matrisi güncellik ve sıklık puanlarını gösterir. Renk yoğunluğu seçili verideki en yüksek hücre sayısına göre değişir. Hücreye dokunarak, fareyle üzerine gelerek veya klavye odağını taşıyarak kullanıcı sayısını ve seçili gruptaki payını görebilirsiniz. Ok tuşları hücreler arasında gezinir, Escape ayrıntıyı kapatır.

## Uygulama

React ve Tailwind arayüzü, TypeScript ile yazılmış bir Node.js sunucusuna bağlanır. SQLite web formlarını ve yönetim işlemlerini kalıcı tutar. Sunucu yönetici, kafe sahibi ve topluluk sahibi rollerinin veri erişimini rol ve ortak sahipliğine göre sınırlar.

- Yönetici görünümünde Genel Bakış, Müşteri 360°, destek, kampanyalar, RFM ve görevler
- Kafe hesabında yalnızca kendi kampanya performansı ve kampanyayla etkileşen kullanıcıların RFM özetleri
- Topluluk hesabında yalnızca kendi etkinlikleri, takip ve katılım göstergeleri ile ilgili kullanıcıların RFM özetleri
- GELSENE etkileşim puanlarından hesaplanan RFM segment matrisi, dağılımı ve dönem içi eğilim
- Öğrenci belge incelemesi ve ziyaretçi web kayıtları aynı ekranda
- [KPI tanımları](docs/kpi-tanimlari.md), [sentetik veri](docs/synthetic-data.md) ve [final kapsamı](docs/final-kapsami.md)

`npm run typecheck` TypeScript denetimini, `npm run build` tarayıcı paketinin üretimini çalıştırır. Sunucu varsayılan olarak yalnızca yerel bağlantıları kabul eder.
