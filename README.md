# KasPribadi

Aplikasi pencatatan keuangan pribadi **100% lokal & offline** berbasis **Mobile-First PWA** dengan mata uang Rupiah (`Rp`).

## Fitur Utama
- **Saldo Rollover Otomatis**: Atur saldo awal sekali, sisa saldo akhir tiap bulan otomatis menjadi saldo awal bulan berikutnya.
- **Ringkasan Arus Kas Bulanan**: Pemasukan, pengeluaran, dan selisih (surplus/defisit) otomatis reset setiap tanggal 1, dengan riwayat bulan-bulan sebelumnya tetap tersimpan.
- **Sesuaikan Saldo**: Cocokkan saldo aplikasi dengan uang nyata kapan saja tanpa merusak grafik arus kas bulanan.
- **Batas Anggaran Bulanan** (opsional) dengan indikator progres.
- **Grafik Offline**: Tren pemasukan vs pengeluaran 6 bulan terakhir & diagram donat per kategori.
- **Export Lengkap Offline**: Unduh laporan dalam format **CSV**, **Excel (`.xlsx` 2 sheet)**, dan **PDF** langsung di perangkat tanpa internet.
- **Backup & Restore JSON**: Amankan data saat ganti perangkat atau reset browser.
- **Privasi Penuh**: Seluruh catatan tersimpan di `IndexedDB` perangkat masing-masing — tidak dikirim ke server mana pun.

## Cara Memasang di HP
1. Buka alamat GitHub Pages aplikasi ini di browser HP.
2. **Android (Chrome)**: Ketuk menu `⋮` → *Tambahkan ke layar utama* / *Install app*.
3. **iPhone / iPad (Safari)**: Ketuk tombol *Share* → *Add to Home Screen*.

## Menjalankan di Komputer
Cukup buka file `index.html` langsung di browser modern (tanpa perlu Node.js atau proses build).
