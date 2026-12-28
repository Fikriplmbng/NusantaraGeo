# NusantaraGeo — Ringkasan Proyek untuk Antigravity

## Gambaran umum

NusantaraGeo adalah prototipe game edukasi geografi dan budaya Indonesia berbasis web. Pemain dapat membuat atau bergabung ke room multiplayer, memainkan ronde kuis secara real-time, lalu membandingkan skor dan melihat fakta edukasi. Antarmuka dan konten utamanya berbahasa Indonesia.

## Teknologi

- Next.js App Router, React, TypeScript, Tailwind CSS
- Custom Node.js server yang menjalankan Next.js bersama Socket.IO
- PostgreSQL melalui Prisma
- Zustand tersedia sebagai dependency, tetapi store `src/store/useGameStore.ts` saat ini kosong
- Google Maps JavaScript API untuk Street View
- Leaflet untuk peta tebakan dan ringkasan lokasi
- Lucide React untuk ikon

## Fitur yang sudah terlihat

1. **Beranda** (`src/app/page.tsx`)
   - Mengatur nickname lokal, membuat room baru, dan bergabung dengan kode room.
   - Menampilkan room yang menunggu pemain melalui Socket.IO.
   - Menyediakan pintasan ke empat mode permainan dan Map Builder.
   - Kartu Daily Challenge dan streak saat ini berupa elemen UI; belum tampak ada penyimpanan progres akun.

2. **Lobby dan permainan** (`src/app/room/[roomCode]/page.tsx`)
   - Host mengatur mode, map, kontrol kamera, waktu ronde, dan jumlah ronde.
   - Daftar pemain real-time, salin kode room, serta dukungan pemain lokal.
   - HUD, pengiriman tebakan, timer, ringkasan ronde, leaderboard, dan hasil akhir.

3. **Mode permainan**
   - `PINPOINTING`: identifikasi lokasi Street View dan letakkan tebakan di peta.
   - `CITY_COUNTRY`: identifikasi kota/provinsi dari Street View.
   - `ANTHEM`: tebak asal lagu atau anthem; ada opsi audio YouTube dan melodi sintetis cadangan.
   - `CULTURE`: tebak budaya dari gambar dan petunjuk.
   - Pengaturan kamera mencakup `NORMAL`, `NO_MOVE`, dan `NMPZ`.

4. **Map Builder** (`src/app/map-builder/page.tsx`)
   - UI untuk memasukkan dan menghapus titik lokasi.
   - Saat ini data peta hanya disimpan di state halaman. Tombol “Mainkan Peta Ini” membuat room, tetapi belum terlihat menyimpan peta/titik itu ke API atau database.

## Struktur teknis penting

- `server.ts`: custom server Next.js + Socket.IO; menangani room, pemain, timer ronde, skor, dan sinkronisasi data.
- `src/lib/scoring.ts`: jarak Haversine, skor pinpoint, dan skor jawaban teks.
- `src/lib/socket-client.ts`: singleton koneksi Socket.IO client.
- `prisma/schema.prisma`: model `CustomMap`, `LocationQuestion`, `AnthemQuestion`, `CultureQuestion`, dan `Room`.
- `prisma/data/dummy-dataset.json`: dataset seed berisi map resmi beserta soal lokasi, lagu, dan budaya.
- `prisma/seed.ts`: mengisi database dari dataset JSON.
- `src/components/`: UI lobby, komponen tiap mode, HUD, dan ringkasan ronde.

### Alur multiplayer saat ini

Client mengirim event Socket.IO seperti `join_room`, `update_settings`, `start_game`, `submit_guess`, dan `next_round`. Server menyebarkan perubahan melalui `room_state` dan `timer_tick`. Data room aktif disimpan di `Map` dalam memori proses server; walaupun model `Room` ada di Prisma, alur Socket.IO yang diperiksa belum menyimpan room ke database.

### API dan modul yang masih kosong

Pada pemeriksaan ini, berkas berikut ada tetapi kosong:

- `src/app/api/maps/route.ts`
- `src/app/api/autocomplete/route.ts`
- `src/types/game.ts`
- `src/store/useGameStore.ts`

Jangan menganggap fitur CRUD map, autocomplete, atau tipe/store game sudah diimplementasikan hanya karena nama berkasnya tersedia.

## Setup dan perintah proyek

Perintah yang didefinisikan di `package.json`:

```bash
npm install
npm run dev
npm run build
npm run db:push
npm run db:seed
npm run db:studio
```

Variabel lingkungan yang dirujuk kode:

- `DATABASE_URL` — koneksi PostgreSQL untuk Prisma.
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` — API key Street View di browser.
- `NEXT_PUBLIC_SOCKET_URL` — URL Socket.IO; default client adalah `http://localhost:3000`.
- `PORT` — port server; default `3000`.

Gunakan `.env` lokal untuk nilai rahasia dan jangan menyalin nilainya ke dokumentasi, prompt, atau commit. Server juga meminta data dari Wikipedia/Wikimedia dan YouTube saat startup, sehingga startup dapat bergantung pada koneksi internet.

**Perhatian:** `prisma/seed.ts` menghapus data room, soal, dan map yang ada sebelum mengisi ulang. Jangan jalankan seed terhadap database berisi data penting tanpa backup/konfirmasi.

## Prioritas pengembangan yang disarankan

1. **Tegaskan kontrak data dan tipe**: lengkapi tipe room/player/question/settings di `src/types/game.ts`, lalu gunakan lintas client dan server. Hilangkan `any` pada alur utama secara bertahap.
2. **Selesaikan Custom Map end-to-end**: validasi koordinat dan field, simpan map serta titiknya melalui API/database, tampilkan map tersimpan di lobby, dan pastikan map yang dipilih menjadi sumber soal ketika game dimulai.
3. **Lengkapi API yang kosong**: implementasikan CRUD map dan autocomplete dengan validasi input serta respons error yang konsisten.
4. **Perkuat lifecycle multiplayer**: pertimbangkan penyimpanan/rekonstruksi room, reconnect, validasi bahwa event hanya dilakukan pemain/host yang berwenang, serta pengelolaan room yang ditinggalkan.
5. **Rapikan data dan ketergantungan eksternal**: sediakan fallback yang dapat diprediksi untuk media, gunakan sumber/aset berlisensi sesuai, dan hindari permintaan sinkron eksternal yang memperlambat startup.
6. **Tambah verifikasi perilaku**: uji skor dan normalisasi jawaban, transisi status room/timer, serta CRUD dan validasi map; kemudian jalankan build TypeScript/Next.js.

## Panduan untuk sesi Antigravity

- Mulai dengan membaca implementasi aktual dan mempertahankan bahasa UI Indonesia serta identitas visual yang ada.
- Buat perubahan kecil per alur, lengkapi seluruh call site yang terkait, dan verifikasi dengan build atau tes terarah.
- Bedakan fitur yang benar-benar berjalan dari mock/UI placeholder; jangan membuat klaim fitur selesai hanya dari label layar atau nama berkas.
- Jangan mengubah skema/database atau mengeksekusi seeder destruktif tanpa memahami dampak dan meminta persetujuan bila data berisiko.
- Jangan membaca, menyalin, atau menampilkan nilai rahasia dari `.env`.
