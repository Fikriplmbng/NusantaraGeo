/**
 * Script non-destruktif untuk memperluas drop location Indonesia hingga target (default: 1000 titik)
 * menggunakan koordinat nyata dari Wikipedia Indonesia API (kota, kabupaten, kecamatan, & ikon wisata).
 *
 * Cara menjalankan:
 *   npm run db:expand
 *   atau: npx tsx scripts/expand-locations.ts --target=1000
 */
import "../src/lib/load-env";
import { prisma } from "../src/lib/prisma";
import { calculateHaversineDistance } from "../src/lib/scoring";

const MAP_ID = "map-id-jelajah-nusantara";
const TARGET_ARG = process.argv.find((a) => a.startsWith("--target="));
const TARGET_COUNT = Math.max(
  100,
  Math.min(2000, parseInt(TARGET_ARG?.split("=")[1] || "1000", 10) || 1000)
);

const PROVINCES = [
  "Aceh", "Sumatera Utara", "Sumatera Barat", "Riau", "Kepulauan Riau",
  "Jambi", "Sumatera Selatan", "Kepulauan Bangka Belitung", "Bengkulu", "Lampung",
  "DKI Jakarta", "Banten", "Jawa Barat", "Jawa Tengah", "DI Yogyakarta", "Jawa Timur",
  "Bali", "Nusa Tenggara Barat", "Nusa Tenggara Timur",
  "Kalimantan Barat", "Kalimantan Tengah", "Kalimantan Selatan", "Kalimantan Timur", "Kalimantan Utara",
  "Sulawesi Utara", "Gorontalo", "Sulawesi Tengah", "Sulawesi Barat", "Sulawesi Selatan", "Sulawesi Tenggara",
  "Maluku", "Maluku Utara",
  "Papua Barat", "Papua Barat Daya", "Papua", "Papua Tengah", "Papua Pegunungan", "Papua Selatan",
];

const isInsideIndonesia = (lat: number, lng: number) =>
  lat >= -11.2 && lat <= 6.2 && lng >= 94.8 && lng <= 141.1;

async function fetchCategoryPages(categoryTitle: string, province: string) {
  const results: Array<{
    city: string;
    province: string;
    lat: number;
    lng: number;
    funFact: string;
  }> = [];

  let gcmcontinue = "";
  let pagesFetched = 0;

  while (pagesFetched < 3) {
    const params = new URLSearchParams({
      action: "query",
      generator: "categorymembers",
      gcmtitle: categoryTitle,
      gcmnamespace: "0",
      gcmlimit: "50",
      prop: "coordinates|extracts",
      exintro: "1",
      explaintext: "1",
      exsentences: "2",
      format: "json",
    });
    if (gcmcontinue) params.set("gcmcontinue", gcmcontinue);

    const res = await fetch(`https://id.wikipedia.org/w/api.php?${params}`, {
      headers: { "User-Agent": "NusantaraGeoEduGame/1.0" },
    });
    if (!res.ok) break;

    const data = await res.json();
    const pages = data?.query?.pages;
    if (pages) {
      for (const page of Object.values(pages) as any[]) {
        const coord = page?.coordinates?.[0];
        if (!coord || typeof coord.lat !== "number" || typeof coord.lon !== "number") {
          continue;
        }
        if (!isInsideIndonesia(coord.lat, coord.lon)) continue;

        const cleanCity = String(page.title || "")
          .replace(/^(Kota|Kabupaten|Kecamatan)\s+/i, "")
          .split(",")[0]
          .trim();
        if (!cleanCity || cleanCity.length < 3) continue;

        const extract = typeof page.extract === "string" ? page.extract.trim() : "";
        const funFact =
          extract || `Wilayah ${cleanCity}, Provinsi ${province}, Indonesia.`;

        results.push({
          city: cleanCity,
          province,
          lat: Number(coord.lat.toFixed(5)),
          lng: Number(coord.lon.toFixed(5)),
          funFact,
        });
      }
    }

    gcmcontinue = data?.continue?.gcmcontinue || "";
    if (!gcmcontinue) break;
    pagesFetched++;
  }

  return results;
}

async function main() {
  await prisma.customMap.upsert({
    where: { id: MAP_ID },
    update: {},
    create: {
      id: MAP_ID,
      title: "Jelajah Kota & Landmark Nusantara",
      description:
        "Kumpulan titik koordinat ikonik dari 38 provinsi di Indonesia untuk mode Pinpointing dan Tebak Kota.",
      supportedMode: "PINPOINTING",
      isOfficial: true,
      maxDistanceKm: 2500,
    },
  });

  const existing = await prisma.locationQuestion.findMany({
    where: { mapId: MAP_ID },
    select: { city: true, province: true, lat: true, lng: true },
  });

  const existingNames = new Set(
    existing.map(
      (e) => `${e.city.trim().toLowerCase()}|${e.province.trim().toLowerCase()}`
    )
  );
  const coordsList = existing.map((e) => ({ lat: e.lat, lng: e.lng }));

  let added = 0;
  console.log(
    `🌍 Mulai memperluas database dari ${existing.length} menuju target ${TARGET_COUNT} lokasi...`
  );

  for (const province of PROVINCES) {
    if (existing.length + added >= TARGET_COUNT) break;

    const categories = [
      `Kategori:Kabupaten_di_${province.replace(/ /g, "_")}`,
      `Kategori:Kota_di_${province.replace(/ /g, "_")}`,
      `Kategori:Kecamatan_di_${province.replace(/ /g, "_")}`,
    ];

    for (const cat of categories) {
      if (existing.length + added >= TARGET_COUNT) break;
      try {
        const candidates = await fetchCategoryPages(cat, province);
        const toInsert = [];

        for (const item of candidates) {
          if (existing.length + added + toInsert.length >= TARGET_COUNT) break;
          const nameKey = `${item.city.toLowerCase()}|${item.province.toLowerCase()}`;
          if (existingNames.has(nameKey)) continue;

          // Hindari titik yang terlalu berdekatan (< 2 km)
          const tooClose = coordsList.some(
            (c) => calculateHaversineDistance(c.lat, c.lng, item.lat, item.lng) < 2
          );
          if (tooClose) continue;

          existingNames.add(nameKey);
          coordsList.push({ lat: item.lat, lng: item.lng });

          toInsert.push({
            mapId: MAP_ID,
            lat: item.lat,
            lng: item.lng,
            heading: Math.floor(Math.random() * 360),
            pitch: 0,
            zoom: 1,
            country: "Indonesia",
            province: item.province,
            city: item.city,
            acceptedCities: Array.from(
              new Set([item.city.toLowerCase(), item.province.toLowerCase()])
            ),
            funFact: item.funFact.slice(0, 500),
          });
        }

        if (toInsert.length > 0) {
          await prisma.locationQuestion.createMany({ data: toInsert });
          added += toInsert.length;
          console.log(
            `  + ${toInsert.length} titik dari ${cat} (Total: ${existing.length + added})`
          );
        }
      } catch (err) {
        console.warn(`  ! Lewati ${cat}:`, err instanceof Error ? err.message : err);
      }
    }
  }

  const finalCount = await prisma.locationQuestion.count({ where: { mapId: MAP_ID } });
  console.log(`✅ Selesai! Total lokasi sekarang: ${finalCount} titik (ditambah ${added}).`);
}

main()
  .catch((err) => {
    console.error("❌ Gagal memperluas lokasi:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
