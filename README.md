# Krono

Catatan kerja pribadi berbasis AI. Lempar list bebas lewat `Ctrl+K`, AI merapikannya jadi to-do berurutan. Cakupan v1.0 saat ini: Milestone 1–2 (fitur F1–F4).

## Setup

1. Buat project di Supabase.
2. Jalankan [supabase/migrations/20261205000000_init.sql](supabase/migrations/20261205000000_init.sql) di SQL Editor (atau `supabase db push`).
3. Authentication > Providers: pastikan Email aktif. Untuk pemakaian pribadi, matikan "Confirm email" atau konfirmasi lewat email setelah daftar. Setelah akun Anda terbuat, matikan "Allow new users to sign up" agar orang lain tidak bisa mendaftar.
4. Salin `.env.example` ke `.env.local`, lalu isi URL dan publishable key Supabase serta `GEMINI_API_KEY`.
5. `npm install`, lalu `npm run dev`, buka http://localhost:3000.

## Alur

- `Ctrl+K` dari halaman mana pun: teks mentah langsung disimpan ke `notes`. Selama belum tersimpan, teks juga dicadangkan di localStorage.
- `/notes/[id]`: server memanggil Gemini (`/api/plan`, timeout 15 detik, retry 1x). Hasilnya hanya draft. Database baru berubah saat Anda menekan **Simpan** (RPC `save_plan`, satu transaksi).
- Jika AI gagal, catatan tetap ada di daftar dengan label "Belum dirapikan" dan bisa dirapikan ulang kapan saja.
- Setiap baris teks diberi nomor. Baris yang tidak dirujuk AI lewat `source_lines` otomatis ditambahkan sebagai to-do bertanda, jadi tidak ada item yang hilang.
- Catatan masuk Arsip saat semua to-do-nya selesai.

## Skrip

| Perintah | Fungsi |
| :-- | :-- |
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi |
| `npm test` | Unit test (vitest) |
| `npm run lint` | ESLint |

## Struktur

- `app/api/plan/route.ts`: endpoint AI, satu-satunya tempat API key Gemini dipakai
- `lib/plan/`: prompt, skema output, validasi cakupan baris
- `lib/notes/logic.ts`: aturan checklist, arsip, cari, dan filter tag
- `components/`: Quick Capture, daftar catatan, editor preview
- `proxy.ts`: refresh sesi Supabase dan redirect ke `/login`
