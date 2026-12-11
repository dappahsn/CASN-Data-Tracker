import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Filter } from 'lucide-react';
import { CompareBar, CompareSplitView } from './components/CompareModal';
import DetailModal from './components/DetailModal';
import FilterSidebarCard, { DEFAULT_FILTERS, countActiveFilters } from './components/FilterPanel';
import { PortalFooter } from './components/Footer';
import { PageTitleBanner, PortalHeader } from './components/Header';
import { PelamarPanel } from './components/PelamarPanel';
import {
  EmptyState,
  Pagination,
  ResultsGrid,
  ResultsSkeleton,
  ResultsTable,
  ResultsToolbar,
} from './components/Results';
import { StatsOverviewPanel, UnifiedSummaryCard, computeStats } from './components/Stats';
import { Toast } from './components/ui';
import WatchlistDrawer from './components/WatchlistDrawer';
import { buildInstansiPelamarStats } from './data/pelamarInstansi';
import { useLocalStorage } from './hooks/useLocalStorage';
import { fetchOfficialEvents, fetchOfficialFormasi } from './lib/api';
import { cx, exportPelamarCsv, exportToCsv, formatNumber, matchesPendidikanQuery } from './lib/utils';

const MAX_WATCHLIST_ITEMS = 200;
const ALLOWED_PAGE_SIZES = new Set([12, 18, 24, 48, 96]);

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
    'casn_view_mode_v2',
    'grid',
    (v) => v === 'table' || v === 'grid',
  );
  const [pageSize, setPageSize] = useLocalStorage('casn_page_size_v2', 18, (v) => ALLOWED_PAGE_SIZES.has(v));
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

  // Navigation & Filter UI states
  const [activeTab, setActiveTab] = useState('formasi'); // 'formasi' | 'statistik' | 'compare'
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Filter & Pagination
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const deferredFilters = useDeferredValue(filters);
  const [page, setPage] = useState(1);

  // Modals & Drawers
  const [selectedFormation, setSelectedFormation] = useState(null);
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

  const activeEvent = useMemo(
    () => events.find((e) => e.event_id === activeEventId) || events[0] || null,
    [events, activeEventId],
  );

  const instansiPelamarStats = useMemo(
    () => buildInstansiPelamarStats(formations, activeEvent?.nama_event),
    [formations, activeEvent?.nama_event],
  );

  // Indeks O(N) tunggal untuk ribuan Program Studi & puluhan Instansi resmi BKN
  const { prodiOptions, prodiCounts, instansiOptions, instansiCounts, quickCounts, totalEventKursi } = useMemo(() => {
    const pCounts = {};
    const iCounts = {};
    const qCounts = { eksklusifProdi: 0, umum: 0, disabilitas: 0, cumlaude: 0, papua: 0 };
    let kursiSum = 0;

    for (let i = 0; i < formations.length; i++) {
      const f = formations[i];
      kursiSum += f.kebutuhan || 0;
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
      totalEventKursi: kursiSum,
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

    const instMap = instansiPelamarStats.byInstansiLower;
    matched.sort((a, b) => {
      if (fState.sort === 'saingan_asc') {
        const sa = a.sainganProdi ?? Number.MAX_SAFE_INTEGER;
        const sb = b.sainganProdi ?? Number.MAX_SAFE_INTEGER;
        return sa - sb || (b.kebutuhan || 0) - (a.kebutuhan || 0);
      }
      if (fState.sort === 'instansi_rasio_asc') {
        const ra = instMap.get(a.instansiLower)?.rasioSubmit ?? Number.MAX_SAFE_INTEGER;
        const rb = instMap.get(b.instansiLower)?.rasioSubmit ?? Number.MAX_SAFE_INTEGER;
        return ra - rb || (b.kebutuhan || 0) - (a.kebutuhan || 0);
      }
      if (fState.sort === 'instansi_rasio_desc') {
        const ra = instMap.get(a.instansiLower)?.rasioSubmit ?? -1;
        const rb = instMap.get(b.instansiLower)?.rasioSubmit ?? -1;
        return rb - ra || (b.kebutuhan || 0) - (a.kebutuhan || 0);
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
  }, [sourceRows, deferredFilters, instansiPelamarStats.byInstansiLower]);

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

  const openCompareTab = useCallback(() => {
    setActiveTab('compare');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleExportCsv = useCallback(
    (delimiter = ';') => {
      if (!filteredRows.length) return;
      exportToCsv(filteredRows, { delimiter });
      notify(`Mengunduh ${formatNumber(filteredRows.length)} baris formasi ke file CSV.`, 'success');
    },
    [filteredRows, notify],
  );

  const handleExportPelamarCsv = useCallback(
    (rows, delimiter = ';') => {
      if (!rows?.length) return;
      exportPelamarCsv(rows, { delimiter });
      notify(`Mengunduh data pelamar & submit ${formatNumber(rows.length)} instansi ke CSV.`, 'success');
    },
    [notify],
  );

  const handleInspectInstansi = useCallback((instansiName) => {
    setFilters({ ...DEFAULT_FILTERS, instansi: instansiName });
    setActiveTab('formasi');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSwitchToNasional = useCallback(() => {
    const nasional = events.find((e) => /casn nasional/i.test(e.nama_event)) || events[0];
    if (nasional) {
      handleSelectEvent(nasional.event_id);
    }
  }, [events, handleSelectEvent]);

  const activeFilterCount = countActiveFilters(filters);
  const isNasionalEvent = /casn nasional/i.test(activeEvent?.nama_event || '');

  const bannerTitle =
    activeTab === 'compare'
      ? 'Bandingkan Formasi'
      : activeTab === 'pelamar'
        ? 'Pelamar & Submit Instansi'
        : activeTab === 'statistik'
          ? 'Statistik Formasi'
          : 'Formasi CASN';

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <PortalHeader
        events={events}
        activeEventId={activeEventId}
        onSelectEvent={handleSelectEvent}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        watchCount={watchlist.length}
        compareCount={compareCount}
        loading={loading}
        exportDisabled={loading || filteredRows.length === 0}
        onRefresh={() => initOrRefresh({ refresh: true })}
        onOpenWatchlist={() => setWatchlistOpen(true)}
        onExport={handleExportCsv}
      />

      <PageTitleBanner
        title={bannerTitle}
        totalFound={filteredRows.length}
        totalKursi={totalEventKursi}
        eventName={activeEvent?.nama_event}
        loading={loading}
        error={error}
      />

      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-7 sm:px-6">
        {activeTab === 'statistik' && (
          <div className="space-y-5">
            <UnifiedSummaryCard stats={stats} filters={filters} fetchedAt={fetchedAt} loading={loading} />
            <StatsOverviewPanel stats={stats} loading={loading} />
          </div>
        )}

        {activeTab === 'pelamar' && (
          <PelamarPanel
            stats={instansiPelamarStats}
            loading={loading}
            isNasionalEvent={isNasionalEvent}
            onSwitchToNasional={handleSwitchToNasional}
            onInspectInstansi={handleInspectInstansi}
            onExportCsv={handleExportPelamarCsv}
          />
        )}

        {activeTab === 'compare' && (
          <CompareSplitView
            pair={comparePair}
            candidateRows={filteredRows.length > 0 ? filteredRows : formations}
            watchlist={watchlist}
            instansiPelamarMap={instansiPelamarStats.byInstansiLower}
            onSetSlot={handleSetCompareSlot}
            onSwap={handleSwapCompare}
            onClearAll={handleClearCompare}
            onOpenDetail={(f) => setSelectedFormation(f)}
          />
        )}

        {activeTab === 'formasi' && (
          <>
            {/* Mobile Filter Toggle */}
            <div className="mb-4 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileFilterOpen((o) => !o)}
                className="btn-outline w-full justify-between py-2.5 text-xs"
              >
                <span className="inline-flex items-center gap-2">
                  <Filter className="h-3.5 w-3.5 text-slate-500" />
                  <span>{mobileFilterOpen ? 'Sembunyikan Filter Formasi' : 'Tampilkan Filter Formasi'}</span>
                </span>
                {activeFilterCount > 0 && (
                  <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {activeFilterCount} aktif
                  </span>
                )}
              </button>
            </div>

            <div className="grid items-start gap-7 lg:grid-cols-[260px_minmax(0,1fr)]">
              <aside className={cx('lg:block', mobileFilterOpen ? 'block' : 'hidden')}>
                <FilterSidebarCard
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
                <ResultsToolbar
                  total={filteredRows.length}
                  shownCount={pagedRows.length}
                  filters={filters}
                  setFilter={setFilter}
                  onResetFilters={resetFilters}
                  viewMode={viewMode}
                  setViewMode={setViewMode}
                  pageSize={pageSize}
                  setPageSize={setPageSize}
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
                    instansiPelamarMap={instansiPelamarStats.byInstansiLower}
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
                    instansiPelamarMap={instansiPelamarStats.byInstansiLower}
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
          </>
        )}
      </main>

      <PortalFooter
        formationCount={formations.length}
        onSelectTab={setActiveTab}
        onOpenWatchlist={() => setWatchlistOpen(true)}
        extraBottomPadding={activeTab !== 'compare' && compareCount > 0}
      />

      {activeTab !== 'compare' && (
        <CompareBar
          pair={comparePair}
          onClearSide={(side) => handleSetCompareSlot(side, null)}
          onSwap={handleSwapCompare}
          onClearAll={handleClearCompare}
          onOpen={openCompareTab}
        />
      )}

      <DetailModal
        formation={selectedFormation}
        activeProdiQuery={filters.prodi}
        instansiPelamarMap={instansiPelamarStats.byInstansiLower}
        onClose={() => setSelectedFormation(null)}
        isWatched={isWatched}
        onToggleWatch={handleToggleWatch}
        compareSlot={compareSlot}
        onSetCompareSlot={handleSetCompareSlot}
        onOpenCompare={openCompareTab}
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
          setActiveTab('formasi');
          setWatchlistOpen(false);
        }}
        compareSlot={compareSlot}
        onSetCompareSlot={handleSetCompareSlot}
        onOpenCompare={openCompareTab}
      />
    </div>
  );
}
