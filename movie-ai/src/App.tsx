import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Activity, ArrowRight, BarChart3, BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Database, Film, GitBranch, Info, Layers, LoaderCircle, Menu, Popcorn, Search, Server, ShieldCheck, Sparkles, Star, X, LayoutDashboard } from 'lucide-react';

type Page = 'dashboard' | 'catalog' | 'kmeans' | 'hierarchical' | 'comparison' | 'recommendations' | 'about';
type Algorithm = 'kmeans' | 'hierarchical';
type Metrics = { silhouette: number; davies_bouldin: number; calinski_harabasz: number };
interface Movie {
  source_id: string; title: string; content_type: 'Movie' | 'Series'; audience_rating: number;
  duration_minutes: number; genres: string[]; age_rating: string;
  cluster_kmeans: number; cluster_hierarchical: number; similarity_score?: number;
}
interface Profile {
  cluster: number; count: number; movies: number; series: number; average_rating: number;
  average_duration_minutes: number; top_genres: { genre: string; count: number }[]; sample_titles: string[];
}
interface Dashboard {
  summary: { total_titles: number; movies: number; series: number; average_rating: number; average_duration_minutes: number; feature_count: number; cluster_count: number };
  genres: { genre: string; count: number }[];
  clusters: { kmeans: Profile[]; hierarchical: Profile[] };
  metrics: { kmeans: Metrics; hierarchical: Metrics };
  adjusted_rand_index: number;
  methodology: { baseline_k: number; hierarchical_linkage: string; distance_metric: string; silhouette_sample_size: number; silhouette_random_state: number; note: string };
}
interface CatalogResult { items: Movie[]; total: number; offset: number; limit: number; algorithm: Algorithm }
interface RecommendationResult { source: Movie; algorithm: Algorithm; cluster: number; items: Movie[]; score_note: string }

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const PAGE_SIZE = 24;
const NAV: { id: Page; label: string; group: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Overview', icon: LayoutDashboard },
  { id: 'catalog', label: 'Katalog film & serial', group: 'Discovery', icon: Film },
  { id: 'kmeans', label: 'K-Means clustering', group: 'Machine learning', icon: Layers },
  { id: 'hierarchical', label: 'Hierarchical clustering', group: 'Machine learning', icon: GitBranch },
  { id: 'comparison', label: 'Perbandingan algoritma', group: 'Evaluation', icon: BarChart3 },
  { id: 'recommendations', label: 'Rekomendasi', group: 'Movie intelligence', icon: Sparkles },
  { id: 'about', label: 'Tentang MovieAI', group: 'Project', icon: Info },
];
const fmt = new Intl.NumberFormat('id-ID');
const dec = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const n = (value: number) => fmt.format(value);
const d = (value: number) => dec.format(value);
const accent = (cluster: number) => ['#54c6ec', '#a78bfa', '#46d5a1'][cluster % 3];
const clusterName = (cluster: number) => 'Cluster 0' + (cluster + 1);

async function api<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(API_BASE + path, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) {
    let message = 'API request gagal (' + response.status + ')';
    try { const payload = await response.json(); message = payload.detail || message; } catch { /* fallback */ }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

function Poster({ movie, enabled = true, large = false, algorithm = 'kmeans' }: { movie: Movie; enabled?: boolean; large?: boolean; algorithm?: Algorithm }) {
  const clusterId = algorithm === 'kmeans' ? movie.cluster_kmeans : movie.cluster_hierarchical;
  const [url, setUrl] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ source_id: movie.source_id, title: movie.title, content_type: movie.content_type });
    api<{ poster_url: string | null }>('/api/poster?' + params.toString(), controller.signal)
      .then((result) => {
        setUrl(result.poster_url);
        setImageFailed(false);
      })
      .catch((error: Error) => {
        if (error.name !== 'AbortError') {
          setUrl(null);
          setImageFailed(false);
        }
      });
    return () => controller.abort();
  }, [enabled, movie.source_id, movie.title, movie.content_type]);
  return <div className={'poster' + (large ? ' poster-large' : '')} style={{ '--accent': accent(clusterId) } as CSSProperties}>
    {url && !imageFailed ? <img src={url} alt={'Poster ' + movie.title} loading="lazy" onError={() => setImageFailed(true)} /> : <div className="poster-fallback"><Film size={large ? 34 : 25} /><small>{movie.content_type === 'Movie' ? 'FILM' : 'SERIES'}</small></div>}
    <span className="poster-rating"><Star size={11} fill="currentColor" /> {d(movie.audience_rating)}</span>
  </div>;
}

function ClusterTag({ id, algorithm = 'kmeans' }: { id: number; algorithm?: Algorithm }) {
  return <span className="cluster-tag" style={{ '--accent': accent(id) } as CSSProperties}><i />{clusterName(id)} <small>{algorithm === 'kmeans' ? 'KM' : 'HC'}</small></span>;
}

function MovieCard({ movie, onDetail, onRecommend, algorithm = 'kmeans' }: { movie: Movie; onDetail: (movie: Movie) => void; onRecommend: (movie: Movie) => void; algorithm?: Algorithm }) {
  const clusterId = algorithm === 'kmeans' ? movie.cluster_kmeans : movie.cluster_hierarchical;
  return <article className="movie-card">
    <button className="poster-button" onClick={() => onDetail(movie)} aria-label={'Detail ' + movie.title}><Poster movie={movie} algorithm={algorithm} /></button>
    <div className="movie-info">
      <div className="movie-line"><span className="content-type">{movie.content_type === 'Movie' ? 'FILM' : 'SERIES'}</span><span className="rating"><Star size={11} fill="currentColor" />{d(movie.audience_rating)}</span></div>
      <button className="movie-name" onClick={() => onDetail(movie)}>{movie.title}</button>
      <p>{movie.genres.slice(0, 3).join(' · ')}</p>
      <div className="movie-meta"><span><Clock3 size={11} />{n(movie.duration_minutes)} mnt</span><span>{movie.age_rating}</span></div>
      <div className="movie-footer"><ClusterTag id={clusterId} algorithm={algorithm} /><button className="tiny-icon" onClick={() => onRecommend(movie)} title="Cari rekomendasi"><Sparkles size={14} /></button></div>
    </div>
  </article>;
}

function Metric({ label, value, hint, icon: Icon }: { label: string; value: string; hint: string; icon: typeof Activity }) {
  return <div className="metric-card"><span className="metric-icon"><Icon size={18} /></span><strong>{value}</strong><b>{label}</b><small>{hint}</small></div>;
}

function Profiles({ profiles, total, onBrowse }: { profiles: Profile[]; total: number; onBrowse: (id: number) => void }) {
  return <div className="profiles-grid">{profiles.map((profile) => <article className="profile-card" key={profile.cluster} style={{ '--accent': accent(profile.cluster) } as CSSProperties}>
    <div className="profile-top"><span>0{profile.cluster + 1}</span><b>{n(profile.count)} judul</b></div>
    <div className="profile-bar"><i style={{ width: (profile.count / total * 100) + '%' }} /></div>
    <h3>{clusterName(profile.cluster)}</h3>
    <div className="profile-stats"><div><b>{n(profile.movies)}</b><small>Film</small></div><div><b>{n(profile.series)}</b><small>Serial</small></div><div><b>{d(profile.average_rating)}</b><small>Avg rating</small></div></div>
    <div className="profile-genres"><small>Genre dominan</small><div>{profile.top_genres.slice(0, 3).map((item) => <span key={item.genre}>{item.genre}</span>)}</div></div>
    <div className="profile-samples"><small>Contoh judul</small>{profile.sample_titles.slice(0, 3).map((title) => <span key={title}>{title}</span>)}</div>
    <button className="text-button" onClick={() => onBrowse(profile.cluster)}>Lihat isi cluster <ArrowRight size={13} /></button>
  </article>)}</div>;
}

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [apiError, setApiError] = useState('');
  const [apiReady, setApiReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [featured, setFeatured] = useState<Movie[]>([]);
  const [catalog, setCatalog] = useState<CatalogResult | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');
  const [type, setType] = useState('all');
  const [genre, setGenre] = useState('all');
  const [algorithm, setAlgorithm] = useState<Algorithm>('kmeans');
  const [cluster, setCluster] = useState('all');
  const [sort, setSort] = useState('rating');
  const [offset, setOffset] = useState(0);
  const [detail, setDetail] = useState<Movie | null>(null);
  const [recommendSourceId, setRecommendSourceId] = useState('');
  const [recommendSearch, setRecommendSearch] = useState('');
  const [recommendMatches, setRecommendMatches] = useState<Movie[]>([]);
  const [recommendAlgorithm, setRecommendAlgorithm] = useState<Algorithm>('kmeans');
  const [recommendSource, setRecommendSource] = useState<Movie | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationResult | null>(null);
  const [recommendLoading, setRecommendLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      api<Dashboard>('/api/dashboard', controller.signal),
      api<{ items: Movie[] }>('/api/catalog?limit=8&sort=rating', controller.signal),
      api<{ status: string }>('/health', controller.signal),
    ]).then(([data, result, health]) => {
      setDashboard(data); setFeatured(result.items); setApiReady(health.status === 'ok'); setApiError('');
    }).catch((error: Error) => { if (error.name !== 'AbortError') setApiError(error.message); })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (page !== 'catalog') return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setCatalogLoading(true);
      const params = new URLSearchParams({ offset: String(offset), limit: String(PAGE_SIZE), algorithm, sort });
      if (search.trim()) params.set('q', search.trim());
      if (type !== 'all') params.set('type', type);
      if (genre !== 'all') params.set('genre', genre);
      if (cluster !== 'all') params.set('cluster', cluster);
      api<CatalogResult>('/api/catalog?' + params.toString(), controller.signal)
        .then(setCatalog).catch((error: Error) => { if (error.name !== 'AbortError') setApiError(error.message); })
        .finally(() => setCatalogLoading(false));
    }, 180);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [page, search, type, genre, algorithm, cluster, sort, offset]);

  useEffect(() => {
    if (page !== 'recommendations' || recommendSearch.trim().length < 2) { setRecommendMatches([]); return; }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ q: recommendSearch.trim(), limit: '8' });
      api<CatalogResult>('/api/catalog?' + params.toString(), controller.signal)
        .then((result) => setRecommendMatches(result.items)).catch(() => setRecommendMatches([]));
    }, 200);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [page, recommendSearch]);

  useEffect(() => {
    if (!recommendSourceId) { setRecommendations(null); setRecommendSource(null); return; }
    const controller = new AbortController(); setRecommendLoading(true);
    Promise.all([
      api<Movie>('/api/movies/' + encodeURIComponent(recommendSourceId), controller.signal),
      api<RecommendationResult>('/api/recommendations/' + encodeURIComponent(recommendSourceId) + '?algorithm=' + recommendAlgorithm + '&limit=8', controller.signal),
    ]).then(([movie, result]) => { setRecommendSource(movie); setRecommendations(result); })
      .catch((error: Error) => { if (error.name !== 'AbortError') setApiError(error.message); })
      .finally(() => setRecommendLoading(false));
    return () => controller.abort();
  }, [recommendSourceId, recommendAlgorithm]);

  const genres = useMemo(() => dashboard?.genres.map((item) => item.genre) ?? [], [dashboard]);
  const totalPages = catalog ? Math.max(1, Math.ceil(catalog.total / PAGE_SIZE)) : 1;
  const go = (target: Page) => { setPage(target); setMenuOpen(false); setDetail(null); };
  const recommend = (movie: Movie) => { setRecommendSourceId(movie.source_id); setRecommendSearch(''); go('recommendations'); };
  const browseCluster = (method: Algorithm, id: number) => { setAlgorithm(method); setCluster(String(id)); setOffset(0); go('catalog'); };

  const dashboardPage = () => dashboard && <div className="page-stack">
    <section className="hero-panel"><div className="hero-copy"><span className="eyebrow"><Sparkles size={13} /> MOVIE INTELLIGENCE PLATFORM</span><h2>Temukan pola di balik <em>{n(dashboard.summary.total_titles)} cerita.</em></h2><p>Eksplorasi katalog film dan serial, pahami karakteristik cluster, dan bandingkan dua algoritma unsupervised learning.</p><div className="hero-actions"><button className="primary-button" onClick={() => go('catalog')}>Jelajahi katalog <ArrowRight size={14} /></button><button className="ghost-button" onClick={() => go('comparison')}>Lihat evaluasi <BarChart3 size={14} /></button></div></div><div className="hero-graphic"><div className="orb orb-one" /><div className="orb orb-two" /><div className="orb-center"><Popcorn size={44} /></div><span className="orb-label label-a">K = 3</span><span className="orb-label label-b">53 features</span></div></section>
    <div className="section-title"><div><span className="eyebrow">DATA OVERVIEW</span><h2>Ringkasan dataset</h2></div><span className="connection-label"><i /> Data penelitian terhubung</span></div>
    <div className="metric-grid"><Metric icon={Database} label="Total judul" value={n(dashboard.summary.total_titles)} hint="Dataset bersih" /><Metric icon={Film} label="Film" value={n(dashboard.summary.movies)} hint="Movie" /><Metric icon={Layers} label="Serial" value={n(dashboard.summary.series)} hint="Series" /><Metric icon={Activity} label="Fitur clustering" value={n(dashboard.summary.feature_count)} hint="Feature matrix" /></div>
    <div className="two-col"><section className="panel"><div className="panel-heading"><div><span className="eyebrow">GENRE DISTRIBUTION</span><h3>Genre populer</h3></div><small>Top 9</small></div><div className="bar-list">{dashboard.genres.slice(0, 9).map((item, i) => <div key={item.genre}><div className="bar-label"><span>{item.genre}</span><b>{n(item.count)}</b></div><div className="bar-track"><span style={{ width: (item.count / (dashboard.genres[0]?.count || 1) * 100) + '%', background: accent(i) }} /></div></div>)}</div></section><section className="panel"><div className="panel-heading"><div><span className="eyebrow">MODEL SNAPSHOT</span><h3>Profil K-Means</h3></div><small>K = 3</small></div><div className="cluster-list">{dashboard.clusters.kmeans.map((p) => <div className="cluster-list-item" key={p.cluster}><div><i style={{ background: accent(p.cluster) }} /><strong>{clusterName(p.cluster)}</strong><b>{n(p.count)}</b></div><div className="bar-track"><span style={{ width: (p.count / dashboard.summary.total_titles * 100) + '%', background: accent(p.cluster) }} /></div><small>{n(p.movies)} film · {n(p.series)} serial</small></div>)}</div><button className="text-button" onClick={() => go('kmeans')}>Lihat profil cluster <ArrowRight size={13} /></button></section></div>
    <section className="panel"><div className="panel-heading"><div><span className="eyebrow">CATALOG DISCOVERY</span><h3>Rating tertinggi</h3></div><button className="text-button" onClick={() => go('catalog')}>Semua katalog <ArrowRight size={13} /></button></div><div className="movie-grid">{featured.slice(0, 4).map((movie) => <MovieCard key={movie.source_id} movie={movie} onDetail={setDetail} onRecommend={recommend} />)}</div></section>
  </div>;

  const catalogPage = () => <div className="page-stack"><div className="page-intro"><span className="eyebrow">DISCOVERY LIBRARY</span><h2>Katalog film & serial</h2><p>Telusuri data penelitian berdasarkan judul, genre, jenis konten, dan hasil clustering.</p></div>
    <section className="filter-panel"><label className="search-field"><Search size={15} /><input value={search} onChange={(e) => { setSearch(e.target.value); setOffset(0); }} placeholder="Cari judul, genre, klasifikasi, atau ID..." /></label>
      <select value={type} onChange={(e) => { setType(e.target.value); setOffset(0); }}><option value="all">Semua jenis</option><option value="Movie">Film</option><option value="Series">Serial</option></select>
      <select value={genre} onChange={(e) => { setGenre(e.target.value); setOffset(0); }}><option value="all">Semua genre</option>{genres.map((g) => <option key={g} value={g}>{g}</option>)}</select>
      <select value={algorithm} onChange={(e) => { setAlgorithm(e.target.value as Algorithm); setCluster('all'); setOffset(0); }}><option value="kmeans">K-Means</option><option value="hierarchical">Hierarchical</option></select>
      <select value={cluster} onChange={(e) => { setCluster(e.target.value); setOffset(0); }}><option value="all">Semua cluster</option><option value="0">Cluster 01</option><option value="1">Cluster 02</option><option value="2">Cluster 03</option></select>
      <select value={sort} onChange={(e) => setSort(e.target.value)}><option value="rating">Rating tertinggi</option><option value="title">Judul A–Z</option><option value="duration">Durasi</option></select>
      <button className="reset-button" onClick={() => { setSearch(''); setType('all'); setGenre('all'); setAlgorithm('kmeans'); setCluster('all'); setSort('rating'); setOffset(0); }}>Reset</button>
    </section>
    <div className="catalog-count">{catalog ? <><b>{n(catalog.total)}</b> judul ditemukan</> : 'Memuat katalog'}<small>Halaman {Math.floor(offset / PAGE_SIZE) + 1} / {totalPages}</small></div>
    {catalogLoading ? <div className="loading"><LoaderCircle className="spin" /> Memuat katalog...</div> : catalog?.items.length ? <><div className="movie-grid">{catalog.items.map((movie) => <MovieCard key={movie.source_id} movie={movie} onDetail={setDetail} onRecommend={recommend} algorithm={algorithm} />)}</div><div className="pagination"><button disabled={!offset} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}><ChevronLeft size={14} /> Sebelumnya</button><span>{n(offset + 1)}–{n(Math.min(offset + PAGE_SIZE, catalog.total))} dari {n(catalog.total)}</span><button disabled={offset + PAGE_SIZE >= catalog.total} onClick={() => setOffset(offset + PAGE_SIZE)}>Berikutnya <ChevronRight size={14} /></button></div></> : <div className="empty-state"><Search /><b>Judul tidak ditemukan</b><span>Ubah kata kunci atau reset filter katalog.</span></div>}
  </div>;

  const clusterPage = (method: Algorithm) => {
    const profiles = dashboard?.clusters[method] ?? [];
    const metrics = dashboard?.metrics[method];
    const km = method === 'kmeans';
    return <div className="page-stack"><div className="page-intro"><span className="eyebrow">{km ? 'CENTROID-BASED MODEL' : 'AGGLOMERATIVE MODEL'}</span><h2>{km ? 'K-Means clustering' : 'Hierarchical clustering'}</h2><p>{km ? 'Pembagian data ke dalam tiga kelompok berdasarkan kedekatan terhadap centroid.' : 'Agglomerative clustering dengan Ward linkage dan Euclidean distance pada seluruh observasi.'}</p></div>
      <div className="model-strip"><div><small>Algoritma</small><b>{km ? 'K-Means' : 'Agglomerative'}</b></div><div><small>Jumlah cluster</small><b>K = 3</b></div><div><small>Observasi</small><b>4.563</b></div><div><small>Fitur numerik</small><b>53</b></div><div><small>Linkage</small><b>{km ? 'Centroid' : 'Ward'}</b></div></div>
      <div className="method-note"><Info size={15} /><span>K=3 adalah baseline eksplorasi aplikasi, bukan klaim jumlah cluster paling optimal. Pada eksperimen baseline lima fitur, K=2 memperoleh hasil lebih baik pada ketiga metrik internal. K=3 dipertahankan agar kelompok serial tetap terpisah dan kelompok film dapat dieksplorasi lebih lanjut.</span></div>
      {metrics && <div className="metric-grid metric-three"><Metric icon={Activity} label="Silhouette" value={metrics.silhouette.toFixed(4)} hint="Lebih tinggi lebih baik" /><Metric icon={ShieldCheck} label="Davies–Bouldin" value={metrics.davies_bouldin.toFixed(4)} hint="Lebih rendah lebih baik" /><Metric icon={BarChart3} label="Calinski–Harabasz" value={n(Math.round(metrics.calinski_harabasz))} hint="Lebih tinggi lebih baik" /></div>}
      <section className="panel"><div className="panel-heading"><div><span className="eyebrow">CLUSTER INTERPRETATION</span><h3>Karakteristik kelompok</h3></div><small>4.563 judul</small></div><Profiles profiles={profiles} total={dashboard?.summary.total_titles ?? 4563} onBrowse={(id) => browseCluster(method, id)} /></section>
      <div className="method-note"><Info size={15} /><span>{km ? 'Label K-Means dibaca langsung dari results/kmeans_results.csv.' : 'Label Hierarchical berasal dari AgglomerativeClustering K=3 pada seluruh observasi. Dendrogram hanya menggunakan sampel untuk visualisasi.'}</span></div>
    </div>;
  };

  const comparisonPage = () => {
    if (!dashboard) return null;
    const rows: { key: keyof Metrics; label: string; note: string; higher: boolean }[] = [
      { key: 'silhouette', label: 'Silhouette Score', note: 'Kohesi dan pemisahan cluster.', higher: true },
      { key: 'davies_bouldin', label: 'Davies–Bouldin Index', note: 'Kemiripan antar-cluster.', higher: false },
      { key: 'calinski_harabasz', label: 'Calinski–Harabasz Score', note: 'Dispersi antar dan dalam cluster.', higher: true },
    ];
    return <div className="page-stack"><div className="page-intro"><span className="eyebrow">MODEL EVALUATION</span><h2>Perbandingan algoritma</h2><p>Kedua metode menggunakan feature matrix, urutan source_id, 4.563 observasi, dan K=3 yang sama.</p></div>
      <section className="ari-panel"><div><span className="eyebrow">ADJUSTED RAND INDEX</span><strong>{dashboard.adjusted_rand_index.toFixed(6)}</strong><p>Mengukur kesesuaian dua hasil pengelompokan. Nilai 1 berarti partisi identik.</p></div><div className="ari-circle"><b>{Math.round(dashboard.adjusted_rand_index * 100)}%</b><small>Partition agreement</small></div></section>
      <section className="panel"><div className="panel-heading"><div><span className="eyebrow">INTERNAL VALIDATION</span><h3>Hasil evaluasi K=3</h3></div><small>4.563 observasi</small></div><div className="table-scroll"><table className="metric-table"><thead><tr><th>Metrik</th><th>K-Means</th><th>Hierarchical</th><th>Aturan</th></tr></thead><tbody>{rows.map((row) => { const a = dashboard.metrics.kmeans[row.key]; const b = dashboard.metrics.hierarchical[row.key]; const winner = row.higher ? (a >= b ? 'kmeans' : 'hierarchical') : (a <= b ? 'kmeans' : 'hierarchical'); return <tr key={row.key}><td><b>{row.label}</b><small>{row.note}</small></td><td className={winner === 'kmeans' ? 'winner' : ''}>{d(a)} {winner === 'kmeans' && <CheckCircle2 size={13} />}</td><td className={winner === 'hierarchical' ? 'winner' : ''}>{d(b)} {winner === 'hierarchical' && <CheckCircle2 size={13} />}</td><td>{row.higher ? 'Maksimalkan' : 'Minimalkan'}</td></tr>; })}</tbody></table></div></section>
      <div className="insight-panel"><Sparkles size={18} /><div><b>Interpretasi sementara</b><p>K-Means unggul pada ketiga metrik internal untuk baseline K=3. Pemilihan akhir tetap mempertimbangkan distribusi cluster, karakteristik konten, dan tujuan penelitian.</p></div></div>
      <div className="method-note"><Info size={15} /><span>{dashboard.methodology.note} Tabel ini membandingkan algoritma pada K=3 yang sama, bukan membuktikan bahwa K=3 paling optimal. Pada pemindaian baseline lima fitur dengan prosedur evaluasi konsisten, K=2 memperoleh hasil internal lebih baik daripada K=3. Jangan membandingkan langsung nilai Silhouette dari prosedur sampling yang berbeda.</span></div>
    </div>;
  };

  const recommendationPage = () => <div className="page-stack"><div className="page-intro"><span className="eyebrow">CONTENT DISCOVERY</span><h2>Rekomendasi film & serial</h2><p>Cari judul yang paling mirip berdasarkan cosine similarity pada 53 fitur dan cluster yang sama.</p></div>
    <section className="panel recommend-controls"><div><label>Algoritma</label><div className="segmented"><button className={recommendAlgorithm === 'kmeans' ? 'active' : ''} onClick={() => setRecommendAlgorithm('kmeans')}><Layers size={13} /> K-Means</button><button className={recommendAlgorithm === 'hierarchical' ? 'active' : ''} onClick={() => setRecommendAlgorithm('hierarchical')}><GitBranch size={13} /> Hierarchical</button></div></div>
      <div className="recommend-search"><label>Cari judul acuan</label><div className="search-field"><Search size={14} /><input value={recommendSearch} onChange={(e) => setRecommendSearch(e.target.value)} placeholder="Ketik judul film atau serial..." /></div>{recommendMatches.length > 0 && <div className="suggestions">{recommendMatches.map((movie) => <button key={movie.source_id} onClick={() => { setRecommendSourceId(movie.source_id); setRecommendSearch(movie.title); setRecommendMatches([]); }}><span><b>{movie.title}</b><small>{movie.content_type} · {movie.source_id}</small></span><ArrowRight size={13} /></button>)}</div>}</div>
    </section>
    {recommendSource && <div className="source-selected"><div><small>JUDUL ACUAN</small><b>{recommendSource.title}</b><span>{recommendSource.content_type} · {recommendSource.genres.slice(0, 4).join(' · ')}</span></div><ClusterTag id={recommendAlgorithm === 'kmeans' ? recommendSource.cluster_kmeans : recommendSource.cluster_hierarchical} algorithm={recommendAlgorithm} /></div>}
    {recommendLoading ? <div className="loading"><LoaderCircle className="spin" /> Menghitung kemiripan...</div> : recommendations ? <><div className="catalog-count"><b>{recommendations.items.length} rekomendasi</b><small>{clusterName(recommendations.cluster)}</small></div><div className="movie-grid">{recommendations.items.map((movie) => <article className="movie-card" key={movie.source_id}><Poster movie={movie} algorithm={recommendAlgorithm} /><div className="movie-info"><div className="movie-line"><span className="content-type">{movie.content_type.toUpperCase()}</span><span className="rating"><Star size={11} fill="currentColor" />{d(movie.audience_rating)}</span></div><b className="movie-name-static">{movie.title}</b><p>{movie.genres.slice(0, 3).join(' · ')}</p><div className="similarity-value"><span>Cosine similarity</span><b>{d(movie.similarity_score ?? 0)}%</b></div><div className="bar-track"><span style={{ width: (movie.similarity_score ?? 0) + '%', background: '#4dd3a7' }} /></div></div></article>)}</div><div className="method-note"><Info size={15} /><span>{recommendations.score_note}</span></div></> : <div className="empty-state"><Search /><b>Pilih judul acuan</b><span>Gunakan pencarian di atas untuk memilih judul dari dataset penelitian.</span></div>}
  </div>;

  const aboutPage = () => <div className="page-stack"><div className="page-intro"><span className="eyebrow">PROJECT DOCUMENTATION</span><h2>Tentang MovieAI</h2><p>Platform eksplorasi katalog film dan serial dengan pendekatan unsupervised learning.</p></div>
    <section className="panel about-panel"><div className="about-logo"><Popcorn size={31} /></div><div><h3>MovieAI Clustering</h3><p>Metadata film dan serial diproses menjadi matriks fitur, kemudian digunakan untuk mempelajari pola kemiripan dan mengevaluasi hasil pengelompokan.</p><span className="connection-label"><i /> Dataset penelitian terhubung</span></div></section>
    <div className="two-col"><section className="panel"><span className="eyebrow">DATASET</span><h3>Kontrak data</h3><ul><li><b>4.563</b> observasi bersih</li><li><b>9</b> kolom katalog</li><li><b>5</b> fitur clustering konseptual</li><li><b>53</b> fitur numerik hasil preprocessing</li></ul></section><section className="panel"><span className="eyebrow">ALGORITHMS</span><h3>Metode yang diuji</h3><ul><li><b>K-Means</b> — centroid-based partitioning</li><li><b>Agglomerative</b> — Ward linkage, Euclidean distance</li><li><b>Evaluasi</b> — Silhouette, Davies–Bouldin, Calinski–Harabasz</li><li><b>Keselarasan</b> — Adjusted Rand Index</li></ul></section></div>
    <section className="panel"><span className="eyebrow">ARCHITECTURE</span><h3>Alur sistem</h3><div className="architecture-flow"><div><Database /><b>Dataset & feature matrix</b><small>4.563 × 53 fitur</small></div><ArrowRight /><div><Server /><b>Python API</b><small>FastAPI · data & model results</small></div><ArrowRight /><div><LayoutDashboard /><b>React interface</b><small>Catalog · analytics · discovery</small></div></div></section>
    <section className="panel">
  <span className="eyebrow">DATA & MEDIA CREDITS</span>
  <h3>Sumber poster dan metadata</h3>

  <a
    href="https://www.themoviedb.org"
    target="_blank"
    rel="noopener noreferrer"
  >
    <img
      src="/tmdb-logo.svg"
      alt="The Movie Database (TMDB)"
      style={{
        width: '140px',
        height: 'auto',
        display: 'block',
        marginBottom: '12px',
      }}
    />
  </a>

  <p>
    This product uses the TMDB API but is not endorsed or certified by TMDB.
  </p>
</section>
    <div className="method-note"><BookOpen size={15} /><span>Gunakan README dan data dictionary untuk definisi kolom, provenance, preprocessing, keterbatasan durasi, dan hasil eksperimen.</span></div>
  </div>;

  const title = NAV.find((item) => item.id === page)?.label ?? 'Dashboard';
  const pageView = () => {
    if (page === 'dashboard') return dashboardPage();
    if (page === 'catalog') return catalogPage();
    if (page === 'kmeans') return clusterPage('kmeans');
    if (page === 'hierarchical') return clusterPage('hierarchical');
    if (page === 'comparison') return comparisonPage();
    if (page === 'recommendations') return recommendationPage();
    return aboutPage();
  };

  return <div className="app-shell">
    <aside className={'sidebar' + (menuOpen ? ' sidebar-open' : '')}>
      <div className="brand"><div className="brand-mark"><Popcorn size={22} /></div><div><b>Movie<span>AI</span></b><small>CLUSTERING STUDIO</small></div><button className="sidebar-close" onClick={() => setMenuOpen(false)}><X size={17} /></button></div>
      <div className="workspace"><i /> Research workspace <span>⌄</span></div><small className="nav-label">WORKSPACE</small>
      <nav>{NAV.map((item) => { const Icon = item.icon; return <button key={item.id} className={'nav-item' + (page === item.id ? ' active' : '')} onClick={() => { setPage(item.id); setMenuOpen(false); }}><Icon size={16} /><span>{item.label}</span></button>; })}</nav>
      <div className="sidebar-bottom"><div><Database size={15} /><span><b>Dataset aktif</b><small>4.563 observasi · K=3</small></span><CheckCircle2 size={14} /></div><small>MovieAI Research Project · v1.0.0</small></div>
    </aside>
    {menuOpen && <button className="scrim" aria-label="Tutup menu" onClick={() => setMenuOpen(false)} />}
    <main className="main">
      <header className="topbar"><div className="breadcrumb"><button className="menu-button" onClick={() => setMenuOpen(true)}><Menu size={19} /></button><span>MovieAI</span><i>/</i><b>{title}</b></div><form className="global-search" onSubmit={(event) => { event.preventDefault(); setSearch(globalSearch); setOffset(0); setPage('catalog'); }}><Search size={14} /><input value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Cari film, serial, atau genre..." /></form><span className={'api-badge ' + (apiReady ? 'online' : 'offline')}><i />{apiReady ? 'API Online' : 'API Offline'}</span><div className="avatar">MA</div></header>
      <div className="page-heading"><div><small>{NAV.find((item) => item.id === page)?.group.toUpperCase()}</small><h1>{title}</h1></div><span><Database size={12} /> IMDb dataset · Baseline K=3</span></div>
      <section className="content">
        {apiError && <div className="error-banner"><Info size={14} />{apiError}<button onClick={() => window.location.reload()}>Coba lagi</button></div>}
        {loading ? <div className="loading"><LoaderCircle className="spin" /> Memuat data penelitian...</div> : dashboard ? pageView() : <div className="empty-state"><Server /><b>API MovieAI belum tersedia</b><span>Jalankan FastAPI pada port 8000, lalu muat ulang halaman ini.</span></div>}
      </section>
      <footer className="footer"><span>© 2026 MovieAI Clustering · Academic Research Project</span><span><i /> Connected to canonical research data</span></footer>
    </main>
    {detail && <div className="modal-backdrop" onClick={() => setDetail(null)}><section className="detail-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setDetail(null)}><X size={16} /></button><Poster movie={detail} enabled large /><div className="detail-copy"><small>{detail.content_type.toUpperCase()} · {detail.source_id}</small><h2>{detail.title}</h2><div className="detail-rating"><Star size={13} fill="currentColor" />{d(detail.audience_rating)} / 10 · {n(detail.duration_minutes)} menit</div><p>{detail.genres.join(' · ')}</p><div className="detail-clusters"><span>K-Means <ClusterTag id={detail.cluster_kmeans} /></span><span>Hierarchical <ClusterTag id={detail.cluster_hierarchical} algorithm="hierarchical" /></span></div><div className="age-row"><span>Age rating</span><b>{detail.age_rating}</b></div><button className="primary-button" onClick={() => recommend(detail)}>Cari rekomendasi serupa <Sparkles size={14} /></button></div></section></div>}
  </div>;
}
