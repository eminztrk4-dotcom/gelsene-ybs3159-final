# Gelsene

Bandırma'daki üniversite öğrencilerinin etkinlikleri, toplulukları, kampanyaları ve birlikte aktivite fırsatlarını keşfetmesini sağlayan mobil sosyal uygulama.

## Ürün hedefi

Gelsene, iOS ve Android için geliştirilen bir mobil uygulamadır. Tanıtım sitesi varsa uygulamadan ayrı tutulur; ürünün kendisi web uygulaması olarak tasarlanmamıştır.

## Mimari

- `frontend/`: React Native, Expo ve TypeScript ile iOS/Android uygulaması.
- `backend/`: Node.js, NestJS ve TypeScript API.
- Veritabanı: PostgreSQL; veri erişimi için Prisma başlangıç tercihi.
- API sözleşmesi: Backend tarafından tanımlanır; mobil uygulama bu sözleşmeyi tüketir. API büyüdüğünde sözleşme OpenAPI ile belgelenir.

Bu teknoloji seçimi başlangıç kararıdır; ekip ihtiyaçlarına göre değiştirilebilir.

## Ürün ve marka dokümanları

- [Proje tanıtımı ve mobil ekran kapsamı](PROJECT_OVERVIEW.md)
- [Mobil uygulama logo, renk, tipografi ve klavye rehberi](frontend/BRAND_KIT.md)

## Geliştirme sınırları

- Frontend görevlerinde yalnızca `frontend/` içindeki dosyaları değiştirin. Backend koduna dokunmayın.
- Backend görevlerinde yalnızca `backend/` içindeki dosyaları değiştirin. Frontend koduna dokunmayın.
- İki tarafı etkileyen bir değişiklik gerekiyorsa önce API sözleşmesini ve etkilenecek dosyaları belirtin; iki alanı da tek taraflı değiştirmeyin.
- Backend ile mobil uygulama arasındaki API istek/yanıt biçimleri açıkça belgelenmelidir.

## Git akışı

- Görev için branch açın ve değişiklikleri PR ile `main`e gönderin.
- `main`e doğrudan push veya merge yapmayın.
- PR açıklamasında etkilenen alanı (`frontend`, `backend` veya ortak API sözleşmesi) belirtin.

## Kurulum

Repo başlangıç aşamasındadır; uygulama iskeletleri ve çalıştırma komutları eklendikçe bu bölüme yazılacaktır. Gerçek olmayan komutları varsaymayın.

## Gizli bilgiler

API anahtarlarını, parolaları ve `.env` dosyalarını repoya eklemeyin. Gerekli değişkenleri `.env.example` içinde örnek değerlerle belgeleyin.
