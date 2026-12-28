import { PrismaClient, GameMode, AnthemOriginType, CultureCategory } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Memulai proses seeding database NusantaraGeo...');

  const dataPath = path.join(__dirname, 'data', 'dummy-dataset.json');
  const rawData = fs.readFileSync(dataPath, 'utf-8');
  const dataset = JSON.parse(rawData);

  // Bersihkan data lama agar tidak duplikat saat dijalankan ulang
  await prisma.room.deleteMany();
  await prisma.locationQuestion.deleteMany();
  await prisma.anthemQuestion.deleteMany();
  await prisma.cultureQuestion.deleteMany();
  await prisma.customMap.deleteMany();

  for (const mapItem of dataset.maps) {
    const createdMap = await prisma.customMap.create({
      data: {
        id: mapItem.id,
        title: mapItem.title,
        description: mapItem.description,
        supportedMode: mapItem.supportedMode as GameMode,
        isOfficial: mapItem.isOfficial,
        maxDistanceKm: mapItem.maxDistanceKm,
      },
    });

    if (mapItem.locations && mapItem.locations.length > 0) {
      await prisma.locationQuestion.createMany({
        data: mapItem.locations.map((loc: any) => ({
          mapId: createdMap.id,
          lat: loc.lat,
          lng: loc.lng,
          heading: loc.heading,
          pitch: loc.pitch,
          zoom: loc.zoom,
          country: loc.country,
          province: loc.province,
          city: loc.city,
          acceptedCities: loc.acceptedCities,
          funFact: loc.funFact,
        })),
      });
    }

    if (mapItem.anthems && mapItem.anthems.length > 0) {
      await prisma.anthemQuestion.createMany({
        data: mapItem.anthems.map((ant: any) => ({
          mapId: createdMap.id,
          title: ant.title,
          audioUrl: ant.audioUrl,
          originType: ant.originType as AnthemOriginType,
          correctRegion: ant.correctRegion,
          acceptedAliases: ant.acceptedAliases,
          funFact: ant.funFact,
        })),
      });
    }

    if (mapItem.cultures && mapItem.cultures.length > 0) {
      await prisma.cultureQuestion.createMany({
        data: mapItem.cultures.map((cul: any) => ({
          mapId: createdMap.id,
          imageUrl: cul.imageUrl,
          category: cul.category as CultureCategory,
          objectName: cul.objectName,
          province: cul.province,
          acceptedAliases: cul.acceptedAliases,
          description: cul.description,
        })),
      });
    }

    console.log(`✅ Map berhasil dimuat: "${createdMap.title}"`);
  }

  console.log('🚀 Seeding selesai! Database siap digunakan.');
}

main()
  .catch((e) => {
    console.error('❌ Terjadi kesalahan saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });