import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, ExternalLink, Filter, ShieldCheck } from 'lucide-react';
import { CompareBar, CompareModal } from './components/CompareModal';
import DetailModal from './components/DetailModal';
import FilterPanel, { DEFAULT_FILTERS, countActiveFilters } from './components/FilterPanel';
import { EventTabsBar, Header } from './components/Header';
import {
  EmptyState,
  Pagination,
  ResultsGrid,
  ResultsSkeleton,
  ResultsTable,
  ResultsToolbar,
} from './components/Results';
import { KpiCards, StatsVisualization, computeStats } from './components/Stats';
import { Toast } from './components/ui';
import WatchlistDrawer from './components/WatchlistDrawer';
import { SSCASN_FORMASI_URL } from './data/references';
import { useLocalStorage } from './hooks/useLocalStorage';
import { fetchOfficialEvents, fetchOfficialFormasi } from './lib/api';
import { cx, exportToCsv, formatNumber, matchesPendidikanQuery } from './lib/utils';

const MAX_WATCHLIST_ITEMS = 200;
const ALLOWED_PAGE_SIZES = new Set([12, 24, 48, 96]);

const isValidFormationShape = (item) =>
  Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.jabatan === 'string');

const validateWatchlist = (val) =>
  Array.isArray(val) && val.length <= MAX_WATCHLIST_ITEMS && val.every(isValidFormationShape);

const validateComparePair = (val) =>
  Boolean(
    val &&
      typeof val === 'object' &&
      (val.left === null || isValidFormationShape(val.left)) &&
      (val.right === null || isValidFormationShape(val.right)),
  );

export default function App() {
  // Persisted UI, Watchlist, & Compare states dengan validasi skema
  const [watchlist, setWatchlist] = useLocalStorage('casn_watchlist_v2', [], validateWatchlist);
  const [viewMode, setViewMode] = useLocalStorage(
    'casn_view_mode_v1',
    'table',
    (v) => v === 'table' || v === 'grid',
  );
  const [pageSize, setPageSize] = useLocalStorage('casn_page_size_v1', 12, (v) => ALLOWED_PAGE_SIZES.has(v));
  const [comparePair, setComparePair] = useLocalStorage(
    'casn_compare_pair_v1',
    { left: null, right: null },
    validateComparePair,
  );

  // Live SSCASN BKN data states
  const [events, setEvents] = useState([]);
  const [activeEventId, setActiveEventId] = useState('');
  const [formations, setFormations] = useState([]);
  const [fetchedAt, setFetchedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const sessionCacheRef = useRef(new Map());
  const abortRef = useRef(null);

  // Filter & UI states
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const deferredFilters = useDeferredValue(filters);
  const [page, setPage] = useState(1);
  const [showCharts, setShowCharts] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Modals
  const [selectedFormation, setSelectedFormation] = useState(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [watchlistOpen, setWatchlistOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, tone = 'info') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  const loadFormasiForEvent = useCallback(async (eventId, { refresh = false } = {}) => {
    if (!eventId) return;
    abortRef.current?.abort();

    if (!refresh && sessionCacheRef.current.has(eventId)) {
      const cached = sessionCacheRef.current.get(eventId);
      setFormations(cached.items);
      setFetchedAt(cached.fetchedAt);
      setError('');
      setLoading(false);
      return;
    }

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError('');

    try {
      const res = await fetchOfficialFormasi(eventId, { refresh, signal: ctrl.signal });
      sessionCacheRef.current.set(eventId, res);
      setFormations(res.items);
      setFetchedAt(res.fetchedAt);
      setLoading(false);
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setError(err?.message || 'Tidak dapat terhubung ke server SSCASN BKN.');
      setLoading(false);
    }
  }, []);

  const initOrRefresh = useCallback(
    async ({ refresh = false } = {}) => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      setError('');

      try {
        if (refresh) sessionCacheRef.current.clear();
        const { events: evList } = await fetchOfficialEvents({ refresh, signal: ctrl.signal });
        setEvents(evList);
        if (!evList.length) {
          setFormations([]);
          setLoading(false);
          return;
        }
        const targetId = evList.some((e) => e.event_id === activeEventId)
          ? activeEventId
          : evList[0].event_id;
        setActiveEventId(targetId);
        await loadFormasiForEvent(targetId, { refresh });
        if (refresh) notify('Data formasi berhasil disinkronkan ulang dari SSCASN BKN.', 'success');
      } catch (err) {
        if (ctrl.signal.aborted) return;
        setError(err?.message || 'Tidak dapat memuat data dari server SSCASN BKN.');
        setLoading(false);
      }
    },
    [activeEventId, loadFormasiForEvent, notify],
  );

  useEffect(() => {
    initOrRefresh({ refresh: false });
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectEvent = useCallback(
    (eventId) => {
      if (eventId === activeEventId) return;
      setActiveEventId(eventId);
      loadFormasiForEvent(eventId, { refresh: false });
    },
    [activeEventId, loadFormasiForEvent],
  );

  const watchedMap = useMemo(() => new Map(watchlist.map((item) => [item.id, item])), [watchlist]);
  const isWatched = useCallback((id) => watchedMap.has(id), [watchedMap]);

  const sourceRows = useMemo(() => {
    if (!deferredFilters.watchlistOnly) return formations;
    const byId = new Map(formations.map((f) => [f.id, f]));
    watchlist.forEach((w) => {
      if (!byId.has(w.id)) byId.set(w.id, w);
    });
    return Array.from(byId.values()).filter((f) => watchedMap.has(f.id));
  }, [formations, deferredFilters.watchlistOnly, watchlist, watchedMap]);

  // Indeks O(N) tunggal untuk ribuan Program Studi & puluhan Instansi resmi BKN
  const { prodiOptions, prodiCounts, instansiOptions, instansiCounts, quickCounts } = useMemo(() => {
    const pCounts = {};
    const iCounts = {};
    const qCounts = { eksklusifProdi: 0, umum: 0, disabilitas: 0, cumlaude: 0, papua: 0 };

    for (let i = 0; i < formations.length; i++) {
      const f = formations[i];
      if (f.instansi) {
        iCounts[f.instansi] = (iCounts[f.instansi] || 0) + 1;
      }
      if (f.prodiList?.length) {
        for (let j = 0; j < f.prodiList.length; j++) {
          const p = f.prodiList[j];
          if (p) pCounts[p] = (pCounts[p] || 0) + 1;
        }
      }
      if (f.sainganProdi === 0) qCounts.eksklusifProdi++;
      if (f.jenisFormasiTag === 'UMUM') qCounts.umum++;
      if (f.isDisabilitas || f.jenisFormasiTag === 'DISABILITAS') qCounts.disabilitas++;
      if (f.jenisFormasiTag === 'CUMLAUDE') qCounts.cumlaude++;
      if (f.jenisFormasiTag === 'PAPUA') qCounts.papua++;
    }

    const pOpts = Object.keys(pCounts).sort((a, b) => pCounts[b] - pCounts[a] || a.localeCompare(b, 'id'));
    const iOpts = Object.keys(iCounts).sort((a, b) => a.localeCompare(b, 'id'));

    return {
      prodiOptions: pOpts,
      prodiCounts: pCounts,
      instansiOptions: iOpts,
      instansiCounts: iCounts,
      quickCounts: qCounts,
    };
  }, [formations]);

  // Multi-filter & pengurutan reaktif (optimal untuk 28.000+ baris)
  const filteredRows = useMemo(() => {
    const fState = deferredFilters;
    const kw = fState.keyword.trim().toLowerCase();
    const prodiQ = fState.prodi.trim();
    const instansiQ = fState.instansi.trim().toLowerCase();
    const lokasiQ = fState.lokasi.trim().toLowerCase();
    const hasJenisFilter = fState.umum || fState.disabilitas || fState.cumlaude || fState.papua;

    const matched = [];
    for (let i = 0; i < sourceRows.length; i++) {
      const f = sourceRows[i];
      if (fState.pengadaan !== 'Semua' && f.pengadaan !== fState.pengadaan) continue;
      if (fState.tingkat !== 'Semua' && !f.tingkatTags?.includes(fState.tingkat)) continue;
      if (kw && !f.searchText?.includes(kw)) continue;
      if (instansiQ && !f.instansiLower?.includes(instansiQ)) continue;
      if (lokasiQ && !f.lokasiLower?.includes(lokasiQ)) continue;
      if (fState.gajiMin > 0) {
        const baseGaji = f.gajiMin || f.gajiMax || 0;
        if (baseGaji < fState.gajiMin) continue;
      }
      if (fState.eksklusifProdi && f.sainganProdi !== 0) continue;
      if (fState.maxProdi > 0 && (f.isSemuaJurusan || !f.totalProdi || f.totalProdi > fState.maxProdi)) continue;
      if (hasJenisFilter) {
        const ok =
          (fState.umum && f.jenisFormasiTag === 'UMUM') ||
          (fState.disabilitas && (f.isDisabilitas || f.jenisFormasiTag === 'DISABILITAS')) ||
          (fState.cumlaude && f.jenisFormasiTag === 'CUMLAUDE') ||
          (fState.papua && f.jenisFormasiTag === 'PAPUA');
        if (!ok) continue;
      }
      if (prodiQ && !matchesPendidikanQuery(f, prodiQ)) continue;
      matched.push(f);
    }

    matched.sort((a, b) => {
      if (fState.sort === 'saingan_asc') {
        const sa = a.sainganProdi ?? Number.MAX_SAFE_INTEGER;
        const sb = b.sainganProdi ?? Number.MAX_SAFE_INTEGER;
        return sa - sb || (b.kebutuhan || 0) - (a.kebutuhan || 0);
      }
      if (fState.sort === 'saingan_desc') {
        const sa = a.sainganProdi ?? -1;
        const sb = b.sainganProdi ?? -1;
        return sb - sa || (b.kebutuhan || 0) - (a.kebutuhan || 0);
      }
      if (fState.sort === 'gaji_desc') {
        const ga = a.gajiMax || a.gajiMin || 0;
        const gb = b.gajiMax || b.gajiMin || 0;
        return gb - ga || (b.kebutuhan || 0) - (a.kebutuhan || 0);
      }
      if (fState.sort === 'gaji_asc') {
        const ga = a.gajiMin || a.gajiMax || Number.MAX_SAFE_INTEGER;
        const gb = b.gajiMin || b.gajiMax || Number.MAX_SAFE_INTEGER;
        return ga - gb || (b.kebutuhan || 0) - (a.kebutuhan || 0);
      }
      if (fState.sort === 'jabatan_asc') {
        return a.jabatan.localeCompare(b.jabatan, 'id');
      }
      return (b.kebutuhan || 0) - (a.kebutuhan || 0);
    });

    return matched;
  }, [sourceRows, deferredFilters]);

  const stats = useMemo(() => computeStats(filteredRows), [filteredRows]);

  useEffect(() => {
    setPage(1);
  }, [deferredFilters, pageSize, activeEventId]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(
    () => filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredRows, safePage, pageSize],
  );

  // Handlers
  const setFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const handleToggleWatch = useCallback(
    (formation) => {
      setWatchlist((prev) => {
        const exists = prev.some((item) => item.id === formation.id);
        if (exists) {
          notify(`"${formation.jabatan}" dihapus dari Watchlist.`, 'info');
          return prev.filter((item) => item.id !== formation.id);
        }
        if (prev.length >= MAX_WATCHLIST_ITEMS) {
          notify(`Watchlist penuh (maksimal ${MAX_WATCHLIST_ITEMS} formasi).`, 'warning');
          return prev;
        }
        notify(`"${formation.jabatan}" disimpan ke Watchlist.`, 'success');
        return [formation, ...prev];
      });
    },
    [setWatchlist, notify],
  );

  const compareSlot = useCallback(
    (id) => {
      if (comparePair.left?.id === id) return 'left';
      if (comparePair.right?.id === id) return 'right';
      return null;
    },
    [comparePair.left?.id, comparePair.right?.id],
  );

  const compareCount = Number(Boolean(comparePair.left)) + Number(Boolean(comparePair.right));

  const handleSetCompareSlot = useCallback(
    (side, formation) => {
      if (side !== 'left' && side !== 'right') return;
      setComparePair((prev) => {
        if (!formation) return { ...prev, [side]: null };
        if (prev[side]?.id === formation.id) {
          return { ...prev, [side]: null };
        }
        const otherSide = side === 'left' ? 'right' : 'left';
        return {
          ...prev,
          [otherSide]: prev[otherSide]?.id === formation.id ? null : prev[otherSide],
          [side]: formation,
        };
      });
    },
    [setComparePair],
  );

  const handleSwapCompare = useCallback(() => {
    setComparePair((prev) => ({ left: prev.right, right: prev.left }));
  }, [setComparePair]);

  const handleClearCompare = useCallback(() => {
    setComparePair({ left: null, right: null });
  }, [setComparePair]);

  const handleExportCsv = useCallback(
    (delimiter = ';') => {
      if (!filteredRows.length) return;
      exportToCsv(filteredRows, { delimiter });
      notify(`Mengunduh ${formatNumber(filteredRows.length)} baris formasi ke file CSV.`, 'success');
    },
    [filteredRows, notify],
  );

  const activeFilterCount = countActiveFilters(filters);

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <Header
        loading={loading}
        error={error}
        watchCount={watchlist.length}
        onRefresh={() => initOrRefresh({ refresh: true })}
        onOpenWatchlist={() => setWatchlistOpen(true)}
      />

      <main
        className={cx(
          'mx-auto w-full max-w-[1440px] flex-1 space-y-4 px-4 py-5 sm:px-6',
          compareCount > 0 && 'pb-32',
        )}
      >
        <EventTabsBar
          events={events}
          activeEventId={activeEventId}
          onSelectEvent={handleSelectEvent}
          datasetSize={formations.length}
          loading={loading}
          fetchedAt={fetchedAt}
        />

        <div className="flex items-center justify-between gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFilterOpen((o) => !o)}
            className="btn-secondary py-2 text-xs"
          >
            <Filter className="h-3.5 w-3.5 text-navy-700" />
            {mobileFilterOpen ? 'Sembunyikan Filter' : 'Tampilkan Filter Pencarian'}
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-navy-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowCharts((s) => !s)}
            className="btn-ghost py-2 text-xs"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            {showCharts ? 'Ringkas Grafik' : 'Lihat Grafik'}
          </button>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className={cx('lg:sticky lg:top-[76px] lg:block', mobileFilterOpen ? 'block' : 'hidden')}>
            <FilterPanel
              filters={filters}
              setFilter={setFilter}
              onReset={resetFilters}
              prodiOptions={prodiOptions}
              prodiCounts={prodiCounts}
              instansiOptions={instansiOptions}
              instansiCounts={instansiCounts}
              quickCounts={quickCounts}
              watchCount={watchlist.length}
            />
          </aside>

          <section className="min-w-0 space-y-4">
            <KpiCards stats={stats} loading={loading} />

            <div className="space-y-2">
              <div className="hidden items-center justify-between lg:flex">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Ringkasan Alokasi Formasi &amp; Sebaran Instansi
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCharts((s) => !s)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-navy-800"
                >
                  {showCharts ? (
                    <>
                      Sembunyikan grafik <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Tampilkan grafik <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
              {showCharts && <StatsVisualization stats={stats} loading={loading} />}
            </div>

            <ResultsToolbar
              total={filteredRows.length}
              viewMode={viewMode}
              setViewMode={setViewMode}
              pageSize={pageSize}
              setPageSize={setPageSize}
              onExport={handleExportCsv}
              compareCount={compareCount}
              onOpenCompare={() => setCompareOpen(true)}
              disabled={loading || filteredRows.length === 0}
            />

            {loading ? (
              <ResultsSkeleton viewMode={viewMode} />
            ) : filteredRows.length === 0 ? (
              <EmptyState
                hasFilters={activeFilterCount > 0}
                onReset={resetFilters}
                errorMessage={error}
                onRetry={() => initOrRefresh({ refresh: true })}
              />
            ) : viewMode === 'grid' ? (
              <ResultsGrid
                rows={pagedRows}
                activeProdiQuery={filters.prodi}
                isWatched={isWatched}
                compareSlot={compareSlot}
                onSetCompareSlot={handleSetCompareSlot}
                onToggleWatch={handleToggleWatch}
                onOpen={(f) => setSelectedFormation(f)}
              />
            ) : (
              <ResultsTable
                rows={pagedRows}
                activeProdiQuery={filters.prodi}
                isWatched={isWatched}
                compareSlot={compareSlot}
                onSetCompareSlot={handleSetCompareSlot}
                onToggleWatch={handleToggleWatch}
                onOpen={(f) => setSelectedFormation(f)}
              />
            )}

            {!loading && filteredRows.length > 0 && (
              <Pagination
                page={safePage}
                totalPages={totalPages}
                onChange={(p) => setPage(p)}
                total={filteredRows.length}
                pageSize={pageSize}
              />
            )}
          </section>
        </div>
      </main>

      <footer className="mt-10 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p className="flex items-center gap-2 text-center sm:text-left">
            <ShieldCheck className="h-4 w-4 shrink-0 text-navy-700" />
            <span>
              <strong>CASN Data Tracker</strong> — Menampilkan data formasi yang tersinkron langsung dengan daftar formasi resmi SSCASN BKN.
            </span>
          </p>
          <a
            href={SSCASN_FORMASI_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-navy-700 hover:underline"
          >
            sscasn.bkn.go.id/daftar-formasi <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </footer>

      <CompareBar
        pair={comparePair}
        onClearSide={(side) => handleSetCompareSlot(side, null)}
        onSwap={handleSwapCompare}
        onClearAll={handleClearCompare}
        onOpen={() => setCompareOpen(true)}
      />

      <CompareModal
        open={compareOpen}
        pair={comparePair}
        candidateRows={filteredRows.length > 0 ? filteredRows : formations}
        watchlist={watchlist}
        onSetSlot={handleSetCompareSlot}
        onSwap={handleSwapCompare}
        onClearAll={handleClearCompare}
        onClose={() => setCompareOpen(false)}
        onOpenDetail={(f) => {
          setCompareOpen(false);
          setSelectedFormation(f);
        }}
      />

      <DetailModal
        formation={selectedFormation}
        activeProdiQuery={filters.prodi}
        onClose={() => setSelectedFormation(null)}
        isWatched={isWatched}
        onToggleWatch={handleToggleWatch}
        compareSlot={compareSlot}
        onSetCompareSlot={handleSetCompareSlot}
        onOpenCompare={() => setCompareOpen(true)}
      />

      <WatchlistDrawer
        open={watchlistOpen}
        onClose={() => setWatchlistOpen(false)}
        items={watchlist}
        onRemove={handleToggleWatch}
        onOpen={(f) => {
          setWatchlistOpen(false);
          setSelectedFormation(f);
        }}
        onClear={() => {
          setWatchlist([]);
          notify('Seluruh Watchlist telah dihapus.', 'info');
        }}
        onShowOnly={() => {
          setFilter('watchlistOnly', true);
          setWatchlistOpen(false);
        }}
        compareSlot={compareSlot}
        onSetCompareSlot={handleSetCompareSlot}
        onOpenCompare={() => setCompareOpen(true)}
      />
    </div>
  );
}
