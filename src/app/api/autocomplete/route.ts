import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { INDONESIA_LOCATIONS } from "@/data/indonesia-locations";
import { normalizePlaceName } from "@/lib/scoring";
import type { AutocompleteItem } from "@/types/game";

interface SearchableEntry extends AutocompleteItem {
  searchKeys: string[];
}

const MAX_LIMIT = 15;

function buildStaticCatalog(): Map<string, SearchableEntry> {
  const entries = new Map<string, SearchableEntry>();

  for (const loc of INDONESIA_LOCATIONS) {
    const provKey = `PROV|${loc.province.toLowerCase()}`;
    if (!entries.has(provKey)) {
      const provAliases = (loc.aliases || []).filter(
        (a) => normalizePlaceName(a) === normalizePlaceName(loc.province)
      );
      entries.set(provKey, {
        label: loc.province,
        value: loc.province,
        type: "PROVINCE",
        province: loc.province,
        searchKeys: Array.from(
          new Set([
            loc.province.toLowerCase(),
            normalizePlaceName(loc.province),
            ...provAliases.map((a) => a.toLowerCase()),
          ])
        ),
      });
    }

    const cityKey = `CITY|${loc.city.toLowerCase()}|${loc.province.toLowerCase()}`;
    if (!entries.has(cityKey)) {
      entries.set(cityKey, {
        label: `${loc.city}, ${loc.province}`,
        value: `${loc.city}, ${loc.province}`,
        type: "CITY",
        province: loc.province,
        city: loc.city,
        searchKeys: Array.from(
          new Set([
            loc.city.toLowerCase(),
            normalizePlaceName(loc.city),
            loc.province.toLowerCase(),
            normalizePlaceName(loc.province),
            `${loc.city.toLowerCase()}, ${loc.province.toLowerCase()}`,
            ...(loc.aliases || []).map((a) => a.toLowerCase()),
          ])
        ),
      });
    }
  }

  return entries;
}

export async function GET(request: NextRequest) {
  const rawQuery = request.nextUrl.searchParams.get("q") || "";
  const query = rawQuery.trim().toLowerCase();
  const normalizedQuery = normalizePlaceName(rawQuery);
  const limitParam = parseInt(request.nextUrl.searchParams.get("limit") || "8", 10);
  const limit = Number.isFinite(limitParam)
    ? Math.max(1, Math.min(MAX_LIMIT, limitParam))
    : 8;

  const catalog = buildStaticCatalog();

  // Gabungkan data kota/provinsi terbaru dari PostgreSQL (termasuk lokasi hasil db:expand / custom map)
  try {
    const dbLocations = await prisma.locationQuestion.findMany({
      select: { city: true, province: true, acceptedCities: true },
      distinct: ["city", "province"],
      take: 2000,
    });

    for (const loc of dbLocations) {
      const provKey = `PROV|${loc.province.toLowerCase()}`;
      if (!catalog.has(provKey)) {
        catalog.set(provKey, {
          label: loc.province,
          value: loc.province,
          type: "PROVINCE",
          province: loc.province,
          searchKeys: [loc.province.toLowerCase(), normalizePlaceName(loc.province)],
        });
      }

      const cityKey = `CITY|${loc.city.toLowerCase()}|${loc.province.toLowerCase()}`;
      if (!catalog.has(cityKey)) {
        catalog.set(cityKey, {
          label: `${loc.city}, ${loc.province}`,
          value: `${loc.city}, ${loc.province}`,
          type: "CITY",
          province: loc.province,
          city: loc.city,
          searchKeys: Array.from(
            new Set([
              loc.city.toLowerCase(),
              normalizePlaceName(loc.city),
              loc.province.toLowerCase(),
              normalizePlaceName(loc.province),
              `${loc.city.toLowerCase()}, ${loc.province.toLowerCase()}`,
              ...(loc.acceptedCities || []).map((a) => a.toLowerCase()),
            ])
          ),
        });
      }
    }
  } catch {
    // Tetap gunakan katalog statis 38 provinsi bila database tidak terjangkau
  }

  const allEntries = Array.from(catalog.values());

  if (!query) {
    // Tanpa query, tampilkan saran provinsi & kota populer
    const defaults = allEntries.slice(0, limit).map(({ searchKeys: _sk, ...item }) => item);
    return NextResponse.json({ results: defaults });
  }

  const scored = allEntries
    .map((entry) => {
      const mainText = (entry.city || entry.province).toLowerCase();
      let rank = 999;

      if (mainText === query || mainText === normalizedQuery) {
        rank = 0;
      } else if (
        mainText.startsWith(query) ||
        (normalizedQuery && mainText.startsWith(normalizedQuery))
      ) {
        rank = entry.type === "CITY" ? 1 : 2;
      } else if (
        entry.searchKeys.some(
          (k) => k === query || (normalizedQuery && k === normalizedQuery)
        )
      ) {
        rank = 3;
      } else if (
        entry.searchKeys.some(
          (k) =>
            k.startsWith(query) ||
            (normalizedQuery && k.startsWith(normalizedQuery))
        )
      ) {
        rank = 4;
      } else if (
        mainText.includes(query) ||
        (normalizedQuery && mainText.includes(normalizedQuery))
      ) {
        rank = 5;
      } else if (
        entry.searchKeys.some(
          (k) =>
            k.includes(query) ||
            (normalizedQuery && k.includes(normalizedQuery))
        )
      ) {
        rank = 6;
      }

      return { entry, rank };
    })
    .filter((item) => item.rank < 999)
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return a.entry.label.localeCompare(b.entry.label, "id");
    })
    .slice(0, limit)
    .map(({ entry: { searchKeys: _sk, ...item } }) => item);

  return NextResponse.json({ results: scored });
}
