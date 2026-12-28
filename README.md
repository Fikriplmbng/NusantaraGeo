# NusantaraGeo `v1.1`

**NusantaraGeo** adalah game edukasi geografi dan budaya Indonesia berbasis web (*multiplayer* & *singleplayer* real-time) bertema **Archipelago Atlas** (navy samudra `#0A1628`, emas kompas `#E8B84B`, zamrud tropis `#1FA87A`, terracotta `#D95F3B`, tipografi `Space Grotesk` + `Plus Jakarta Sans` + `JetBrains Mono`). Pemain dapat membuat atau bergabung ke room multiplayer, menjelajahi lokasi Street View 360° di seluruh **38 provinsi Indonesia**, menebak kota/provinsi, lagu daerah, dan warisan budaya, lalu membandingkan skor dan fakta edukasi.

> **Rilis `v1.1`:** Dua mode game utama — **Pinpointing 360°** (kompas interaktif, pengaturan `LOCK`/`ALLOW_CHANGE`, tombol Google Maps) dan **Kota & Provinsi** (API autocomplete, skor bertingkat kota/provinsi, sistem 3 nyawa/streak, timer otoritatif `roundEndsAt`) — telah diuji end-to-end (solo & multiplayer) di browser.

---

## Fitur Utama

- **Beranda & Lobi Real-Time**: Atur nickname lokal, buat room baru, gabung lewat kode room, dan lihat daftar room aktif secara langsung melalui Socket.IO.
- **4 Mode Permainan + Varian NMPZ**:
  - **Pinpointing 360° (`PINPOINTING`)**: Eksplorasi Google Street View 360° dan taruh pin pada mini-map Leaflet. Skor dihitung dari jarak Haversine.
  - **Kota & Provinsi (`CITY_COUNTRY`)**: Tebak nama kota atau provinsi dari lokasi Street View dengan bonus kecepatan waktu.
  - **Lagu & Anthem (`ANTHEM`)**: Tebak asal lagu daerah/nasional menggunakan audio YouTube anti-spoiler dengan cadangan Web Audio Synthesizer.
  - **Budaya Nusantara (`CULTURE`)**: Tebak rumah adat, pakaian tradisional, alat musik, dan warisan budaya dari foto Wikipedia/Wikimedia beserta petunjuk bertahap.
  - **Kontrol Kamera**: `NORMAL`, `NO_MOVE`, dan `NMPZ` (*No Move, Pan, Zoom*).
- **Map Builder End-to-End**: Buat, validasi koordinat, simpan, mainkan, dan hapus peta kustom langsung ke PostgreSQL melalui REST API `/api/maps` dan `MapSelectorModal` di lobby.
- **Pengalaman Bermain & Hasil Layar Penuh**:
  - Shortcut keyboard ala GeoGuessr:
    - `W` / `A` / `S` / `D` — bergerak/berputar di Street View
    - `N` — menghadap lurus ke Utara
    - `Z` — kembali ke posisi dan sudut pandang awal ronde
    - `Tab` — menukar tampilan Street View ↔ Peta Tebakan (full map)
    - `Space` — mengirim tebakan (*submit guess*)
    - `Escape` — membuka/menutup panel kiri (daftar pemain, skor sementara, dan menu keluar room)
  - **Auto-Submit Saat Waktu Habis**: Pin/tebakan terakhir pemain otomatis dinilai ketika timer habis.
  - **Hasil Ronde & Skor Akhir Full-Screen**: Menampilkan peta perbandingan semua ronde dengan warna pin berbeda tiap pemain, rincian skor per ronde (`R1..Rn`), indikator ronde terjawab (`X/Y`), rata-rata waktu tebak, serta tombol **Main Lagi** untuk Host.
- **Cakupan Lokasi Nusantara**: Dataset bawaan berisi **122 titik lokasi** dari seluruh **38 provinsi Indonesia** (Sabang sampai Merauke) dan dilengkapi skrip non-destruktif `npm run db:expand` untuk memperluas hingga 1.000 titik.

---

## Teknologi

- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide React
- **Real-Time Server**: Custom Node.js HTTP Server + Socket.IO
- **Database & ORM**: PostgreSQL + Prisma
- **Peta & Street View**: Google Maps JavaScript API & Leaflet.js (Google Road Tiles)
- **Sumber Media Eksternal**: Wikipedia Indonesia REST & PageImages API, Wikimedia Commons API, YouTube oEmbed & IFrame API

---

## Struktur Proyek Penting

```text
NusantaraGeo/
├── server.ts                         # Custom Next.js + Socket.IO server & game loop
├── prisma/
│   ├── schema.prisma                 # Skema PostgreSQL (CustomMap, Location, Anthem, Culture, Room)
│   ├── seed.ts                       # Seeder dataset awal (destruktif terhadap data lama)
│   └── data/dummy-dataset.json       # Bank data awal
├── scripts/
│   └── expand-locations.ts           # Perluasan lokasi non-destruktif via Wikipedia API
└── src/
    ├── app/
    │   ├── page.tsx                  # Beranda & daftar room aktif
    │   ├── map-builder/page.tsx      # Editor & daftar peta kustom
    │   ├── room/[roomCode]/page.tsx  # Lobby, gameplay, shortcut, & layar hasil
    │   └── api/
    │       ├── maps/route.ts         # CRUD API Custom Map (GET, POST, DELETE)
    │       └── autocomplete/route.ts # Placeholder endpoint autocomplete
    ├── components/
    │   ├── game-modes/               # StreetViewCanvas, LeafletMiniMap, AnthemPlayer, CultureViewer
    │   ├── lobby/                    # HostSettingsPanel, PlayerList, MapSelectorModal
    │   └── shared/                   # GameHUD, RoundSummaryModal, RoundSummaryMap
    ├── data/indonesia-locations.ts   # Dataset 122 titik di 38 provinsi
    ├── lib/                          # prisma, scoring (Haversine), socket-client, load-env
    └── types/game.ts                 # Kontrak tipe bersama client & server
```

---

## Cara Menjalankan di Lokal

### 1. Instalasi Dependency
```bash
npm install
```

### 2. Konfigurasi `.env`
Buat file `.env` di root proyek:
```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/nusantarageo?schema=public"
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="YOUR_GOOGLE_MAPS_API_KEY"
NEXT_PUBLIC_SOCKET_URL="http://localhost:3000"
PORT=3000
```

> Jangan pernah meng-commit file `.env` ke repositori.

### 3. Sinkronisasi Database
```bash
npx prisma generate
npm run db:push
```

Opsional — untuk memperluas titik lokasi secara non-destruktif hingga 1.000 titik (membutuhkan koneksi internet):
```bash
npm run db:expand
```

> **Perhatian:** `npm run db:seed` akan menghapus data room, soal, dan peta lama sebelum mengisi ulang.

### 4. Jalankan Server Pengembangan
```bash
npm run dev
```
Buka `http://localhost:3000` di browser.

---

## Perintah Tersedia

| Perintah | Keterangan |
| :--- | :--- |
| `npm run dev` | Menjalankan custom server Next.js + Socket.IO dalam mode dev |
| `npm run build` | `prisma generate` lalu build produksi Next.js |
| `npm run start` | Menjalankan server produksi |
| `npm run db:push` | Sinkronisasi skema Prisma ke PostgreSQL |
| `npm run db:expand` | Menambah lokasi Indonesia dari Wikipedia secara non-destruktif |
| `npm run db:seed` | Mengisi ulang database dari `prisma/data/dummy-dataset.json` |
| `npm run db:studio` | Membuka Prisma Studio |

---

## Status Pengembangan & Catatan Dokumentasi (`Context7`)

- Referensi dokumentasi pustaka utama (**Next.js App Router**, **Socket.IO**, **Prisma**, **Leaflet**, dan **Google Maps JavaScript API**) dapat ditelusuri ulang menggunakan **Context7** saat melanjutkan pengembangan fitur berikutnya.
- `src/store/useGameStore.ts` masih berupa placeholder untuk pengembangan lanjutan (`v1.2+`).
- Mode `ANTHEM` dan `CULTURE` saat ini masih memakai data hasil sinkronisasi startup in-memory; integrasi penuh ke PostgreSQL berdasarkan `mapId` dijadwalkan di `v1.2`.
- Kartu *Daily Challenge* dan streak di beranda masih berupa elemen UI tanpa penyimpanan progres akun.
- Data room aktif saat ini dikelola di memori server (`Map`), belum dipersistensi penuh ke tabel `Room` Prisma.

---

© 2026 **NusantaraGeo** — Hak Cipta milik **Muhammad Fikri Palembang**.
