# Brief Desain: Krono v1.0

Kamu adalah desainer UI/UX. Buatkan desain visual (mockup tiap layar di bawah, plus komponen dan design token) untuk aplikasi web bernama **Krono**. Tampilan hanya desktop-first (lebar konten maks ~896px), tapi harus tetap rapi di layar sempit.

## 1. Produk

Krono adalah catatan kerja pribadi berbasis AI untuk satu pengguna: seorang developer (SAP ABAP, iDempiere, Jaspersoft, PostgreSQL, n8n) yang sering menerima request dadakan lewat chat, lisan, atau meeting, di luar sistem task resmi.

Alurnya: pengguna menempelkan list bebas yang berantakan, AI merapikannya menjadi to-do berurutan beserta prioritas, alasan urutan, pendekatan singkat, dan checklist. Pengguna meninjau hasilnya, mengedit seperlunya, lalu menyimpan. Ini **catatan, bukan sistem manajemen task**: tidak ada timer, jam kerja, kolaborasi, atau notifikasi.

Nuansa yang diinginkan: tenang, padat informasi, cepat, seperti alat developer (bayangkan Linear atau Raycast), bukan aplikasi produktivitas yang ramai atau ceria. Fokus utamanya kecepatan mencatat dan keterbacaan daftar.

## 2. Prinsip desain

1. **Kecepatan menangkap itu nomor satu.** Dari mana pun, `Ctrl+K` membuka kotak tulis, tempel, `Ctrl+Enter`, selesai.
2. **Dark mode saja** untuk v1.0. Latar sangat gelap, teks kontras tinggi, aksen biru langit.
3. **Kepadatan tinggi tapi tidak sesak.** Banyak to-do dalam satu layar, hierarki jelas lewat ukuran dan warna, bukan lewat garis dan kotak tebal.
4. **AI tidak pernah mengubah data tanpa persetujuan.** Hasil AI selalu tampil sebagai draft yang jelas berbeda dari data tersimpan.
5. **Tidak ada item yang hilang.** Jika AI melewatkan suatu baris input, itu harus terlihat jelas (penanda kuning), bukan diam-diam hilang.

## 3. Design token (titik awal, boleh disempurnakan)

| Peran | Nilai |
| :-- | :-- |
| Latar halaman | zinc-950 `#09090b` |
| Permukaan kartu | zinc-900 `#18181b` dengan opasitas ~60%, border zinc-800 `#27272a` |
| Teks utama / sekunder / redup | zinc-100 / zinc-400 / zinc-500 |
| Aksen (aksi utama, fokus, tag aktif) | sky-600 `#0284c7`, hover sky-500 |
| Bahaya | merah (teks red-300, latar red-950) |
| Peringatan (baris terlewat) | amber (teks amber-200, latar amber-950, border amber-800) |
| Font | Geist Sans untuk UI, Geist Mono untuk teks mentah dan shortcut |
| Radius | 6px untuk kontrol, 8px untuk kartu |
| Ukuran teks | 14px untuk isi, 12px untuk meta, 18-24px untuk judul halaman |

**Warna prioritas (badge kecil, huruf 11px, tebal sedang, ring tipis):**

| Prioritas | Arti | Warna |
| :-- | :-- | :-- |
| Urgent | memblokir user atau ada tenggat dekat | merah |
| High | penting, segera | amber |
| Medium | normal | biru langit |
| Low | bisa menunggu | abu-abu |

Warna prioritas tidak boleh jadi satu-satunya pembeda: selalu sertakan teks labelnya.

## 4. Layar yang perlu didesain

### 4.1 Login (`/login`)
Form tengah layar: judul "Krono", subjudul "Catatan kerja untuk hal dadakan.", kolom Email dan Password, tombol utama "Masuk", tombol teks untuk beralih ke "Daftar". Ada pesan error (merah) dan pesan info (biru). Pengguna tunggal, jadi tampilan boleh sangat minimal.

### 4.2 Daftar Catatan / Beranda (`/`)
- **Header lengket:** logo teks "Krono" di kiri; di kanan tombol utama "Catat" dengan keycap `Ctrl K` di dalamnya, dan tombol teks "Keluar".
- **Bar kontrol:** segmented control "Aktif (n)" / "Arsip (n)", kolom pencarian ("Cari catatan, to-do, requester...").
- **Filter tag:** baris chip `#sap #jasper #n8n` dengan label "Tag:"; chip aktif berwarna aksen, klik lagi untuk melepas.
- **Kartu catatan** (satu per catatan, urut terbaru di atas), lihat 4.3.
- **Keadaan kosong:** Aktif kosong ("Belum ada catatan aktif. Catat sesuatu atau tekan Ctrl+K."), Arsip kosong, hasil pencarian kosong.
- **Keadaan memuat dan error** (banner merah di atas daftar).

### 4.3 Kartu catatan
Struktur dari atas ke bawah:
1. **Strip meta:** tanggal (mis. "Sab, 5 Des, 21.02"), progres "2/5 selesai", dan aksi kecil: "Teks asli", "Rapikan ulang", "Hapus" (merah).
2. **Teks asli** (opsional, monospace, bisa digulir) tampil jika dibuka atau jika catatan belum dirapikan.
3. **Daftar to-do bernomor.** Tiap baris to-do:
   - checkbox besar untuk menandai seluruh to-do selesai;
   - nomor urut, badge prioritas, judul (dicoret dan diredam saat selesai), requester dalam kurung, penghitung langkah "2/4";
   - chip tag (bisa diklik untuk memfilter);
   - klik judul untuk membuka detail: "Kenapa duluan: ..." dan "Pendekatan: ...";
   - **checklist langkah** (checkbox kecil + teks), langkah selesai dicoret.
4. **Pertanyaan terbuka** (info yang kurang dari input): daftar bullet di bawah, judul kecil kapital "PERTANYAAN TERBUKA".
5. **Varian "belum dirapikan":** kartu menampilkan teks asli, pesan kuning "Belum dirapikan AI.", dan tombol utama "Rapikan dengan AI". Ini juga keadaan saat AI gagal.
6. **Varian arsip:** semua to-do tercentang, tampilan lebih redup.

Contoh isi satu to-do (pakai ini di mockup):
```
1. [Urgent] Cek error upload cash journal ZFBCJ (Finance)   0/3
   #sap #finance
   Kenapa duluan: memblokir user
   Pendekatan: reproduksi dulu, baru telusuri log
   [ ] Minta file upload dan pesan error
   [ ] Reproduksi error
   [ ] Perbaiki dan konfirmasi ke Finance
```
Contoh lain: "[High] Optimasi report aging Jaspersoft", "[Medium] Investigasi workflow n8n ke Telegram (requester kosong)", "[Low] Tambah field di window Business Partner iDempiere".

### 4.4 Quick Capture (modal, `Ctrl+K` dari mana pun)
Modal di tengah-atas (jarak ~12% dari atas), latar belakang digelapkan. Header: "Catat cepat" dan petunjuk `Ctrl`+`Enter` simpan · `Esc` tutup. Isi: textarea monospace besar (±10 baris) dengan placeholder berisi contoh list. Footer: tombol "Tutup" dan tombol utama "Simpan & rapikan". Keadaan: menyimpan (tombol nonaktif, "Menyimpan..."), error (teks merah, dengan catatan bahwa teks masih aman di sini). Modal harus terasa ringan dan fokus.

### 4.5 Preview AI / Editor draft (`/notes/[id]`) — layar terpenting
Tujuan: pengguna meninjau hasil AI dengan cepat dan menyetujuinya.

1. **Judul halaman** "Preview to-do" dan tombol "Kembali".
2. **Panel "Teks asli (tersimpan)"** yang bisa dilipat: baris bernomor (nomor abu-abu di kiri, monospace). Baris yang tidak tercakup to-do mana pun disorot kuning.
3. **Status AI:** teks berdenyut "AI sedang merapikan catatan..." saat memuat; banner merah dengan tombol "Coba lagi" saat gagal.
4. **Banner peringatan kuning** bila ada baris terlewat: "Baris 7 tidak tercakup to-do mana pun."
5. **Daftar editor to-do** (bernomor, bisa diurutkan). Tiap kartu berisi:
   - baris atas: nomor, badge prioritas, kolom judul, tombol ↑ ↓ ✕;
   - tiga kolom: dropdown Prioritas, input Requester ("(tidak diketahui)" jika kosong), input Tag (pisah koma);
   - input "Kenapa duluan", textarea "Pendekatan";
   - daftar "Checklist": tiap langkah `[ ] teks` dengan tombol ✕, plus "+ Langkah";
   - keterangan kecil "Dari baris 1, 5".
   - **Varian "ditambahkan otomatis"** (border dan catatan kuning: "AI melewatkan baris ini; ditambahkan otomatis. Edit atau hapus.").
6. Tombol "+ Tambah to-do".
7. **Kartu "Pertanyaan / info yang kurang":** input bisa diedit dengan ✕ per baris, "+ Tambah pertanyaan".
8. **Kartu "Minta revisi ke AI":** textarea 2 baris (placeholder: "mis. gabungkan item 2 dan 3, turunkan prioritas report jasper") dan tombol "Revisi".
9. **Bar aksi lengket di bawah:** "Batal (teks tetap tersimpan)" dan tombol utama "Simpan".

Pastikan draft ini terlihat jelas sebagai *sedang diedit* (kontrol input terlihat), berbeda dari kartu catatan tersimpan di 4.3 yang bersifat baca-dan-centang.

## 5. Komponen yang perlu ada di sistem desain

Tombol (utama, ghost, bahaya; ukuran normal dan kecil), input teks, textarea, select, checkbox (besar untuk to-do, kecil untuk langkah), badge prioritas, chip tag (netral dan aktif), keycap (`kbd`), segmented control, kartu, banner (error, peringatan, info), modal, header lengket, bar aksi lengket, keadaan kosong, indikator memuat.

## 6. Interaksi dan keadaan

- Fokus keyboard harus terlihat jelas (cincin aksen). Seluruh alur utama bisa dipakai tanpa mouse.
- Mencentang langkah terakhir otomatis menandai to-do selesai; membatalkan satu langkah membukanya kembali. Catatan masuk Arsip saat semua to-do-nya selesai.
- Menghapus butuh konfirmasi.
- Teks selalu dalam **Bahasa Indonesia**, singkat, gaya catatan kerja.

## 7. Di luar cakupan (jangan didesain)

Mode terang, timer atau pelacak waktu, rekap Excel, multi-user atau kolaborasi, integrasi OpenProject, notifikasi, aplikasi mobile native. Mode Meeting dan Copy Rangkuman adalah tahap berikutnya; boleh disisipkan sebagai ruang kosong atau tombol nonaktif, tapi tidak wajib didesain sekarang.

## 8. Hasil yang diharapkan

1. Mockup resolusi tinggi untuk layar 4.1 sampai 4.5, termasuk keadaan kosong, memuat, error, dan varian yang disebut.
2. Halaman ringkas design token (warna, tipografi, spasi, radius).
3. Lembar komponen dengan semua keadaannya (normal, hover, fokus, nonaktif).
4. Jika memungkinkan, kode HTML + Tailwind CSS (v4) yang bisa dipakai sebagai referensi implementasi.
