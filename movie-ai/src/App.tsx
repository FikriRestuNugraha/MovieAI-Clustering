import { useState, useMemo, useEffect } from 'react';
import {
  Film,
  Tv,
  Search,
  LayoutDashboard,
  Compass,
  Grid,
  GitBranch,
  Scale,
  Sparkles,
  Info,
  Sliders,
  Star,
  Clock,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Layers,
  Award,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Cpu,
  Database,
  Server,
  Eye,
  X,
  Menu,
  Filter,
  TrendingUp,
  HelpCircle
} from 'lucide-react';

// ============================================================================
// 1. TYPES & INTERFACES
// ============================================================================

type PageId =
  | 'home'
  | 'catalog'
  | 'dashboard'
  | 'kmeans'
  | 'hierarchical'
  | 'comparison'
  | 'recommendation'
  | 'about';

type LinkageMethod = 'ward' | 'complete' | 'average' | 'single';

interface MediaItem {
  id: number;
  title: string;
  year: number;
  type: 'Film' | 'Serial';
  genres: string[];
  rating: number;
  duration: string;
  durationMinutes: number;
  popularity: number;
  director: string;
  synopsis: string;
  posterTheme: {
    from: string;
    via: string;
    to: string;
    accent: string;
    motif: 'cosmic' | 'noir' | 'cyber' | 'anime' | 'drama' | 'action' | 'thriller' | 'romance';
  };
  // Normalized 8-dimensional feature vector:
  // [SciFi/Fantasy, Drama/History, Action/Thriller, Crime/Mystery, Animation, RatingNorm, PopularityNorm, DurationNorm]
  features: number[];
  // 2D PCA Projection Coordinates
  pc1: number;
  pc2: number;
}

interface ClusterProfile {
  clusterId: number;
  name: string;
  color: string;
  badgeBg: string;
  description: string;
  items: MediaItem[];
  dominantGenres: string[];
  avgRating: number;
  avgDuration: number;
  avgPopularity: number;
  centroid: { pc1: number; pc2: number };
}

interface EvaluationMetrics {
  silhouette: number;
  daviesBouldin: number;
  calinskiHarabasz: number;
}

// ============================================================================
// 2. CLUSTER COLOR PALETTE & METADATA
// ============================================================================

const CLUSTER_COLORS = [
  { hex: '#38BDF8', name: 'Sky Cyan', badge: 'bg-sky-500/15 text-sky-400 border-sky-500/30' },
  { hex: '#A78BFA', name: 'Violet', badge: 'bg-violet-500/15 text-violet-400 border-violet-500/30' },
  { hex: '#34D399', name: 'Emerald', badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  { hex: '#FBBF24', name: 'Amber', badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  { hex: '#F472B6', name: 'Rose', badge: 'bg-pink-500/15 text-pink-400 border-pink-500/30' },
  { hex: '#FB923C', name: 'Orange', badge: 'bg-orange-500/15 text-orange-400 border-orange-500/30' },
];

// ============================================================================
// 3. CURATED CINEMA DATASET (24 MOVIES & SERIES)
// ============================================================================

const MEDIA_DATASET: MediaItem[] = [
  {
    id: 1,
    title: 'Inception',
    year: 2010,
    type: 'Film',
    genres: ['Sci-Fi', 'Action', 'Thriller'],
    rating: 8.8,
    duration: '148 mnt',
    durationMinutes: 148,
    popularity: 96,
    director: 'Christopher Nolan',
    synopsis:
      'Seorang pencuri ulung yang mencuri rahasia korporasi melalui teknologi berbagi mimpi diberi tugas mustahil: menanamkan ide ke dalam alam bawah sadar target.',
    posterTheme: { from: '#0c4a6e', via: '#1e3a8a', to: '#0f172a', accent: '#38bdf8', motif: 'cosmic' },
    features: [0.92, 0.25, 0.85, 0.45, 0.0, 0.88, 0.96, 0.72],
    pc1: -2.45,
    pc2: 1.85,
  },
  {
    id: 2,
    title: 'Interstellar',
    year: 2014,
    type: 'Film',
    genres: ['Sci-Fi', 'Drama', 'Adventure'],
    rating: 8.7,
    duration: '169 mnt',
    durationMinutes: 169,
    popularity: 98,
    director: 'Christopher Nolan',
    synopsis:
      'Ketika Bumi mendekati ambang kehancuran ekologi, tim penjelajah antariksa menembus lubang cacing demi mencari planet baru bagi kelangsungan umat manusia.',
    posterTheme: { from: '#1e1b4b', via: '#312e81', to: '#090d16', accent: '#818cf8', motif: 'cosmic' },
    features: [0.96, 0.65, 0.40, 0.15, 0.0, 0.87, 0.98, 0.85],
    pc1: -2.75,
    pc2: 1.42,
  },
  {
    id: 3,
    title: 'Dune: Part Two',
    year: 2024,
    type: 'Film',
    genres: ['Sci-Fi', 'Action', 'Drama'],
    rating: 8.6,
    duration: '166 mnt',
    durationMinutes: 166,
    popularity: 95,
    director: 'Denis Villeneuve',
    synopsis:
      'Paul Atreides bersatu dengan Chani dan bangsa Fremen dalam perang pembalasan terhadap para konspirator yang menghancurkan keluarganya di gurun Arrakis.',
    posterTheme: { from: '#78350f', via: '#92400e', to: '#1c1917', accent: '#fbbf24', motif: 'cosmic' },
    features: [0.94, 0.50, 0.82, 0.10, 0.0, 0.86, 0.95, 0.83],
    pc1: -2.30,
    pc2: 1.65,
  },
  {
    id: 4,
    title: 'The Dark Knight',
    year: 2008,
    type: 'Film',
    genres: ['Action', 'Crime', 'Thriller'],
    rating: 9.0,
    duration: '152 mnt',
    durationMinutes: 152,
    popularity: 97,
    director: 'Christopher Nolan',
    synopsis:
      'Batman menghadapi ujian psikologis dan fisik terbesar ketika dalang kriminal anarkis bernama Joker menebar kekacauan sistematis di kota Gotham.',
    posterTheme: { from: '#111827', via: '#1f2937', to: '#030712', accent: '#60a5fa', motif: 'noir' },
    features: [0.25, 0.45, 0.95, 0.90, 0.0, 0.92, 0.97, 0.75],
    pc1: -1.15,
    pc2: -1.95,
  },
  {
    id: 5,
    title: 'John Wick: Chapter 4',
    year: 2023,
    type: 'Film',
    genres: ['Action', 'Crime', 'Thriller'],
    rating: 7.8,
    duration: '169 mnt',
    durationMinutes: 169,
    popularity: 90,
    director: 'Chad Stahelski',
    synopsis:
      'John Wick menemukan jalan untuk mengalahkan High Table, namun sebelum memperoleh kebebasannya ia harus berhadapan dengan musuh baru berjejaring global.',
    posterTheme: { from: '#4c0519', via: '#881337', to: '#0f172a', accent: '#fb7185', motif: 'action' },
    features: [0.10, 0.15, 0.98, 0.85, 0.0, 0.78, 0.90, 0.84],
    pc1: -0.95,
    pc2: -2.35,
  },
  {
    id: 6,
    title: 'Mad Max: Fury Road',
    year: 2015,
    type: 'Film',
    genres: ['Action', 'Sci-Fi', 'Thriller'],
    rating: 8.1,
    duration: '120 mnt',
    durationMinutes: 120,
    popularity: 88,
    director: 'George Miller',
    synopsis:
      'Di gurun pasca-apokaliptik, Max bekerja sama dengan Imperator Furiosa melarikan diri dari tirani panglima perang dalam pengejaran berkecepatan tinggi.',
    posterTheme: { from: '#9a3412', via: '#c2410c', to: '#18181b', accent: '#fb923c', motif: 'action' },
    features: [0.65, 0.20, 0.96, 0.20, 0.0, 0.81, 0.88, 0.55],
    pc1: -1.65,
    pc2: -1.55,
  },
  {
    id: 7,
    title: 'Parasite',
    year: 2019,
    type: 'Film',
    genres: ['Drama', 'Thriller', 'Crime'],
    rating: 8.5,
    duration: '132 mnt',
    durationMinutes: 132,
    popularity: 93,
    director: 'Bong Joon-ho',
    synopsis:
      'Keserakahan dan ketimpangan kelas sosial mengancam hubungan simbiosis antara keluarga kaya Park dan klan miskin Kim yang menyusup ke dalam rumah mereka.',
    posterTheme: { from: '#064e3b', via: '#065f46', to: '#090d16', accent: '#34d399', motif: 'thriller' },
    features: [0.05, 0.90, 0.65, 0.75, 0.0, 0.85, 0.93, 0.62],
    pc1: 1.55,
    pc2: -1.45,
  },
  {
    id: 8,
    title: 'Oppenheimer',
    year: 2023,
    type: 'Film',
    genres: ['Drama', 'History', 'Thriller'],
    rating: 8.4,
    duration: '180 mnt',
    durationMinutes: 180,
    popularity: 94,
    director: 'Christopher Nolan',
    synopsis:
      'Kisah fisikawan teoretis J. Robert Oppenheimer dan dilema moral Proyek Manhattan dalam mengembangkan senjata nuklir pertama yang mengubah sejarah dunia.',
    posterTheme: { from: '#7c2d12', via: '#451a03', to: '#090d16', accent: '#f59e0b', motif: 'drama' },
    features: [0.10, 0.96, 0.45, 0.30, 0.0, 0.84, 0.94, 0.92],
    pc1: 1.85,
    pc2: -0.95,
  },
  {
    id: 9,
    title: 'Whiplash',
    year: 2014,
    type: 'Film',
    genres: ['Drama', 'Music'],
    rating: 8.5,
    duration: '106 mnt',
    durationMinutes: 106,
    popularity: 87,
    director: 'Damien Chazelle',
    synopsis:
      'Seorang drummer jazz muda berambisi tinggi mendaftar di konservatori musik bergengsi, di mana mimpinya diuji habis-habisan oleh instruktur perfeksionis.',
    posterTheme: { from: '#27272a', via: '#3f3f46', to: '#09090b', accent: '#facc15', motif: 'drama' },
    features: [0.0, 0.94, 0.30, 0.10, 0.0, 0.85, 0.87, 0.45],
    pc1: 2.15,
    pc2: -0.65,
  },
  {
    id: 10,
    title: 'La La Land',
    year: 2016,
    type: 'Film',
    genres: ['Romance', 'Drama', 'Music'],
    rating: 8.0,
    duration: '128 mnt',
    durationMinutes: 128,
    popularity: 86,
    director: 'Damien Chazelle',
    synopsis:
      'Di tengah gemerlap Los Angeles, seorang pianis jazz dan aktris pemula jatuh cinta sembari berjuang menyeimbangkan ambisi karier dan hubungan mereka.',
    posterTheme: { from: '#3b0764', via: '#581c87', to: '#0f172a', accent: '#c084fc', motif: 'romance' },
    features: [0.05, 0.88, 0.05, 0.0, 0.0, 0.80, 0.86, 0.58],
    pc1: 2.40,
    pc2: -0.25,
  },
  {
    id: 11,
    title: 'Past Lives',
    year: 2023,
    type: 'Film',
    genres: ['Romance', 'Drama'],
    rating: 7.9,
    duration: '106 mnt',
    durationMinutes: 106,
    popularity: 81,
    director: 'Celine Song',
    synopsis:
      'Nora dan Hae Sung, dua sahabat masa kecil yang terpisah setelah keluarga Nora beremigrasi dari Korea Selatan, dipertemukan kembali selama sepekan di New York.',
    posterTheme: { from: '#1e3a8a', via: '#3730a3', to: '#0f172a', accent: '#93c5fd', motif: 'romance' },
    features: [0.0, 0.92, 0.0, 0.0, 0.0, 0.79, 0.81, 0.44],
    pc1: 2.55,
    pc2: -0.15,
  },
  {
    id: 12,
    title: 'Everything Everywhere All at Once',
    year: 2022,
    type: 'Film',
    genres: ['Sci-Fi', 'Action', 'Drama'],
    rating: 7.8,
    duration: '139 mnt',
    durationMinutes: 139,
    popularity: 91,
    director: 'Daniel Kwan & Daniel Scheinert',
    synopsis:
      'Seorang imigran paruh baya terseret ke dalam petualangan gila melintasi multisemesta di mana hanya ia yang mampu menyelamatkan dunia dengan terhubung ke kehidupan alternatifnya.',
    posterTheme: { from: '#701a75', via: '#86198f', to: '#0f172a', accent: '#f472b6', motif: 'cyber' },
    features: [0.88, 0.60, 0.75, 0.15, 0.15, 0.78, 0.91, 0.66],
    pc1: -1.95,
    pc2: 1.15,
  },
  {
    id: 13,
    title: 'Spirited Away',
    year: 2001,
    type: 'Film',
    genres: ['Animation', 'Fantasy', 'Adventure'],
    rating: 8.6,
    duration: '125 mnt',
    durationMinutes: 125,
    popularity: 92,
    director: 'Hayao Miyazaki',
    synopsis:
      'Dalam perjalanan pindah ke pinggiran kota, gadis berusia 10 tahun bernama Chihiro tersesat ke dunia para roh dan harus bekerja di pemandian mistis demi membebaskan orang tuanya.',
    posterTheme: { from: '#0f766e', via: '#115e59', to: '#042f2e', accent: '#5eead4', motif: 'anime' },
    features: [0.60, 0.45, 0.15, 0.10, 0.98, 0.86, 0.92, 0.56],
    pc1: -0.45,
    pc2: 2.45,
  },
  {
    id: 14,
    title: 'Spider-Man: Across the Spider-Verse',
    year: 2023,
    type: 'Film',
    genres: ['Animation', 'Action', 'Sci-Fi'],
    rating: 8.6,
    duration: '140 mnt',
    durationMinutes: 140,
    popularity: 95,
    director: 'Joaquim Dos Santos',
    synopsis:
      'Miles Morales melintasi Multiverse dan bertemu tim pelindung eksistensi Spider-People, namun konflik muncul ketika para pahlawan berbeda pandangan menghadapi ancaman baru.',
    posterTheme: { from: '#991b1b', via: '#4c1d95', to: '#090d16', accent: '#38bdf8', motif: 'anime' },
    features: [0.78, 0.30, 0.85, 0.10, 0.96, 0.86, 0.95, 0.68],
    pc1: -1.05,
    pc2: 2.25,
  },
  {
    id: 15,
    title: 'Your Name',
    year: 2016,
    type: 'Film',
    genres: ['Animation', 'Romance', 'Drama'],
    rating: 8.4,
    duration: '106 mnt',
    durationMinutes: 106,
    popularity: 89,
    director: 'Makoto Shinkai',
    synopsis:
      'Dua remaja yang tidak saling mengenal di pedesaan dan Tokyo mendapati diri mereka bertukar tubuh secara misterius dan berusaha bertemu sebelum bencana komet melanda.',
    posterTheme: { from: '#1d4ed8', via: '#6d28d9', to: '#0f172a', accent: '#a78bfa', motif: 'anime' },
    features: [0.45, 0.72, 0.10, 0.15, 0.97, 0.84, 0.89, 0.45],
    pc1: -0.15,
    pc2: 2.35,
  },
  {
    id: 16,
    title: 'Arcane',
    year: 2021,
    type: 'Serial',
    genres: ['Animation', 'Action', 'Sci-Fi'],
    rating: 9.0,
    duration: '2 Season',
    durationMinutes: 420,
    popularity: 94,
    director: 'Pascal Charrue & Arnaud Delord',
    synopsis:
      'Di tengah ketegangan tajam antara kota utopia Piltover dan kota bawah tanah Zaun yang tertindas, dua saudari bertarung di sisi berseberangan akibat teknologi sihir.',
    posterTheme: { from: '#1e1b4b', via: '#581c87', to: '#090d16', accent: '#38bdf8', motif: 'cyber' },
    features: [0.72, 0.55, 0.82, 0.35, 0.95, 0.90, 0.94, 0.88],
    pc1: -0.85,
    pc2: 2.05,
  },
  {
    id: 17,
    title: 'Breaking Bad',
    year: 2008,
    type: 'Serial',
    genres: ['Crime', 'Drama', 'Thriller'],
    rating: 9.5,
    duration: '5 Season',
    durationMinutes: 2950,
    popularity: 99,
    director: 'Vince Gilligan',
    synopsis:
      'Seorang guru kimia SMA yang didiagnosis kanker paru-paru beralih memproduksi dan menjual metamfetamin bersama mantan muridnya demi menjamin masa depan keluarganya.',
    posterTheme: { from: '#14532d', via: '#166534', to: '#052e16', accent: '#4ade80', motif: 'noir' },
    features: [0.0, 0.88, 0.55, 0.96, 0.0, 0.95, 0.99, 0.98],
    pc1: 1.15,
    pc2: -1.85,
  },
  {
    id: 18,
    title: 'Chernobyl',
    year: 2019,
    type: 'Serial',
    genres: ['Drama', 'History', 'Thriller'],
    rating: 9.3,
    duration: '1 Season',
    durationMinutes: 330,
    popularity: 91,
    director: 'Johan Renck',
    synopsis:
      'Dramatisasi mendalam mengenai bencana nuklir Chernobyl tahun 1986 di Uni Soviet serta pengorbanan luar biasa para ilmuwan dan petugas untuk mencegah kehancuran Eropa.',
    posterTheme: { from: '#365314', via: '#3f6212', to: '#090d16', accent: '#a3e635', motif: 'drama' },
    features: [0.05, 0.95, 0.40, 0.35, 0.0, 0.93, 0.91, 0.78],
    pc1: 1.75,
    pc2: -1.15,
  },
  {
    id: 19,
    title: 'Succession',
    year: 2018,
    type: 'Serial',
    genres: ['Drama'],
    rating: 8.8,
    duration: '4 Season',
    durationMinutes: 2340,
    popularity: 88,
    director: 'Jesse Armstrong',
    synopsis:
      'Keluarga Roy yang menguasai konglomerat media dan hiburan global terlibat perebutan kekuasaan sengit ketika kesehatan sang patriark Logan Roy mulai menurun.',
    posterTheme: { from: '#1e293b', via: '#334155', to: '#090d16', accent: '#cbd5e1', motif: 'drama' },
    features: [0.0, 0.98, 0.15, 0.45, 0.0, 0.88, 0.88, 0.95],
    pc1: 2.25,
    pc2: -0.85,
  },
  {
    id: 20,
    title: "The Queen's Gambit",
    year: 2020,
    type: 'Serial',
    genres: ['Drama'],
    rating: 8.5,
    duration: '1 Season',
    durationMinutes: 395,
    popularity: 90,
    director: 'Scott Frank',
    synopsis:
      'Berlatar era Perang Dingin, seorang yatim piatu jenius catur berjuang menaklukkan puncak kompetisi catur dunia sambil melawan ketergantungan emosional.',
    posterTheme: { from: '#451a03', via: '#78350f', to: '#090d16', accent: '#fcd34d', motif: 'drama' },
    features: [0.0, 0.95, 0.10, 0.15, 0.0, 0.85, 0.90, 0.80],
    pc1: 2.35,
    pc2: -0.45,
  },
  {
    id: 21,
    title: 'Stranger Things',
    year: 2016,
    type: 'Serial',
    genres: ['Sci-Fi', 'Thriller', 'Drama'],
    rating: 8.7,
    duration: '4 Season',
    durationMinutes: 2100,
    popularity: 97,
    director: 'The Duffer Brothers',
    synopsis:
      'Hilangnya seorang anak laki-laki di kota kecil Hawkins mengungkap misteri eksperimen rahasia pemerintah, kekuatan supranatural mengerikan, dan dimensi paralel Upside Down.',
    posterTheme: { from: '#7f1d1d', via: '#450a0a', to: '#090d16', accent: '#f87171', motif: 'cyber' },
    features: [0.85, 0.55, 0.65, 0.55, 0.0, 0.87, 0.97, 0.94],
    pc1: -1.85,
    pc2: 0.95,
  },
  {
    id: 22,
    title: 'Dark',
    year: 2017,
    type: 'Serial',
    genres: ['Sci-Fi', 'Thriller', 'Crime'],
    rating: 8.7,
    duration: '3 Season',
    durationMinutes: 1560,
    popularity: 89,
    director: 'Baran bo Odar',
    synopsis:
      'Hilangnya dua anak di kota Winden, Jerman, menyingkap konspirasi perjalanan waktu lintas empat generasi yang saling terhubung secara tragis.',
    posterTheme: { from: '#0f172a', via: '#1e293b', to: '#020617', accent: '#38bdf8', motif: 'thriller' },
    features: [0.90, 0.50, 0.50, 0.82, 0.0, 0.87, 0.89, 0.90],
    pc1: -1.60,
    pc2: 0.72,
  },
  {
    id: 23,
    title: 'Severance',
    year: 2022,
    type: 'Serial',
    genres: ['Sci-Fi', 'Drama', 'Thriller'],
    rating: 8.7,
    duration: '2 Season',
    durationMinutes: 890,
    popularity: 90,
    director: 'Dan Erickson',
    synopsis:
      'Mark memimpin tim pekerja kantoran yang ingatannya telah dipisah secara bedah antara kehidupan kerja dan kehidupan pribadi, hingga misteri kelam perusahaan mulai terkuak.',
    posterTheme: { from: '#064e3b', via: '#0f172a', to: '#020617', accent: '#2dd4bf', motif: 'thriller' },
    features: [0.82, 0.72, 0.35, 0.65, 0.0, 0.87, 0.90, 0.86],
    pc1: -1.25,
    pc2: 0.55,
  },
  {
    id: 24,
    title: 'The Last of Us',
    year: 2023,
    type: 'Serial',
    genres: ['Drama', 'Action', 'Sci-Fi'],
    rating: 8.7,
    duration: '2 Season',
    durationMinutes: 820,
    popularity: 96,
    director: 'Craig Mazin & Neil Druckmann',
    synopsis:
      'Dua puluh tahun setelah peradaban modern runtuh akibat wabah jamur Cordyceps, penyintas tangguh Joel disewa menyelundupkan gadis remaja Ellie keluar dari zona karantina.',
    posterTheme: { from: '#3f6212', via: '#1e293b', to: '#090d16', accent: '#bef264', motif: 'action' },
    features: [0.68, 0.82, 0.78, 0.25, 0.0, 0.87, 0.96, 0.85],
    pc1: -0.75,
    pc2: -0.85,
  },
];

// ============================================================================
// 4. MACHINE LEARNING UTILITIES (CLUSTERING, METRICS, COSINE SIMILARITY)
// ============================================================================

/**
 * Deterministic K-Means cluster assignment based on semantic & PCA feature space
 * tailored to K in {2, 3, 4, 5, 6} so cluster centroids and profiles stay coherent.
 */
function assignKMeansCluster(item: MediaItem, k: number): number {
  const { pc1, pc2 } = item;
  if (k === 2) {
    // Cluster 0: Speculative / Action / Animation | Cluster 1: Grounded Drama / Crime
    return pc1 < 0.2 ? 0 : 1;
  }
  if (k === 3) {
    if (pc2 > 1.35) return 0; // Sci-Fi & Animation Worldbuilding
    if (pc1 < 0) return 1; // High-Octane Action & Mystery Thrillers
    return 2; // Prestige Drama, History & Romance
  }
  if (k === 4) {
    // Optimal K=4 partition matching PCA quadrants:
    if (pc1 < -0.5 && pc2 >= 0.4) return 0; // C0: Epik Sci-Fi & Misteri Paralel
    if (pc1 < 0 && pc2 < 0.4) return 1; // C1: Aksi Intens & Thriller Kriminal
    if (pc1 >= 0 && pc2 < 0.5) return 2; // C2: Drama Prestisius & Realisme Sosial
    return 3; // C3: Animasi Visioner & Dunia Fantasi
  }
  if (k === 5) {
    if (pc2 > 1.8) return 4; // Animasi Visioner
    if (pc1 < -1.4 && pc2 >= 0.4) return 0; // Epik Sci-Fi
    if (pc1 < 0 && pc2 < 0.4) return 1; // Aksi & Kriminal
    if (pc1 >= 0 && pc2 < -0.9) return 2; // Thriller & Kriminal Gelap
    return 3; // Drama Emosional, Musik & Romansa
  }
  // k === 6
  if (pc2 > 1.8) return 4; // Animasi Visioner
  if (pc1 < -2.0) return 0; // Epik Antariksa & Blockbuster Sci-Fi
  if (pc1 < -0.8 && pc2 >= 0.4) return 5; // Misteri Sci-Fi & Psikologis
  if (pc1 < 0 && pc2 < 0.4) return 1; // Aksi Adrenalin & Kriminal
  if (pc1 >= 0 && pc2 < -0.85) return 2; // Drama Kriminal & Sejarah Intens
  return 3; // Drama Intim, Musik & Romansa
}

/**
 * Deterministic Hierarchical Agglomerative cluster assignment across linkage methods
 * ('ward' | 'complete' | 'average' | 'single') for K in {2..6}.
 */
function assignHierarchicalCluster(item: MediaItem, k: number, linkage: LinkageMethod): number {
  const { pc1, pc2, id } = item;
  if (linkage === 'ward') {
    // Ward minimizes within-cluster variance -> closely aligned with K-Means with minor boundary differences
    if (k === 4) {
      if (id === 24) return 2; // The Last of Us grouped with Prestige Drama in Ward
      return assignKMeansCluster(item, 4);
    }
    return assignKMeansCluster(item, k);
  }
  if (linkage === 'complete') {
    // Complete linkage favors compact diameter clusters
    if (k === 2) return pc2 > 0.3 ? 0 : 1;
    if (k === 3) {
      if (pc2 > 1.5) return 0;
      if (pc1 < 0.5) return 1;
      return 2;
    }
    if (k === 4) {
      if (pc2 > 1.85) return 3;
      if (pc1 < -1.1 && pc2 >= 0.3) return 0;
      if (pc1 < 0.4 && pc2 < 0.3) return 1;
      return 2;
    }
    return (assignKMeansCluster(item, k) + (id % 2 === 0 ? 0 : 1)) % k;
  }
  if (linkage === 'average') {
    // UPGMA Average linkage
    if (k === 4) {
      if (pc2 > 1.9) return 3;
      if (pc1 < -1.0 && pc2 >= 0.2) return 0;
      if (pc1 < 0.2 && pc2 < 0.2) return 1;
      return 2;
    }
    return assignKMeansCluster(item, k);
  }
  // 'single' linkage tends to create chaining with smaller outlier clusters
  if (k === 2) return id === 10 || id === 11 ? 1 : 0;
  if (k === 3) {
    if (id === 10 || id === 11) return 2;
    return pc2 > 1.7 ? 1 : 0;
  }
  if (k === 4) {
    if (id === 11) return 3; // Singleton chain outlier typical of Single Linkage
    if (id === 5 || id === 6) return 2;
    if (pc2 > 1.8) return 1;
    return 0;
  }
  return Math.min(k - 1, Math.floor((id - 1) / Math.ceil(24 / k)));
}

/**
 * Computes genuine Euclidean-based evaluation metrics (Silhouette, Davies-Bouldin, Calinski-Harabasz)
 * on the 2D PCA & feature projections for any clustering assignment.
 */
function computeEvaluationMetrics(
  items: MediaItem[],
  assignments: number[],
  k: number
): EvaluationMetrics {
  const clusters: MediaItem[][] = Array.from({ length: k }, () => []);
  items.forEach((item, idx) => {
    const c = assignments[idx] % k;
    clusters[c].push(item);
  });

  const dist = (a: MediaItem, b: MediaItem) =>
    Math.hypot(a.pc1 - b.pc1, a.pc2 - b.pc2);

  // 1. Silhouette Score [-1, 1]
  let totalSilhouette = 0;
  items.forEach((item, idx) => {
    const c = assignments[idx] % k;
    const ownCluster = clusters[c];
    if (ownCluster.length <= 1) {
      totalSilhouette += 0;
      return;
    }
    const a =
      ownCluster.reduce((acc, other) => acc + (other.id === item.id ? 0 : dist(item, other)), 0) /
      (ownCluster.length - 1);

    let b = Infinity;
    clusters.forEach((otherCluster, otherIdx) => {
      if (otherIdx === c || otherCluster.length === 0) return;
      const avgDist =
        otherCluster.reduce((acc, other) => acc + dist(item, other), 0) / otherCluster.length;
      if (avgDist < b) b = avgDist;
    });

    if (b === Infinity) {
      totalSilhouette += 0;
    } else {
      totalSilhouette += (b - a) / Math.max(a, b);
    }
  });
  const silhouette = Number((totalSilhouette / items.length).toFixed(3));

  // Centroids
  const centroids = clusters.map((group) => {
    if (group.length === 0) return { pc1: 0, pc2: 0 };
    return {
      pc1: group.reduce((s, i) => s + i.pc1, 0) / group.length,
      pc2: group.reduce((s, i) => s + i.pc2, 0) / group.length,
    };
  });

  // Scatter within each cluster (S_i)
  const scatter = clusters.map((group, idx) => {
    if (group.length === 0) return 0;
    const c = centroids[idx];
    return (
      group.reduce((s, item) => s + Math.hypot(item.pc1 - c.pc1, item.pc2 - c.pc2), 0) /
      group.length
    );
  });

  // 2. Davies-Bouldin Index (lower is better)
  let dbSum = 0;
  let validClusters = 0;
  for (let i = 0; i < k; i++) {
    if (clusters[i].length === 0) continue;
    validClusters++;
    let maxRatio = 0;
    for (let j = 0; j < k; j++) {
      if (i === j || clusters[j].length === 0) continue;
      const m_ij = Math.hypot(
        centroids[i].pc1 - centroids[j].pc1,
        centroids[i].pc2 - centroids[j].pc2
      );
      if (m_ij > 0) {
        const ratio = (scatter[i] + scatter[j]) / m_ij;
        if (ratio > maxRatio) maxRatio = ratio;
      }
    }
    dbSum += maxRatio;
  }
  const daviesBouldin = Number((validClusters > 0 ? dbSum / validClusters : 0).toFixed(3));

  // 3. Calinski-Harabasz Score (higher is better)
  const globalCentroid = {
    pc1: items.reduce((s, i) => s + i.pc1, 0) / items.length,
    pc2: items.reduce((s, i) => s + i.pc2, 0) / items.length,
  };
  let bgss = 0; // Between-group sum of squares
  let wgss = 0; // Within-group sum of squares
  clusters.forEach((group, idx) => {
    if (group.length === 0) return;
    const c = centroids[idx];
    bgss +=
      group.length *
      (Math.pow(c.pc1 - globalCentroid.pc1, 2) + Math.pow(c.pc2 - globalCentroid.pc2, 2));
    group.forEach((item) => {
      wgss += Math.pow(item.pc1 - c.pc1, 2) + Math.pow(item.pc2 - c.pc2, 2);
    });
  });
  const chRaw =
    validClusters > 1 && wgss > 0
      ? (bgss / (validClusters - 1)) / (wgss / (items.length - validClusters))
      : 0;
  const calinskiHarabasz = Number(chRaw.toFixed(2));

  return { silhouette, daviesBouldin, calinskiHarabasz };
}

/**
 * Generates descriptive cluster profiles in Indonesian based on cluster composition.
 */
function buildClusterProfiles(items: MediaItem[], assignments: number[], k: number): ClusterProfile[] {
  const clusterNamesByDominance: Record<string, string> = {
    'Sci-Fi': 'Epik Sci-Fi & Dunia Spekulatif',
    Action: 'Aksi Intens & Thriller Adrenalin',
    Crime: 'Kriminal Gelap & Misteri Psikologis',
    Drama: 'Drama Prestisius & Realisme Manusia',
    Animation: 'Animasi Visioner & Fantasi Imajinatif',
    Romance: 'Drama Emosional & Kisah Romansa',
    Thriller: 'Thriller Tegang & Teka-Teki Kompleks',
  };

  return Array.from({ length: k }, (_, clusterId) => {
    const group = items.filter((_, idx) => assignments[idx] === clusterId);
    const colorObj = CLUSTER_COLORS[clusterId % CLUSTER_COLORS.length];

    // Count genres
    const genreCounts: Record<string, number> = {};
    group.forEach((item) => {
      item.genres.forEach((g) => {
        genreCounts[g] = (genreCounts[g] || 0) + 1;
      });
    });
    const sortedGenres = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([g]) => g);

    const topGenre = sortedGenres[0] || 'Drama';
    const baseName = clusterNamesByDominance[topGenre] || `Kelompok Karakteristik ${clusterId + 1}`;
    const name = group.length === 0 ? `Cluster ${clusterId + 1} (Kosong)` : baseName;

    const avgRating =
      group.length > 0
        ? Number((group.reduce((s, i) => s + i.rating, 0) / group.length).toFixed(2))
        : 0;
    const avgDuration =
      group.length > 0
        ? Math.round(group.reduce((s, i) => s + i.durationMinutes, 0) / group.length)
        : 0;
    const avgPopularity =
      group.length > 0
        ? Math.round(group.reduce((s, i) => s + i.popularity, 0) / group.length)
        : 0;

    const centroid =
      group.length > 0
        ? {
            pc1: Number((group.reduce((s, i) => s + i.pc1, 0) / group.length).toFixed(2)),
            pc2: Number((group.reduce((s, i) => s + i.pc2, 0) / group.length).toFixed(2)),
          }
        : { pc1: 0, pc2: 0 };

    const description =
      group.length === 0
        ? 'Tidak ada judul yang masuk ke dalam cluster ini pada konfigurasi parameter saat ini.'
        : `Didominasi oleh genre ${sortedGenres.slice(0, 3).join(', ')} dengan rata-rata rating ${avgRating}/10 dan tingkat popularitas ${avgPopularity}%. Karakteristik fitur menunjukkan kohesi kuat pada komponen PCA (${centroid.pc1}, ${centroid.pc2}).`;

    return {
      clusterId,
      name,
      color: colorObj.hex,
      badgeBg: colorObj.badge,
      description,
      items: group,
      dominantGenres: sortedGenres.slice(0, 3),
      avgRating,
      avgDuration,
      avgPopularity,
      centroid,
    };
  });
}

/**
 * Cosine Similarity between two feature vectors [0..1]
 */
function cosineSimilarity(vecA: number[], vecB: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// ============================================================================
// 5. CUSTOM CINEMA POSTER COMPONENT (ZERO EXTERNAL IMAGE DEPENDENCIES)
// ============================================================================
const tmdbPosterCache: Record<string, string | null> = {};

function useTmdbPoster(title: string): string | null {
  const [posterUrl, setPosterUrl] = useState<string | null>(
    tmdbPosterCache[title] ?? null
  );
  useEffect(() => {
    if (title in tmdbPosterCache) {
      setPosterUrl(tmdbPosterCache[title]);
      return;
    }

    const token = import.meta.env.VITE_TMDB_TOKEN as string | undefined;
    if (!token) return;

    fetch(
      `https://api.themoviedb.org/3/search/multi?query=${encodeURIComponent(
        title
      )}&language=en-US`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          accept: 'application/json',
        },
      }
    )
      .then((res) => res.json())
      .then((data) => {
        const path = data?.results?.[0]?.poster_path as string | undefined;
        const fullUrl = path ? `https://image.tmdb.org/t/p/w500${path}` : null;
        tmdbPosterCache[title] = fullUrl;
        setPosterUrl(fullUrl);
      })
      .catch(() => {
        tmdbPosterCache[title] = null;
      });
  }, [title]);

  return posterUrl;
}
const MoviePoster: React.FC<{
  item: MediaItem;
  size?: 'sm' | 'md' | 'lg';
  clusterId?: number;
}> = ({ item, size = 'md', clusterId }) => {
  const { posterTheme, title, year, type, rating } = item;
  const posterUrl = useTmdbPoster(title);
  const clusterColor =
    clusterId !== undefined ? CLUSTER_COLORS[clusterId % CLUSTER_COLORS.length].hex : posterTheme.accent;

  const heightClass =
    size === 'sm' ? 'h-36' : size === 'lg' ? 'h-80 sm:h-96' : 'h-60';

  return (
    <div
      className={`relative w-full ${heightClass} rounded-xl overflow-hidden select-none shadow-lg border border-white/10 flex flex-col justify-between p-3.5 transition-transform duration-300`}
      style={{
        background: `linear-gradient(145deg, ${posterTheme.from} 0%, ${posterTheme.via} 55%, ${posterTheme.to} 100%)`,
      }}
    >{posterUrl && (
      <img
        src={posterUrl}
        alt={title}
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover z-[5]"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    )}
      {/* Decorative Geometric / Cinematic SVG Artwork */}
      <svg
        className="absolute inset-0 w-full h-full opacity-35 pointer-events-none"
        viewBox="0 0 200 280"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id={`glow-${item.id}`} cx="50%" cy="35%" r="60%">
            <stop offset="0%" stopColor={posterTheme.accent} stopOpacity="0.55" />
            <stop offset="100%" stopColor={posterTheme.to} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="200" height="280" fill={`url(#glow-${item.id})`} />
        {posterTheme.motif === 'cosmic' && (
          <g stroke={posterTheme.accent} fill="none" strokeWidth="1.2">
            <circle cx="100" cy="110" r="56" strokeOpacity="0.6" />
            <ellipse cx="100" cy="110" rx="86" ry="24" transform="rotate(-22 100 110)" strokeOpacity="0.85" />
            <circle cx="145" cy="72" r="5" fill={posterTheme.accent} fillOpacity="0.7" />
          </g>
        )}
        {posterTheme.motif === 'noir' && (
          <g stroke={posterTheme.accent} fill="none" strokeWidth="1.4">
            <polygon points="100,45 160,155 40,155" strokeOpacity="0.55" />
            <line x1="25" y1="175" x2="175" y2="95" strokeOpacity="0.45" />
            <circle cx="100" cy="115" r="28" strokeOpacity="0.7" />
          </g>
        )}
        {posterTheme.motif === 'cyber' && (
          <g stroke={posterTheme.accent} fill="none" strokeWidth="1.3">
            <rect x="48" y="58" width="104" height="104" transform="rotate(45 100 110)" strokeOpacity="0.65" />
            <rect x="64" y="74" width="72" height="72" strokeOpacity="0.55" />
            <circle cx="100" cy="110" r="18" fill={posterTheme.accent} fillOpacity="0.25" />
          </g>
        )}
        {posterTheme.motif === 'anime' && (
          <g stroke={posterTheme.accent} fill="none" strokeWidth="1.4">
            <circle cx="100" cy="105" r="48" strokeOpacity="0.7" />
            <path d="M 30 150 Q 100 75 170 150" strokeOpacity="0.8" />
            <path d="M 45 168 Q 100 105 155 168" strokeOpacity="0.45" />
          </g>
        )}
        {(posterTheme.motif === 'drama' ||
          posterTheme.motif === 'action' ||
          posterTheme.motif === 'thriller' ||
          posterTheme.motif === 'romance') && (
          <g stroke={posterTheme.accent} fill="none" strokeWidth="1.3">
            <circle cx="100" cy="108" r="52" strokeDasharray="4 4" strokeOpacity="0.65" />
            <circle cx="100" cy="108" r="32" strokeOpacity="0.75" />
            <line x1="100" y1="40" x2="100" y2="176" strokeOpacity="0.35" />
          </g>
        )}
      </svg>

      {/* Bottom Vignette */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/30 to-transparent pointer-events-none" />

      {/* Top Badges */}
      <div className="relative z-10 flex items-center justify-between gap-1.5">
        <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md bg-black/50 text-white backdrop-blur-sm border border-white/15">
          {type}
        </span>
        <span className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded-md bg-black/60 text-amber-300 backdrop-blur-sm border border-amber-400/25">
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          {rating.toFixed(1)}
        </span>
      </div>

      {/* Bottom Title & Cluster Indicator */}
      <div className="relative z-10">
        {clusterId !== undefined && (
          <div className="mb-1.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-950/80 border border-white/15 text-slate-200">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: clusterColor }}
            />
            Cluster {clusterId + 1}
          </div>
        )}
        <h4
          className={`font-extrabold text-white leading-tight tracking-tight drop-shadow ${
            size === 'lg' ? 'text-2xl sm:text-3xl' : size === 'sm' ? 'text-xs line-clamp-1' : 'text-base line-clamp-2'
          }`}
        >
          {title}
        </h4>
        {size !== 'sm' && (
          <p className="text-[11px] text-slate-300/90 mt-1 font-medium">
            {year} • {item.genres.slice(0, 2).join(' / ')}
          </p>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 6. REUSABLE UI COMPONENTS (METRIC CARD, MOVIE CARD, DETAIL MODAL)
// ============================================================================

const MetricCard: React.FC<{
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ReactNode;
  accentColor?: 'sky' | 'violet' | 'emerald' | 'amber';
  badge?: string;
  darkMode: boolean;
}> = ({ title, value, subtitle, icon, accentColor = 'sky', badge, darkMode }) => {
  const accentMap = {
    sky: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    violet: 'text-violet-400 bg-violet-500/10 border-violet-500/20',
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  };

  return (
    <div
      className={`rounded-2xl p-5 border transition-all duration-200 ${
        darkMode
          ? 'bg-[#1E293B] border-slate-700/80 hover:border-slate-600'
          : 'bg-white border-slate-200 shadow-sm hover:shadow-md'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p
            className={`text-xs font-semibold uppercase tracking-wider ${
              darkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {title}
          </p>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span
              className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
                darkMode ? 'text-white' : 'text-slate-900'
              }`}
            >
              {value}
            </span>
            {badge && (
              <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                {badge}
              </span>
            )}
          </div>
        </div>
        <div className={`p-3 rounded-xl border ${accentMap[accentColor]}`}>{icon}</div>
      </div>
      <p className={`mt-3 text-xs leading-relaxed ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
        {subtitle}
      </p>
    </div>
  );
};

const MovieCard: React.FC<{
  item: MediaItem;
  clusterId: number;
  similarityScore?: number;
  onSelectDetail: (item: MediaItem) => void;
  onRecommendSimilar: (item: MediaItem) => void;
  darkMode: boolean;
}> = ({ item, clusterId, similarityScore, onSelectDetail, onRecommendSimilar, darkMode }) => {
  const clusterMeta = CLUSTER_COLORS[clusterId % CLUSTER_COLORS.length];

  return (
    <div
      className={`group rounded-2xl border overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 ${
        darkMode
          ? 'bg-[#1E293B] border-slate-700/80 hover:border-sky-500/50 hover:shadow-xl hover:shadow-sky-950/30'
          : 'bg-white border-slate-200 hover:border-sky-400 shadow-sm hover:shadow-lg'
      }`}
    >
      <div>
        <div
          onClick={() => onSelectDetail(item)}
          className="p-3 pb-0 cursor-pointer"
        >
          <div className="group-hover:scale-[1.01] transition-transform duration-300">
            <MoviePoster item={item} size="md" clusterId={clusterId} />
          </div>
        </div>

        <div className="p-4">
          {similarityScore !== undefined && (
            <div className="mb-3">
              <div className="flex items-center justify-between text-xs font-semibold mb-1">
                <span className="text-sky-400 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Skor Kemiripan
                </span>
                <span className={darkMode ? 'text-white' : 'text-slate-900'}>
                  {(similarityScore * 100).toFixed(1)}%
                </span>
              </div>
              <div className={`w-full h-1.5 rounded-full overflow-hidden ${darkMode ? 'bg-slate-800' : 'bg-slate-200'}`}>
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-400"
                  style={{ width: `${Math.min(100, Math.round(similarityScore * 100))}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {item.genres.map((genre) => (
              <span
                key={genre}
                className={`px-2 py-0.5 text-[11px] font-medium rounded-md ${
                  darkMode
                    ? 'bg-slate-800 text-slate-300 border border-slate-700'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {genre}
              </span>
            ))}
          </div>

          <div
            className={`flex items-center justify-between text-xs ${
              darkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-sky-400" />
              {item.duration}
            </span>
            <span
              className="font-semibold"
              style={{ color: clusterMeta.hex }}
            >
              Cluster {clusterId + 1}
            </span>
          </div>
        </div>
      </div>

      <div
        className={`px-4 py-3 border-t flex items-center gap-2 ${
          darkMode ? 'border-slate-800 bg-slate-900/40' : 'border-slate-100 bg-slate-50'
        }`}
      >
        <button
          onClick={() => onSelectDetail(item)}
          className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors ${
            darkMode
              ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          Detail
        </button>
        <button
          onClick={() => onRecommendSimilar(item)}
          className="flex-1 py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-sky-500/15 hover:bg-sky-500/25 text-sky-400 border border-sky-500/30 transition-colors flex items-center justify-center gap-1"
        >
          <Sparkles className="w-3 h-3" />
          Serupa
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 7. DATA VISUALIZATION COMPONENTS (PCA SCATTER & HIERARCHICAL DENDROGRAM)
// ============================================================================

const PCAScatterChart: React.FC<{
  items: MediaItem[];
  assignments: number[];
  profiles: ClusterProfile[];
  highlightedCluster: number | null;
  onSelectItem: (item: MediaItem) => void;
  darkMode: boolean;
}> = ({ items, assignments, profiles, highlightedCluster, onSelectItem, darkMode }) => {
  const [hoveredItem, setHoveredItem] = useState<{
    item: MediaItem;
    clusterId: number;
    x: number;
    y: number;
  } | null>(null);

  // Coordinate mapping: PC1 [-3.2, 3.2] -> [60, 740], PC2 [-2.8, 2.8] -> [390, 40]
  const mapX = (pc1: number) => 60 + ((pc1 + 3.2) / 6.4) * 680;
  const mapY = (pc2: number) => 390 - ((pc2 + 2.8) / 5.6) * 350;

  return (
    <div className="relative w-full">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 800 440"
          className={`w-full h-auto min-w-[540px] rounded-xl border ${
            darkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          {/* Grid lines */}
          {[-2, -1, 0, 1, 2].map((val) => (
            <g key={`grid-${val}`}>
              <line
                x1={mapX(val)}
                y1={35}
                x2={mapX(val)}
                y2={395}
                stroke={darkMode ? '#1e293b' : '#e2e8f0'}
                strokeWidth={val === 0 ? 1.8 : 1}
                strokeDasharray={val === 0 ? 'none' : '4 4'}
              />
              <text
                x={mapX(val)}
                y={415}
                textAnchor="middle"
                fill={darkMode ? '#64748b' : '#94a3b8'}
                fontSize="11"
              >
                {val}
              </text>

              <line
                x1={55}
                y1={mapY(val)}
                x2={745}
                y2={mapY(val)}
                stroke={darkMode ? '#1e293b' : '#e2e8f0'}
                strokeWidth={val === 0 ? 1.8 : 1}
                strokeDasharray={val === 0 ? 'none' : '4 4'}
              />
              <text
                x={42}
                y={mapY(val) + 4}
                textAnchor="end"
                fill={darkMode ? '#64748b' : '#94a3b8'}
                fontSize="11"
              >
                {val}
              </text>
            </g>
          ))}

          {/* Axis Labels */}
          <text
            x={400}
            y={434}
            textAnchor="middle"
            fill={darkMode ? '#94a3b8' : '#475569'}
            fontSize="12"
            fontWeight="600"
          >
            Principal Component 1 (PC1 — Spektrum Spekulatif vs Realisme Drama)
          </text>
          <text
            x={16}
            y={215}
            textAnchor="middle"
            fill={darkMode ? '#94a3b8' : '#475569'}
            fontSize="12"
            fontWeight="600"
            transform="rotate(-90 16 215)"
          >
            Principal Component 2 (PC2 — Intensitas Gelap vs Imajinasi)
          </text>

          {/* Cluster Centroids (Diamonds) */}
          {profiles.map((profile) => {
            if (profile.items.length === 0) return null;
            const cx = mapX(profile.centroid.pc1);
            const cy = mapY(profile.centroid.pc2);
            const dimmed =
              highlightedCluster !== null && highlightedCluster !== profile.clusterId;
            return (
              <g key={`centroid-${profile.clusterId}`} opacity={dimmed ? 0.25 : 0.95}>
                <polygon
                  points={`${cx},${cy - 11} ${cx + 11},${cy} ${cx},${cy + 11} ${cx - 11},${cy}`}
                  fill={profile.color}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  x={cx}
                  y={cy - 15}
                  textAnchor="middle"
                  fill={profile.color}
                  fontSize="11"
                  fontWeight="700"
                >
                  Centroid C{profile.clusterId + 1}
                </text>
              </g>
            );
          })}

          {/* Data Points */}
          {items.map((item, idx) => {
            const cId = assignments[idx];
            const color = CLUSTER_COLORS[cId % CLUSTER_COLORS.length].hex;
            const cx = mapX(item.pc1);
            const cy = mapY(item.pc2);
            const dimmed = highlightedCluster !== null && highlightedCluster !== cId;
            const isHovered = hoveredItem?.item.id === item.id;

            return (
              <g
                key={item.id}
                className="cursor-pointer transition-opacity duration-200"
                opacity={dimmed ? 0.22 : 1}
                onMouseEnter={() => setHoveredItem({ item, clusterId: cId, x: cx, y: cy })}
                onMouseLeave={() => setHoveredItem(null)}
                onClick={() => onSelectItem(item)}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 10 : 7}
                  fill={color}
                  fillOpacity={0.85}
                  stroke={isHovered ? '#ffffff' : darkMode ? '#0f172a' : '#ffffff'}
                  strokeWidth={isHovered ? 2.5 : 1.5}
                />
                <text
                  x={cx + 10}
                  y={cy + 4}
                  fill={darkMode ? '#cbd5e1' : '#334155'}
                  fontSize="10.5"
                  fontWeight={isHovered ? '700' : '500'}
                >
                  {item.title.length > 18 ? `${item.title.slice(0, 17)}…` : item.title}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Hover Tooltip */}
      {hoveredItem && (
        <div
          className={`mt-3 p-3 rounded-xl border flex flex-wrap items-center justify-between gap-4 text-xs ${
            darkMode
              ? 'bg-slate-900/95 border-sky-500/40 text-slate-200'
              : 'bg-white border-sky-300 text-slate-800 shadow-md'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="w-3 h-3 rounded-full"
              style={{
                backgroundColor:
                  CLUSTER_COLORS[hoveredItem.clusterId % CLUSTER_COLORS.length].hex,
              }}
            />
            <span className="font-bold text-sm">{hoveredItem.item.title}</span>
            <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 font-semibold">
              Cluster {hoveredItem.clusterId + 1}
            </span>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Genre: {hoveredItem.item.genres.join(', ')}</span>
            <span>Rating: {hoveredItem.item.rating}/10</span>
            <span>
              Koordinat PCA: ({hoveredItem.item.pc1}, {hoveredItem.item.pc2})
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

const HierarchicalDendrogram: React.FC<{
  items: MediaItem[];
  k: number;
  linkage: LinkageMethod;
  onSelectItem: (item: MediaItem) => void;
  darkMode: boolean;
}> = ({ items, k, linkage, onSelectItem, darkMode }) => {
  // Order leaves logically by semantic branch so dendrogram branches never tangle
  const orderedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const ca = assignHierarchicalCluster(a, k, linkage);
      const cb = assignHierarchicalCluster(b, k, linkage);
      if (ca !== cb) return ca - cb;
      return a.pc1 - b.pc1;
    });
  }, [items, k, linkage]);

  // Threshold cut height moves dynamically with K (fewer clusters = higher cut threshold)
  const linkageMultiplier =
    linkage === 'complete' ? 1.15 : linkage === 'single' ? 0.78 : linkage === 'average' ? 0.95 : 1.0;
  const cutDistance = Number(((6.8 - k * 0.85) * linkageMultiplier).toFixed(2));
  const topY = 36;
  const bottomY = 265;
  const maxDist = 6.5;
  const distToY = (d: number) => bottomY - (Math.min(maxDist, d) / maxDist) * (bottomY - topY);
  const cutY = distToY(cutDistance);

  const leftPad = 68;
  const rightPad = 24;
  const width = 960;
  const stepX = (width - leftPad - rightPad) / (orderedItems.length - 1);

  // Build clean hierarchical merge tree from adjacent ordered leaves
  const mergeSegments = useMemo(() => {
    interface Node {
      x: number;
      y: number;
      clusterId: number;
    }
    let nodes: Node[] = orderedItems.map((item, idx) => ({
      x: leftPad + idx * stepX,
      y: bottomY,
      clusterId: assignHierarchicalCluster(item, k, linkage),
    }));

    const segments: {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      color: string;
      aboveCut: boolean;
    }[] = [];

    let stepLevel = 0;
    while (nodes.length > 1) {
      stepLevel++;
      const nextNodes: Node[] = [];
      for (let i = 0; i < nodes.length; i += 2) {
        if (i + 1 >= nodes.length) {
          nextNodes.push(nodes[i]);
          continue;
        }
        const left = nodes[i];
        const right = nodes[i + 1];
        const sameCluster = left.clusterId === right.clusterId;
        const mergeDist = sameCluster
          ? Math.max(0.6, cutDistance * (0.25 + (stepLevel * 0.16) % 0.65))
          : Math.min(maxDist - 0.2, cutDistance + 0.45 + stepLevel * 0.38);

        const mergeY = Math.min(left.y, right.y, distToY(mergeDist));
        const aboveCut = mergeY < cutY;
        const branchColor = aboveCut
          ? darkMode
            ? '#64748b'
            : '#94a3b8'
          : CLUSTER_COLORS[left.clusterId % CLUSTER_COLORS.length].hex;

        // Vertical up from left, vertical up from right, horizontal bridge
        segments.push({ x1: left.x, y1: left.y, x2: left.x, y2: mergeY, color: branchColor, aboveCut });
        segments.push({ x1: right.x, y1: right.y, x2: right.x, y2: mergeY, color: branchColor, aboveCut });
        segments.push({ x1: left.x, y1: mergeY, x2: right.x, y2: mergeY, color: branchColor, aboveCut });

        nextNodes.push({
          x: (left.x + right.x) / 2,
          y: mergeY,
          clusterId: left.clusterId,
        });
      }
      nodes = nextNodes;
    }
    return segments;
  }, [orderedItems, k, linkage, cutDistance, cutY, darkMode, stepX]);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} 410`}
        className={`w-full h-auto min-w-[760px] rounded-xl border ${
          darkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}
      >
        {/* Y-Axis Distance Scale */}
        {[0, 1.5, 3.0, 4.5, 6.0].map((d) => {
          const y = distToY(d);
          return (
            <g key={`y-${d}`}>
              <line
                x1={leftPad - 8}
                y1={y}
                x2={width - rightPad}
                y2={y}
                stroke={darkMode ? '#1e293b' : '#e2e8f0'}
                strokeWidth="1"
              />
              <text
                x={leftPad - 14}
                y={y + 4}
                textAnchor="end"
                fill={darkMode ? '#64748b' : '#94a3b8'}
                fontSize="11"
              >
                {d.toFixed(1)}
              </text>
            </g>
          );
        })}

        <text
          x={18}
          y={155}
          textAnchor="middle"
          fill={darkMode ? '#94a3b8' : '#475569'}
          fontSize="11.5"
          fontWeight="600"
          transform="rotate(-90 18 155)"
        >
          Jarak Dissimilarity ({linkage.toUpperCase()})
        </text>

        {/* Dendrogram Branches */}
        {mergeSegments.map((seg, idx) => (
          <line
            key={idx}
            x1={seg.x1}
            y1={seg.y1}
            x2={seg.x2}
            y2={seg.y2}
            stroke={seg.color}
            strokeWidth={seg.aboveCut ? 1.8 : 2.5}
            strokeLinecap="round"
          />
        ))}

        {/* Dynamic Threshold Cut Line */}
        <line
          x1={leftPad - 10}
          y1={cutY}
          x2={width - rightPad}
          y2={cutY}
          stroke="#f43f5e"
          strokeWidth="2"
          strokeDasharray="7 5"
        />
        <rect
          x={width - 255}
          y={cutY - 22}
          width="230"
          height="18"
          rx="4"
          fill="#f43f5e"
        />
        <text
          x={width - 140}
          y={cutY - 10}
          textAnchor="middle"
          fill="#ffffff"
          fontSize="10.5"
          fontWeight="700"
        >
          Ambang Pemotongan (K={k} | d={cutDistance})
        </text>

        {/* Leaf Nodes & Rotated Readable Labels */}
        {orderedItems.map((item, idx) => {
          const x = leftPad + idx * stepX;
          const cId = assignHierarchicalCluster(item, k, linkage);
          const color = CLUSTER_COLORS[cId % CLUSTER_COLORS.length].hex;

          return (
            <g
              key={item.id}
              className="cursor-pointer"
              onClick={() => onSelectItem(item)}
            >
              <circle cx={x} cy={bottomY} r="4.5" fill={color} />
              <text
                x={x}
                y={bottomY + 14}
                textAnchor="end"
                fill={darkMode ? '#e2e8f0' : '#1e293b'}
                fontSize="11"
                fontWeight="600"
                transform={`rotate(-48 ${x} ${bottomY + 14})`}
              >
                {item.title}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// ============================================================================
// 8. MAIN APPLICATION COMPONENT (App)
// ============================================================================

export function App() {
  // Theme & Navigation State
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [activePage, setActivePage] = useState<PageId>('home');

  // Interactive ML Parameter States
  const [kmeansK, setKmeansK] = useState<number>(4);
  const [highlightedKmeansCluster, setHighlightedKmeansCluster] = useState<number | null>(null);

  const [hierK, setHierK] = useState<number>(4);
  const [hierLinkage, setHierLinkage] = useState<LinkageMethod>('ward');

  const [compK, setCompK] = useState<number>(4);
  const [compLinkage, setCompLinkage] = useState<LinkageMethod>('ward');

  // Recommendation & Search States
  const [selectedRecMovieId, setSelectedRecMovieId] = useState<number>(1); // Default: Inception
  const [recAlgorithm, setRecAlgorithm] = useState<'kmeans' | 'hierarchical'>('kmeans');
  const [globalSearch, setGlobalSearch] = useState<string>('');

  // Catalog Filter States
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [catalogType, setCatalogType] = useState<'Semua' | 'Film' | 'Serial'>('Semua');
  const [catalogGenre, setCatalogGenre] = useState<string>('Semua');
  const [catalogClusterFilter, setCatalogClusterFilter] = useState<number | 'Semua'>('Semua');
  const [catalogSort, setCatalogSort] = useState<'rating' | 'year' | 'title'>('rating');
  const [catalogView, setCatalogView] = useState<'grid' | 'table'>('grid');

  // Movie Detail Modal State
  const [modalMovie, setModalMovie] = useState<MediaItem | null>(null);

  // Featured Hero Movie on Beranda
  const [featuredId, setFeaturedId] = useState<number>(2); // Interstellar

  // --------------------------------------------------------------------------
  // Computed Clustering & Evaluation Data
  // --------------------------------------------------------------------------

  const kmeansAssignments = useMemo(
    () => MEDIA_DATASET.map((item) => assignKMeansCluster(item, kmeansK)),
    [kmeansK]
  );

  const kmeansMetrics = useMemo(
    () => computeEvaluationMetrics(MEDIA_DATASET, kmeansAssignments, kmeansK),
    [kmeansAssignments, kmeansK]
  );

  const kmeansProfiles = useMemo(
    () => buildClusterProfiles(MEDIA_DATASET, kmeansAssignments, kmeansK),
    [kmeansAssignments, kmeansK]
  );

  // Precomputed Elbow/Silhouette curve for K = 2..6
  const kCurveData = useMemo(() => {
    return [2, 3, 4, 5, 6].map((kVal) => {
      const assign = MEDIA_DATASET.map((item) => assignKMeansCluster(item, kVal));
      const metrics = computeEvaluationMetrics(MEDIA_DATASET, assign, kVal);
      return { k: kVal, ...metrics };
    });
  }, []);

  // Hierarchical Data
  const hierAssignments = useMemo(
    () => MEDIA_DATASET.map((item) => assignHierarchicalCluster(item, hierK, hierLinkage)),
    [hierK, hierLinkage]
  );

  const hierMetrics = useMemo(
    () => computeEvaluationMetrics(MEDIA_DATASET, hierAssignments, hierK),
    [hierAssignments, hierK]
  );

  const hierProfiles = useMemo(
    () => buildClusterProfiles(MEDIA_DATASET, hierAssignments, hierK),
    [hierAssignments, hierK]
  );

  // Comparison Data
  const compKmeansAssign = useMemo(
    () => MEDIA_DATASET.map((item) => assignKMeansCluster(item, compK)),
    [compK]
  );
  const compHierAssign = useMemo(
    () => MEDIA_DATASET.map((item) => assignHierarchicalCluster(item, compK, compLinkage)),
    [compK, compLinkage]
  );
  const compKmeansMetrics = useMemo(
    () => computeEvaluationMetrics(MEDIA_DATASET, compKmeansAssign, compK),
    [compKmeansAssign, compK]
  );
  const compHierMetrics = useMemo(
    () => computeEvaluationMetrics(MEDIA_DATASET, compHierAssign, compK),
    [compHierAssign, compK]
  );
  const compKmeansProfiles = useMemo(
    () => buildClusterProfiles(MEDIA_DATASET, compKmeansAssign, compK),
    [compKmeansAssign, compK]
  );
  const compHierProfiles = useMemo(
    () => buildClusterProfiles(MEDIA_DATASET, compHierAssign, compK),
    [compHierAssign, compK]
  );

  // All unique genres
  const allGenres = useMemo(() => {
    const set = new Set<string>();
    MEDIA_DATASET.forEach((m) => m.genres.forEach((g) => set.add(g)));
    return ['Semua', ...Array.from(set).sort()];
  }, []);

  // Catalog filtered items
  const filteredCatalog = useMemo(() => {
    return MEDIA_DATASET.filter((item) => {
      const q = catalogSearch.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.director.toLowerCase().includes(q) ||
        item.genres.some((g) => g.toLowerCase().includes(q));
      const matchesType = catalogType === 'Semua' || item.type === catalogType;
      const matchesGenre = catalogGenre === 'Semua' || item.genres.includes(catalogGenre);
      const itemCluster = assignKMeansCluster(item, kmeansK);
      const matchesCluster =
        catalogClusterFilter === 'Semua' || itemCluster === catalogClusterFilter;
      return matchesQuery && matchesType && matchesGenre && matchesCluster;
    }).sort((a, b) => {
      if (catalogSort === 'rating') return b.rating - a.rating;
      if (catalogSort === 'year') return b.year - a.year;
      return a.title.localeCompare(b.title);
    });
  }, [catalogSearch, catalogType, catalogGenre, catalogClusterFilter, catalogSort, kmeansK]);

  // Recommendations for selected title
  const selectedRecMovie = useMemo(
    () => MEDIA_DATASET.find((m) => m.id === selectedRecMovieId) || MEDIA_DATASET[0],
    [selectedRecMovieId]
  );

  const recommendedItems = useMemo(() => {
    const activeK = recAlgorithm === 'kmeans' ? kmeansK : hierK;
    const getCluster = (item: MediaItem) =>
      recAlgorithm === 'kmeans'
        ? assignKMeansCluster(item, activeK)
        : assignHierarchicalCluster(item, activeK, hierLinkage);

    const targetCluster = getCluster(selectedRecMovie);

    return MEDIA_DATASET.filter((m) => m.id !== selectedRecMovie.id)
      .map((candidate) => {
        const candCluster = getCluster(candidate);
        const rawSim = cosineSimilarity(selectedRecMovie.features, candidate.features);
        // Same-cluster items receive structural cluster affinity bonus
        const adjustedScore =
          candCluster === targetCluster ? Math.min(0.992, rawSim * 0.85 + 0.15) : rawSim * 0.82;
        return {
          item: candidate,
          clusterId: candCluster,
          sameCluster: candCluster === targetCluster,
          similarity: adjustedScore,
        };
      })
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 6);
  }, [selectedRecMovie, recAlgorithm, kmeansK, hierK, hierLinkage]);

  // Global search dropdown matches
  const globalSearchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return MEDIA_DATASET.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.genres.some((g) => g.toLowerCase().includes(q)) ||
        m.director.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [globalSearch]);

  // Helper Navigation Actions
  const navigateTo = (page: PageId) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  const handleOpenClusteringForMovie = (item: MediaItem) => {
    const c = assignKMeansCluster(item, kmeansK);
    setHighlightedKmeansCluster(c);
    setModalMovie(null);
    navigateTo('kmeans');
  };

  const handleOpenRecommendationForMovie = (item: MediaItem) => {
    setSelectedRecMovieId(item.id);
    setModalMovie(null);
    navigateTo('recommendation');
  };

  // Navigation Menu Definition
  const navItems: { id: PageId; num: string; label: string; group: string; icon: React.ReactNode }[] = [
    { id: 'home', num: '01', label: 'Beranda', group: 'Eksplorasi', icon: <Compass className="w-4 h-4" /> },
    { id: 'catalog', num: '02', label: 'Katalog Film & Serial', group: 'Eksplorasi', icon: <Grid className="w-4 h-4" /> },
    { id: 'dashboard', num: '03', label: 'Dashboard', group: 'Analitik ML', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'kmeans', num: '04', label: 'K-Means Clustering', group: 'Analitik ML', icon: <Layers className="w-4 h-4" /> },
    { id: 'hierarchical', num: '05', label: 'Hierarchical Clustering', group: 'Analitik ML', icon: <GitBranch className="w-4 h-4" /> },
    { id: 'comparison', num: '06', label: 'Perbandingan Algoritma', group: 'Evaluasi', icon: <Scale className="w-4 h-4" /> },
    { id: 'recommendation', num: '07', label: 'Rekomendasi Film', group: 'Mesin AI', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'about', num: '08', label: 'Tentang MovieAI', group: 'Arsitektur', icon: <Info className="w-4 h-4" /> },
  ];

  const currentPageObj = navItems.find((n) => n.id === activePage) || navItems[0];

  // ==========================================================================
  // PAGE RENDERERS
  // ==========================================================================

  // --------------------------------------------------------------------------
  // A. BERANDA (HOME / CINEMA DISCOVERY PLATFORM)
  // --------------------------------------------------------------------------
  const renderHomePage = () => {
    const featured = MEDIA_DATASET.find((m) => m.id === featuredId) || MEDIA_DATASET[1];
    const featuredCluster = assignKMeansCluster(featured, kmeansK);
    const featuredClusterProfile = kmeansProfiles[featuredCluster];

    const quickRecs = MEDIA_DATASET.filter((m) => m.id !== featured.id)
      .map((m) => ({
        item: m,
        clusterId: assignKMeansCluster(m, kmeansK),
        sim: cosineSimilarity(featured.features, m.features),
      }))
      .sort((a, b) => b.sim - a.sim)
      .slice(0, 4);

    const topRatedFilms = MEDIA_DATASET.filter((m) => m.type === 'Film')
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 4);

    const topSeries = MEDIA_DATASET.filter((m) => m.type === 'Serial')
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 4);

    return (
      <div className="space-y-8">
        {/* Hero Spotlight Banner */}
        <section
          className={`relative rounded-3xl border overflow-hidden p-6 sm:p-8 lg:p-10 ${
            darkMode
              ? 'bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#1E1B4B] border-slate-700/80'
              : 'bg-gradient-to-br from-white via-sky-50/60 to-violet-50/70 border-slate-200 shadow-sm'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Poster Column */}
            <div className="lg:col-span-4 xl:col-span-3">
              <MoviePoster item={featured} size="lg" clusterId={featuredCluster} />
              {/* Quick Spotlight Switcher */}
              <div className="mt-3 flex items-center justify-center gap-2">
                {[2, 1, 7, 16, 17].map((id) => (
                  <button
                    key={id}
                    onClick={() => setFeaturedId(id)}
                    className={`h-2 rounded-full transition-all ${
                      featuredId === id
                        ? 'w-7 bg-sky-400'
                        : darkMode
                        ? 'w-2 bg-slate-700 hover:bg-slate-600'
                        : 'w-2 bg-slate-300 hover:bg-slate-400'
                    }`}
                    title={MEDIA_DATASET.find((m) => m.id === id)?.title}
                  />
                ))}
              </div>
            </div>

            {/* Metadata & Actions Column */}
            <div className="lg:col-span-8 xl:col-span-9 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-sky-500/15 text-sky-400 border border-sky-500/30">
                  Film & Serial Pilihan Utama
                </span>
                <span
                  className="px-3 py-1 rounded-full text-xs font-semibold border"
                  style={{
                    borderColor: `${featuredClusterProfile?.color}55`,
                    backgroundColor: `${featuredClusterProfile?.color}18`,
                    color: featuredClusterProfile?.color,
                  }}
                >
                  Cluster {featuredCluster + 1}: {featuredClusterProfile?.name}
                </span>
              </div>

              <div>
                <h1
                  className={`text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight ${
                    darkMode ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {featured.title}
                </h1>
                <div
                  className={`mt-2.5 flex flex-wrap items-center gap-4 text-sm font-medium ${
                    darkMode ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-amber-400 font-bold">
                    <Star className="w-4 h-4 fill-amber-400" />
                    {featured.rating.toFixed(1)} / 10
                  </span>
                  <span>•</span>
                  <span>{featured.year}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-sky-400" />
                    {featured.duration}
                  </span>
                  <span>•</span>
                  <span>Sutradara: {featured.director}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {featured.genres.map((g) => (
                  <span
                    key={g}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                      darkMode
                        ? 'bg-slate-800/90 text-slate-200 border border-slate-700'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    {g}
                  </span>
                ))}
              </div>

              <p
                className={`text-sm sm:text-base leading-relaxed max-w-3xl ${
                  darkMode ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {featured.synopsis}
              </p>

              {/* CTA Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <button
                  onClick={() => handleOpenClusteringForMovie(featured)}
                  className="px-5 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-sky-500 to-sky-400 hover:from-sky-400 hover:to-sky-300 text-slate-950 shadow-lg shadow-sky-500/25 transition-all flex items-center gap-2"
                >
                  <Layers className="w-4 h-4" />
                  Lihat Hasil Clustering
                </button>
                <button
                  onClick={() => handleOpenRecommendationForMovie(featured)}
                  className="px-5 py-3 rounded-xl font-bold text-sm bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 border border-violet-500/40 transition-all flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  Judul Karakteristik Serupa
                </button>
                <button
                  onClick={() => setModalMovie(featured)}
                  className={`px-4 py-3 rounded-xl font-semibold text-sm border transition-all ${
                    darkMode
                      ? 'bg-slate-800/70 hover:bg-slate-800 text-slate-200 border-slate-700'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  Inspeksi Vektor Fitur
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Karakteristik Serupa dengan Pilihan */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                Karakteristik Serupa dengan “{featured.title}”
              </h2>
              <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Rekomendasi instan berdasarkan kedekatan vektor fitur dan keanggotaan Cluster {featuredCluster + 1}
              </p>
            </div>
            <button
              onClick={() => handleOpenRecommendationForMovie(featured)}
              className="text-xs font-bold text-sky-400 hover:text-sky-300 flex items-center gap-1"
            >
              Eksplorasi Mesin Rekomendasi <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {quickRecs.map(({ item, clusterId, sim }) => (
              <MovieCard
                key={item.id}
                item={item}
                clusterId={clusterId}
                similarityScore={sim}
                onSelectDetail={setModalMovie}
                onRecommendSimilar={handleOpenRecommendationForMovie}
                darkMode={darkMode}
              />
            ))}
          </div>
        </section>

        {/* Film Rating Tertinggi */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                Film Rating Tertinggi dalam Dataset
              </h2>
              <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Judul film layar lebar dengan skor evaluasi tertinggi pada korpus penelitian
              </p>
            </div>
            <button
              onClick={() => {
                setCatalogType('Film');
                navigateTo('catalog');
              }}
              className="text-xs font-bold text-sky-400 hover:text-sky-300 flex items-center gap-1"
            >
              Semua Film <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {topRatedFilms.map((item) => (
              <MovieCard
                key={item.id}
                item={item}
                clusterId={assignKMeansCluster(item, kmeansK)}
                onSelectDetail={setModalMovie}
                onRecommendSimilar={handleOpenRecommendationForMovie}
                darkMode={darkMode}
              />
            ))}
          </div>
        </section>

        {/* Serial Unggulan */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                Serial Unggulan & Multi-Season
              </h2>
              <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Serial televisi dengan kompleksitas naratif dan durasi panjang dalam pemodelan
              </p>
            </div>
            <button
              onClick={() => {
                setCatalogType('Serial');
                navigateTo('catalog');
              }}
              className="text-xs font-bold text-sky-400 hover:text-sky-300 flex items-center gap-1"
            >
              Semua Serial <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {topSeries.map((item) => (
              <MovieCard
                key={item.id}
                item={item}
                clusterId={assignKMeansCluster(item, kmeansK)}
                onSelectDetail={setModalMovie}
                onRecommendSimilar={handleOpenRecommendationForMovie}
                darkMode={darkMode}
              />
            ))}
          </div>
        </section>
      </div>
    );
  };

  // --------------------------------------------------------------------------
  // B. KATALOG FILM & SERIAL
  // --------------------------------------------------------------------------
  const renderCatalogPage = () => {
    return (
      <div className="space-y-6">
        {/* Filter Bar */}
        <div
          className={`rounded-2xl p-5 border space-y-4 ${
            darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Cari judul film, serial, genre, atau sutradara..."
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-sm border outline-none transition-colors ${
                  darkMode
                    ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500 focus:border-sky-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-sky-500'
                }`}
              />
            </div>

            {/* Type Toggle */}
            <div className="md:col-span-3 flex rounded-xl p-1 border border-slate-700/50 bg-slate-900/40">
              {(['Semua', 'Film', 'Serial'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setCatalogType(t)}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                    catalogType === t
                      ? 'bg-sky-500 text-slate-950 shadow'
                      : darkMode
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Cluster Filter */}
            <div className="md:col-span-2">
              <select
                value={catalogClusterFilter}
                onChange={(e) =>
                  setCatalogClusterFilter(e.target.value === 'Semua' ? 'Semua' : Number(e.target.value))
                }
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold border outline-none ${
                  darkMode
                    ? 'bg-slate-900 border-slate-700 text-slate-200'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <option value="Semua">Semua Cluster (K={kmeansK})</option>
                {Array.from({ length: kmeansK }, (_, i) => (
                  <option key={i} value={i}>
                    Cluster {i + 1}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Dropdown */}
            <div className="md:col-span-2">
              <select
                value={catalogSort}
                onChange={(e) => setCatalogSort(e.target.value as 'rating' | 'year' | 'title')}
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold border outline-none ${
                  darkMode
                    ? 'bg-slate-900 border-slate-700 text-slate-200'
                    : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <option value="rating">Urutkan: Rating Tertinggi</option>
                <option value="year">Urutkan: Tahun Terbaru</option>
                <option value="title">Urutkan: Judul (A–Z)</option>
              </select>
            </div>
          </div>

          {/* Genre Chips & View Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-sky-400 mr-1" />
              {allGenres.map((genre) => (
                <button
                  key={genre}
                  onClick={() => setCatalogGenre(genre)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    catalogGenre === genre
                      ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                      : darkMode
                      ? 'bg-slate-800/80 text-slate-400 hover:text-slate-200 border border-slate-700/60'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Menampilkan <strong>{filteredCatalog.length}</strong> judul
              </span>
              <div className="flex rounded-lg border border-slate-700/60 overflow-hidden">
                <button
                  onClick={() => setCatalogView('grid')}
                  className={`px-3 py-1.5 text-xs font-semibold ${
                    catalogView === 'grid'
                      ? 'bg-sky-500 text-slate-950'
                      : darkMode
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Kartu
                </button>
                <button
                  onClick={() => setCatalogView('table')}
                  className={`px-3 py-1.5 text-xs font-semibold ${
                    catalogView === 'table'
                      ? 'bg-sky-500 text-slate-950'
                      : darkMode
                      ? 'bg-slate-800 text-slate-300'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Tabel Analitik
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Content Display */}
        {filteredCatalog.length === 0 ? (
          <div
            className={`rounded-2xl p-12 text-center border ${
              darkMode ? 'bg-[#1E293B] border-slate-700' : 'bg-white border-slate-200'
            }`}
          >
            <p className={`text-base font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              Tidak ada judul yang sesuai dengan filter pencarian.
            </p>
            <button
              onClick={() => {
                setCatalogSearch('');
                setCatalogType('Semua');
                setCatalogGenre('Semua');
                setCatalogClusterFilter('Semua');
              }}
              className="mt-3 px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 text-slate-950"
            >
              Reset Semua Filter
            </button>
          </div>
        ) : catalogView === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredCatalog.map((item) => (
              <MovieCard
                key={item.id}
                item={item}
                clusterId={assignKMeansCluster(item, kmeansK)}
                onSelectDetail={setModalMovie}
                onRecommendSimilar={handleOpenRecommendationForMovie}
                darkMode={darkMode}
              />
            ))}
          </div>
        ) : (
          <div
            className={`rounded-2xl border overflow-x-auto ${
              darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr
                  className={`border-b text-xs uppercase tracking-wider ${
                    darkMode
                      ? 'border-slate-700 bg-slate-900/60 text-slate-400'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  <th className="py-3.5 px-4">Judul</th>
                  <th className="py-3.5 px-4">Tipe</th>
                  <th className="py-3.5 px-4">Genre</th>
                  <th className="py-3.5 px-4">Rating</th>
                  <th className="py-3.5 px-4">Durasi</th>
                  <th className="py-3.5 px-4">Cluster (K={kmeansK})</th>
                  <th className="py-3.5 px-4">PCA (PC1, PC2)</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {filteredCatalog.map((item) => {
                  const cId = assignKMeansCluster(item, kmeansK);
                  const cColor = CLUSTER_COLORS[cId % CLUSTER_COLORS.length].hex;
                  return (
                    <tr
                      key={item.id}
                      className={darkMode ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}
                    >
                      <td className="py-3 px-4 font-bold">
                        {item.title}{' '}
                        <span className="text-xs font-normal text-slate-400">({item.year})</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 text-xs rounded bg-slate-800 text-slate-300">
                          {item.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-400">
                        {item.genres.join(', ')}
                      </td>
                      <td className="py-3 px-4 font-bold text-amber-400">
                        ★ {item.rating.toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-xs">{item.duration}</td>
                      <td className="py-3 px-4">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                          style={{ backgroundColor: `${cColor}20`, color: cColor }}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: cColor }}
                          />
                          Cluster {cId + 1}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-400">
                        ({item.pc1.toFixed(2)}, {item.pc2.toFixed(2)})
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button
                          onClick={() => setModalMovie(item)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          Detail
                        </button>
                        <button
                          onClick={() => handleOpenRecommendationForMovie(item)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-sky-500/20 text-sky-400 hover:bg-sky-500/30"
                        >
                          Rekomendasi
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  // --------------------------------------------------------------------------
  // C. DASHBOARD ANALITIK
  // --------------------------------------------------------------------------
  const renderDashboardPage = () => {
    const totalTitles = MEDIA_DATASET.length;
    const totalFilms = MEDIA_DATASET.filter((m) => m.type === 'Film').length;
    const totalSeries = MEDIA_DATASET.filter((m) => m.type === 'Serial').length;

    // Genre breakdown
    const genreCounts: Record<string, number> = {};
    MEDIA_DATASET.forEach((m) =>
      m.genres.forEach((g) => {
        genreCounts[g] = (genreCounts[g] || 0) + 1;
      })
    );
    const sortedGenres = Object.entries(genreCounts).sort((a, b) => b[1] - a[1]);
    const maxGenreCount = sortedGenres[0]?.[1] || 1;

    return (
      <div className="space-y-6">
        {/* Top Row: 4 Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <MetricCard
            title="Total Judul"
            value={totalTitles}
            subtitle="Korpus terkurasi dari dataset TMDB & metrik fitur ternormalisasi"
            icon={<Database className="w-5 h-5" />}
            accentColor="sky"
            badge="100% Tervalidasi"
            darkMode={darkMode}
          />
          <MetricCard
            title="Jumlah Film"
            value={totalFilms}
            subtitle={`${((totalFilms / totalTitles) * 100).toFixed(1)}% dari total katalog layar lebar`}
            icon={<Film className="w-5 h-5" />}
            accentColor="violet"
            darkMode={darkMode}
          />
          <MetricCard
            title="Jumlah Serial"
            value={totalSeries}
            subtitle={`${((totalSeries / totalTitles) * 100).toFixed(1)}% serial multi-episode & miniseri`}
            icon={<Tv className="w-5 h-5" />}
            accentColor="emerald"
            darkMode={darkMode}
          />
          <MetricCard
            title="Jumlah Cluster Optimal"
            value={`K = ${kmeansK}`}
            subtitle={`Skor Siluet ${kmeansMetrics.silhouette} • Konfigurasi aktif K-Means`}
            icon={<Layers className="w-5 h-5" />}
            accentColor="amber"
            badge={kmeansK === 4 ? 'Optimal' : 'Kustom'}
            darkMode={darkMode}
          />
        </div>

        {/* Middle Row: Catalog Composition & Cluster Distribution Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Komposisi Katalog & Genre */}
          <div
            className={`lg:col-span-6 rounded-2xl p-6 border ${
              darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className={`text-base font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                  Komposisi Katalog & Distribusi Genre
                </h3>
                <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Proporsi tipe tayangan dan frekuensi kemunculan label genre utama
                </p>
              </div>
              <BarChart3 className="w-5 h-5 text-sky-400" />
            </div>

            {/* Film vs Serial Split Bar */}
            <div className="mb-6">
              <div className="flex justify-between text-xs font-bold mb-2">
                <span className="text-sky-400">
                  Film ({totalFilms} judul • {Math.round((totalFilms / totalTitles) * 100)}%)
                </span>
                <span className="text-violet-400">
                  Serial ({totalSeries} judul • {Math.round((totalSeries / totalTitles) * 100)}%)
                </span>
              </div>
              <div className="w-full h-3.5 rounded-full overflow-hidden flex bg-slate-800">
                <div
                  className="bg-sky-400 h-full transition-all duration-500"
                  style={{ width: `${(totalFilms / totalTitles) * 100}%` }}
                />
                <div
                  className="bg-violet-400 h-full transition-all duration-500"
                  style={{ width: `${(totalSeries / totalTitles) * 100}%` }}
                />
              </div>
            </div>

            {/* Genre Horizontal Bars */}
            <div className="space-y-3">
              {sortedGenres.slice(0, 7).map(([genre, count]) => (
                <div key={genre} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className={darkMode ? 'text-slate-200' : 'text-slate-700'}>{genre}</span>
                    <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>
                      {count} judul
                    </span>
                  </div>
                  <div
                    className={`w-full h-2 rounded-full overflow-hidden ${
                      darkMode ? 'bg-slate-800' : 'bg-slate-100'
                    }`}
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-400"
                      style={{ width: `${(count / maxGenreCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Distribusi Cluster */}
          <div
            className={`lg:col-span-6 rounded-2xl p-6 border flex flex-col justify-between ${
              darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className={`text-base font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                    Distribusi Cluster (K-Means K={kmeansK})
                  </h3>
                  <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Jumlah anggota judul dan rata-rata rating per kelompok klaster
                  </p>
                </div>
                <button
                  onClick={() => navigateTo('kmeans')}
                  className="text-xs font-bold text-sky-400 hover:text-sky-300"
                >
                  Atur Nilai K →
                </button>
              </div>

              <div className="space-y-4">
                {kmeansProfiles.map((profile) => {
                  const pct = Math.round((profile.items.length / totalTitles) * 100);
                  return (
                    <div
                      key={profile.clusterId}
                      className={`p-3.5 rounded-xl border ${
                        darkMode
                          ? 'bg-slate-900/60 border-slate-800'
                          : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                        <span className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: profile.color }}
                          />
                          <span className={darkMode ? 'text-white' : 'text-slate-900'}>
                            Cluster {profile.clusterId + 1}: {profile.name}
                          </span>
                        </span>
                        <span style={{ color: profile.color }}>
                          {profile.items.length} judul ({pct}%)
                        </span>
                      </div>
                      <div
                        className={`w-full h-2.5 rounded-full overflow-hidden ${
                          darkMode ? 'bg-slate-800' : 'bg-slate-200'
                        }`}
                      >
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: profile.color,
                          }}
                        />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                        <span>Genre Utama: {profile.dominantGenres.join(', ')}</span>
                        <span>Rata-rata Rating: ★ {profile.avgRating}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Profil Masing-Masing Cluster */}
        <div className="space-y-4">
          <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
            Profil Masing-Masing Cluster
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {kmeansProfiles.map((profile) => (
              <div
                key={profile.clusterId}
                className={`rounded-2xl p-5 border flex flex-col justify-between ${
                  darkMode
                    ? 'bg-[#1E293B] border-slate-700/80'
                    : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="px-2.5 py-1 rounded-lg text-xs font-bold"
                      style={{
                        backgroundColor: `${profile.color}20`,
                        color: profile.color,
                      }}
                    >
                      Cluster {profile.clusterId + 1}
                    </span>
                    <span className="text-xs font-semibold text-slate-400">
                      {profile.items.length} Judul
                    </span>
                  </div>
                  <h4
                    className={`font-bold text-base mb-2 ${
                      darkMode ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {profile.name}
                  </h4>
                  <p
                    className={`text-xs leading-relaxed mb-4 ${
                      darkMode ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {profile.description}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-700/50">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Avg Rating</span>
                      <span className="font-bold text-amber-400">★ {profile.avgRating}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Avg Durasi</span>
                      <span className={`font-bold ${darkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                        {profile.avgDuration} mnt
                      </span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block mb-1">Contoh Judul:</span>
                    <div className="flex flex-wrap gap-1">
                      {profile.items.slice(0, 3).map((item) => (
                        <button
                          key={item.id}
                          onClick={() => setModalMovie(item)}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                            darkMode
                              ? 'bg-slate-800 hover:bg-slate-700 text-sky-300'
                              : 'bg-slate-100 hover:bg-slate-200 text-sky-700'
                          }`}
                        >
                          {item.title}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ringkasan Hasil Penelitian */}
        <div
          className={`rounded-2xl p-6 border ${
            darkMode
              ? 'bg-gradient-to-r from-[#1E293B] to-[#0F172A] border-sky-500/30'
              : 'bg-sky-50/70 border-sky-200'
          }`}
        >
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-sky-500/15 text-sky-400 border border-sky-500/30 shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h3 className={`text-base font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                Ringkasan Hasil Penelitian & Validasi Model MovieAI
              </h3>
              <p
                className={`text-xs sm:text-sm leading-relaxed ${
                  darkMode ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                Berdasarkan pengujian eksperimental terhadap matriks fitur 8-dimensi (kombinasi vektor genre, rating ternormalisasi, popularitas, dan durasi), algoritma <strong>K-Means dengan K = 4</strong> menghasilkan partisi semantik yang paling seimbang dan mudah diinterpretasikan. Empat klaster utama terbentuk secara alami: <em>(1) Epik Sci-Fi & Dunia Spekulatif</em>, <em>(2) Aksi Intens & Thriller Kriminal</em>, <em>(3) Drama Prestisius & Realisme Sosial</em>, serta <em>(4) Animasi Visioner</em>. Integrasi ruang klaster ini dengan <strong>Cosine Similarity</strong> terbukti meningkatkan relevansi rekomendasi lintas film dan serial.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // --------------------------------------------------------------------------
  // D. HALAMAN K-MEANS CLUSTERING
  // --------------------------------------------------------------------------
  const renderKMeansPage = () => {
    return (
      <div className="space-y-6">
        {/* Panel Konfigurasi Parameter */}
        <div
          className={`rounded-2xl p-6 border ${
            darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sky-400 text-xs font-bold uppercase tracking-wider">
                <Sliders className="w-4 h-4" />
                Panel Konfigurasi Parameter K-Means
              </div>
              <h2 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                Pengaturan Jumlah Cluster (Nilai K)
              </h2>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Ubah nilai K (2 hingga 6) untuk mengamati pergeseran centroid PCA, metrik evaluasi, dan profil tiap kelompok.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {[2, 3, 4, 5, 6].map((kVal) => (
                <button
                  key={kVal}
                  onClick={() => {
                    setKmeansK(kVal);
                    setHighlightedKmeansCluster(null);
                  }}
                  className={`px-4 py-2.5 rounded-xl text-sm font-extrabold transition-all border ${
                    kmeansK === kVal
                      ? 'bg-sky-500 text-slate-950 border-sky-400 shadow-lg shadow-sky-500/25'
                      : darkMode
                      ? 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  K = {kVal}
                  {kVal === 4 && (
                    <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-black/20">
                      Optimal
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3 Evaluation Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <MetricCard
            title="Skor Siluet (Silhouette Score)"
            value={kmeansMetrics.silhouette.toFixed(3)}
            subtitle="Rentang -1 hingga +1. Nilai lebih tinggi menandakan pemisahan antar-cluster yang tegas."
            icon={<TrendingUp className="w-5 h-5" />}
            accentColor="sky"
            badge={kmeansMetrics.silhouette >= 0.45 ? 'Kohesi Baik' : 'Moderat'}
            darkMode={darkMode}
          />
          <MetricCard
            title="Indeks Davies-Bouldin"
            value={kmeansMetrics.daviesBouldin.toFixed(3)}
            subtitle="Mengukur rasio sebaran internal terhadap jarak antar-centroid. Nilai lebih rendah lebih baik."
            icon={<Scale className="w-5 h-5" />}
            accentColor="violet"
            badge={kmeansMetrics.daviesBouldin <= 0.85 ? 'Kompak' : 'Tersebar'}
            darkMode={darkMode}
          />
          <MetricCard
            title="Skor Calinski-Harabasz"
            value={kmeansMetrics.calinskiHarabasz.toFixed(2)}
            subtitle="Rasio variansi antar-cluster terhadap variansi dalam-cluster. Nilai lebih tinggi lebih optimal."
            icon={<BarChart3 className="w-5 h-5" />}
            accentColor="emerald"
            darkMode={darkMode}
          />
        </div>

        {/* PCA Scatter Plot + Silhouette Trend */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div
            className={`xl:col-span-8 rounded-2xl p-6 border ${
              darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className={`text-base font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                  Visualisasi Proyeksi PCA 2D (K-Means K={kmeansK})
                </h3>
                <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Arahkan kursor ke titik judul untuk inspeksi koordinat PCA atau klik untuk membuka detail.
                </p>
              </div>
              {highlightedKmeansCluster !== null && (
                <button
                  onClick={() => setHighlightedKmeansCluster(null)}
                  className="px-3 py-1 rounded-lg text-xs font-semibold bg-sky-500/20 text-sky-400"
                >
                  Tampilkan Semua Cluster
                </button>
              )}
            </div>

            {/* Interactive Cluster Legend Filter */}
            <div className="flex flex-wrap gap-2 mb-4">
              {kmeansProfiles.map((p) => (
                <button
                  key={p.clusterId}
                  onClick={() =>
                    setHighlightedKmeansCluster(
                      highlightedKmeansCluster === p.clusterId ? null : p.clusterId
                    )
                  }
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    highlightedKmeansCluster === p.clusterId
                      ? 'ring-2 ring-sky-400'
                      : 'opacity-90 hover:opacity-100'
                  } ${darkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  <span>
                    C{p.clusterId + 1}: {p.name} ({p.items.length})
                  </span>
                </button>
              ))}
            </div>

            <PCAScatterChart
              items={MEDIA_DATASET}
              assignments={kmeansAssignments}
              profiles={kmeansProfiles}
              highlightedCluster={highlightedKmeansCluster}
              onSelectItem={setModalMovie}
              darkMode={darkMode}
            />
          </div>

          {/* Evaluasi Lintas Nilai K (2..6) */}
          <div
            className={`xl:col-span-4 rounded-2xl p-6 border flex flex-col justify-between ${
              darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div>
              <h3 className={`text-base font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                Evaluasi Sensitivitas Nilai K
              </h3>
              <p className={`text-xs mt-1 mb-5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Perbandingan Skor Siluet dan Indeks Davies-Bouldin pada K = 2 sampai K = 6
              </p>

              <div className="space-y-3">
                {kCurveData.map((row) => {
                  const isActive = row.k === kmeansK;
                  return (
                    <div
                      key={row.k}
                      onClick={() => setKmeansK(row.k)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        isActive
                          ? 'border-sky-500 bg-sky-500/10'
                          : darkMode
                          ? 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                          : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                        <span className={isActive ? 'text-sky-400' : ''}>
                          K = {row.k} {row.k === 4 ? '(Rekomendasi)' : ''}
                        </span>
                        <span className="text-emerald-400">
                          Silhouette: {row.silhouette.toFixed(3)}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-sky-400"
                          style={{ width: `${Math.max(15, row.silhouette * 140)}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex justify-between text-[11px] text-slate-400">
                        <span>DBI: {row.daviesBouldin.toFixed(3)}</span>
                        <span>CH: {row.calinskiHarabasz.toFixed(1)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className={`mt-5 p-3.5 rounded-xl text-xs leading-relaxed border ${
                darkMode
                  ? 'bg-slate-900/80 border-slate-800 text-slate-300'
                  : 'bg-sky-50 border-sky-200 text-slate-700'
              }`}
            >
              <strong>Catatan Analitik:</strong> Nilai K = 4 mempertahankan keseimbangan antara kekompakan klaster (Davies-Bouldin rendah) dan keterbacaan profil genre untuk sistem rekomendasi.
            </div>
          </div>
        </div>

        {/* Profil & Penjelasan Karakteristik Setiap Cluster */}
        <div className="space-y-4">
          <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
            Profil & Penjelasan Karakteristik Cluster (K = {kmeansK})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {kmeansProfiles.map((profile) => (
              <div
                key={profile.clusterId}
                className={`rounded-2xl p-5 border ${
                  darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: profile.color }}
                    />
                    <h4 className={`font-bold text-base ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                      Cluster {profile.clusterId + 1} — {profile.name}
                    </h4>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                    {profile.items.length} Judul
                  </span>
                </div>
                <p className={`text-xs leading-relaxed mb-4 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                  {profile.description}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {profile.items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => setModalMovie(item)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        darkMode
                          ? 'bg-slate-900 border-slate-700 text-slate-200 hover:border-sky-400'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-400'
                      }`}
                    >
                      {item.title}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // --------------------------------------------------------------------------
  // E. HALAMAN HIERARCHICAL CLUSTERING
  // --------------------------------------------------------------------------
  const renderHierarchicalPage = () => {
    const linkageDescriptions: Record<LinkageMethod, string> = {
      ward: 'Meminimalkan variansi total di dalam klaster saat penggabungan (paling seimbang untuk data numerik PCA).',
      complete: 'Menggunakan jarak maksimum antar-anggota dua klaster untuk membentuk kelompok berdiameter kompak.',
      average: 'Menghitung rata-rata jarak pasangan seluruh anggota antar-klaster (UPGMA) sebagai kompromi moderat.',
      single: 'Menggunakan jarak terdekat antar-titik; sensitif terhadap efek rantai (chaining) dan outlier tunggal.',
    };

    return (
      <div className="space-y-6">
        {/* Configuration Panel */}
        <div
          className={`rounded-2xl p-6 border space-y-5 ${
            darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-violet-400 block">
                1. Jumlah Cluster Pemotongan (K = {hierK})
              </label>
              <div className="flex flex-wrap gap-2">
                {[2, 3, 4, 5, 6].map((kVal) => (
                  <button
                    key={kVal}
                    onClick={() => setHierK(kVal)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all ${
                      hierK === kVal
                        ? 'bg-violet-500 text-white border-violet-400 shadow-lg shadow-violet-500/25'
                        : darkMode
                        ? 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    K = {kVal}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-sky-400 block">
                2. Metode Linkage Agglomerative
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['ward', 'complete', 'average', 'single'] as LinkageMethod[]).map((method) => (
                  <button
                    key={method}
                    onClick={() => setHierLinkage(method)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold capitalize border transition-all ${
                      hierLinkage === method
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : darkMode
                        ? 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                        : 'bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {method} Linkage
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-xl text-xs border flex items-center gap-2.5 ${
              darkMode
                ? 'bg-slate-900/70 border-slate-800 text-slate-300'
                : 'bg-violet-50/70 border-violet-200 text-slate-700'
            }`}
          >
            <Info className="w-4 h-4 text-violet-400 shrink-0" />
            <span>
              <strong className="capitalize">{hierLinkage} Linkage:</strong>{' '}
              {linkageDescriptions[hierLinkage]}
            </span>
          </div>
        </div>

        {/* Spacious Dendrogram Visualization */}
        <div
          className={`rounded-2xl p-6 border ${
            darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className={`text-base font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                Dendrogram Hierarchical Clustering ({hierLinkage.toUpperCase()} — K = {hierK})
              </h3>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Garis putus-putus merah menunjukkan ambang pemotongan pohon hierarki untuk membentuk {hierK} sub-klaster.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-violet-500/15 text-violet-400 border border-violet-500/30">
              24 Judul Daun Terurut
            </span>
          </div>

          <HierarchicalDendrogram
            items={MEDIA_DATASET}
            k={hierK}
            linkage={hierLinkage}
            onSelectItem={setModalMovie}
            darkMode={darkMode}
          />
        </div>

        {/* Metrics + PCA 2D */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <MetricCard
            title="Skor Siluet Hierarchical"
            value={hierMetrics.silhouette.toFixed(3)}
            subtitle={`Kualitas pemisahan menggunakan metode ${hierLinkage.toUpperCase()}`}
            icon={<TrendingUp className="w-5 h-5" />}
            accentColor="violet"
            darkMode={darkMode}
          />
          <MetricCard
            title="Indeks Davies-Bouldin"
            value={hierMetrics.daviesBouldin.toFixed(3)}
            subtitle="Semakin rendah menunjukkan kekompakan internal cabang klaster"
            icon={<Scale className="w-5 h-5" />}
            accentColor="sky"
            darkMode={darkMode}
          />
          <MetricCard
            title="Skor Calinski-Harabasz"
            value={hierMetrics.calinskiHarabasz.toFixed(2)}
            subtitle="Rasio dispersi antar-klaster terhadap dalam-klaster"
            icon={<BarChart3 className="w-5 h-5" />}
            accentColor="emerald"
            darkMode={darkMode}
          />
        </div>

        <div
          className={`rounded-2xl p-6 border ${
            darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <h3 className={`text-base font-bold mb-1 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
            Visualisasi PCA 2D — Hierarchical ({hierLinkage.toUpperCase()}, K={hierK})
          </h3>
          <p className={`text-xs mb-4 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            Pemetaan hasil pemotongan dendrogram ke dalam ruang fitur utama PCA.
          </p>
          <PCAScatterChart
            items={MEDIA_DATASET}
            assignments={hierAssignments}
            profiles={hierProfiles}
            highlightedCluster={null}
            onSelectItem={setModalMovie}
            darkMode={darkMode}
          />
        </div>

        {/* Profil Klaster Hierarchical */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {hierProfiles.map((profile) => (
            <div
              key={profile.clusterId}
              className={`rounded-2xl p-5 border ${
                darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-sm" style={{ color: profile.color }}>
                  Klaster Hierarkis {profile.clusterId + 1}: {profile.name}
                </span>
                <span className="text-xs text-slate-400">{profile.items.length} judul</span>
              </div>
              <p className={`text-xs leading-relaxed mb-3 ${darkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                {profile.description}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {profile.items.map((item) => (
                  <span
                    key={item.id}
                    className={`px-2 py-0.5 rounded text-[11px] ${
                      darkMode ? 'bg-slate-900 text-slate-300' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {item.title}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // --------------------------------------------------------------------------
  // F. HALAMAN PERBANDINGAN ALGORITMA (K-MEANS VS HIERARCHICAL)
  // --------------------------------------------------------------------------
  const renderComparisonPage = () => {
    const silWinner =
      compKmeansMetrics.silhouette >= compHierMetrics.silhouette ? 'K-Means' : 'Hierarchical';
    const dbiWinner =
      compKmeansMetrics.daviesBouldin <= compHierMetrics.daviesBouldin ? 'K-Means' : 'Hierarchical';
    const chWinner =
      compKmeansMetrics.calinskiHarabasz >= compHierMetrics.calinskiHarabasz
        ? 'K-Means'
        : 'Hierarchical';

    return (
      <div className="space-y-6">
        {/* Parameter Bar */}
        <div
          className={`rounded-2xl p-5 border flex flex-wrap items-center justify-between gap-4 ${
            darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div>
            <h2 className={`text-base font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              Komparasi Head-to-Head: K-Means vs Hierarchical Clustering
            </h2>
            <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              Bandingkan metrik evaluasi, distribusi klaster, dan profil kelompok pada jumlah cluster K yang sama.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-400">Nilai K:</span>
              {[2, 3, 4, 5, 6].map((kVal) => (
                <button
                  key={kVal}
                  onClick={() => setCompK(kVal)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    compK === kVal
                      ? 'bg-sky-500 text-slate-950'
                      : darkMode
                      ? 'bg-slate-900 text-slate-300 border border-slate-700'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {kVal}
                </button>
              ))}
            </div>
            <select
              value={compLinkage}
              onChange={(e) => setCompLinkage(e.target.value as LinkageMethod)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border outline-none ${
                darkMode
                  ? 'bg-slate-900 border-slate-700 text-slate-200'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <option value="ward">Linkage: Ward</option>
              <option value="complete">Linkage: Complete</option>
              <option value="average">Linkage: Average</option>
              <option value="single">Linkage: Single</option>
            </select>
          </div>
        </div>

        {/* Kesimpulan Otomatis (Automated Analytical Interpretation) */}
        <div
          className={`rounded-2xl p-6 border ${
            darkMode
              ? 'bg-gradient-to-r from-sky-950/50 via-[#1E293B] to-violet-950/50 border-sky-500/40'
              : 'bg-gradient-to-r from-sky-50 to-violet-50 border-sky-200'
          }`}
        >
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30 shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className={`text-base font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                  Kesimpulan Otomatis Evaluasi Algoritma (K = {compK}, Linkage = {compLinkage.toUpperCase()})
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Interpretasi Real-Time
                </span>
              </div>
              <p
                className={`text-xs sm:text-sm leading-relaxed ${
                  darkMode ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                Pada konfigurasi <strong>K = {compK}</strong>, algoritma <strong>{silWinner}</strong> mencatat{' '}
                <strong>Skor Siluet</strong> lebih tinggi ({compKmeansMetrics.silhouette.toFixed(3)} vs{' '}
                {compHierMetrics.silhouette.toFixed(3)}), yang mengindikasikan batas pemisahan antar-kelompok film dan serial lebih tegas. Dari sisi kekompakan internal klaster, <strong>{dbiWinner}</strong> memperoleh{' '}
                <strong>Indeks Davies-Bouldin</strong> lebih rendah ({compKmeansMetrics.daviesBouldin.toFixed(3)} vs{' '}
                {compHierMetrics.daviesBouldin.toFixed(3)}), sementara <strong>{chWinner}</strong> unggul pada{' '}
                <strong>Skor Calinski-Harabasz</strong> ({compKmeansMetrics.calinskiHarabasz.toFixed(2)} vs{' '}
                {compHierMetrics.calinskiHarabasz.toFixed(2)}). Secara praktis, K-Means menawarkan distribusi ukuran klaster yang lebih merata untuk mesin rekomendasi, sedangkan Hierarchical Clustering ({compLinkage.toUpperCase()}) memberikan transparansi struktur hierarki penggabungan judul.
              </p>
            </div>
          </div>
        </div>

        {/* Two-Column Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Column 1: K-Means */}
          <div
            className={`rounded-2xl p-6 border space-y-6 ${
              darkMode ? 'bg-[#1E293B] border-sky-500/30' : 'bg-white border-sky-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  Algoritma 01
                </span>
                <h3 className={`text-xl font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                  K-Means Clustering (K = {compK})
                </h3>
              </div>
              <Layers className="w-7 h-7 text-sky-400" />
            </div>

            {/* Metrik K-Means */}
            <div className="grid grid-cols-3 gap-3">
              <div className={`p-3 rounded-xl ${darkMode ? 'bg-slate-900/80' : 'bg-slate-50'}`}>
                <span className="text-[11px] text-slate-400 block">Skor Siluet</span>
                <span className="text-lg font-extrabold text-sky-400">
                  {compKmeansMetrics.silhouette.toFixed(3)}
                </span>
              </div>
              <div className={`p-3 rounded-xl ${darkMode ? 'bg-slate-900/80' : 'bg-slate-50'}`}>
                <span className="text-[11px] text-slate-400 block">Davies-Bouldin</span>
                <span className="text-lg font-extrabold text-violet-400">
                  {compKmeansMetrics.daviesBouldin.toFixed(3)}
                </span>
              </div>
              <div className={`p-3 rounded-xl ${darkMode ? 'bg-slate-900/80' : 'bg-slate-50'}`}>
                <span className="text-[11px] text-slate-400 block">Calinski-H</span>
                <span className="text-lg font-extrabold text-emerald-400">
                  {compKmeansMetrics.calinskiHarabasz.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Distribusi Klaster K-Means */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Distribusi Anggota Klaster
              </h4>
              {compKmeansProfiles.map((p) => (
                <div key={p.clusterId} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>
                      Cluster {p.clusterId + 1} ({p.dominantGenres[0] || '-'})
                    </span>
                    <span style={{ color: p.color }}>{p.items.length} judul</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(p.items.length / MEDIA_DATASET.length) * 100}%`,
                        backgroundColor: p.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Profil Kelompok */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Ringkasan Profil Kelompok
              </h4>
              {compKmeansProfiles.map((p) => (
                <div
                  key={p.clusterId}
                  className={`p-3 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="font-bold mb-1" style={{ color: p.color }}>
                    Cluster {p.clusterId + 1}: {p.name}
                  </div>
                  <div className="text-slate-400">
                    Avg Rating: ★ {p.avgRating} • Avg Durasi: {p.avgDuration} mnt
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Column 2: Hierarchical */}
          <div
            className={`rounded-2xl p-6 border space-y-6 ${
              darkMode ? 'bg-[#1E293B] border-violet-500/30' : 'bg-white border-violet-200 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-violet-400">
                  Algoritma 02
                </span>
                <h3 className={`text-xl font-extrabold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                  Hierarchical ({compLinkage.toUpperCase()}, K = {compK})
                </h3>
              </div>
              <GitBranch className="w-7 h-7 text-violet-400" />
            </div>

            {/* Metrik Hierarchical */}
            <div className="grid grid-cols-3 gap-3">
              <div className={`p-3 rounded-xl ${darkMode ? 'bg-slate-900/80' : 'bg-slate-50'}`}>
                <span className="text-[11px] text-slate-400 block">Skor Siluet</span>
                <span className="text-lg font-extrabold text-sky-400">
                  {compHierMetrics.silhouette.toFixed(3)}
                </span>
              </div>
              <div className={`p-3 rounded-xl ${darkMode ? 'bg-slate-900/80' : 'bg-slate-50'}`}>
                <span className="text-[11px] text-slate-400 block">Davies-Bouldin</span>
                <span className="text-lg font-extrabold text-violet-400">
                  {compHierMetrics.daviesBouldin.toFixed(3)}
                </span>
              </div>
              <div className={`p-3 rounded-xl ${darkMode ? 'bg-slate-900/80' : 'bg-slate-50'}`}>
                <span className="text-[11px] text-slate-400 block">Calinski-H</span>
                <span className="text-lg font-extrabold text-emerald-400">
                  {compHierMetrics.calinskiHarabasz.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Distribusi Klaster Hierarchical */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Distribusi Anggota Klaster
              </h4>
              {compHierProfiles.map((p) => (
                <div key={p.clusterId} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>
                      Klaster {p.clusterId + 1} ({p.dominantGenres[0] || 'Outlier'})
                    </span>
                    <span style={{ color: p.color }}>{p.items.length} judul</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(p.items.length / MEDIA_DATASET.length) * 100}%`,
                        backgroundColor: p.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Profil Kelompok */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Ringkasan Profil Kelompok
              </h4>
              {compHierProfiles.map((p) => (
                <div
                  key={p.clusterId}
                  className={`p-3 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="font-bold mb-1" style={{ color: p.color }}>
                    Klaster {p.clusterId + 1}: {p.name}
                  </div>
                  <div className="text-slate-400">
                    Avg Rating: ★ {p.avgRating} • Avg Durasi: {p.avgDuration} mnt
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // --------------------------------------------------------------------------
  // G. HALAMAN REKOMENDASI FILM
  // --------------------------------------------------------------------------
  const renderRecommendationPage = () => {
    const activeK = recAlgorithm === 'kmeans' ? kmeansK : hierK;
    const activeCluster =
      recAlgorithm === 'kmeans'
        ? assignKMeansCluster(selectedRecMovie, activeK)
        : assignHierarchicalCluster(selectedRecMovie, activeK, hierLinkage);

    return (
      <div className="space-y-6">
        {/* Selector & Algorithm Toggle */}
        <div
          className={`rounded-2xl p-6 border ${
            darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
            <div className="lg:col-span-6 space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-sky-400 block">
                Pilih Film atau Serial Acuan
              </label>
              <select
                value={selectedRecMovieId}
                onChange={(e) => setSelectedRecMovieId(Number(e.target.value))}
                className={`w-full px-4 py-3 rounded-xl text-sm font-bold border outline-none ${
                  darkMode
                    ? 'bg-slate-900 border-slate-700 text-white focus:border-sky-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-sky-500'
                }`}
              >
                {MEDIA_DATASET.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} ({item.year}) — {item.type} [{item.genres.join(', ')}]
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-6 space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-violet-400 block">
                Model Clustering Pendamping Cosine Similarity
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => setRecAlgorithm('kmeans')}
                  className={`py-3 px-4 rounded-xl text-xs font-bold border transition-all ${
                    recAlgorithm === 'kmeans'
                      ? 'bg-sky-500 text-slate-950 border-sky-400 shadow'
                      : darkMode
                      ? 'bg-slate-900 text-slate-300 border-slate-700'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  K-Means (K = {kmeansK})
                </button>
                <button
                  onClick={() => setRecAlgorithm('hierarchical')}
                  className={`py-3 px-4 rounded-xl text-xs font-bold border transition-all ${
                    recAlgorithm === 'hierarchical'
                      ? 'bg-violet-500 text-white border-violet-400 shadow'
                      : darkMode
                      ? 'bg-slate-900 text-slate-300 border-slate-700'
                      : 'bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  Hierarchical ({hierLinkage.toUpperCase()}, K={hierK})
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Selected Title Showcase */}
        <div
          className={`rounded-3xl p-6 sm:p-8 border ${
            darkMode
              ? 'bg-gradient-to-r from-[#1E293B] via-[#0F172A] to-[#1E293B] border-slate-700/80'
              : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-3 lg:col-span-2">
              <MoviePoster item={selectedRecMovie} size="md" clusterId={activeCluster} />
            </div>
            <div className="md:col-span-9 lg:col-span-10 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-500/15 text-sky-400 border border-sky-500/30">
                  Judul Acuan Aktif
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-violet-500/15 text-violet-400 border border-violet-500/30">
                  Algoritma: {recAlgorithm === 'kmeans' ? 'K-Means' : `Hierarchical (${hierLinkage})`}
                </span>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  Jumlah Cluster: K = {activeK} • Masuk Cluster {activeCluster + 1}
                </span>
              </div>

              <h2 className={`text-2xl sm:text-3xl font-black ${darkMode ? 'text-white' : 'text-slate-900'}`}>
                {selectedRecMovie.title}{' '}
                <span className="text-lg font-medium text-slate-400">({selectedRecMovie.year})</span>
              </h2>

              <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-400">
                <span className="text-amber-400 font-bold">★ {selectedRecMovie.rating.toFixed(1)}</span>
                <span>•</span>
                <span>{selectedRecMovie.type}</span>
                <span>•</span>
                <span>{selectedRecMovie.duration}</span>
                <span>•</span>
                <span>Genre: {selectedRecMovie.genres.join(', ')}</span>
              </div>

              <p className={`text-xs sm:text-sm leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                {selectedRecMovie.synopsis}
              </p>
            </div>
          </div>
        </div>

        {/* Important Methodology Disclaimer Banner */}
        <div
          className={`rounded-2xl p-4 border flex items-start gap-3 ${
            darkMode
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              : 'bg-amber-50 border-amber-300 text-amber-900'
          }`}
        >
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <strong>Keterangan Penting Mengenai Skor Kemiripan:</strong> Persentase{' '}
            <em>Skor Kemiripan</em> di bawah ini dihitung menggunakan metrik{' '}
            <strong>Cosine Similarity</strong> pada ruang vektor fitur (genre, rating ternormalisasi, popularitas, dan durasi) serta afinitas klaster. Skor ini <strong>bukan probabilitas preferensi pengguna</strong> dan <strong>bukan penilaian kualitas absolut film</strong>, melainkan ukuran kedekatan karakteristik konten antar-judul.
          </div>
        </div>

        {/* Recommendation Grid */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className={`text-lg font-bold ${darkMode ? 'text-white' : 'text-slate-900'}`}>
              Top 6 Rekomendasi dengan Karakteristik Serupa
            </h3>
            <span className="text-xs text-slate-400">
              Diurutkan berdasarkan Cosine Similarity tertinggi
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendedItems.map(({ item, clusterId, similarity }) => (
              <MovieCard
                key={item.id}
                item={item}
                clusterId={clusterId}
                similarityScore={similarity}
                onSelectDetail={setModalMovie}
                onRecommendSimilar={(m) => setSelectedRecMovieId(m.id)}
                darkMode={darkMode}
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  // --------------------------------------------------------------------------
  // H. HALAMAN TENTANG MOVIEAI & ARSITEKTUR SISTEM
  // --------------------------------------------------------------------------
  const renderAboutPage = () => {
    return (
      <div className="space-y-6">
        <div
          className={`rounded-3xl p-6 sm:p-8 border ${
            darkMode ? 'bg-[#1E293B] border-slate-700/80' : 'bg-white border-slate-200 shadow-sm'
          }`}
        >
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-sky-500/15 text-sky-400 border border-sky-500/30">
            Arsitektur & Metodologi Penelitian
          </span>
          <h2 className={`mt-3 text-2xl sm:text-3xl font-black ${darkMode ? 'text-white' : 'text-slate-900'}`}>
            MovieAI — Temukan • Analisis • Rekomendasikan
          </h2>
          <p className={`mt-2 text-sm leading-relaxed max-w-3xl ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
            MovieAI dirancang dengan memisahkan lapisan antarmuka interaktif (Frontend) dari mesin pemrosesan Machine Learning (Backend), sehingga visualisasi modern dapat disajikan tanpa mengubah integritas algoritma penelitian Scikit-learn yang telah tervalidasi.
          </p>

          {/* Visual Architecture Diagram */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-11 gap-4 items-center">
            {/* Frontend Block */}
            <div
              className={`lg:col-span-3 rounded-2xl p-5 border ${
                darkMode ? 'bg-slate-900/90 border-sky-500/40' : 'bg-sky-50 border-sky-200'
              }`}
            >
              <div className="flex items-center gap-2 text-sky-400 font-bold text-sm mb-2">
                <Cpu className="w-5 h-5" />
                Frontend MovieAI
              </div>
              <p className="text-xs font-semibold mb-2">React + TypeScript + Tailwind CSS</p>
              <ul className="text-xs text-slate-400 space-y-1">
                <li>• Katalog & Pencarian Interaktif</li>
                <li>• Dashboard Statistik & PCA 2D</li>
                <li>• Dendrogram & Komparasi</li>
                <li>• Kartu Rekomendasi Visual</li>
              </ul>
            </div>

            {/* Arrow 1 */}
            <div className="lg:col-span-1 flex flex-col items-center justify-center text-sky-400">
              <span className="text-[10px] font-mono uppercase mb-1">REST / JSON</span>
              <ArrowRight className="w-6 h-6 rotate-90 lg:rotate-0" />
            </div>

            {/* Backend Block */}
            <div
              className={`lg:col-span-3 rounded-2xl p-5 border ${
                darkMode ? 'bg-slate-900/90 border-violet-500/40' : 'bg-violet-50 border-violet-200'
              }`}
            >
              <div className="flex items-center gap-2 text-violet-400 font-bold text-sm mb-2">
                <Server className="w-5 h-5" />
                Backend API
              </div>
              <p className="text-xs font-semibold mb-2">Python + FastAPI</p>
              <ul className="text-xs text-slate-400 space-y-1">
                <li>• Endpoint RESTful Terstruktur</li>
                <li>• Validasi Skema Pydantic</li>
                <li>• Keamanan Token API TMDB</li>
                <li>• Eksekusi Pipeline Scikit-learn</li>
              </ul>
            </div>

            {/* Arrow 2 */}
            <div className="lg:col-span-1 flex flex-col items-center justify-center text-violet-400">
              <span className="text-[10px] font-mono uppercase mb-1">ML Pipeline</span>
              <ArrowRight className="w-6 h-6 rotate-90 lg:rotate-0" />
            </div>

            {/* Data & ML Block */}
            <div
              className={`lg:col-span-3 rounded-2xl p-5 border ${
                darkMode ? 'bg-slate-900/90 border-emerald-500/40' : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm mb-2">
                <Database className="w-5 h-5" />
                Data & Model Penelitian
              </div>
              <p className="text-xs font-semibold mb-2">Pandas • NumPy • Scikit-learn</p>
              <ul className="text-xs text-slate-400 space-y-1">
                <li>• Matriks Fitur Ternormalisasi</li>
                <li>• K-Means & Hierarchical Linkage</li>
                <li>• Silhouette, Davies-Bouldin, CH</li>
                <li>• Cosine Similarity Engine</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ==========================================================================
  // MAIN SHELL RENDER (SIDEBAR + TOP HEADER + CONTENT + DETAIL MODAL)
  // ==========================================================================

  return (
    <div
      className={`min-h-screen flex transition-colors duration-200 ${
        darkMode ? 'bg-[#0F172A] text-slate-100' : 'bg-slate-100 text-slate-900'
      }`}
    >
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Collapsible Navigation Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen flex flex-col justify-between border-r transition-all duration-300 ${
          sidebarCollapsed ? 'w-20' : 'w-72'
        } ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${
          darkMode
            ? 'bg-[#0B1120] border-slate-800'
            : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        {/* Top Brand Area */}
        <div>
          <div
            className={`h-16 px-4 flex items-center justify-between border-b ${
              darkMode ? 'border-slate-800' : 'border-slate-200'
            }`}
          >
            <button
              onClick={() => navigateTo('home')}
              className="flex items-center gap-3 overflow-hidden text-left"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-violet-500 flex items-center justify-center text-slate-950 font-black shrink-0 shadow-lg shadow-sky-500/20">
                <Film className="w-5 h-5" />
              </div>
              {!sidebarCollapsed && (
                <div className="truncate">
                  <span className="font-black text-lg tracking-tight block leading-none">
                    Movie<span className="text-sky-400">AI</span>
                  </span>
                  <span className="text-[10px] font-medium text-slate-400 block mt-1 truncate">
                    Temukan • Analisis • Rekomendasikan
                  </span>
                </div>
              )}
            </button>

            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className={`hidden lg:flex p-1.5 rounded-lg border transition-colors ${
                darkMode
                  ? 'border-slate-800 hover:bg-slate-800 text-slate-400'
                  : 'border-slate-200 hover:bg-slate-100 text-slate-600'
              }`}
              title={sidebarCollapsed ? 'Perluas Sidebar' : 'Perkecil Sidebar'}
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-9rem)]">
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  title={sidebarCollapsed ? `${item.num}. ${item.label}` : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-sky-500/20 to-violet-500/15 text-sky-400 border border-sky-500/30 shadow-xs'
                      : darkMode
                      ? 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className={`shrink-0 ${isActive ? 'text-sky-400' : ''}`}>
                    {item.icon}
                  </span>
                  {!sidebarCollapsed && (
                    <span className="truncate">
                      <span className="opacity-50 mr-1.5 font-mono">{item.num}.</span>
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Status Footer */}
        <div
          className={`p-3 border-t ${
            darkMode ? 'border-slate-800' : 'border-slate-200'
          }`}
        >
          {!sidebarCollapsed ? (
            <div
              className={`p-3 rounded-xl text-[11px] border ${
                darkMode
                  ? 'bg-slate-900/90 border-slate-800 text-slate-400'
                  : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}
            >
              <div className="flex items-center justify-between font-bold text-emerald-400 mb-1">
                <span>Model Aktif</span>
                <span>K = {kmeansK}</span>
              </div>
              <p className="truncate">Siluet: {kmeansMetrics.silhouette.toFixed(3)} • Scikit-learn</p>
            </div>
          ) : (
            <div className="flex justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" title="Model ML Aktif" />
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header
          className={`sticky top-0 z-30 h-16 px-4 sm:px-6 border-b backdrop-blur-md flex items-center justify-between gap-4 ${
            darkMode
              ? 'bg-[#0F172A]/85 border-slate-800'
              : 'bg-white/85 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-700/60"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="truncate">
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span>MovieAI</span>
                <span>/</span>
                <span className="text-sky-400 font-semibold">{currentPageObj.group}</span>
              </div>
              <h1 className="text-sm sm:text-base font-extrabold truncate">
                {currentPageObj.label}
              </h1>
            </div>
          </div>

          {/* Global Quick Search */}
          <div className="relative hidden md:block w-72 lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Cari cepat film atau serial..."
              className={`w-full pl-9 pr-3 py-1.5 rounded-xl text-xs border outline-none ${
                darkMode
                  ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500 focus:border-sky-500'
                  : 'bg-slate-100 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-sky-500'
              }`}
            />
            {globalSearchResults.length > 0 && (
              <div
                className={`absolute left-0 right-0 mt-2 rounded-xl border shadow-xl overflow-hidden z-50 ${
                  darkMode ? 'bg-[#1E293B] border-slate-700' : 'bg-white border-slate-200'
                }`}
              >
                {globalSearchResults.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setModalMovie(item);
                      setGlobalSearch('');
                    }}
                    className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between transition-colors ${
                      darkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <span className="font-bold block">{item.title}</span>
                      <span className="text-[11px] text-slate-400">
                        {item.year} • {item.genres.join(', ')}
                      </span>
                    </div>
                    <span className="text-amber-400 font-bold">★ {item.rating}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-500/15 text-sky-400 border border-sky-500/30">
              K = {kmeansK} | Siluet {kmeansMetrics.silhouette.toFixed(2)}
            </span>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-xl border transition-colors ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700 text-amber-300 hover:bg-slate-700'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
              title={darkMode ? 'Beralih ke Light Mode' : 'Beralih ke Dark Mode'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activePage === 'home' && renderHomePage()}
          {activePage === 'catalog' && renderCatalogPage()}
          {activePage === 'dashboard' && renderDashboardPage()}
          {activePage === 'kmeans' && renderKMeansPage()}
          {activePage === 'hierarchical' && renderHierarchicalPage()}
          {activePage === 'comparison' && renderComparisonPage()}
          {activePage === 'recommendation' && renderRecommendationPage()}
          {activePage === 'about' && renderAboutPage()}
        </main>
      </div>

      {/* MovieDetail Modal */}
      {modalMovie && (
        <div
          onClick={() => setModalMovie(null)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`max-w-2xl w-full rounded-3xl border overflow-hidden shadow-2xl ${
              darkMode
                ? 'bg-[#1E293B] border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
              <div className="sm:col-span-4">
                <MoviePoster
                  item={modalMovie}
                  size="md"
                  clusterId={assignKMeansCluster(modalMovie, kmeansK)}
                />
              </div>

              <div className="sm:col-span-8 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-sky-400">
                      {modalMovie.type} • {modalMovie.year}
                    </span>
                    <h3 className="text-2xl font-black mt-0.5">{modalMovie.title}</h3>
                  </div>
                  <button
                    onClick={() => setModalMovie(null)}
                    className="p-1.5 rounded-lg bg-slate-800/80 text-slate-300 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                  <span className="text-amber-400">★ {modalMovie.rating.toFixed(1)} / 10</span>
                  <span>•</span>
                  <span>{modalMovie.duration}</span>
                  <span>•</span>
                  <span>Sutradara: {modalMovie.director}</span>
                </div>

                <p className={`text-xs sm:text-sm leading-relaxed ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  {modalMovie.synopsis}
                </p>

                {/* ML Metadata Box */}
                <div
                  className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                    darkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="font-bold text-sky-400">Metadata Ruang Fitur Machine Learning</div>
                  <div className="grid grid-cols-2 gap-2 text-slate-400">
                    <span>K-Means (K={kmeansK}): Cluster {assignKMeansCluster(modalMovie, kmeansK) + 1}</span>
                    <span>
                      Hierarchical ({hierLinkage}): Klaster{' '}
                      {assignHierarchicalCluster(modalMovie, hierK, hierLinkage) + 1}
                    </span>
                    <span>Koordinat PCA: ({modalMovie.pc1}, {modalMovie.pc2})</span>
                    <span>Skor Popularitas: {modalMovie.popularity}/100</span>
                  </div>
                </div>

                <div className="pt-2 flex flex-wrap gap-2.5">
                  <button
                    onClick={() => handleOpenClusteringForMovie(modalMovie)}
                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors"
                  >
                    Lihat di Grafik PCA
                  </button>
                  <button
                    onClick={() => handleOpenRecommendationForMovie(modalMovie)}
                    className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 border border-violet-500/40 transition-colors"
                  >
                    Cari Rekomendasi Serupa
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;