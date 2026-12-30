# Bak bi.

- Oturum açmış ve açık demo odasına üye olan misafirler ve organizatörler, özel `bak-bi` alanına `<room_id>/<user_id>_<uuid>` yoluyla JPEG, PNG veya WebP yükler. Sınır 5 MB. Yükleme sırasında üzerine yazma kullanılmaz.
- `demo_bak_bi_feed(target_room_id: uuid)` odaya ait son 24 saatin karelerini en yeni önce döndürür. Her kayıtta `path`, `display_name` ve `expires_at` (UTC ISO 8601) vardır. Başka oda veya kapanmış oda için sonuç boştur. Standart Storage yükleme ve erişim hataları istemcide Türkçe gösterilir.
- Medya erişimi 24 saat dolduğunda Storage politikasıyla kesilir. Temizleme migration'ı Vault'ta `bak_bi_cleanup_token` üretir. `bak-bi-cleanup` Edge Function'ını `--no-verify-jwt` ile dağıt. Supabase Cron'da dakikada bir `POST /functions/v1/bak-bi-cleanup` çağrısı oluştur ve Bearer başlığını Vault'taki bu değerden oluştur. Fonksiyon Vault değeriyle yetkilendirmeyi doğrular ve dosyaları Storage API ile siler.
- Mobil sürümden önce migration'ı ve temizleme zamanlamasını etkinleştir. Oda ve mesaj RPC'leri mevcut imzalarını korur.
