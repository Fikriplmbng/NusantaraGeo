import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { GAME_MODES, type GameMode } from "@/types/game";

interface IncomingSpot {
  city?: unknown;
  province?: unknown;
  country?: unknown;
  lat?: unknown;
  lng?: unknown;
  heading?: unknown;
  pitch?: unknown;
  zoom?: unknown;
  funFact?: unknown;
}

const isValidGameMode = (value: unknown): value is GameMode =>
  typeof value === "string" && (GAME_MODES as readonly string[]).includes(value);

const toFiniteNumber = (value: unknown): number | null => {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

export async function GET(request: NextRequest) {
  try {
    const modeParam = request.nextUrl.searchParams.get("mode");
    const whereClause =
      modeParam && isValidGameMode(modeParam)
        ? { supportedMode: modeParam }
        : undefined;

    const maps = await prisma.customMap.findMany({
      where: whereClause,
      include: {
        _count: {
          select: {
            locations: true,
            anthems: true,
            cultures: true,
          },
        },
      },
      orderBy: [{ isOfficial: "desc" }, { createdAt: "desc" }],
    });

    const formatted = maps.map((map) => {
      let drops = map._count.locations;
      if (map.supportedMode === "ANTHEM") drops = map._count.anthems;
      if (map.supportedMode === "CULTURE") drops = map._count.cultures;

      return {
        id: map.id,
        title: map.title,
        description: map.description,
        supportedMode: map.supportedMode,
        authorName: map.authorName,
        isOfficial: map.isOfficial,
        maxDistanceKm: map.maxDistanceKm,
        drops,
        createdAt: map.createdAt.toISOString(),
      };
    });

    return NextResponse.json({ maps: formatted });
  } catch (err) {
    console.error("GET /api/maps gagal:", err);
    return NextResponse.json(
      { error: "Gagal memuat daftar peta dari database." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const title = typeof body?.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json(
        { error: "Nama peta wajib diisi." },
        { status: 400 }
      );
    }
    if (title.length > 120) {
      return NextResponse.json(
        { error: "Nama peta maksimal 120 karakter." },
        { status: 400 }
      );
    }

    const description =
      typeof body?.description === "string" && body.description.trim()
        ? body.description.trim().slice(0, 400)
        : "Peta kustom buatan komunitas NusantaraGeo.";

    const authorName =
      typeof body?.authorName === "string" && body.authorName.trim()
        ? body.authorName.trim().slice(0, 80)
        : "Kreator NusantaraGeo";

    const supportedMode: GameMode = isValidGameMode(body?.supportedMode)
      ? body.supportedMode
      : "PINPOINTING";

    const parsedMaxDist = toFiniteNumber(body?.maxDistanceKm);
    const maxDistanceKm =
      parsedMaxDist !== null && parsedMaxDist > 0 ? parsedMaxDist : 2500;

    const rawSpots: IncomingSpot[] = Array.isArray(body?.locations)
      ? body.locations
      : Array.isArray(body?.spots)
      ? body.spots
      : [];

    if (
      (supportedMode === "PINPOINTING" || supportedMode === "CITY_COUNTRY") &&
      rawSpots.length === 0
    ) {
      return NextResponse.json(
        { error: "Tambahkan minimal 1 titik lokasi yang valid." },
        { status: 400 }
      );
    }

    const validatedLocations = [];
    for (let i = 0; i < rawSpots.length; i++) {
      const spot = rawSpots[i];
      const city = typeof spot?.city === "string" ? spot.city.trim() : "";
      const province =
        typeof spot?.province === "string" && spot.province.trim()
          ? spot.province.trim()
          : "Indonesia";
      const country =
        typeof spot?.country === "string" && spot.country.trim()
          ? spot.country.trim()
          : "Indonesia";
      const lat = toFiniteNumber(spot?.lat);
      const lng = toFiniteNumber(spot?.lng);

      if (!city) {
        return NextResponse.json(
          { error: `Nama kota pada titik #${i + 1} wajib diisi.` },
          { status: 400 }
        );
      }
      if (lat === null || lat < -90 || lat > 90) {
        return NextResponse.json(
          {
            error: `Latitude pada "${city}" harus berupa angka antara -90 hingga 90.`,
          },
          { status: 400 }
        );
      }
      if (lng === null || lng < -180 || lng > 180) {
        return NextResponse.json(
          {
            error: `Longitude pada "${city}" harus berupa angka antara -180 hingga 180.`,
          },
          { status: 400 }
        );
      }

      const heading = toFiniteNumber(spot?.heading) ?? 0;
      const pitch = toFiniteNumber(spot?.pitch) ?? 0;
      const zoom = toFiniteNumber(spot?.zoom) ?? 1;
      const funFact =
        typeof spot?.funFact === "string" && spot.funFact.trim()
          ? spot.funFact.trim().slice(0, 600)
          : `Titik kustom di ${city}, ${province}.`;

      const acceptedCities = Array.from(
        new Set([city.toLowerCase(), province.toLowerCase()])
      );

      validatedLocations.push({
        city,
        province,
        country,
        lat,
        lng,
        heading,
        pitch,
        zoom,
        acceptedCities,
        funFact,
      });
    }

    const created = await prisma.customMap.create({
      data: {
        title,
        description,
        authorName,
        supportedMode,
        isOfficial: false,
        maxDistanceKm,
        locations:
          validatedLocations.length > 0
            ? { create: validatedLocations }
            : undefined,
      },
      include: {
        _count: {
          select: { locations: true },
        },
      },
    });

    return NextResponse.json(
      {
        map: {
          id: created.id,
          title: created.title,
          description: created.description,
          supportedMode: created.supportedMode,
          authorName: created.authorName,
          isOfficial: created.isOfficial,
          maxDistanceKm: created.maxDistanceKm,
          drops: created._count.locations,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/maps gagal:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan peta kustom ke database." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    let id = request.nextUrl.searchParams.get("id")?.trim() || "";
    if (!id) {
      try {
        const body = await request.json();
        id = typeof body?.id === "string" ? body.id.trim() : "";
      } catch {
        // Tanpa body JSON
      }
    }

    if (!id) {
      return NextResponse.json(
        { error: "ID peta wajib disertakan." },
        { status: 400 }
      );
    }

    const existing = await prisma.customMap.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Peta tidak ditemukan." },
        { status: 404 }
      );
    }
    if (existing.isOfficial) {
      return NextResponse.json(
        { error: "Peta resmi tidak dapat dihapus." },
        { status: 403 }
      );
    }

    await prisma.customMap.delete({ where: { id } });
    return NextResponse.json({ deletedId: id });
  } catch (err) {
    console.error("DELETE /api/maps gagal:", err);
    return NextResponse.json(
      { error: "Gagal menghapus peta kustom." },
      { status: 500 }
    );
  }
}
