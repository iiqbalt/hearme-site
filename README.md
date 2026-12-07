# HearMe: situs

Situs statis untuk [HearMe](https://marketplace.visualstudio.com/items?itemName=hearme.hearme-vscode), extension yang menampilkan lirik lagu YouTube di panel samping VS Code. Isinya halaman beranda, linimasa perkembangan, bantuan, dan kebijakan privasi.

Dilayani GitHub Pages dari cabang `main`, folder akar. Alamatnya: <https://iiqbalt.github.io/hearme-site/>.

## Struktur

```
index.html            beranda
bantuan/index.html    bantuan
perkembangan/index.html  linimasa perkembangan (ditulis tangan dari CHANGELOG repositori HearMe)
privasi/index.html    kebijakan privasi
404.html              halaman tidak ditemukan (berdiri sendiri, noindex)
sitemap.xml           daftar halaman untuk mesin pencari (dijaga scripts/check.mjs)
google8380aaca520c1d7e.html  berkas verifikasi kepemilikan Google Search Console (jangan dihapus; dipakai untuk branding OAuth rilis otomatis)
assets/               gaya, logo, QR dukungan, tangkapan layar
scripts/check.mjs     pemeriksaan otomatis
.nojekyll             mematikan pemrosesan Jekyll
```

HTML dan CSS tulis tangan. Tanpa kerangka kerja, tanpa proses build, tanpa skrip (satu-satunya `<script>` adalah blok data JSON-LD di beranda, yang tidak dijalankan), dan tanpa sumber dari luar (font, CDN, analitik, cookie). Itu disengaja: HearMe berjanji tidak melacak, jadi situsnya pun tidak.

## Memeriksa

```bash
node scripts/check.mjs
```

Tanpa dependensi. Skrip gagal bila ada tautan relatif yang rusak, jalur mutlak (yang akan rusak di sub-alamat), sumber luar yang dimuat otomatis, `<script>`, gambar tanpa `alt` atau ukuran, parameter pelacak, atau tautan toko yang tidak konsisten (satu ID Chrome, satu `itemName` Marketplace).

Untuk melihat hasilnya seperti di GitHub Pages, layani **folder induk**, bukan folder ini, lalu buka `/hearme-site/`. Hanya cara itu yang menangkap kesalahan jalur sub-alamat.

## SEO

Tiap halaman punya judul dan deskripsi unik, `<link rel="canonical">`, tag Open Graph dan `twitter:card` (pratinjau tautan memakai `assets/img/social-preview.png`, 1280x640), dan semuanya terdaftar di `sitemap.xml`. Beranda juga memuat data terstruktur JSON-LD (`SoftwareApplication`). Tidak ada yang dimuat dari luar: semua itu hanya metadata. `scripts/check.mjs` menjaga konsistensinya (canonical dan og:url sama dengan alamat halaman, og:title dan og:description sama dengan judul dan deskripsi, panjang wajar, judul tidak kembar, ukuran gambar pratinjau cocok dengan PNG-nya, sitemap memuat persis semua halaman).

Bila menambah halaman: tambahkan ke `sitemap.xml` dan beri tag yang sama dengan halaman lain. Bila isi halaman berubah bermakna, perbarui `lastmod`-nya.

Batasan: situs ini berada di sub-alamat `/hearme-site/`, jadi `robots.txt` harus ada di akar domain (`iiqbalt.github.io/robots.txt`) agar dibaca mesin pencari. Berkas itu bukan milik repositori ini, jadi tidak dibuat di sini; sitemap diberitahukan lewat Google Search Console (properti awalan-URL `https://iiqbalt.github.io/hearme-site/`).

## Catatan

- **Semua tautan internal relatif**, karena situs berada di sub-alamat `/hearme-site/`. Pengecualiannya `404.html`, yang disajikan di alamat salah apa pun dan karena itu memakai jalur berawalan `/hearme-site/`. Bila nanti dipasang domain sendiri, awalan itu di `404.html` perlu diubah (dan `scripts/check.mjs` ikut disesuaikan).
- **Kebijakan privasi** (`privasi/index.html`) harus tetap sama kata per kata dengan sumbernya di repositori HearMe. Ubah sumbernya dulu, lalu salin perubahannya ke sini.
- Alamat dan ID kedua toko ada di `index.html` dan `bantuan/index.html`. `scripts/check.mjs` menjaganya.

## Hak cipta

Hak cipta © 2026 Iqbal Taufiqurrochman. Seluruh hak dilindungi. Isi repositori ini tidak dilisensikan secara terbuka. Lirik yang tampil di HearMe berasal dari [LRCLIB](https://lrclib.net), dan hak ciptanya tetap milik pemiliknya.
