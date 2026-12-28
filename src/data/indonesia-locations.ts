export interface IndonesiaLocationSeed {
  wikiTitle: string;
  city: string;
  province: string;
  lat: number;
  lng: number;
  aliases?: string[];
}

// Mencakup seluruh 38 provinsi Indonesia dari Sabang sampai Merauke
export const INDONESIA_LOCATIONS: IndonesiaLocationSeed[] = [
  // 1. Aceh
  { wikiTitle: "Kota_Banda_Aceh", city: "Banda Aceh", province: "Aceh", lat: 5.55395, lng: 95.31825 },
  { wikiTitle: "Kota_Sabang", city: "Sabang", province: "Aceh", lat: 5.89331, lng: 95.31644 },
  { wikiTitle: "Kota_Lhokseumawe", city: "Lhokseumawe", province: "Aceh", lat: 5.18015, lng: 97.15065 },
  { wikiTitle: "Kabupaten_Aceh_Barat", city: "Meulaboh", province: "Aceh", lat: 4.13615, lng: 96.12865 },

  // 2. Sumatera Utara
  { wikiTitle: "Kota_Medan", city: "Medan", province: "Sumatera Utara", lat: 3.57525, lng: 98.68385, aliases: ["sumut"] },
  { wikiTitle: "Kota_Pematangsiantar", city: "Pematangsiantar", province: "Sumatera Utara", lat: 2.95955, lng: 99.06875, aliases: ["siantar", "sumut"] },
  { wikiTitle: "Parapat,_Girsang_Sipangan_Bolon,_Simalungun", city: "Parapat", province: "Sumatera Utara", lat: 2.66525, lng: 98.93695, aliases: ["danau toba", "toba", "sumut"] },
  { wikiTitle: "Kota_Sibolga", city: "Sibolga", province: "Sumatera Utara", lat: 1.74265, lng: 98.77915, aliases: ["sumut"] },

  // 3. Sumatera Barat
  { wikiTitle: "Kota_Padang", city: "Padang", province: "Sumatera Barat", lat: -0.94985, lng: 100.35425, aliases: ["sumbar"] },
  { wikiTitle: "Kota_Bukittinggi", city: "Bukittinggi", province: "Sumatera Barat", lat: -0.30545, lng: 100.36885, aliases: ["sumbar"] },
  { wikiTitle: "Kota_Payakumbuh", city: "Payakumbuh", province: "Sumatera Barat", lat: -0.22045, lng: 100.63055, aliases: ["sumbar"] },
  { wikiTitle: "Kota_Pariaman", city: "Pariaman", province: "Sumatera Barat", lat: -0.62675, lng: 100.12055, aliases: ["sumbar"] },

  // 4. Riau
  { wikiTitle: "Kota_Pekanbaru", city: "Pekanbaru", province: "Riau", lat: 0.51655, lng: 101.44725 },
  { wikiTitle: "Kota_Dumai", city: "Dumai", province: "Riau", lat: 1.66715, lng: 101.44515 },
  { wikiTitle: "Kabupaten_Siak", city: "Siak Sri Indrapura", province: "Riau", lat: 0.79985, lng: 102.04685, aliases: ["siak"] },

  // 5. Kepulauan Riau
  { wikiTitle: "Kota_Tanjungpinang", city: "Tanjungpinang", province: "Kepulauan Riau", lat: 0.91685, lng: 104.45815, aliases: ["kepri", "tanjung pinang"] },
  { wikiTitle: "Kota_Batam", city: "Batam", province: "Kepulauan Riau", lat: 1.13015, lng: 104.05295, aliases: ["kepri"] },

  // 6. Jambi
  { wikiTitle: "Kota_Jambi", city: "Jambi", province: "Jambi", lat: -1.59005, lng: 103.61055 },
  { wikiTitle: "Kota_Sungai_Penuh", city: "Sungai Penuh", province: "Jambi", lat: -2.06285, lng: 101.39195, aliases: ["kerinci"] },

  // 7. Sumatera Selatan
  { wikiTitle: "Kota_Palembang", city: "Palembang", province: "Sumatera Selatan", lat: -2.99045, lng: 104.76185, aliases: ["sumsel"] },
  { wikiTitle: "Kota_Prabumulih", city: "Prabumulih", province: "Sumatera Selatan", lat: -3.43175, lng: 104.23485, aliases: ["sumsel"] },
  { wikiTitle: "Kota_Pagar_Alam", city: "Pagar Alam", province: "Sumatera Selatan", lat: -4.02225, lng: 103.24965, aliases: ["sumsel"] },
  { wikiTitle: "Kota_Lubuklinggau", city: "Lubuklinggau", province: "Sumatera Selatan", lat: -3.29665, lng: 102.86175, aliases: ["sumsel"] },

  // 8. Kepulauan Bangka Belitung
  { wikiTitle: "Kota_Pangkalpinang", city: "Pangkalpinang", province: "Kepulauan Bangka Belitung", lat: -2.13165, lng: 106.11695, aliases: ["babel", "bangka belitung", "pangkal pinang"] },
  { wikiTitle: "Tanjung_Pandan,_Belitung", city: "Tanjung Pandan", province: "Kepulauan Bangka Belitung", lat: -2.74185, lng: 107.63885, aliases: ["belitung", "babel", "bangka belitung"] },

  // 9. Bengkulu
  { wikiTitle: "Kota_Bengkulu", city: "Bengkulu", province: "Bengkulu", lat: -3.79285, lng: 102.26085 },
  { wikiTitle: "Curup,_Rejang_Lebong", city: "Curup", province: "Bengkulu", lat: -3.46855, lng: 102.52315, aliases: ["rejang lebong"] },

  // 10. Lampung
  { wikiTitle: "Kota_Bandar_Lampung", city: "Bandar Lampung", province: "Lampung", lat: -5.42215, lng: 105.25815 },
  { wikiTitle: "Kota_Metro", city: "Metro", province: "Lampung", lat: -5.11365, lng: 105.30675 },
  { wikiTitle: "Kalianda,_Lampung_Selatan", city: "Kalianda", province: "Lampung", lat: -5.73515, lng: 105.59125 },

  // 11. DKI Jakarta
  { wikiTitle: "Jakarta_Pusat", city: "Jakarta Pusat", province: "DKI Jakarta", lat: -6.19505, lng: 106.82315, aliases: ["jakarta", "dki"] },
  { wikiTitle: "Kota_Tua_Jakarta", city: "Jakarta Barat", province: "DKI Jakarta", lat: -6.13525, lng: 106.81335, aliases: ["jakarta", "kota tua", "dki"] },
  { wikiTitle: "Jakarta_Selatan", city: "Jakarta Selatan", province: "DKI Jakarta", lat: -6.24425, lng: 106.79955, aliases: ["jakarta", "blok m", "dki"] },

  // 12. Banten
  { wikiTitle: "Kota_Serang", city: "Serang", province: "Banten", lat: -6.11765, lng: 106.15385 },
  { wikiTitle: "Kota_Cilegon", city: "Cilegon", province: "Banten", lat: -6.00255, lng: 106.01115 },
  { wikiTitle: "Kota_Tangerang", city: "Tangerang", province: "Banten", lat: -6.17835, lng: 106.63195 },
  { wikiTitle: "Kabupaten_Pandeglang", city: "Pandeglang", province: "Banten", lat: -6.30845, lng: 106.10665 },

  // 13. Jawa Barat
  { wikiTitle: "Kota_Bandung", city: "Bandung", province: "Jawa Barat", lat: -6.92115, lng: 107.60965, aliases: ["jabar"] },
  { wikiTitle: "Kota_Bogor", city: "Bogor", province: "Jawa Barat", lat: -6.59765, lng: 106.79955, aliases: ["jabar"] },
  { wikiTitle: "Kota_Cirebon", city: "Cirebon", province: "Jawa Barat", lat: -6.70635, lng: 108.55705, aliases: ["jabar"] },
  { wikiTitle: "Kota_Tasikmalaya", city: "Tasikmalaya", province: "Jawa Barat", lat: -7.32745, lng: 108.22075, aliases: ["jabar"] },
  { wikiTitle: "Kota_Sukabumi", city: "Sukabumi", province: "Jawa Barat", lat: -6.92215, lng: 106.92725, aliases: ["jabar"] },
  { wikiTitle: "Kabupaten_Garut", city: "Garut", province: "Jawa Barat", lat: -7.21665, lng: 107.90165, aliases: ["jabar"] },

  // 14. Jawa Tengah
  { wikiTitle: "Kota_Semarang", city: "Semarang", province: "Jawa Tengah", lat: -6.98405, lng: 110.40985, aliases: ["jateng"] },
  { wikiTitle: "Kota_Surakarta", city: "Surakarta", province: "Jawa Tengah", lat: -7.56945, lng: 110.82955, aliases: ["solo", "jateng"] },
  { wikiTitle: "Kota_Magelang", city: "Magelang", province: "Jawa Tengah", lat: -7.47975, lng: 110.21775, aliases: ["jateng"] },
  { wikiTitle: "Kota_Pekalongan", city: "Pekalongan", province: "Jawa Tengah", lat: -6.88985, lng: 109.67465, aliases: ["jateng"] },
  { wikiTitle: "Purwokerto", city: "Purwokerto", province: "Jawa Tengah", lat: -7.42435, lng: 109.23025, aliases: ["banyumas", "jateng"] },
  { wikiTitle: "Kabupaten_Kudus", city: "Kudus", province: "Jawa Tengah", lat: -6.80485, lng: 110.84055, aliases: ["jateng"] },

  // 15. DI Yogyakarta
  { wikiTitle: "Kota_Yogyakarta", city: "Yogyakarta", province: "DI Yogyakarta", lat: -7.79255, lng: 110.36585, aliases: ["jogja", "diy"] },
  { wikiTitle: "Kabupaten_Bantul", city: "Bantul", province: "DI Yogyakarta", lat: -7.88865, lng: 110.32895, aliases: ["jogja", "diy"] },
  { wikiTitle: "Wonosari,_Gunungkidul", city: "Wonosari", province: "DI Yogyakarta", lat: -7.96725, lng: 110.60225, aliases: ["gunungkidul", "jogja", "diy"] },

  // 16. Jawa Timur
  { wikiTitle: "Kota_Surabaya", city: "Surabaya", province: "Jawa Timur", lat: -7.25921, lng: 112.73809, aliases: ["jatim"] },
  { wikiTitle: "Kota_Malang", city: "Malang", province: "Jawa Timur", lat: -7.97715, lng: 112.63405, aliases: ["jatim"] },
  { wikiTitle: "Kota_Batu", city: "Batu", province: "Jawa Timur", lat: -7.87125, lng: 112.52705, aliases: ["jatim"] },
  { wikiTitle: "Kabupaten_Banyuwangi", city: "Banyuwangi", province: "Jawa Timur", lat: -8.21925, lng: 114.36915, aliases: ["jatim"] },
  { wikiTitle: "Kota_Madiun", city: "Madiun", province: "Jawa Timur", lat: -7.62985, lng: 111.52395, aliases: ["jatim"] },
  { wikiTitle: "Kota_Probolinggo", city: "Probolinggo", province: "Jawa Timur", lat: -7.75435, lng: 113.21595, aliases: ["jatim"] },
  { wikiTitle: "Kota_Kediri", city: "Kediri", province: "Jawa Timur", lat: -7.81665, lng: 112.01145, aliases: ["jatim"] },

  // 17. Bali
  { wikiTitle: "Kota_Denpasar", city: "Denpasar", province: "Bali", lat: -8.65625, lng: 115.21655 },
  { wikiTitle: "Ubud", city: "Ubud", province: "Bali", lat: -8.50695, lng: 115.26245, aliases: ["gianyar"] },
  { wikiTitle: "Singaraja", city: "Singaraja", province: "Bali", lat: -8.11205, lng: 115.08825, aliases: ["buleleng"] },
  { wikiTitle: "Kuta,_Badung", city: "Kuta", province: "Bali", lat: -8.71855, lng: 115.16865, aliases: ["badung"] },

  // 18. Nusa Tenggara Barat
  { wikiTitle: "Kota_Mataram", city: "Mataram", province: "Nusa Tenggara Barat", lat: -8.58355, lng: 116.10865, aliases: ["ntb", "lombok"] },
  { wikiTitle: "Praya,_Lombok_Tengah", city: "Praya", province: "Nusa Tenggara Barat", lat: -8.70525, lng: 116.27065, aliases: ["ntb", "lombok"] },
  { wikiTitle: "Sumbawa_Besar", city: "Sumbawa Besar", province: "Nusa Tenggara Barat", lat: -8.49325, lng: 117.42025, aliases: ["ntb", "sumbawa"] },
  { wikiTitle: "Kota_Bima", city: "Bima", province: "Nusa Tenggara Barat", lat: -8.46005, lng: 118.72775, aliases: ["ntb"] },

  // 19. Nusa Tenggara Timur
  { wikiTitle: "Kota_Kupang", city: "Kupang", province: "Nusa Tenggara Timur", lat: -10.16335, lng: 123.58245, aliases: ["ntt", "timor"] },
  { wikiTitle: "Labuan_Bajo", city: "Labuan Bajo", province: "Nusa Tenggara Timur", lat: -8.49645, lng: 119.88775, aliases: ["ntt", "flores", "manggarai barat"] },
  { wikiTitle: "Kabupaten_Ende", city: "Ende", province: "Nusa Tenggara Timur", lat: -8.84325, lng: 121.66235, aliases: ["ntt", "flores"] },
  { wikiTitle: "Maumere", city: "Maumere", province: "Nusa Tenggara Timur", lat: -8.61995, lng: 122.21215, aliases: ["ntt", "flores", "sikka"] },
  { wikiTitle: "Waingapu", city: "Waingapu", province: "Nusa Tenggara Timur", lat: -9.65425, lng: 120.26415, aliases: ["ntt", "sumba"] },

  // 20. Kalimantan Barat
  { wikiTitle: "Kota_Pontianak", city: "Pontianak", province: "Kalimantan Barat", lat: -0.02215, lng: 109.33615, aliases: ["kalbar"] },
  { wikiTitle: "Kota_Singkawang", city: "Singkawang", province: "Kalimantan Barat", lat: 0.90625, lng: 108.98725, aliases: ["kalbar"] },
  { wikiTitle: "Kabupaten_Ketapang", city: "Ketapang", province: "Kalimantan Barat", lat: -1.84955, lng: 109.97215, aliases: ["kalbar"] },

  // 21. Kalimantan Tengah
  { wikiTitle: "Kota_Palangka_Raya", city: "Palangka Raya", province: "Kalimantan Tengah", lat: -2.20835, lng: 113.91635, aliases: ["kalteng", "palangkaraya"] },
  { wikiTitle: "Pangkalan_Bun", city: "Pangkalan Bun", province: "Kalimantan Tengah", lat: -2.68325, lng: 111.62595, aliases: ["kalteng", "kotawaringin barat"] },
  { wikiTitle: "Sampit", city: "Sampit", province: "Kalimantan Tengah", lat: -2.53155, lng: 112.94995, aliases: ["kalteng"] },

  // 22. Kalimantan Selatan
  { wikiTitle: "Kota_Banjarmasin", city: "Banjarmasin", province: "Kalimantan Selatan", lat: -3.32435, lng: 114.59125, aliases: ["kalsel"] },
  { wikiTitle: "Kota_Banjarbaru", city: "Banjarbaru", province: "Kalimantan Selatan", lat: -3.44085, lng: 114.83235, aliases: ["kalsel"] },
  { wikiTitle: "Martapura,_Banjar", city: "Martapura", province: "Kalimantan Selatan", lat: -3.41065, lng: 114.84825, aliases: ["kalsel", "banjar"] },

  // 23. Kalimantan Timur
  { wikiTitle: "Kota_Balikpapan", city: "Balikpapan", province: "Kalimantan Timur", lat: -1.27545, lng: 116.83125, aliases: ["kaltim"] },
  { wikiTitle: "Kota_Samarinda", city: "Samarinda", province: "Kalimantan Timur", lat: -0.50215, lng: 117.14525, aliases: ["kaltim"] },
  { wikiTitle: "Kota_Bontang", city: "Bontang", province: "Kalimantan Timur", lat: 0.13255, lng: 117.48645, aliases: ["kaltim"] },
  { wikiTitle: "Tanjung_Redeb,_Berau", city: "Tanjung Redeb", province: "Kalimantan Timur", lat: 2.15035, lng: 117.49815, aliases: ["berau", "kaltim"] },

  // 24. Kalimantan Utara
  { wikiTitle: "Tanjung_Selor", city: "Tanjung Selor", province: "Kalimantan Utara", lat: 2.84535, lng: 117.36795, aliases: ["kaltara", "bulungan"] },
  { wikiTitle: "Kota_Tarakan", city: "Tarakan", province: "Kalimantan Utara", lat: 3.32745, lng: 117.57855, aliases: ["kaltara"] },

  // 25. Sulawesi Utara
  { wikiTitle: "Kota_Manado", city: "Manado", province: "Sulawesi Utara", lat: 1.48218, lng: 124.83512, aliases: ["sulut"] },
  { wikiTitle: "Kota_Bitung", city: "Bitung", province: "Sulawesi Utara", lat: 1.44515, lng: 125.18255, aliases: ["sulut"] },
  { wikiTitle: "Kota_Tomohon", city: "Tomohon", province: "Sulawesi Utara", lat: 1.32325, lng: 124.83965, aliases: ["sulut"] },
  { wikiTitle: "Kota_Kotamobagu", city: "Kotamobagu", province: "Sulawesi Utara", lat: 0.73655, lng: 124.30755, aliases: ["sulut"] },

  // 26. Gorontalo
  { wikiTitle: "Kota_Gorontalo", city: "Gorontalo", province: "Gorontalo", lat: 0.54125, lng: 123.05945 },
  { wikiTitle: "Limboto,_Gorontalo", city: "Limboto", province: "Gorontalo", lat: 0.62485, lng: 122.98065 },

  // 27. Sulawesi Tengah
  { wikiTitle: "Kota_Palu", city: "Palu", province: "Sulawesi Tengah", lat: -0.89725, lng: 119.87115, aliases: ["sulteng"] },
  { wikiTitle: "Luwuk,_Banggai", city: "Luwuk", province: "Sulawesi Tengah", lat: -0.95165, lng: 122.78755, aliases: ["sulteng", "banggai"] },
  { wikiTitle: "Poso", city: "Poso", province: "Sulawesi Tengah", lat: -1.39655, lng: 120.75315, aliases: ["sulteng"] },

  // 28. Sulawesi Barat
  { wikiTitle: "Kabupaten_Mamuju", city: "Mamuju", province: "Sulawesi Barat", lat: -2.67725, lng: 118.88705, aliases: ["sulbar"] },
  { wikiTitle: "Kabupaten_Majene", city: "Majene", province: "Sulawesi Barat", lat: -3.54035, lng: 118.97075, aliases: ["sulbar"] },

  // 29. Sulawesi Selatan
  { wikiTitle: "Kota_Makassar", city: "Makassar", province: "Sulawesi Selatan", lat: -5.14392, lng: 119.40915, aliases: ["sulsel", "ujung pandang"] },
  { wikiTitle: "Kota_Parepare", city: "Parepare", province: "Sulawesi Selatan", lat: -4.01355, lng: 119.62555, aliases: ["sulsel"] },
  { wikiTitle: "Rantepao,_Toraja_Utara", city: "Rantepao", province: "Sulawesi Selatan", lat: -2.97055, lng: 119.89815, aliases: ["toraja", "sulsel"] },
  { wikiTitle: "Kota_Palopo", city: "Palopo", province: "Sulawesi Selatan", lat: -2.99245, lng: 120.19725, aliases: ["sulsel"] },
  { wikiTitle: "Kabupaten_Bulukumba", city: "Bulukumba", province: "Sulawesi Selatan", lat: -5.55625, lng: 120.19515, aliases: ["sulsel"] },

  // 30. Sulawesi Tenggara
  { wikiTitle: "Kota_Kendari", city: "Kendari", province: "Sulawesi Tenggara", lat: -3.97225, lng: 122.51495, aliases: ["sultra"] },
  { wikiTitle: "Kota_Baubau", city: "Baubau", province: "Sulawesi Tenggara", lat: -5.46335, lng: 122.60545, aliases: ["sultra", "buton"] },
  { wikiTitle: "Kabupaten_Kolaka", city: "Kolaka", province: "Sulawesi Tenggara", lat: -4.04885, lng: 121.59445, aliases: ["sultra"] },

  // 31. Maluku
  { wikiTitle: "Kota_Ambon", city: "Ambon", province: "Maluku", lat: -3.69365, lng: 128.18185 },
  { wikiTitle: "Kota_Tual", city: "Tual", province: "Maluku", lat: -5.63525, lng: 132.75015, aliases: ["kei"] },
  { wikiTitle: "Masohi", city: "Masohi", province: "Maluku", lat: -3.30195, lng: 128.96025, aliases: ["seram"] },

  // 32. Maluku Utara
  { wikiTitle: "Kota_Ternate", city: "Ternate", province: "Maluku Utara", lat: 0.79065, lng: 127.38424, aliases: ["malut"] },
  { wikiTitle: "Kota_Tidore_Kepulauan", city: "Tidore", province: "Maluku Utara", lat: 0.66015, lng: 127.44852, aliases: ["malut"] },
  { wikiTitle: "Tobelo", city: "Tobelo", province: "Maluku Utara", lat: 1.72795, lng: 128.00795, aliases: ["halmahera", "malut"] },

  // 33. Papua Barat
  { wikiTitle: "Kabupaten_Manokwari", city: "Manokwari", province: "Papua Barat", lat: -0.86145, lng: 134.06205 },
  { wikiTitle: "Kabupaten_Fakfak", city: "Fakfak", province: "Papua Barat", lat: -2.93135, lng: 132.29945 },

  // 34. Papua Barat Daya
  { wikiTitle: "Kota_Sorong", city: "Sorong", province: "Papua Barat Daya", lat: -0.88085, lng: 131.26315 },

  // 35. Papua
  { wikiTitle: "Kota_Jayapura", city: "Jayapura", province: "Papua", lat: -2.53675, lng: 140.70815 },
  { wikiTitle: "Sentani,_Jayapura", city: "Sentani", province: "Papua", lat: -2.57615, lng: 140.51625 },
  { wikiTitle: "Kabupaten_Biak_Numfor", city: "Biak", province: "Papua", lat: -1.17825, lng: 136.07725 },

  // 36. Papua Tengah
  { wikiTitle: "Timika", city: "Timika", province: "Papua Tengah", lat: -4.54675, lng: 136.88375, aliases: ["mimika"] },
  { wikiTitle: "Kabupaten_Nabire", city: "Nabire", province: "Papua Tengah", lat: -3.36475, lng: 135.49795 },

  // 37. Papua Pegunungan
  { wikiTitle: "Wamena", city: "Wamena", province: "Papua Pegunungan", lat: -4.09535, lng: 138.94375, aliases: ["jayawijaya", "lembah baliem"] },

  // 38. Papua Selatan
  { wikiTitle: "Kabupaten_Merauke", city: "Merauke", province: "Papua Selatan", lat: -8.49325, lng: 140.40185 },
];
