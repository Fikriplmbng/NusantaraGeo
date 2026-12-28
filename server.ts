import "./src/lib/load-env";
import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server } from "socket.io";
import { prisma } from "./src/lib/prisma";
import { INDONESIA_LOCATIONS } from "./src/data/indonesia-locations";
import {
  calculateCityProvinceScore,
  calculateHaversineDistance,
  calculatePinpointScore,
  calculateTextAnswerScore,
} from "./src/lib/scoring";
import {
  CAMERA_CONTROLS,
  GAME_MODES,
  isLocationQuestion,
  type AddLocalPlayerPayload,
  type AnthemQuestionItem,
  type CameraControl,
  type CultureQuestionItem,
  type GameMode,
  type GameQuestion,
  type GuessPayload,
  type JoinRoomPayload,
  type OpenRoomSummary,
  type Player,
  type PlayerRoundRecord,
  type RemoveLocalPlayerPayload,
  type RoomActionPayload,
  type RoomState,
  type SubmitGuessPayload,
  type UpdateSettingsPayload,
} from "./src/types/game";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const NUSANTARA_ANTHEMS = [
  {
    title: "Rasa Sayange",
    province: "Maluku",
    region: "Ambon, Maluku",
    lyricsHint: "Rasa sayange, rasa sayang sayange, lihat dari jauh rasa sayang sayange...",
    acceptedAliases: ["maluku", "ambon", "rasa sayange"],
    funFact: "Rasa Sayange adalah lagu rakyat tradisional dari Maluku yang diciptakan oleh Paulus Pea dan menjadi simbol keramahan masyarakat Kepulauan Maluku.",
    melodyNotes: [
      { freq: 392.0, dur: 0.3 }, { freq: 392.0, dur: 0.3 }, { freq: 329.63, dur: 0.4 },
      { freq: 261.63, dur: 0.3 }, { freq: 293.66, dur: 0.3 }, { freq: 329.63, dur: 0.5 },
      { freq: 349.23, dur: 0.3 }, { freq: 329.63, dur: 0.3 }, { freq: 293.66, dur: 0.6 },
    ],
  },
  {
    title: "Yamko Rambe Yamko",
    province: "Papua",
    region: "Lembah Baliem, Papua",
    lyricsHint: "Hee yamko rambe yamko, aronawa kombe... temino kibe kubano ko bombe ko...",
    acceptedAliases: ["papua", "jayapura", "yamko rambe yamko"],
    funFact: "Yamko Rambe Yamko berasal dari Papua dengan irama bersemangat yang menggambarkan kisah perjuangan dan persaudaraan.",
    melodyNotes: [
      { freq: 261.63, dur: 0.25 }, { freq: 329.63, dur: 0.25 }, { freq: 392.0, dur: 0.35 },
      { freq: 392.0, dur: 0.25 }, { freq: 440.0, dur: 0.3 }, { freq: 392.0, dur: 0.45 },
      { freq: 329.63, dur: 0.3 }, { freq: 293.66, dur: 0.3 }, { freq: 261.63, dur: 0.5 },
    ],
  },
  {
    title: "Gundul-Gundul Pacul",
    province: "Jawa Tengah",
    region: "Semarang, Jawa Tengah",
    lyricsHint: "Gundul gundul pacul cul gembelengan, nyunggi nyunggi wakul kul gembelengan...",
    acceptedAliases: ["jawa tengah", "jateng", "semarang", "gundul gundul pacul", "gundul-gundul pacul"],
    funFact: "Gundul-Gundul Pacul merupakan tembang dolanan Jawa Tengah yang sarat filosofi kepemimpinan amanah bagi rakyat.",
    melodyNotes: [
      { freq: 261.63, dur: 0.25 }, { freq: 329.63, dur: 0.25 }, { freq: 261.63, dur: 0.25 },
      { freq: 329.63, dur: 0.25 }, { freq: 349.23, dur: 0.25 }, { freq: 392.0, dur: 0.35 },
      { freq: 392.0, dur: 0.45 }, { freq: 493.88, dur: 0.3 }, { freq: 523.25, dur: 0.5 },
    ],
  },
  {
    title: "Ampar-Ampar Pisang",
    province: "Kalimantan Selatan",
    region: "Banjarmasin, Kalimantan Selatan",
    lyricsHint: "Ampar ampar pisang, pisangku balum masak, masak sabigi dihurung bari-bari...",
    acceptedAliases: ["kalimantan selatan", "kalsel", "banjarmasin", "ampar ampar pisang", "ampar-ampar pisang"],
    funFact: "Lagu daerah Banjar ciptaan Hamiedan AC yang awalnya dinyanyikan masyarakat Kalimantan Selatan saat membuat kue rimpi pisang.",
    melodyNotes: [
      { freq: 392.0, dur: 0.25 }, { freq: 329.63, dur: 0.25 }, { freq: 349.23, dur: 0.25 },
      { freq: 392.0, dur: 0.35 }, { freq: 329.63, dur: 0.25 }, { freq: 261.63, dur: 0.35 },
      { freq: 293.66, dur: 0.3 }, { freq: 329.63, dur: 0.3 }, { freq: 261.63, dur: 0.5 },
    ],
  },
  {
    title: "Soleram",
    province: "Riau",
    region: "Pekanbaru, Riau",
    lyricsHint: "Soleram, soleram, soleram anak yang manis, anak manis janganlah dicium...",
    acceptedAliases: ["riau", "pekanbaru", "melayu", "soleram"],
    funFact: "Soleram adalah lagu daerah Melayu Riau yang berisi nasihat orang tua kepada anak-anak agar menjaga adab dan persahabatan.",
    melodyNotes: [
      { freq: 329.63, dur: 0.4 }, { freq: 293.66, dur: 0.3 }, { freq: 261.63, dur: 0.4 },
      { freq: 329.63, dur: 0.4 }, { freq: 392.0, dur: 0.4 }, { freq: 440.0, dur: 0.5 },
      { freq: 392.0, dur: 0.6 },
    ],
  },
  {
    title: "Manuk Dadali",
    province: "Jawa Barat",
    region: "Bandung, Jawa Barat",
    lyricsHint: "Mesat ngapung luhur jauh di awang-awang, meberkeun jangjangna bangun taya karingrang...",
    acceptedAliases: ["jawa barat", "jabar", "bandung", "sunda", "manuk dadali"],
    funFact: "Lagu berbahasa Sunda ciptaan Sambas Mangundikarta ini melambangkan kegagahan Burung Garuda sebagai pemersatu bangsa.",
    melodyNotes: [
      { freq: 261.63, dur: 0.3 }, { freq: 293.66, dur: 0.25 }, { freq: 329.63, dur: 0.3 },
      { freq: 392.0, dur: 0.35 }, { freq: 440.0, dur: 0.3 }, { freq: 392.0, dur: 0.45 },
      { freq: 329.63, dur: 0.35 }, { freq: 293.66, dur: 0.5 },
    ],
  },
  {
    title: "Bungong Jeumpa",
    province: "Aceh",
    region: "Banda Aceh, Aceh",
    lyricsHint: "Bungong jeumpa, bungong jeumpa, megah di Aceh, bungong telebeh indah lagoina...",
    acceptedAliases: ["aceh", "banda aceh", "bungong jeumpa"],
    funFact: "Bungong Jeumpa berarti bunga cempaka dalam bahasa Aceh dan melambangkan keindahan serta semangat budaya Tanah Rencong.",
    melodyNotes: [
      { freq: 329.63, dur: 0.35 }, { freq: 349.23, dur: 0.3 }, { freq: 392.0, dur: 0.45 },
      { freq: 440.0, dur: 0.35 }, { freq: 392.0, dur: 0.35 }, { freq: 349.23, dur: 0.35 },
      { freq: 329.63, dur: 0.6 },
    ],
  },
  {
    title: "Anging Mammiri",
    province: "Sulawesi Selatan",
    region: "Makassar, Sulawesi Selatan",
    lyricsHint: "Anging mammiri ku pasang, pitujui tontonganna, tusarroa takkalupa...",
    acceptedAliases: ["sulawesi selatan", "sulsel", "makassar", "anging mammiri"],
    funFact: "Anging Mammiri adalah lagu klasik Makassar ciptaan Bora Dg. Irate yang menggambarkan hembusan angin sepoi pembawa rindu.",
    melodyNotes: [
      { freq: 293.66, dur: 0.4 }, { freq: 349.23, dur: 0.35 }, { freq: 440.0, dur: 0.45 },
      { freq: 392.0, dur: 0.35 }, { freq: 349.23, dur: 0.35 }, { freq: 329.63, dur: 0.55 },
    ],
  },
];

const NUSANTARA_CULTURES = [
  {
    title: "Rumah Gadang",
    category: "Arsitektur Tradisional",
    province: "Sumatera Barat",
    region: "Minangkabau, Sumatera Barat",
    clueText: "Rumah adat dengan atap melengkung runcing menyerupai tanduk kerbau (gonjong) yang dibangun tanpa menggunakan paku besi dan menganut sistem matrilineal.",
    extraClue: "Berasal dari tanah Minangkabau dan sering bersanding dengan lumbung padi bernama Rangkiang.",
    acceptedAliases: ["sumatera barat", "sumbar", "padang", "minangkabau", "rumah gadang"],
    funFact: "Atap gonjong Rumah Gadang dirancang lentur agar tahan terhadap guncangan gempa bumi di wilayah Sumatera Barat.",
  },
  {
    title: "Tongkonan",
    category: "Arsitektur Tradisional",
    province: "Sulawesi Selatan",
    region: "Tana Toraja, Sulawesi Selatan",
    clueText: "Rumah adat panggung dengan atap melengkung seperti perahu telungkup, dihiasi ukiran geometris berwarna merah, hitam, kuning, serta deretan tanduk kerbau di bagian depan.",
    extraClue: "Merupakan pusat kehidupan sosial dan upacara adat Rambu Solo masyarakat dataran tinggi Toraja.",
    acceptedAliases: ["sulawesi selatan", "sulsel", "toraja", "tana toraja", "tongkonan"],
    funFact: "Arah bangunan Tongkonan selalu menghadap ke utara sebagai simbol penghormatan kepada Puang Matua (Sang Pencipta).",
  },
  {
    title: "Tari Saman",
    category: "Seni Tari",
    province: "Aceh",
    region: "Gayo Lues, Aceh",
    clueText: "Tarian seribu tangan yang ditampilkan secara duduk berbanjar rapat tanpa iringan alat musik, melainkan mengandalkan tepukan dada, paha, dan syair bahasa Gayo dengan tempo makin cepat.",
    extraClue: "Diakui sebagai Warisan Budaya Takbenda UNESCO dari ujung barat Pulau Sumatera.",
    acceptedAliases: ["aceh", "gayo", "tari saman", "saman"],
    funFact: "Tari Saman awalnya dikembangkan oleh Syekh Saman sebagai media dakwah dan penguatan solidaritas masyarakat Gayo.",
  },
  {
    title: "Honai",
    category: "Arsitektur Tradisional",
    province: "Papua",
    region: "Lembah Baliem, Papua Pegunungan",
    clueText: "Rumah adat berbentuk bundar menyerupai jamur dengan dinding kayu yang disusun rapat tanpa jendela dan atap jerami berbentuk kerucut untuk menahan suhu dingin pegunungan.",
    extraClue: "Dihuni oleh suku Dani di kawasan Lembah Baliem, Wamena.",
    acceptedAliases: ["papua", "papua pegunungan", "wamena", "honai"],
    funFact: "Bentuk bundar tanpa jendela pada Honai efektif menjaga suhu hangat dari perapian di tengah ruangan pada malam hari.",
  },
  {
    title: "Tari Cakalele",
    category: "Seni Tari Perang",
    province: "Maluku",
    region: "Kepulauan Maluku & Maluku Utara",
    clueText: "Tarian perang tradisional yang dibawakan penari pria membawa parang di tangan kanan dan perisai kayu sempit (salawaku) di tangan kiri diiringi tabuhan tifa.",
    extraClue: "Kostum penarinya didominasi warna merah menyala dengan hiasan bulu putih di kepala dari wilayah kepulauan rempah.",
    acceptedAliases: ["maluku", "maluku utara", "ambon", "ternate", "cakalele", "tari cakalele"],
    funFact: "Salawaku pada Tari Cakalele dihiasi kerang laut putih yang melambangkan keberanian dan perlindungan masyarakat kepulauan.",
  },
  {
    title: "Sasando",
    category: "Alat Musik Petik",
    province: "Nusa Tenggara Timur",
    region: "Pulau Rote, Nusa Tenggara Timur",
    clueText: "Alat musik petik tradisional berdawai bambu dengan wadah resonator khas yang terbuat dari anyaman daun pohon lontar berbentuk setengah lingkaran.",
    extraClue: "Berasal dari Pulau Rote, wilayah paling selatan di Indonesia.",
    acceptedAliases: ["nusa tenggara timur", "ntt", "rote", "kupang", "sasando"],
    funFact: "Nama Sasando berasal dari bahasa Rote 'sasandu' yang berarti alat yang bergetar atau berbunyi.",
  },
  {
    title: "Reog Ponorogo",
    category: "Seni Pertunjukan",
    province: "Jawa Timur",
    region: "Ponorogo, Jawa Timur",
    clueText: "Seni pertunjukan tradisional yang menampilkan topeng raksasa berkepala singa berhiaskan bulu burung merak (Dadak Merak) seberat puluhan kilogram yang diangkat hanya dengan gigitan gigi.",
    extraClue: "Diiringi penari berkuda kepang (Jathilan) dan tokoh Warok dari wilayah barat daya Jawa Timur.",
    acceptedAliases: ["jawa timur", "jatim", "ponorogo", "reog", "reog ponorogo"],
    funFact: "Kerangka Dadak Merak Reog Ponorogo dapat mencapai lebar lebih dari 2 meter dengan ratusan helai bulu merak asli.",
  },
  {
    title: "Tari Kecak",
    category: "Seni Tari & Drama",
    province: "Bali",
    region: "Uluwatu, Bali",
    clueText: "Pertunjukan seni yang dimainkan puluhan penari pria duduk melingkar mengenakan kain kotak-kotak poleng sambil menyerukan paduan suara 'cak-cak-cak' tanpa alat musik.",
    extraClue: "Mengisahkan epos Ramayana dan sering dipentaskan saat matahari terbenam di tebing Uluwatu.",
    acceptedAliases: ["bali", "denpasar", "uluwatu", "kecak", "tari kecak"],
    funFact: "Tari Kecak terinspirasi dari ritual sakral Sanghyang dan dipopulerkan pada dekade 1930-an oleh seniman Bali Wayan Limbak.",
  },
];

let enrichedAnthems: AnthemQuestionItem[] = [];
let enrichedCultures: CultureQuestionItem[] = [];

const INTERNET_SONG_TOPICS = [
  {
    title: "Indonesia Raya",
    youtubeQuery: "Indonesia Raya lagu nasional instrumental",
    wikiTitle: "Indonesia_Raya",
    province: "Nasional (Indonesia)",
    lyricsHint: "Indonesia tanah airku, tanah tumpah darahku, di sanalah aku berdiri...",
    acceptedAliases: ["indonesia", "nasional", "indonesia raya", "jakarta"],
    melodyNotes: [
      { freq: 329.63, dur: 0.3 }, { freq: 392.0, dur: 0.45 }, { freq: 329.63, dur: 0.3 },
      { freq: 293.66, dur: 0.3 }, { freq: 261.63, dur: 0.45 }, { freq: 293.66, dur: 0.3 },
      { freq: 329.63, dur: 0.6 },
    ],
  },
  {
    title: "Rasa Sayange",
    youtubeQuery: "Rasa Sayange lagu daerah Maluku",
    wikiTitle: "Rasa_Sayange",
    province: "Maluku",
    lyricsHint: "Rasa sayange, rasa sayang sayange, lihat dari jauh rasa sayang sayange...",
    acceptedAliases: ["maluku", "ambon", "rasa sayange"],
    melodyNotes: [
      { freq: 392.0, dur: 0.3 }, { freq: 392.0, dur: 0.3 }, { freq: 329.63, dur: 0.4 },
      { freq: 261.63, dur: 0.3 }, { freq: 293.66, dur: 0.3 }, { freq: 329.63, dur: 0.5 },
    ],
  },
  {
    title: "Gundul-Gundul Pacul",
    youtubeQuery: "Gundul Gundul Pacul lagu daerah Jawa Tengah",
    wikiTitle: "Gundul_Pacul",
    province: "Jawa Tengah",
    lyricsHint: "Gundul gundul pacul cul gembelengan, nyunggi nyunggi wakul kul gembelengan...",
    acceptedAliases: ["jawa tengah", "jateng", "semarang", "gundul pacul", "gundul-gundul pacul"],
    melodyNotes: [
      { freq: 261.63, dur: 0.25 }, { freq: 329.63, dur: 0.25 }, { freq: 261.63, dur: 0.25 },
      { freq: 329.63, dur: 0.25 }, { freq: 349.23, dur: 0.25 }, { freq: 392.0, dur: 0.45 },
    ],
  },
  {
    title: "Bungong Jeumpa",
    youtubeQuery: "Bungong Jeumpa lagu daerah Aceh",
    wikiTitle: "Bungong_Jeumpa",
    province: "Aceh",
    lyricsHint: "Bungong jeumpa, bungong jeumpa, megah di Aceh, bungong telebeh indah lagoina...",
    acceptedAliases: ["aceh", "banda aceh", "bungong jeumpa"],
    melodyNotes: [
      { freq: 329.63, dur: 0.35 }, { freq: 349.23, dur: 0.3 }, { freq: 392.0, dur: 0.45 },
      { freq: 440.0, dur: 0.35 }, { freq: 392.0, dur: 0.35 }, { freq: 329.63, dur: 0.6 },
    ],
  },
  {
    title: "Soleram",
    youtubeQuery: "Soleram lagu daerah Riau",
    wikiTitle: "Soleram",
    province: "Riau",
    lyricsHint: "Soleram, soleram, soleram anak yang manis, anak manis janganlah dicium...",
    acceptedAliases: ["riau", "pekanbaru", "melayu", "soleram"],
    melodyNotes: [
      { freq: 329.63, dur: 0.4 }, { freq: 293.66, dur: 0.3 }, { freq: 261.63, dur: 0.4 },
      { freq: 329.63, dur: 0.4 }, { freq: 392.0, dur: 0.4 }, { freq: 440.0, dur: 0.5 },
    ],
  },
  {
    title: "Ampar-Ampar Pisang",
    youtubeQuery: "Ampar Ampar Pisang lagu daerah Kalimantan Selatan",
    wikiTitle: "Ampar-Ampar_Pisang",
    province: "Kalimantan Selatan",
    lyricsHint: "Ampar ampar pisang, pisangku balum masak, masak sabigi dihurung bari-bari...",
    acceptedAliases: ["kalimantan selatan", "kalsel", "banjarmasin", "ampar ampar pisang", "ampar-ampar pisang"],
    melodyNotes: [
      { freq: 392.0, dur: 0.25 }, { freq: 329.63, dur: 0.25 }, { freq: 349.23, dur: 0.25 },
      { freq: 392.0, dur: 0.35 }, { freq: 329.63, dur: 0.25 }, { freq: 261.63, dur: 0.4 },
    ],
  },
  {
    title: "Yamko Rambe Yamko",
    youtubeQuery: "Yamko Rambe Yamko lagu daerah Papua",
    wikiTitle: "Yamko_Rambe_Yamko",
    province: "Papua",
    lyricsHint: "Hee yamko rambe yamko, aronawa kombe... temino kibe kubano ko bombe ko...",
    acceptedAliases: ["papua", "jayapura", "yamko rambe yamko"],
    melodyNotes: [
      { freq: 261.63, dur: 0.25 }, { freq: 329.63, dur: 0.25 }, { freq: 392.0, dur: 0.35 },
      { freq: 440.0, dur: 0.3 }, { freq: 392.0, dur: 0.45 }, { freq: 261.63, dur: 0.5 },
    ],
  },
  {
    title: "Manuk Dadali",
    youtubeQuery: "Manuk Dadali lagu daerah Jawa Barat",
    wikiTitle: "Manuk_Dadali",
    province: "Jawa Barat",
    lyricsHint: "Mesat ngapung luhur jauh di awang-awang, meberkeun jangjangna bangun taya karingrang...",
    acceptedAliases: ["jawa barat", "jabar", "bandung", "sunda", "manuk dadali"],
    melodyNotes: [
      { freq: 261.63, dur: 0.3 }, { freq: 293.66, dur: 0.25 }, { freq: 329.63, dur: 0.3 },
      { freq: 392.0, dur: 0.35 }, { freq: 440.0, dur: 0.3 }, { freq: 392.0, dur: 0.45 },
    ],
  },
];

const INTERNET_CULTURE_TOPICS = [
  {
    title: "Rumah Gadang",
    wikiTitle: "Rumah_Gadang",
    commonsSearch: "Rumah Gadang Minangkabau",
    category: "Arsitektur Tradisional",
    province: "Sumatera Barat",
    clueText: "Rumah adat dengan atap melengkung runcing menyerupai tanduk kerbau (gonjong) yang dibangun tanpa menggunakan paku besi dan menganut sistem matrilineal.",
    extraClue: "Berasal dari tanah Minangkabau dan sering bersanding dengan lumbung padi bernama Rangkiang.",
    acceptedAliases: ["sumatera barat", "sumbar", "padang", "minangkabau", "rumah gadang"],
  },
  {
    title: "Tongkonan",
    wikiTitle: "Tongkonan",
    commonsSearch: "Tongkonan Toraja",
    category: "Arsitektur Tradisional",
    province: "Sulawesi Selatan",
    clueText: "Rumah adat panggung dengan atap melengkung seperti perahu telungkup, dihiasi ukiran geometris merah-hitam-kuning serta deretan tanduk kerbau di bagian depan.",
    extraClue: "Merupakan pusat kehidupan sosial dan upacara adat masyarakat dataran tinggi Toraja.",
    acceptedAliases: ["sulawesi selatan", "sulsel", "toraja", "tana toraja", "tongkonan"],
  },
  {
    title: "Tari Saman",
    wikiTitle: "Tari_Saman",
    commonsSearch: "Tari Saman Aceh",
    category: "Seni Tari",
    province: "Aceh",
    clueText: "Tarian seribu tangan yang ditampilkan secara duduk berbanjar rapat tanpa iringan alat musik, mengandalkan tepukan dada, paha, dan syair bahasa Gayo.",
    extraClue: "Diakui sebagai Warisan Budaya Takbenda UNESCO dari ujung barat Pulau Sumatera.",
    acceptedAliases: ["aceh", "gayo", "tari saman", "saman"],
  },
  {
    title: "Honai",
    wikiTitle: "Honai",
    commonsSearch: "Honai Papua",
    category: "Arsitektur Tradisional",
    province: "Papua",
    clueText: "Rumah adat berbentuk bundar menyerupai jamur dengan dinding kayu rapat tanpa jendela dan atap jerami kerucut untuk menahan udara dingin pegunungan.",
    extraClue: "Dihuni oleh suku Dani di kawasan Lembah Baliem, Wamena.",
    acceptedAliases: ["papua", "papua pegunungan", "wamena", "honai"],
  },
  {
    title: "Sasando",
    wikiTitle: "Sasando",
    commonsSearch: "Sasando Rote",
    category: "Alat Musik Petik",
    province: "Nusa Tenggara Timur",
    clueText: "Alat musik petik tradisional berdawai bambu dengan wadah resonator khas yang terbuat dari anyaman daun pohon lontar berbentuk setengah lingkaran.",
    extraClue: "Berasal dari Pulau Rote, wilayah paling selatan di Indonesia.",
    acceptedAliases: ["nusa tenggara timur", "ntt", "rote", "kupang", "sasando"],
  },
  {
    title: "Reog Ponorogo",
    wikiTitle: "Reog_Ponorogo",
    commonsSearch: "Reog Ponorogo",
    category: "Seni Pertunjukan",
    province: "Jawa Timur",
    clueText: "Seni pertunjukan tradisional yang menampilkan topeng raksasa berkepala singa berhiaskan bulu burung merak (Dadak Merak) yang diangkat dengan gigitan gigi.",
    extraClue: "Diiringi penari berkuda kepang dan tokoh Warok dari bagian barat daya Jawa Timur.",
    acceptedAliases: ["jawa timur", "jatim", "ponorogo", "reog", "reog ponorogo"],
  },
  {
    title: "Tari Kecak",
    wikiTitle: "Tari_Kecak",
    commonsSearch: "Kecak Bali",
    category: "Seni Tari & Drama",
    province: "Bali",
    clueText: "Pertunjukan seni yang dimainkan puluhan penari pria duduk melingkar mengenakan kain kotak-kotak poleng sambil menyerukan paduan suara 'cak-cak-cak'.",
    extraClue: "Mengisahkan epos Ramayana dan sering dipentaskan saat matahari terbenam di tebing Uluwatu.",
    acceptedAliases: ["bali", "denpasar", "uluwatu", "kecak", "tari kecak"],
  },
  {
    title: "Angklung",
    wikiTitle: "Angklung",
    commonsSearch: "Angklung Indonesia",
    category: "Alat Musik Bambu",
    province: "Jawa Barat",
    clueText: "Alat musik multitonal bernada ganda yang terbuat dari tabung bambu dan dibunyikan dengan cara digoyangkan sehingga menghasilkan bunyi bergetar.",
    extraClue: "Berasal dari masyarakat Sunda dan telah diakui UNESCO sebagai warisan budaya dunia.",
    acceptedAliases: ["jawa barat", "jabar", "bandung", "sunda", "angklung"],
  },
];

async function findEmbeddableYouTubeId(query: string): Promise<string> {
  try {
    const searchRes = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36",
        },
      }
    );
    if (!searchRes.ok) return "";
    const html = await searchRes.text();

    const matches = [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
    const uniqueIds = Array.from(new Set(matches.map((m) => m[1]))).slice(0, 4);

    // Verifikasi lewat YouTube oEmbed agar hanya memilih video yang boleh di-embed
    for (const vid of uniqueIds) {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${vid}&format=json`
      );
      if (oembedRes.ok) {
        return vid;
      }
    }
  } catch {
    // Fallback ke melodi synthesizer jika offline
  }
  return "";
}

async function syncInternetMedia() {
  console.log("🎬 Mengambil video lagu YouTube & foto budaya resolusi tinggi dari internet...");

  const songsResult: AnthemQuestionItem[] = [];
  for (const song of INTERNET_SONG_TOPICS) {
    let youtubeVideoId = await findEmbeddableYouTubeId(song.youtubeQuery);
    let funFact = `Lagu "${song.title}" berasal dari ${song.province}.`;

    try {
      const wikiRes = await fetch(
        `https://id.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(song.wikiTitle)}`,
        { headers: { "User-Agent": "NusantaraGeoEduGame/1.0" } }
      );
      if (wikiRes.ok) {
        const wikiData = await wikiRes.json();
        if (wikiData?.extract) {
          funFact = wikiData.extract.split(". ").slice(0, 2).join(". ") + ".";
        }
      }
    } catch {
      // Gunakan fallback funFact
    }

    songsResult.push({
      ...song,
      youtubeVideoId,
      funFact,
    });
  }
  enrichedAnthems = songsResult;

  const culturesResult: CultureQuestionItem[] = [];
  for (const item of INTERNET_CULTURE_TOPICS) {
    let imageUrl = "";
    let funFact = item.clueText;

    try {
      // 1. Ambil foto resolusi 800px dari Wikipedia PageImages API
      const imgRes = await fetch(
        `https://id.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
          item.wikiTitle
        )}&prop=pageimages&pithumbsize=800&format=json`,
        { headers: { "User-Agent": "NusantaraGeoEduGame/1.0" } }
      );
      if (imgRes.ok) {
        const imgData = await imgRes.json();
        const pages = imgData?.query?.pages;
        if (pages) {
          const firstPage = Object.values(pages)[0] as any;
          if (firstPage?.thumbnail?.source) {
            imageUrl = firstPage.thumbnail.source;
          }
        }
      }

      // 2. Jika belum ketemu, cari di Wikimedia Commons
      if (!imageUrl) {
        const commonsRes = await fetch(
          `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
            item.commonsSearch
          )}&gsrnamespace=6&gsrlimit=1&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json`,
          { headers: { "User-Agent": "NusantaraGeoEduGame/1.0" } }
        );
        if (commonsRes.ok) {
          const commonsData = await commonsRes.json();
          const pages = commonsData?.query?.pages;
          if (pages) {
            const firstPage = Object.values(pages)[0] as any;
            imageUrl =
              firstPage?.imageinfo?.[0]?.thumburl ||
              firstPage?.imageinfo?.[0]?.url ||
              "";
          }
        }
      }

      // 3. Ambil ringkasan edukasi dari Wikipedia Indonesia
      const wikiRes = await fetch(
        `https://id.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(item.wikiTitle)}`,
        { headers: { "User-Agent": "NusantaraGeoEduGame/1.0" } }
      );
      if (wikiRes.ok) {
        const wikiData = await wikiRes.json();
        if (wikiData?.extract) {
          funFact = wikiData.extract.split(". ").slice(0, 2).join(". ") + ".";
        }
      }
    } catch {
      // Fallback ke deskripsi teks
    }

    culturesResult.push({
      ...item,
      imageUrl,
      funFact,
    });
  }
  enrichedCultures = culturesResult;

  const ytCount = enrichedAnthems.filter((s) => s.youtubeVideoId).length;
  const imgCount = enrichedCultures.filter((c) => c.imageUrl).length;
  console.log(
    `✅ Sinkronisasi internet selesai: ${ytCount}/${enrichedAnthems.length} lagu YouTube & ${imgCount}/${enrichedCultures.length} foto budaya siap.`
  );
}


async function syncDatabaseWithWikipedia() {
  try {
    const mapId = "map-id-jelajah-nusantara";

    await prisma.customMap.upsert({
      where: { id: mapId },
      update: {},
      create: {
        id: mapId,
        title: "Jelajah Kota & Landmark Nusantara",
        description:
          "Kumpulan titik koordinat ikonik dari 38 provinsi di Indonesia untuk mode Pinpointing dan Tebak Kota.",
        supportedMode: "PINPOINTING",
        isOfficial: true,
        maxDistanceKm: 2500,
      },
    });

    const existing = await prisma.locationQuestion.findMany({
      where: { mapId },
      select: { city: true, province: true },
    });
    const existingKeys = new Set(
      existing.map(
        (loc) => `${loc.city.trim().toLowerCase()}|${loc.province.trim().toLowerCase()}`
      )
    );

    const missingLocations = INDONESIA_LOCATIONS.filter(
      (item) =>
        !existingKeys.has(
          `${item.city.trim().toLowerCase()}|${item.province.trim().toLowerCase()}`
        )
    );

    if (missingLocations.length === 0) {
      console.log(
        `✅ Database PostgreSQL siap dengan ${existing.length} lokasi dari seluruh wilayah Indonesia.`
      );
      return;
    }

    console.log(
      `🌐 Menambahkan ${missingLocations.length} lokasi baru (38 provinsi Nusantara) ke PostgreSQL...`
    );

    await prisma.locationQuestion.createMany({
      data: missingLocations.map((item) => {
        const acceptedCities = Array.from(
          new Set([
            item.city.toLowerCase(),
            item.province.toLowerCase(),
            ...(item.aliases || []).map((a) => a.toLowerCase()),
          ])
        );
        return {
          mapId,
          lat: item.lat,
          lng: item.lng,
          heading: Math.floor(Math.random() * 360),
          pitch: 0,
          zoom: 1,
          country: "Indonesia",
          province: item.province,
          city: item.city,
          acceptedCities,
          funFact: `Kawasan jalan raya di ${item.city}, Provinsi ${item.province}, Indonesia.`,
        };
      }),
    });

    const totalNow = await prisma.locationQuestion.count({ where: { mapId } });
    console.log(
      `✅ Sinkronisasi selesai! Total ${totalNow} titik lokasi Nusantara tersimpan di PostgreSQL.`
    );

    // Perkaya ringkasan edukasi dari Wikipedia di background tanpa memblokir startup
    void (async () => {
      for (const item of missingLocations) {
        try {
          const res = await fetch(
            `https://id.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(item.wikiTitle)}`,
            { headers: { "User-Agent": "NusantaraGeoEduGame/1.0" } }
          );
          if (!res.ok) continue;
          const data = await res.json();
          if (data?.extract) {
            const sentences = String(data.extract).split(". ");
            const shortFact =
              sentences.slice(0, 2).join(". ") + (sentences.length > 0 ? "." : "");
            await prisma.locationQuestion.updateMany({
              where: { mapId, city: item.city, province: item.province },
              data: { funFact: shortFact },
            });
          }
        } catch {
          // Pertahankan fallback funFact jika koneksi lambat/offline
        }
      }
    })();
  } catch (err) {
    const safeMsg = err instanceof Error ? err.message.replace(/postgres(ql)?:\/\/\S+/gi, "[REDACTED]") : String(err);
    console.warn("⚠️ Gagal melakukan sinkronisasi lokasi Nusantara:", safeMsg);
  }
}

interface ServerRoomState extends RoomState {
  timerInterval?: NodeJS.Timeout;
  roundStartedAt?: number;
  timerGeneration?: number;
  draftGuesses?: Map<string, GuessPayload>;
}

const isValidCoordinate = (lat: unknown, lng: unknown): lat is number =>
  typeof lat === "number" &&
  typeof lng === "number" &&
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  Math.abs(lat) <= 90 &&
  Math.abs(lng) <= 180;

const recordPlayerRoundHistory = (player: Player, entry: PlayerRoundRecord) => {
  const history = Array.isArray(player.roundHistory) ? [...player.roundHistory] : [];
  const existingIdx = history.findIndex((h) => h.round === entry.round);
  if (existingIdx !== -1) {
    history[existingIdx] = entry;
  } else {
    history.push(entry);
  }
  player.roundHistory = history;
};

const shuffleArray = <T,>(items: T[]): T[] => {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const isValidGameMode = (value: unknown): value is GameMode =>
  typeof value === "string" && (GAME_MODES as readonly string[]).includes(value);

const isValidCameraControl = (value: unknown): value is CameraControl =>
  typeof value === "string" &&
  (CAMERA_CONTROLS as readonly string[]).includes(value);

const getAcceptedAnswers = (question: GameQuestion): string[] => {
  if ("acceptedAliases" in question && Array.isArray(question.acceptedAliases)) {
    return question.acceptedAliases;
  }
  if ("acceptedCities" in question && Array.isArray(question.acceptedCities)) {
    return question.acceptedCities;
  }
  return [];
};

const rooms = new Map<string, ServerRoomState>();

console.log("⏳ Menyiapkan mesin Next.js & Database PostgreSQL, mohon tunggu...");

app.prepare().then(async () => {
  await syncDatabaseWithWikipedia();
  await syncInternetMedia();

  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(httpServer, {
    cors: { origin: "*" },
  });

  const broadcastRoom = (roomCode: string) => {
    const room = rooms.get(roomCode);
    if (!room) return;
    const {
      timerInterval: _timerInterval,
      roundStartedAt: _roundStartedAt,
      timerGeneration: _timerGeneration,
      draftGuesses: _draftGuesses,
      ...cleanRoom
    } = room;
    io.to(roomCode).emit("room_state", cleanRoom);
  };

  const clearRoomTimer = (room: ServerRoomState) => {
    room.timerGeneration = (room.timerGeneration || 0) + 1;
    if (room.timerInterval) {
      clearInterval(room.timerInterval);
      room.timerInterval = undefined;
    }
  };

  const applyGuessToPlayer = (
    room: ServerRoomState,
    player: Player,
    payload: GuessPayload,
    elapsedOverride?: number
  ): { accepted: boolean; roundCompleteForPlayer: boolean; wasCorrect?: boolean } => {
    const currentQ = room.questions[room.currentRound - 1];
    if (!currentQ) {
      return { accepted: false, roundCompleteForPlayer: false };
    }

    const elapsedSec =
      typeof elapsedOverride === "number"
        ? elapsedOverride
        : room.roundStartedAt
        ? Math.max(0, Math.round((Date.now() - room.roundStartedAt) / 1000))
        : null;

    if (room.settings.gameMode === "PINPOINTING") {
      const lat = payload?.lat;
      const lng = payload?.lng;
      if (!isLocationQuestion(currentQ) || !isValidCoordinate(lat, lng)) {
        return { accepted: false, roundCompleteForPlayer: false };
      }

      const allowChange = room.settings.pinpointSubmitMode === "ALLOW_CHANGE";
      if (player.hasGuessed && !allowChange) {
        return { accepted: false, roundCompleteForPlayer: false };
      }

      const dist = calculateHaversineDistance(
        currentQ.lat,
        currentQ.lng,
        lat,
        lng as number
      );
      const earnedScore = calculatePinpointScore(dist, 2500);

      // Bila pemain mengganti jawaban (ALLOW_CHANGE), kurangi skor submit sebelumnya dulu
      if (player.hasGuessed && allowChange) {
        player.score = Math.max(0, player.score - (player.lastRoundScore || 0));
      }

      player.guessLat = lat;
      player.guessLng = lng as number;
      player.distanceKm = dist;
      player.guessAnswer = null;
      player.answerMatchType = null;
      player.lastRoundScore = earnedScore;
      player.score += earnedScore;
      player.guessTimeSec = elapsedSec;
      player.hasGuessed = true;

      recordPlayerRoundHistory(player, {
        round: room.currentRound,
        score: earnedScore,
        guessTimeSec: elapsedSec,
        distanceKm: dist,
        guessLat: lat,
        guessLng: lng as number,
        guessAnswer: null,
        answerMatchType: null,
        answered: true,
      });

      room.draftGuesses?.delete(player.id);
      return { accepted: true, roundCompleteForPlayer: true, wasCorrect: true };
    }

    if (
      room.settings.gameMode === "CITY_COUNTRY" &&
      isLocationQuestion(currentQ)
    ) {
      const answer =
        typeof payload?.answer === "string" ? payload.answer.trim() : "";
      if (!answer) return { accepted: false, roundCompleteForPlayer: false };

      const maxLives = player.maxLives || 3;
      const wrongList = Array.isArray(player.wrongGuesses)
        ? [...player.wrongGuesses]
        : [];

      const res = calculateCityProvinceScore(
        answer,
        currentQ.city,
        currentQ.province,
        currentQ.acceptedCities || [],
        room.timeLeft,
        room.settings.roundTimeSec
      );

      if (res.matchType === "WRONG") {
        const lowerAns = answer.toLowerCase();
        const alreadyTried = wrongList.some((w) => w.toLowerCase() === lowerAns);
        if (!alreadyTried) {
          wrongList.push(answer);
        }
        player.wrongGuesses = wrongList;
        player.guessAnswer = answer;
        player.answerMatchType = "WRONG";
        player.lastRoundScore = 0;
        room.draftGuesses?.delete(player.id);

        if (wrongList.length >= maxLives) {
          player.hasGuessed = true;
          player.guessTimeSec = elapsedSec;
          recordPlayerRoundHistory(player, {
            round: room.currentRound,
            score: 0,
            guessTimeSec: elapsedSec,
            distanceKm: null,
            guessLat: null,
            guessLng: null,
            guessAnswer: answer,
            answerMatchType: "WRONG",
            answered: true,
          });
          return { accepted: true, roundCompleteForPlayer: true, wasCorrect: false };
        }

        // Masih ada nyawa — pemain boleh langsung menebak lagi
        return { accepted: true, roundCompleteForPlayer: false, wasCorrect: false };
      }

      // Jawaban Kota atau Provinsi benar!
      player.guessAnswer = answer;
      player.answerMatchType = res.matchType;
      player.lastRoundScore = res.score;
      player.score += res.score;
      player.guessTimeSec = elapsedSec;
      player.hasGuessed = true;

      recordPlayerRoundHistory(player, {
        round: room.currentRound,
        score: res.score,
        guessTimeSec: elapsedSec,
        distanceKm: null,
        guessLat: null,
        guessLng: null,
        guessAnswer: answer,
        answerMatchType: res.matchType,
        answered: true,
      });

      room.draftGuesses?.delete(player.id);
      return { accepted: true, roundCompleteForPlayer: true, wasCorrect: true };
    }

    // Mode ANTHEM / CULTURE
    const answer =
      typeof payload?.answer === "string" ? payload.answer.trim() : "";
    if (!answer) return { accepted: false, roundCompleteForPlayer: false };
    const validAnswers = getAcceptedAnswers(currentQ);
    const res = calculateTextAnswerScore(
      answer,
      validAnswers,
      room.timeLeft,
      room.settings.roundTimeSec
    );
    player.guessAnswer = answer;
    player.answerMatchType = res.isCorrect ? "EXACT" : "WRONG";
    player.lastRoundScore = res.score;
    player.score += res.score;
    player.guessTimeSec = elapsedSec;
    player.hasGuessed = true;

    recordPlayerRoundHistory(player, {
      round: room.currentRound,
      score: res.score,
      guessTimeSec: elapsedSec,
      distanceKm: null,
      guessLat: null,
      guessLng: null,
      guessAnswer: answer,
      answerMatchType: player.answerMatchType,
      answered: true,
    });

    room.draftGuesses?.delete(player.id);
    return {
      accepted: true,
      roundCompleteForPlayer: true,
      wasCorrect: res.isCorrect,
    };
  };

  const finalizeRoundOnTimeout = (room: ServerRoomState) => {
    const timeoutElapsed = room.settings.roundTimeSec > 0
      ? room.settings.roundTimeSec
      : room.roundStartedAt
      ? Math.max(0, Math.round((Date.now() - room.roundStartedAt) / 1000))
      : 0;

    for (const player of room.players) {
      if (player.isLocal || player.hasGuessed) continue;

      const draft = room.draftGuesses?.get(player.id);
      const result = draft
        ? applyGuessToPlayer(room, player, draft, timeoutElapsed)
        : { accepted: false, roundCompleteForPlayer: false };

      if (!result.roundCompleteForPlayer) {
        const hadWrongAttempt =
          Array.isArray(player.wrongGuesses) && player.wrongGuesses.length > 0;
        const lastWrong = hadWrongAttempt
          ? player.wrongGuesses![player.wrongGuesses!.length - 1]
          : null;

        player.lastRoundScore = 0;
        player.guessLat = null;
        player.guessLng = null;
        player.distanceKm = null;
        player.guessTimeSec = null;
        player.guessAnswer = lastWrong;
        player.answerMatchType = hadWrongAttempt ? "WRONG" : null;
        player.hasGuessed = true;
        recordPlayerRoundHistory(player, {
          round: room.currentRound,
          score: 0,
          guessTimeSec: null,
          distanceKm: null,
          guessLat: null,
          guessLng: null,
          guessAnswer: lastWrong,
          answerMatchType: hadWrongAttempt ? "WRONG" : null,
          answered: hadWrongAttempt,
        });
      }
    }

    room.draftGuesses?.clear();
  };

  const startRoundTimer = (roomCode: string) => {
    const room = rooms.get(roomCode);
    if (!room) return;
    clearRoomTimer(room);
    room.roundStartedAt = Date.now();
    if (!room.draftGuesses) {
      room.draftGuesses = new Map();
    } else {
      room.draftGuesses.clear();
    }

    if (room.settings.roundTimeSec === 0) {
      room.timeLeft = 0;
      room.roundEndsAt = null;
      broadcastRoom(roomCode);
      return;
    }

    const totalSec = room.settings.roundTimeSec;
    room.roundEndsAt = Date.now() + totalSec * 1000;
    room.timeLeft = totalSec;
    const gen = room.timerGeneration || 0;
    const activeRound = room.currentRound;
    broadcastRoom(roomCode);

    room.timerInterval = setInterval(() => {
      if (
        room.timerGeneration !== gen ||
        room.status !== "IN_PROGRESS" ||
        room.currentRound !== activeRound ||
        !room.roundEndsAt
      ) {
        return;
      }

      const remaining = Math.max(
        0,
        Math.ceil((room.roundEndsAt - Date.now()) / 1000)
      );
      room.timeLeft = remaining;
      io.to(roomCode).emit("timer_tick", {
        round: activeRound,
        timeLeft: remaining,
      });

      if (remaining <= 0) {
        clearRoomTimer(room);
        room.roundEndsAt = null;
        finalizeRoundOnTimeout(room);
        room.status = "ROUND_SUMMARY";
        broadcastRoom(roomCode);
      }
    }, 1000);
  };

  io.on("connection", (socket) => {
    socket.on("get_lobby_overview", () => {
      const openRooms: OpenRoomSummary[] = [];
      rooms.forEach((r) => {
        if (r.status === "WAITING") {
          const host = r.players.find((p) => p.id === r.hostId);
          openRooms.push({
            roomCode: r.roomCode,
            hostName: host?.nickname || "Host",
            playerCount: r.players.length,
            gameMode: r.settings.gameMode,
          });
        }
      });

      socket.emit("lobby_overview", {
        onlinePlayers: io.engine.clientsCount,
        openRooms,
      });
    });

    socket.on(
      "join_room",
      ({ roomCode, nickname, initialMode, initialMapId }: JoinRoomPayload) => {
        const cleanRoomCode =
          typeof roomCode === "string" ? roomCode.trim().toUpperCase() : "";
        if (!cleanRoomCode) {
          socket.emit("room_error", { message: "Kode room tidak valid." });
          return;
        }

        socket.join(cleanRoomCode);
        let room = rooms.get(cleanRoomCode);

        if (!room) {
          let defaultMap = "map-id-jelajah-nusantara";
          let defaultMode: GameMode = isValidGameMode(initialMode)
            ? initialMode
            : "PINPOINTING";

          if (defaultMode === "ANTHEM") {
            defaultMap = "map-id-anthem-nusantara";
          } else if (defaultMode === "CULTURE") {
            defaultMap = "map-id-warisan-budaya";
          } else if (defaultMode === "CITY_COUNTRY") {
            defaultMap = "map-id-jelajah-nusantara";
          }

          if (typeof initialMapId === "string" && initialMapId.trim()) {
            defaultMap = initialMapId.trim();
          }

          room = {
            roomCode: cleanRoomCode,
            hostId: socket.id,
            status: "WAITING",
            settings: {
              mapId: defaultMap,
              gameMode: defaultMode,
              cameraControl: "NORMAL",
              roundTimeSec: 60,
              totalRounds: 5,
              pinpointSubmitMode: "LOCK",
            },
            players: [],
            currentRound: 1,
            timeLeft: 60,
            questions: [],
          };
          rooms.set(cleanRoomCode, room);
        }

        const existingPlayer = room.players.find((p) => p.id === socket.id);
        if (!existingPlayer) {
          const safeNickname =
            typeof nickname === "string" && nickname.trim()
              ? nickname.trim()
              : `Explorer-${socket.id.slice(0, 4)}`;
          room.players.push({
            id: socket.id,
            nickname: safeNickname,
            score: 0,
            lastRoundScore: 0,
            hasGuessed: false,
            guessLat: null,
            guessLng: null,
            distanceKm: null,
            isLocal: false,
          });
        }

        broadcastRoom(cleanRoomCode);
      }
    );

    socket.on("add_local_player", ({ roomCode, nickname }: AddLocalPlayerPayload) => {
      const room = rooms.get(roomCode);
      if (!room || room.hostId !== socket.id) return;

      const safeNickname =
        typeof nickname === "string" && nickname.trim()
          ? nickname.trim()
          : `Player ${room.players.length + 1}`;

      room.players.push({
        id: `local-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        nickname: safeNickname,
        score: 0,
        lastRoundScore: 0,
        hasGuessed: false,
        guessLat: null,
        guessLng: null,
        distanceKm: null,
        isLocal: true,
      });

      broadcastRoom(roomCode);
    });

    socket.on(
      "remove_local_player",
      ({ roomCode, playerId }: RemoveLocalPlayerPayload) => {
        const room = rooms.get(roomCode);
        if (!room || room.hostId !== socket.id) return;

        room.players = room.players.filter(
          (p) => !(p.id === playerId && p.isLocal)
        );
        broadcastRoom(roomCode);
      }
    );

    socket.on(
      "update_settings",
      ({ roomCode, newSettings }: UpdateSettingsPayload) => {
        const room = rooms.get(roomCode);
        if (!room || room.hostId !== socket.id || !newSettings) return;

        const nextSettings = { ...room.settings };

        if (typeof newSettings.mapId === "string" && newSettings.mapId.trim()) {
          nextSettings.mapId = newSettings.mapId.trim();
        }
        if (isValidGameMode(newSettings.gameMode)) {
          nextSettings.gameMode = newSettings.gameMode;
        }
        if (isValidCameraControl(newSettings.cameraControl)) {
          nextSettings.cameraControl = newSettings.cameraControl;
        }
        if (
          typeof newSettings.roundTimeSec === "number" &&
          Number.isFinite(newSettings.roundTimeSec) &&
          newSettings.roundTimeSec >= 0
        ) {
          nextSettings.roundTimeSec = Math.round(newSettings.roundTimeSec);
        }
        if (
          typeof newSettings.totalRounds === "number" &&
          Number.isFinite(newSettings.totalRounds) &&
          newSettings.totalRounds >= 1
        ) {
          nextSettings.totalRounds = Math.min(
            50,
            Math.round(newSettings.totalRounds)
          );
        }
        if (typeof newSettings.scoreMode === "string") {
          nextSettings.scoreMode = newSettings.scoreMode;
        }
        if (typeof newSettings.includeProvinceBonus === "boolean") {
          nextSettings.includeProvinceBonus = newSettings.includeProvinceBonus;
        }
        if (typeof newSettings.hideCompass === "boolean") {
          nextSettings.hideCompass = newSettings.hideCompass;
        }
        if (typeof newSettings.noDuplicateDrops === "boolean") {
          nextSettings.noDuplicateDrops = newSettings.noDuplicateDrops;
        }
        if (
          newSettings.pinpointSubmitMode === "LOCK" ||
          newSettings.pinpointSubmitMode === "ALLOW_CHANGE"
        ) {
          nextSettings.pinpointSubmitMode = newSettings.pinpointSubmitMode;
        }

        room.settings = nextSettings;
        broadcastRoom(roomCode);
      }
    );

    socket.on("start_game", async ({ roomCode }: RoomActionPayload) => {
      const room = rooms.get(roomCode);
      if (!room || room.hostId !== socket.id) return;

      const requestedRounds = Math.max(
        1,
        Math.min(50, Math.round(room.settings.totalRounds || 5))
      );

      let selectedQuestions: GameQuestion[] = [];

      try {
        if (
          room.settings.gameMode === "PINPOINTING" ||
          room.settings.gameMode === "CITY_COUNTRY"
        ) {
          const dbLocations = await prisma.locationQuestion.findMany({
            where: { mapId: room.settings.mapId },
          });

          const uniqueMap = new Map<string, (typeof dbLocations)[number]>();
          for (const loc of dbLocations) {
            const key = `${loc.city.trim().toLowerCase()}|${loc.province
              .trim()
              .toLowerCase()}|${loc.lat.toFixed(4)}|${loc.lng.toFixed(4)}`;
            if (!uniqueMap.has(key)) {
              uniqueMap.set(key, loc);
            }
          }

          const shuffled = shuffleArray(Array.from(uniqueMap.values())).slice(
            0,
            requestedRounds
          );
          selectedQuestions = shuffled.map((loc) => ({
            ...loc,
            heading: Math.floor(Math.random() * 360),
          }));
        } else if (room.settings.gameMode === "ANTHEM") {
          const uniqueAnthems = Array.from(
            new Map(
              enrichedAnthems.map((a) => [a.title.trim().toLowerCase(), a])
            ).values()
          );
          selectedQuestions = shuffleArray(uniqueAnthems).slice(
            0,
            requestedRounds
          );
        } else if (room.settings.gameMode === "CULTURE") {
          const uniqueCultures = Array.from(
            new Map(
              enrichedCultures.map((c) => [c.title.trim().toLowerCase(), c])
            ).values()
          );
          selectedQuestions = shuffleArray(uniqueCultures).slice(
            0,
            requestedRounds
          );
        }
      } catch (err) {
        const safeMsg =
          err instanceof Error
            ? err.message.replace(/postgres(ql)?:\/\/\S+/gi, "[REDACTED]")
            : String(err);
        console.error("Gagal memuat bank soal untuk start_game:", safeMsg);
        socket.emit("room_error", {
          message: "Gagal memuat soal dari database. Silakan coba lagi.",
        });
        return;
      }

      if (selectedQuestions.length === 0) {
        socket.emit("room_error", {
          message:
            "Soal untuk peta atau mode ini belum tersedia. Pilih peta lain atau pastikan database sudah terisi.",
        });
        return;
      }

      room.questions = selectedQuestions;
      room.settings.totalRounds = selectedQuestions.length;
      room.currentRound = 1;
      room.status = "IN_PROGRESS";
      room.timeLeft = room.settings.roundTimeSec;
      room.draftGuesses = new Map();
      room.players.forEach((p) => {
        p.score = 0;
        p.lastRoundScore = 0;
        p.hasGuessed = false;
        p.guessLat = null;
        p.guessLng = null;
        p.distanceKm = null;
        p.guessTimeSec = null;
        p.guessAnswer = null;
        p.answerMatchType = null;
        p.wrongGuesses = [];
        p.maxLives = 3;
        p.roundHistory = [];
      });

      startRoundTimer(roomCode);
    });

    // Simpan pin/tebakan sementara secara diam-diam (hanya dipakai jika waktu habis)
    socket.on("update_draft_guess", ({ roomCode, payload }: SubmitGuessPayload) => {
      const room = rooms.get(roomCode);
      if (!room || room.status !== "IN_PROGRESS") return;

      const player = room.players.find((p) => p.id === socket.id);
      if (!player) return;

      const allowPinChange =
        room.settings.gameMode === "PINPOINTING" &&
        room.settings.pinpointSubmitMode === "ALLOW_CHANGE";
      if (player.hasGuessed && !allowPinChange) return;

      if (!room.draftGuesses) room.draftGuesses = new Map();

      if (room.settings.gameMode === "PINPOINTING") {
        if (isValidCoordinate(payload?.lat, payload?.lng)) {
          room.draftGuesses.set(socket.id, {
            lat: payload.lat,
            lng: payload.lng,
          });
        }
      } else if (typeof payload?.answer === "string") {
        const cleanAnswer = payload.answer.trim();
        if (cleanAnswer) {
          room.draftGuesses.set(socket.id, { answer: cleanAnswer });
        } else {
          room.draftGuesses.delete(socket.id);
        }
      }
    });

    socket.on("submit_guess", ({ roomCode, payload }: SubmitGuessPayload) => {
      const room = rooms.get(roomCode);
      if (!room || room.status !== "IN_PROGRESS") return;

      const player = room.players.find((p) => p.id === socket.id);
      if (!player) return;

      const allowPinChange =
        room.settings.gameMode === "PINPOINTING" &&
        room.settings.pinpointSubmitMode === "ALLOW_CHANGE";
      if (player.hasGuessed && !allowPinChange) return;

      const currentQ = room.questions[room.currentRound - 1];
      if (!currentQ) return;

      const result = applyGuessToPlayer(room, player, payload);
      if (!result.accepted) {
        if (room.settings.gameMode === "PINPOINTING") {
          socket.emit("room_error", {
            message: "Koordinat tebakan tidak valid.",
          });
        }
        return;
      }

      const onlinePlayers = room.players.filter((p) => !p.isLocal);

      // Mode PINPOINTING:
      // - LOCK (Default): pindah ke hasil segera jika SELURUH pemain online sudah submit; jika belum, pemain tetap jelajah
      // - ALLOW_CHANGE: selalu tunggu hingga waktu habis agar pemain tetap bebas mengganti pin
      if (room.settings.gameMode === "PINPOINTING") {
        if (room.settings.pinpointSubmitMode !== "ALLOW_CHANGE") {
          const allSubmitted =
            onlinePlayers.length > 0 && onlinePlayers.every((p) => p.hasGuessed);
          if (allSubmitted) {
            clearRoomTimer(room);
            room.roundEndsAt = null;
            room.draftGuesses?.clear();
            room.status = "ROUND_SUMMARY";
          }
        }
        broadcastRoom(roomCode);
        return;
      }

      // Mode CITY_COUNTRY: langsung ke hasil jika SEMUA pemain online sudah selesai (benar maupun habis 3 nyawa)
      if (room.settings.gameMode === "CITY_COUNTRY") {
        const allFinished =
          onlinePlayers.length > 0 && onlinePlayers.every((p) => p.hasGuessed);
        if (allFinished) {
          clearRoomTimer(room);
          room.roundEndsAt = null;
          room.draftGuesses?.clear();
          room.status = "ROUND_SUMMARY";
        }
        broadcastRoom(roomCode);
        return;
      }

      // Mode ANTHEM & CULTURE: pindah ke hasil saat seluruh pemain online sudah menjawab
      const allGuessed =
        onlinePlayers.length > 0 && onlinePlayers.every((p) => p.hasGuessed);
      if (allGuessed) {
        clearRoomTimer(room);
        room.draftGuesses?.clear();
        room.status = "ROUND_SUMMARY";
      }

      broadcastRoom(roomCode);
    });

    socket.on("next_round", ({ roomCode }: RoomActionPayload) => {
      const room = rooms.get(roomCode);
      if (!room || room.hostId !== socket.id) return;

      if (room.currentRound >= room.settings.totalRounds) {
        clearRoomTimer(room);
        room.draftGuesses?.clear();
        room.status = "FINISHED";
        broadcastRoom(roomCode);
      } else {
        room.currentRound += 1;
        room.status = "IN_PROGRESS";
        room.timeLeft = room.settings.roundTimeSec;
        room.draftGuesses?.clear();
        room.players.forEach((p) => {
          p.hasGuessed = false;
          p.lastRoundScore = 0;
          p.guessLat = null;
          p.guessLng = null;
          p.distanceKm = null;
          p.guessTimeSec = null;
          p.guessAnswer = null;
          p.answerMatchType = null;
          p.wrongGuesses = [];
          p.maxLives = 3;
        });
        startRoundTimer(roomCode);
      }
    });

    socket.on("disconnect", () => {
      rooms.forEach((room, code) => {
        const idx = room.players.findIndex((p) => p.id === socket.id);
        if (idx === -1) return;

        room.draftGuesses?.delete(socket.id);
        room.players.splice(idx, 1);
        const remainingOnline = room.players.filter((p) => !p.isLocal);

        if (remainingOnline.length === 0) {
          clearRoomTimer(room);
          rooms.delete(code);
        } else {
          if (room.hostId === socket.id) {
            room.hostId = remainingOnline[0].id;
          }
          broadcastRoom(code);
        }
      });
    });
  });

  httpServer.listen(port, () => {
    console.log(`> 🚀 Server NusantaraGeo siap di http://${hostname}:${port}`);
  });
}).catch((err) => {
  console.error("❌ Gagal menjalankan Next.js:", err);
});

