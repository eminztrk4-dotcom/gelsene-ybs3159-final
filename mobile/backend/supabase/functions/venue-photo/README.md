# Mekân fotoğrafları

Google Cloud projesinde Places API (New) ve faturalandırma açık olmalı. Anahtarı bu API ile kısıtlayın. Google Cloud'da istek kotası belirleyin. Her fotoğraf için bir Text Search ve bir Place Photo çağrısı yapılabilir. İşlevin kullanıcı başına dakika sınırı yalnızca çalışan örnek içinde geçerlidir.

1. Supabase Dashboard → Edge Functions → Secrets altında GOOGLE_PLACES_API_KEY tanımlayın. Mobil uygulamaya anahtar koymayın.
2. Bağlı Supabase projesinde backend klasöründen `supabase functions deploy venue-photo` çalıştırın. İşlev ayrıca oturumu Auth üzerinden kontrol eder.
3. Frontend ortamında `EXPO_PUBLIC_VENUE_PHOTOS=1` ayarlayıp Expo derlemesini yenileyin. Gerçek Supabase oturumu gerekir.
4. Liste ve detayda aynı işletmenin görüntüsünü, Google Maps ve fotoğraf sahibinin adını doğrulayın. Yayına almadan önce Google Maps Platform kullanım ve gizlilik koşullarını uygulamanızla karşılaştırın.

POST gövdesi örneği `{"coords":"40.3414311,27.9372817","detail":true}`. Bu klasördeki venues.ts izin listesidir. Mobil rehber değiştiğinde frontend/src/venues.ts ile eşitleyin. Ad ve konum tek bir sonuçla eşleşmezse 404 döner. Başarılı yanıtta geçici uri ve authors bulunur. Fotoğraf referanslarını kalıcı olarak saklamayın.
