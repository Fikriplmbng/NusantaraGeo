// Menghitung jarak antara 2 titik koordinat di permukaan bumi (dalam Kilometer)
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Radius bumi dalam km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

// Konversi jarak ke skor (0 - 5000 poin) ala Geotastic/GeoGuessr
export function calculatePinpointScore(
  distanceKm: number,
  maxDistanceKm: number = 2500
): number {
  if (distanceKm <= 0.05) return 5000; // Tebakan sangat presisi (< 50 meter)
  const score = 5000 * Math.exp(-distanceKm / (maxDistanceKm * 0.25));
  return Math.max(0, Math.round(score));
}

// Alias umum kota & singkatan provinsi di Indonesia
export const COMMON_PLACE_ALIASES: Record<string, string> = {
  jogja: "yogyakarta",
  yogya: "yogyakarta",
  diy: "di yogyakarta",
  "d.i. yogyakarta": "di yogyakarta",
  "daerah istimewa yogyakarta": "di yogyakarta",
  dki: "dki jakarta",
  "d.k.i. jakarta": "dki jakarta",
  jakarta: "jakarta",
  solo: "surakarta",
  "ujung pandang": "makassar",
  "pangkal pinang": "pangkalpinang",
  "tanjung pinang": "tanjungpinang",
  palangkaraya: "palangka raya",
  siantar: "pematangsiantar",
  sumut: "sumatera utara",
  sumbar: "sumatera barat",
  sumsel: "sumatera selatan",
  kepri: "kepulauan riau",
  babel: "kepulauan bangka belitung",
  "bangka belitung": "kepulauan bangka belitung",
  jabar: "jawa barat",
  jateng: "jawa tengah",
  jatim: "jawa timur",
  ntb: "nusa tenggara barat",
  ntt: "nusa tenggara timur",
  kalbar: "kalimantan barat",
  kalteng: "kalimantan tengah",
  kalsel: "kalimantan selatan",
  kaltim: "kalimantan timur",
  kaltara: "kalimantan utara",
  sulut: "sulawesi utara",
  sulteng: "sulawesi tengah",
  sulbar: "sulawesi barat",
  sulsel: "sulawesi selatan",
  sultra: "sulawesi tenggara",
  malut: "maluku utara",
};

// Normalisasi nama kota/provinsi (hapus awalan Kota/Kab./Provinsi, tanda baca, spasi ganda, & terapkan alias)
export function normalizePlaceName(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s.]/gu, " ")
    .replace(/\b(kota|kabupaten|kab\.?|provinsi|prov\.?)\s+/gi, " ")
    .replace(/\./g, "")
    .replace(/\s+/g, " ")
    .trim();

  return COMMON_PLACE_ALIASES[cleaned] || cleaned;
}

export interface CityProvinceScoreResult {
  matchType: "CITY" | "PROVINCE" | "WRONG";
  isCorrect: boolean;
  score: number;
}

// Perhitungan skor khusus mode Kota & Provinsi:
// - Kota tepat: dasar 3500 + bonus kecepatan hingga 1500 (maks 5000)
// - Provinsi tepat: dasar 2000 + bonus kecepatan hingga 1000 (maks 3000)
// - Format "Kota, Provinsi" juga didukung (misal: "Bukittinggi, Sumatera Barat")
export function calculateCityProvinceScore(
  userAnswer: string,
  city: string,
  province: string,
  acceptedCities: string[],
  timeLeftSec: number,
  totalRoundSec: number
): CityProvinceScoreResult {
  const raw = userAnswer.trim();
  if (!raw) return { matchType: "WRONG", isCorrect: false, score: 0 };

  const candidates = raw
    .split(",")
    .map((part) => normalizePlaceName(part))
    .filter(Boolean);
  const fullNormalized = normalizePlaceName(raw);
  if (fullNormalized && !candidates.includes(fullNormalized)) {
    candidates.unshift(fullNormalized);
  }

  const normalizedCity = normalizePlaceName(city);
  const normalizedProvince = normalizePlaceName(province);

  // Kumpulkan alias kota (kecuali yang identik dengan nama provinsi agar dibedakan skornya)
  const cityAliasSet = new Set<string>([normalizedCity]);
  for (const ans of acceptedCities) {
    const norm = normalizePlaceName(ans);
    if (norm && norm !== normalizedProvince) {
      cityAliasSet.add(norm);
    }
  }
  // Khusus DKI Jakarta / Gorontalo yang nama kota & provinsi bisa beririsan
  if (normalizedProvince === "dki jakarta") {
    cityAliasSet.add("jakarta");
  }

  const speedRatio =
    totalRoundSec === 0 ? 1 : Math.max(0, Math.min(1, timeLeftSec / totalRoundSec));

  // Prioritas 1: Kecocokan Kota
  const isCityMatch = candidates.some((c) => cityAliasSet.has(c));
  if (isCityMatch) {
    const score = totalRoundSec === 0 ? 5000 : Math.round(3500 + 1500 * speedRatio);
    return { matchType: "CITY", isCorrect: true, score };
  }

  // Prioritas 2: Kecocokan Provinsi (skor parsial)
  const isProvinceMatch = candidates.some((c) => c === normalizedProvince);
  if (isProvinceMatch) {
    const score = totalRoundSec === 0 ? 3000 : Math.round(2000 + 1000 * speedRatio);
    return { matchType: "PROVINCE", isCorrect: true, score };
  }

  return { matchType: "WRONG", isCorrect: false, score: 0 };
}

// Perhitungan skor untuk mode Tebak Anthem dan Budaya berdasarkan kecepatan waktu
export function calculateTextAnswerScore(
  userAnswer: string,
  acceptedAnswers: string[],
  timeLeftSec: number,
  totalRoundSec: number
): { isCorrect: boolean; score: number } {
  const normalizedInput = normalizePlaceName(userAnswer);
  if (!normalizedInput) return { isCorrect: false, score: 0 };

  const isCorrect = acceptedAnswers.some(
    (ans) => normalizePlaceName(ans) === normalizedInput
  );

  if (!isCorrect) return { isCorrect: false, score: 0 };
  if (totalRoundSec === 0) return { isCorrect: true, score: 5000 }; // Mode tanpa batas waktu

  // Skor dasar 3000 + bonus kecepatan hingga 2000 poin
  const speedRatio = Math.max(0, Math.min(1, timeLeftSec / totalRoundSec));
  const score = Math.round(3000 + 2000 * speedRatio);
  return { isCorrect: true, score };
}
