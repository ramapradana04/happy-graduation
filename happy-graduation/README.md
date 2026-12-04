# A Little Celebration, Just for You

Kejutan wisuda satu halaman: amplop, konfeti, foto polaroid, surat yang bisa dibuka-tutup, dan musik opsional.
Hanya HTML, CSS, dan JavaScript biasa. Satu-satunya library adalah GSAP (dimuat dari CDN).

## Yang perlu diganti

1. **Foto**: ada 3 foto polaroid yang bisa digeser. Timpa `assets/photos/photo-1.jpg`, `photo-2.jpg`, dan `photo-3.jpg`
   dengan foto aslinya (nama file sama). Rasio 4:5 portrait paling pas, lebar sekitar 900 px, masing-masing di bawah 300 KB.
   Foto pertama muncul paling depan. Caption di bawah tiap foto diatur di `js/config.js` (bagian `images`).
   Mau 2 atau 4 foto? Tambah atau hapus barisnya di `images`.
2. **Teks, nama, isi surat**: semuanya ada di `js/config.js`.
   Isi surat ada di `letter.paragraphs`, satu kalimat/paragraf per baris.
3. **Musik**: `assets/music/background.mp3` sekarang berisi loop piano sederhana (sekitar 56 detik) sebagai bawaan.
   Mau lagu sendiri? Timpa filenya dengan nama yang sama. Kalau file dihapus, tombol musik otomatis tidak muncul
   dan situs tetap jalan normal. Pakai lagu yang kamu punya hak pakainya.

## Coba di komputer

Buka `index.html` langsung di browser. Kalau mau lewat server lokal:

```
python3 -m http.server 8000
```

lalu buka http://localhost:8000

## Deploy (pilih satu)

- **Netlify Drop**: buka app.netlify.com/drop, seret seluruh folder `graduation-surprise`. Link langsung jadi.
- **GitHub Pages**: upload isi folder ke repo, lalu Settings > Pages > Deploy from branch (`main`, folder `/root`).
- **Vercel**: `vercel` dari dalam folder, atau import repo GitHub-nya. Tidak perlu konfigurasi build.

## Struktur

```
index.html          kerangka halaman dan SEO
css/style.css       semua tampilan
js/config.js        semua teks, nama, foto, musik
js/animations.js    animasi GSAP, konfeti, partikel
js/script.js        alur buka/ulang, surat, musik
assets/             foto (photo-1..3.jpg), musik, favicon
```

## Catatan

- Foto digeser dengan jari/mouse, diketuk, atau tombol panah keyboard.
- Musik baru mulai setelah tombol "Open Your Surprise" diketuk (aturan autoplay browser HP).
- Kalau perangkat memakai mode "kurangi gerakan", animasi dan konfeti otomatis dikurangi.
- Kalau GSAP gagal dimuat (offline), semua konten tetap tampil tanpa animasi.
