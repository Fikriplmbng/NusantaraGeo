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

// Perhitungan skor untuk mode Tebak Kota, Anthem, dan Budaya berdasarkan kecepatan waktu
export function calculateTextAnswerScore(
  userAnswer: string,
  acceptedAnswers: string[],
  timeLeftSec: number,
  totalRoundSec: number
): { isCorrect: boolean; score: number } {
  const normalizedInput = userAnswer.trim().toLowerCase();
  const isCorrect = acceptedAnswers.some(
    (ans) => ans.toLowerCase() === normalizedInput
  );

  if (!isCorrect) return { isCorrect: false, score: 0 };
  if (totalRoundSec === 0) return { isCorrect: true, score: 5000 }; // Mode tanpa batas waktu

  // Skor dasar 3000 + bonus kecepatan hingga 2000 poin
  const speedRatio = Math.max(0, timeLeftSec / totalRoundSec);
  const score = Math.round(3000 + 2000 * speedRatio);
  return { isCorrect: true, score };
}