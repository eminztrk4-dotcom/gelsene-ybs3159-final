# Gelsene tanıtım sitesi

Bu sürümde HTML, CSS, JavaScript, Three.js ve görseller doğrudan dist/ içinde tutulur. Bu klasörü silmeyin. Node.js 24 ile web klasöründe node serve.mjs komutunu çalıştırın. npm run build yalnızca statik dosyaları public/ klasörüne kopyalar.

Ana sayfa http://127.0.0.1:4174/ adresinde açılır. İletişim formunun çalışması için CRM de aynı bilgisayarda çalışmalıdır. Varsayılan CRM portu 5174’tür. Port değişirse web/.env içindeki CRM_PORT değerini de değiştirin. PowerShell ve .NET önizlemeleri yalnızca statik içerik içindir.

Form, demo@example.org gibi örnek bir adresle ve test onayıyla çalışır. Mesajlar yerel CRM’e kaydedilir. Dışarıya e-posta gönderilmez. Bu bağlantı canlı Vercel sürümünde yapılandırılmamıştır.
