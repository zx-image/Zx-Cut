# ZX Cut

Aplikasi web penghapus latar belakang foto, pembuat pas foto (3×4, 4×6, 2×3), dan stiker outline yang berjalan 100% lokal di browser (tanpa unggah foto ke server).

## Fitur Utama
- **Kualitas potongan (3 pilihan)**: Cepat (~40 MB), Seimbang (~80 MB), dan Detail (~180 MB). File model diunduh sekali dan tersimpan otomatis di cache browser.
- **Kuas perapian manual**: Hapus / Kembalikan area dengan pengaturan ukuran, kekerasan tepi, dan Batal (`Ctrl+Z`).
- **Preset Pas Foto**: Ukuran 3×4, 4×6, dan 2×3 lengkap dengan garis panduan wajah & bahu (tidak ikut terunduh).
- **Latar belakang fleksibel**: Transparan, warna solid, gradasi, blur foto asli (bokeh), atau unggah foto latar sendiri.
- **Efek subjek**: Garis tepi stiker (*outline*), bayangan lembut (*drop shadow*), dan koreksi kecerahan/kontras/saturasi.
- **Batch Queue**: Proses hingga 5 foto sekaligus dan unduh semua dalam satu file `.zip`.
- **Privasi & Watermark Opsional**: Metadata lokasi/kamera (EXIF) otomatis dihapus saat ekspor. Watermark mati secara bawaan dan bisa diaktifkan di tab **Export**.
- **Tema Gelap / Terang**: Tombol di kanan atas atau shortcut keyboard `D`.

## Cara Deploy ke Vercel
1. Buat repository baru di GitHub dan unggah seluruh isi folder ini.
2. Buka [vercel.com/new](https://vercel.com/new) dan pilih repository tersebut.
3. Klik **Deploy**. Header `COOP` dan `COEP` sudah dikonfigurasi di `next.config.mjs` dan `vercel.json`.
