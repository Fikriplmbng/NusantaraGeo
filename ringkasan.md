# NusantaraGeo — Spesifikasi Arsitektur & Konteks Pengembangan

## 1. Ringkasan Proyek
**NusantaraGeo** adalah game edukasi geografi dan budaya Indonesia berbasis web (*multiplayer* & *singleplayer* real-time) yang memadukan identitas visual **GeoGuessr** (tema kosmik gelap, *sidebar* lobi publik aktif, *daily challenge*) dengan sistem kontrol dan tata letak **Geotastic** (*Quick Play*, kartu mode berwarna tegas, panel lobi *Advanced Settings* dengan preset, serta dukungan pemain lokal bergantian di satu perangkat).

---

## 2. Tech Stack & Dependensi Utama
- **Framework Frontend:** Next.js (App Router, TypeScript), React, Tailwind CSS, `lucide-react`
- **Real-Time & Custom Server:** Node.js HTTP Server (`server.ts`) + `socket.io` & `socket.io-client`
- **Database & ORM:** PostgreSQL + Prisma (`@prisma/client`)
- **Peta & Navigasi:**
  - Google Maps JavaScript API / Street View 360° (`@googlemaps/js-api-loader`)
  - Leaflet.js (`leaflet`) dengan *Official Google Road Tiles* (`https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}`)
- **Sumber Konten & Media Internet (Tanpa API Key Tambahan):**
  - **Wikipedia Indonesia REST & PageImages API:** Koordinat jalan raya, ringkasan edukasi, dan foto budaya resolusi tinggi (`800px`).
  - **Wikimedia Commons API:** Pencarian aset media & audio cadangan.
  - **YouTube Search + oEmbed + IFrame API:** Streaming audio lagu daerah tanpa menampilkan judul video, dilengkapi cadangan **Web Audio API Synthesizer** jika offline.

---

## 3. Struktur Direktori Proyek
```text
NusantaraGeo/
├── server.ts                                    # Custom Next.js + Socket.io server, auto-sync media & game loop
├── prisma/
│   └── schema.prisma                            # Skema PostgreSQL (LocationQuestion, AnthemQuestion, CultureQuestion)
└── src/
    ├── app/
    │   ├── page.tsx                             # Halaman Utama (Hybrid GeoGuessr/Geotastic, Live Rooms, 5 Mode Tiles)
    │   ├── map-builder/
    │   │   └── page.tsx                         # Editor titik koordinat peta kustom
    │   └── room/
    │       └── [roomCode]/
    │           └── page.tsx                     # Manajemen state Lobi (WAITING), Gameplay (IN_PROGRESS), & Summary
    ├── components/
    │   ├── lobby/
    │   │   ├── HostSettingsPanel.tsx            # Panel Advanced Settings, Global/User Presets, Map Picker, 3-Column Config
    │   │   └── PlayerList.tsx                   # Daftar pemain online/lokal, salin kode room, tombol START GAME
    │   ├── game-modes/
    │   │   ├── StreetViewCanvas.tsx             # Kanvas Google Street View 360° + kontrol kamera & penangkal inversi warna
    │   │   ├── LeafletMiniMap.tsx               # Mini-map tebakan interaktif (expand/pin) berbasis Leaflet
    │   │   ├── AnthemPlayer.tsx                 # Pemutar audio YouTube tersembunyi + Web Audio Synthesizer + petunjuk lirik
    │   │   └── CultureViewer.tsx                # Penampil foto budaya internet + petunjuk bertahap + pilihan provinsi
    │   └── shared/
    │       ├── GameHUD.tsx                      # HUD ronde, timer hitung mundur, skor, dan indikator mode/kamera
    │       ├── RoundSummaryModal.tsx            # Modal hasil ronde, fakta Wikipedia, klasemen skor, dan tombol lanjut
    │       └── RoundSummaryMap.tsx              # Peta Leaflet perbandingan titik asli vs tebakan pemain (garis putus-putus)
    └── lib/
        ├── scoring.ts                           # Kalkulasi jarak Haversine, skor Pinpoint, dan skor jawaban teks
        └── socket-client.ts                     # Singleton client Socket.io
```

---

## 4. Mode Permainan & Mekanika Penilaian

| Mode ID | Nama Tampilan | Mekanisme Gameplay | Sumber Soal & Penilaian |
| :--- | :--- | :--- | :--- |
| `PINPOINTING` | **Pinpointing 360°** | Eksplorasi Street View 360° dan menaruh pin pada `LeafletMiniMap`. | PostgreSQL (`LocationQuestion`) + Wikipedia. Skor dihitung dari jarak Haversine (`calculatePinpointScore`). |
| `CITY_COUNTRY` | **Kota & Provinsi** | Eksplorasi Street View 360° lalu mengetik nama kota atau provinsi. | PostgreSQL (`LocationQuestion`). Skor berbasis kecocokan alias kota/provinsi + bonus waktu. |
| `ANTHEM` | **Lagu & Anthem** | Mendengarkan audio lagu daerah/nasional dari YouTube atau Synthesizer lalu menebak provinsi/judul lagu. | YouTube oEmbed + Wikipedia (`enrichedAnthems`). Skor berbasis kecocokan alias + sisa waktu. |
| `CULTURE` | **Budaya Nusantara** | Menganalisis foto warisan budaya dari internet + petunjuk bertahap lalu menebak provinsi/nama budaya. | Wikipedia PageImages 800px & Wikimedia (`enrichedCultures`). Skor berbasis kecocokan alias. |
| `NMPZ_MODE` | **NMPZ Hardcore** | Varian `PINPOINTING` dengan `cameraControl: "NMPZ"` (*No Move, Pan, Zoom* terkunci total). | Sama dengan `PINPOINTING` dengan penguncian kontrol panorama Street View. |

---

## 5. Kontrak Event Socket.io (`server.ts`)

### Client $\rightarrow$ Server
- `get_lobby_overview`: Meminta jumlah pemain online (`io.engine.clientsCount`) dan daftar room berstatus `WAITING`.
- `join_room` `{ roomCode, nickname, initialMode }`: Bergabung atau membuat room baru dengan mode awal sesuai kartu yang diklik di Home Page.
- `add_local_player` `{ roomCode, nickname }`: Menambahkan slot pemain lokal (`isLocal: true`) di sisi Host untuk bermain bergantian pada satu perangkat.
- `remove_local_player` `{ roomCode, playerId }`: Menghapus slot pemain lokal.
- `update_settings` `{ roomCode, newSettings }`: Sinkronisasi real-time perubahan peta, mode, timer, jumlah ronde, dan kontrol kamera dari Host ke seluruh pemain.
- `start_game` `{ roomCode }`: Mengacak bank soal sesuai `gameMode` dan `totalRounds`, mereset skor, dan memulai timer ronde.
- `submit_guess` `{ roomCode, payload }`: Mengirim tebakan koordinat `{ lat, lng }` atau teks `{ answer }`. Jika seluruh pemain online sudah menjawab, timer dihentikan dan status berubah ke `ROUND_SUMMARY`.
- `next_round` `{ roomCode }`: Melanjutkan ke ronde berikutnya atau mengakhiri sesi ke status `FINISHED`.

### Server $\rightarrow$ Client
- `lobby_overview` `{ onlinePlayers, openRooms }`: Pembaruan daftar lobi terbuka di Home Page.
- `room_state` `RoomState`: Objek lengkap status room, daftar pemain, pengaturan, dan daftar soal aktif (tanpa menyertakan referensi `timerInterval`).
- `timer_tick` `number`: Detak sisa waktu setiap 1 detik (`timeLeft`).

---

## 6. Aturan Teknis & Solusi Bug Kritis (Wajib Dipertahankan)

1. **Pencegahan `ReferenceError: window is not defined` pada Leaflet (Next.js SSR):**
   - Seluruh komponen yang menggunakan `leaflet` (`LeafletMiniMap` dan `RoundSummaryMap`) **wajib** di-import menggunakan `dynamic(() => import(...), { ssr: false })`.
   - Di dalam file komponen peta, jangan melakukan top-level `import L from "leaflet"`. Gunakan `const L = (await import("leaflet")).default;` di dalam `useEffect`.
2. **Penangkal Warna Negatif WebGL Street View (`StreetViewCanvas.tsx`):**
   - Browser berbasis Chromium dengan fitur *Force Dark Mode* membalikkan warna kanvas WebGL pada tingkat *compositor*.
   - Pertahankan pembungkus kanvas terisolasi dengan tiga mode filter yang dapat dipilih pemain lewat HUD kiri atas:
     - `ANTI_INVERT` (Default): `filter: invert(100%) hue-rotate(180deg)`
     - `BLEND_FIX`: `filter: hue-rotate(180deg)` + `mix-blend-mode: difference`
     - `RAW`: `filter: none`
3. **Pemutar Audio YouTube Anti-Spoiler (`AnthemPlayer.tsx`):**
   - Elemen `<iframe>` YouTube menggunakan domain `https://www.youtube-nocookie.com/embed/{videoId}?enablejsapi=1&autoplay=1&controls=0` dan ditempatkan di luar area pandang (`opacity-0 pointer-events-none absolute -top-40 -left-40`) agar judul video tidak membocorkan jawaban.
   - Kontrol pemutaran dikirim melalui `iframe.contentWindow.postMessage` (`playVideo` / `pauseVideo`), dan otomatis beralih ke Web Audio API Synthesizer jika `youtubeVideoId` kosong.
4. **Pemuatan Gambar Eksternal Wikipedia/Wikimedia (`CultureViewer.tsx`):**
   - Tag `<img>` untuk foto budaya wajib menyertakan atribut `referrerPolicy="no-referrer"` dan handler `onError` agar gambar resolusi tinggi dari Wikimedia dapat dimuat tanpa blokir *hotlink* di `localhost`.

---

## 7. Konfigurasi Environment & Menjalankan Server

### Variabel `.env`
```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/nusantarageo?schema=public"
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="YOUR_GOOGLE_MAPS_API_KEY"
PORT=3000
```

### Perintah Pengembangan
```bash
# Sinkronisasi skema Prisma ke PostgreSQL
npx prisma generate
npx prisma db push

# Jalankan custom server Next.js + Socket.io
npm run dev
```
