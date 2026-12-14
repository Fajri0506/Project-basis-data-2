# Perencana Kontrak Proyek Pemrograman Basis Data

Aplikasi sekali buka (tanpa internet, tanpa pemasangan) untuk menyusun **kontrak proyek berbasis proyek**: rencana pengembangan dan perancangan web kelas perusahaan, lengkap dengan **timeline minggu 10 sampai 16**. Keluarannya berkas PDF lewat tombol cetak peramban.

## Cara memakai (mahasiswa)
1. Buka `index.html` di Chrome atau Edge.
2. Isi tab **Identitas** dan **Rancangan Web** (minimal 12 halaman dan 14 tabel).
3. Buka tiap tab fitur (Login, Hak Akses, Data Induk, Transaksi, Laporan, Audit, Logika Basis Data, Kinerja, Kecerdasan Buatan, Layanan dan API, Keamanan, Pengalaman Pengguna, Operasional). **Centang minimal 85 persen fitur pada setiap tab.** Fitur yang bergantung pada fitur lain otomatis ikut tercentang; fitur dasar tidak bisa dilepas selama fitur turunannya masih dipilih.
4. Tiap fitur yang dipilih: tentukan penanggung jawab dan minggu pengerjaan; fitur kompleks (3 poin) wajib punya rencana singkat.
5. Tab **Timeline**: isi tanggal mulai, lalu per minggu isi target, kegiatan rinci (minimal 3; 2 pada minggu 16), risiko, dan bukti demonstrasi. Tombol "Buat kerangka dari fitur kompleks" membantu memulai.
6. Tab **Ringkasan** menampilkan 10 aturan kontrak. Setelah semuanya hijau, centang deklarasi di tab **Kontrak dan Cetak** lalu cetak PDF.

PDF memuat: identitas, rancangan web, rencana fitur tiap tab, **Timeline Proyek (peta jadwal) dan Rencana Mingguan Rinci**, jadwal dan beban anggota, fitur unggulan, pernyataan komitmen dengan tanda tangan, dan lembar verifikasi dosen. Isian kosong tercetak "Belum diisi" dan dokumen diberi tanda **DRAF** sampai semua aturan terpenuhi.

Pekerjaan tersimpan otomatis di peramban; gunakan **Unduh Cadangan JSON** untuk berpindah komputer.

## Untuk dosen: mengatur ambang
Semua angka ada di `assets/catalog.js` (objek `RULES`): persentase minimal per tab, batas beban poin per minggu, jumlah minimal kegiatan, jumlah kata minimal, dan sebagainya. Daftar 170 fitur beserta poin, prasyarat, rentang minggu, dan uji penerimaan juga di berkas itu. Mengubahnya tidak memerlukan pengubahan kode lain; jalankan `node --test tests/*.test.js` setelahnya.

## Pengujian
`node --test tests/*.test.js` (aturan dan katalog, antarmuka). Cetak PDF diuji di Chrome: jumlah lembar PDF sama dengan jumlah halaman laporan untuk rencana kosong, rencana lengkap, dan isian yang diisi sampai batas panjang.
