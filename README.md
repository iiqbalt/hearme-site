# HearMe: situs

Situs statis untuk [HearMe](https://marketplace.visualstudio.com/items?itemName=hearme.hearme-vscode), extension yang menampilkan lirik lagu YouTube di panel samping VS Code. Isinya halaman beranda, linimasa perkembangan, bantuan, dan kebijakan privasi.

Dilayani GitHub Pages dari cabang `main`, folder akar. Alamatnya: <https://iiqbalt.github.io/hearme-site/>.

## Struktur

```
index.html            beranda
bantuan/index.html    bantuan
perkembangan/index.html  linimasa perkembangan (ditulis tangan dari CHANGELOG repositori HearMe)
privasi/index.html    kebijakan privasi
404.html              halaman tidak ditemukan (berdiri sendiri)
google8380aaca520c1d7e.html  berkas verifikasi kepemilikan Google Search Console (jangan dihapus; dipakai untuk branding OAuth rilis otomatis)
assets/               gaya, logo, QR dukungan, tangkapan layar
scripts/check.mjs     pemeriksaan otomatis
.nojekyll             mematikan pemrosesan Jekyll
```

HTML dan CSS tulis tangan. Tanpa kerangka kerja, tanpa proses build, tanpa skrip, dan tanpa sumber dari luar (font, CDN, analitik, cookie). Itu disengaja: HearMe berjanji tidak melacak, jadi situsnya pun tidak.

## Memeriksa

```bash
node scripts/check.mjs
```

Tanpa dependensi. Skrip gagal bila ada tautan relatif yang rusak, jalur mutlak (yang akan rusak di sub-alamat), sumber luar yang dimuat otomatis, `<script>`, gambar tanpa `alt` atau ukuran, parameter pelacak, atau tautan toko yang tidak konsisten (satu ID Chrome, satu `itemName` Marketplace).

Untuk melihat hasilnya seperti di GitHub Pages, layani **folder induk**, bukan folder ini, lalu buka `/hearme-site/`. Hanya cara itu yang menangkap kesalahan jalur sub-alamat.

## Catatan

- **Semua tautan internal relatif**, karena situs berada di sub-alamat `/hearme-site/`. Pengecualiannya `404.html`, yang disajikan di alamat salah apa pun dan karena itu memakai jalur berawalan `/hearme-site/`. Bila nanti dipasang domain sendiri, awalan itu di `404.html` perlu diubah (dan `scripts/check.mjs` ikut disesuaikan).
- **Kebijakan privasi** (`privasi/index.html`) harus tetap sama kata per kata dengan sumbernya di repositori HearMe. Ubah sumbernya dulu, lalu salin perubahannya ke sini.
- Alamat dan ID kedua toko ada di `index.html` dan `bantuan/index.html`. `scripts/check.mjs` menjaganya.

## Hak cipta

Hak cipta © 2026 Iqbal Taufiqurrochman. Seluruh hak dilindungi. Isi repositori ini tidak dilisensikan secara terbuka. Lirik yang tampil di HearMe berasal dari [LRCLIB](https://lrclib.net), dan hak ciptanya tetap milik pemiliknya.
