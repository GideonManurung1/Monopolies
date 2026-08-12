# Monosociety Online

Game Monopoly berbasis browser dengan mode multiplayer online sederhana.

## Fitur awal
- 2 pemain aktif (`player1`, `player2`) dan 1 spectator.
- Pemain dapat memilih token dan warna.
- Pemain memasukkan nama sendiri.
- Roll dice hanya bisa saat giliran pemain.
- Animasi dadu, animasi gerak token, highlight lokasi berhenti.
- Kartu Tantangan dan Studi Kasus muncul saat kondisi terpenuhi.
- Sistem penjara sederhana dengan skip giliran.
- UI menampilkan uang, properti, dan status pemain.
- Spectator dapat melihat progress permainan.

## Jalankan lokal

1. Buka terminal di folder ini.
2. Jalankan:
   ```bash
   npm install
   npm start
   ```
3. Buka browser di `http://localhost:3000`
4. Gunakan 3 tab/jendela untuk mengetes `Player 1`, `Player 2`, dan `Spectator`.

## Deploy ke cloud gratis

- Gunakan GitHub untuk menyimpan kode sumber.
- Untuk server Socket.IO, pilih layanan gratis seperti:
  - Railway (https://railway.app)
  - Render (https://render.com)
  - Fly.io (https://fly.io)

GitHub Pages tidak cocok untuk game realtime karena hanya mendukung konten statis. Gunakan GitHub repo untuk versi kontrol, lalu deploy server Node ke layanan gratis yang mendukung Node.js.

## Struktur proyek

- `server.js` - server Express + Socket.IO.
- `public/index.html` - antarmuka game.
- `public/style.css` - gaya tampilan.
- `public/client.js` - logika klien dan sinkronisasi realtime.

## Catatan

Ini adalah versi inisialisasi permainan. Untuk pengembangan selanjutnya, bisa ditambahkan:
- sistem jual beli properti penuh,
- kartu properti lebih banyak,
- penanganan kemenangan dan kebangkrutan,
- inventaris properti visual yang sesuai desain.
