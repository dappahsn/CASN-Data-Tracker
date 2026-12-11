import {
  Accessibility,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  GraduationCap,
  Heart,
  LayoutGrid,
  List,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  Wallet,
  X,
} from 'lucide-react';
import { formatRatio } from '../data/pelamarInstansi';
import { SORT_OPTIONS, TINGKAT_LABEL } from '../data/references';
import { cx, formatGajiRange, formatNumber, formatRupiahShort, formatUsiaRange, getProdiCompetition } from '../lib/utils';
import { InstansiLogo, JenisFormasiBadge, PengadaanBadge, ProdiCompetitionBadge } from './ui';

/* ------------------------------------------------------------------ */
/* Search & Sort Bar + View Toggle (Maganghub Style)                   */
/* ------------------------------------------------------------------ */

function buildActiveChips(filters, setFilter) {
  const chips = [];
  if (filters.pengadaan !== 'Semua') {
    chips.push({
      key: 'pengadaan',
      label: filters.pengadaan,
      clear: () => setFilter('pengadaan', 'Semua'),
    });
  }
  if (filters.tingkat !== 'Semua') {
    chips.push({
      key: 'tingkat',
      label: TINGKAT_LABEL[filters.tingkat] || filters.tingkat,
      clear: () => setFilter('tingkat', 'Semua'),
    });
  }
  if (filters.eksklusifProdi || filters.maxProdi > 0) {
    const val = filters.eksklusifProdi ? 1 : filters.maxProdi;
    chips.push({
      key: 'maxProdi',
      label: val === 1 ? 'Khusus 1 Prodi (0 saingan)' : `Maks. ${val} Prodi`,
      clear: () => {
        setFilter('maxProdi', 0);
        setFilter('eksklusifProdi', false);
      },
    });
  }
  if (filters.prodi) {
    chips.push({
      key: 'prodi',
      label: `Prodi: ${filters.prodi}`,
      clear: () => setFilter('prodi', ''),
    });
  }
  if (filters.instansi) {
    chips.push({
      key: 'instansi',
      label: filters.instansi,
      clear: () => setFilter('instansi', ''),
    });
  }
  if (filters.lokasi) {
    chips.push({
      key: 'lokasi',
      label: `Lokasi: ${filters.lokasi}`,
      clear: () => setFilter('lokasi', ''),
    });
  }
  if (filters.gajiMin > 0) {
    chips.push({
      key: 'gajiMin',
      label: `Gaji ≥ ${formatRupiahShort(filters.gajiMin)}`,
      clear: () => setFilter('gajiMin', 0),
    });
  }
  if (filters.umum) chips.push({ key: 'umum', label: 'Umum', clear: () => setFilter('umum', false) });
  if (filters.disabilitas)
    chips.push({ key: 'disabilitas', label: 'Ramah Disabilitas', clear: () => setFilter('disabilitas', false) });
  if (filters.cumlaude)
    chips.push({ key: 'cumlaude', label: 'Lulusan Terbaik', clear: () => setFilter('cumlaude', false) });
  if (filters.papua) chips.push({ key: 'papua', label: 'Putra/Putri Papua', clear: () => setFilter('papua', false) });
  if (filters.watchlistOnly)
    chips.push({ key: 'watchlistOnly', label: 'Watchlist', clear: () => setFilter('watchlistOnly', false) });
  return chips;
}

export function ResultsToolbar({
  total,
  shownCount,
  filters,
  setFilter,
  onResetFilters,
  viewMode,
  setViewMode,
  pageSize,
  setPageSize,
}) {
  const chips = buildActiveChips(filters, setFilter);

  return (
    <div className="space-y-3.5">
      {/* Row 1: Search Bar + Sort Box */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <input
            type="text"
            value={filters.keyword}
            onChange={(e) => setFilter('keyword', e.target.value)}
            placeholder="Cari berdasarkan jabatan, kode, atau nama instansi..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/10"
          />
          {filters.keyword ? (
            <button
              type="button"
              onClick={() => setFilter('keyword', '')}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
              aria-label="Hapus pencarian"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm">
          <span className="text-slate-500">Urutkan:</span>
          <select
            aria-label="Urutkan formasi"
            value={filters.sort}
            onChange={(e) => setFilter('sort', e.target.value)}
            className="cursor-pointer bg-transparent font-semibold text-slate-800 focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 2: Shown Count + Circular View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Menampilkan <strong className="font-semibold text-slate-700">{formatNumber(shownCount)}</strong> dari{' '}
          <strong className="font-semibold text-slate-700">{formatNumber(total)}</strong> formasi
        </p>

        <div className="flex items-center gap-2">
          <select
            aria-label="Jumlah formasi per halaman"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 focus:border-blue-600 focus:outline-none"
            value={pageSize}
            onChange={(e) => setPageSize(Number(e.target.value))}
          >
            {[12, 18, 24, 48, 96].map((n) => (
              <option key={n} value={n}>
                {n}/hal
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            title="Tampilan Kartu"
            className={cx(
              'flex h-8 w-8 items-center justify-center rounded-full transition',
              viewMode === 'grid' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200',
            )}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-pressed={viewMode === 'table'}
            title="Tampilan Tabel"
            className={cx(
              'flex h-8 w-8 items-center justify-center rounded-full transition',
              viewMode === 'table' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200',
            )}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Row 3: Active Filter Chips */}
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <span
              key={c.key}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
            >
              <span className="max-w-[240px] truncate">{c.label}</span>
              <button
                type="button"
                onClick={c.clear}
                className="rounded-full p-0.5 text-blue-500 hover:bg-blue-100 hover:text-blue-800"
                aria-label={`Hapus filter ${c.label}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={onResetFilters}
            className="px-2 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:underline"
          >
            Hapus filter
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function WatchButton({ active, onClick, className }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title={active ? 'Hapus dari Watchlist' : 'Simpan ke Watchlist'}
      className={cx('rounded-lg p-1.5 transition hover:bg-slate-100', className)}
    >
      <Heart className={cx('h-4 w-4', active ? 'fill-rose-500 text-rose-500' : 'text-slate-300 hover:text-slate-500')} />
    </button>
  );
}

function CompareSlotButtons({ slot, onSetSlot }) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-white text-[11px] font-semibold"
      title="Pilih untuk dibandingkan di sisi Kiri atau Kanan"
    >
      <button
        type="button"
        onClick={() => onSetSlot('left')}
        className={cx(
          'px-2 py-1 transition',
          slot === 'left' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50',
        )}
      >
        {slot === 'left' ? '✓ Kiri' : 'Kiri'}
      </button>
      <button
        type="button"
        onClick={() => onSetSlot('right')}
        className={cx(
          'border-l border-slate-200 px-2 py-1 transition',
          slot === 'right' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50',
        )}
      >
        {slot === 'right' ? '✓ Kanan' : 'Kanan'}
      </button>
    </div>
  );
}

function getOrderedProdiText(f, activeProdiQuery = '', limit = 3) {
  if (!f.prodiList?.length) return f.groupPendidikan || 'Sesuai ketentuan instansi';
  let ordered = f.prodiList;
  const q = activeProdiQuery.trim().toLowerCase();
  if (q) {
    const matched = f.prodiList.filter((p) => p.toLowerCase().includes(q));
    const others = f.prodiList.filter((p) => !p.toLowerCase().includes(q));
    if (matched.length) ordered = [...matched, ...others];
  }
  const shown = ordered.slice(0, limit).join(', ');
  const rest = ordered.length - limit;
  return rest > 0 ? `${shown}, +${rest} lainnya` : shown;
}

function getCornerRibbon(f) {
  if (f.isDisabilitas) {
    return { label: 'Ramah Disabilitas', icon: Accessibility };
  }
  if (f.jenisFormasiTag === 'CUMLAUDE') {
    return { label: 'Lulusan Terbaik', icon: null };
  }
  if (f.jenisFormasiTag === 'PAPUA') {
    return { label: 'Putra/Putri Papua', icon: null };
  }
  return null;
}

function OpportunityDotPill({ formation }) {
  const pc = getProdiCompetition(formation);
  if (pc.sainganCount === 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600">
        <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
        Peluang Besar (0 Prodi Saingan)
      </span>
    );
  }
  if (pc.sainganCount !== null && pc.sainganCount <= 2) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600">
        <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
        Minim Saingan ({pc.sainganCount} Prodi Lain)
      </span>
    );
  }
  if (pc.sainganCount !== null && pc.sainganCount <= 9) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        {formatNumber(pc.sainganCount)} Prodi Saingan
      </span>
    );
  }
  if (formation.isSemuaJurusan || (pc.sainganCount !== null && pc.sainganCount >= 10)) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        {formation.isSemuaJurusan ? 'Semua Jurusan' : `${formatNumber(pc.sainganCount)} Prodi Saingan`}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      Sesuai Ketentuan Jabatan
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* 2-Column Maganghub Formation Cards                                  */
/* ------------------------------------------------------------------ */

export function ResultsGrid({
  rows,
  activeProdiQuery = '',
  instansiPelamarMap,
  isWatched,
  compareSlot,
  onSetCompareSlot,
  onToggleWatch,
  onOpen,
}) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {rows.map((f) => {
        const watched = isWatched(f.id);
        const slot = compareSlot(f.id);
        const ribbon = getCornerRibbon(f);
        const RibbonIcon = ribbon?.icon;
        const instStat = instansiPelamarMap?.get(f.instansiLower);

        return (
          <article
            key={f.id}
            onClick={() => onOpen(f)}
            className={cx(
              'relative flex cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm',
              slot && 'border-blue-400 ring-1 ring-blue-600/20',
            )}
          >
            {/* Corner Ribbon */}
            {ribbon && (
              <span className="absolute right-0 top-0 inline-flex items-center gap-1 rounded-bl-xl bg-blue-600 px-3 py-1 text-[11px] font-semibold text-white">
                {RibbonIcon && <RibbonIcon className="h-3 w-3" />}
                <span>{ribbon.label}</span>
              </span>
            )}

            {/* Header: Emblem + Title + Instansi + Prodi Preview */}
            <div className="flex items-start gap-3.5">
              <InstansiLogo
                src={f.logoUrl}
                alt={f.instansi}
                className="h-11 w-11 rounded-lg border-0 bg-transparent p-0"
              />
              <div className={cx('min-w-0 flex-1', ribbon && 'pr-28')}>
                <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-slate-900" title={f.jabatan}>
                  {f.jabatan}
                </h3>
                <p className="mt-0.5 truncate text-xs font-medium text-slate-700" title={f.instansi}>
                  {f.instansi}
                </p>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-400" title={f.namaPendidikan}>
                  {getOrderedProdiText(f, activeProdiQuery, 3)}
                </p>
              </div>
            </div>

            {/* Metadata Lines */}
            <div className="mt-3.5 space-y-1.5 text-xs text-slate-500">
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate" title={f.lokasiFormasi}>
                  {f.unitKerja}
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{f.groupPendidikan || f.pengadaan}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{formatGajiRange(f)}</span>
                </span>
              </div>
            </div>

            {/* Stat Pills + Opportunity Dot Pill */}
            <div className="mt-3.5 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  Kuota: {formatNumber(f.kebutuhan)}
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  Prodi: {f.isSemuaJurusan ? 'Semua' : formatNumber(f.totalProdi || 1)}
                </span>
                {instStat?.rasioSubmit != null && (
                  <span
                    className={cx(
                      'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                      instStat.competition.badge,
                    )}
                    title={`Agregat Instansi (11 Des 2026, 12.30 WIB): ${formatNumber(instStat.pelamar)} pelamar, ${formatNumber(instStat.submit)} submit untuk ${formatNumber(instStat.totalKursi)} kursi (${formatNumber(instStat.jumlahFormasi)} formasi)`}
                  >
                    Submit Instansi: {formatRatio(instStat.rasioSubmit)}
                  </span>
                )}
              </div>
              <div>
                <OpportunityDotPill formation={f} />
              </div>
            </div>

            {/* Bottom Divider Footer */}
            <div className="mt-auto pt-3.5">
              <div className="flex items-end justify-between gap-2 border-t border-slate-100 pt-3">
                <div>
                  <span className="block text-[10px] font-semibold text-slate-500">Jenis Pengadaan</span>
                  <span className="mt-1 inline-block rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    {f.pengadaan}
                  </span>
                </div>

                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <CompareSlotButtons slot={slot} onSetSlot={(side) => onSetCompareSlot(side, f)} />
                  <WatchButton active={watched} onClick={() => onToggleWatch(f)} />
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Table View (Clean Minimal Table)                                    */
/* ------------------------------------------------------------------ */

export function ResultsTable({
  rows,
  activeProdiQuery = '',
  instansiPelamarMap,
  isWatched,
  compareSlot,
  onSetCompareSlot,
  onToggleWatch,
  onOpen,
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="scrollbar-thin overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-[#fafafa] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">Bandingkan</th>
              <th className="px-3 py-3">Jabatan &amp; Instansi</th>
              <th className="px-3 py-3">Lokasi / Unit Kerja</th>
              <th className="px-3 py-3">Kualifikasi Pendidikan</th>
              <th className="px-3 py-3">Saingan Prodi</th>
              <th className="px-3 py-3 text-right">Kuota</th>
              <th className="px-3 py-3">Usia</th>
              <th className="px-3 py-3">Estimasi Gaji</th>
              <th className="w-10 px-3 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((f) => {
              const slot = compareSlot(f.id);
              const instStat = instansiPelamarMap?.get(f.instansiLower);
              return (
                <tr
                  key={f.id}
                  onClick={() => onOpen(f)}
                  className={cx(
                    'cursor-pointer transition hover:bg-slate-50/80',
                    slot && 'bg-blue-50/30',
                  )}
                >
                  <td className="whitespace-nowrap px-4 py-3.5 align-top">
                    <CompareSlotButtons slot={slot} onSetSlot={(side) => onSetCompareSlot(side, f)} />
                  </td>
                  <td className="max-w-[290px] px-3 py-3.5 align-top">
                    <div className="flex items-start gap-2.5">
                      <InstansiLogo
                        src={f.logoUrl}
                        alt={f.instansi}
                        className="mt-0.5 h-9 w-9 rounded-lg border-0 bg-transparent p-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold leading-snug text-slate-900">{f.jabatan}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500" title={f.instansi}>
                          {f.instansi}
                        </p>
                        {instStat?.rasioSubmit != null && (
                          <p
                            className="mt-0.5 text-[11px] font-medium tabular-nums text-slate-500"
                            title="Data agregat tingkat instansi (11 Des 2026, 12.30 WIB)"
                          >
                            Submit Instansi{' '}
                            <span className="font-semibold text-slate-700">
                              {formatRatio(instStat.rasioSubmit)}
                            </span>{' '}
                            · {formatNumber(instStat.submit)} submit
                          </p>
                        )}
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          <PengadaanBadge value={f.pengadaan} />
                          <JenisFormasiBadge value={f.jenisFormasi} showUmum />
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-[220px] px-3 py-3.5 align-top">
                    <p className="line-clamp-3 text-xs leading-relaxed text-slate-600" title={f.lokasiFormasi}>
                      {f.unitKerja}
                    </p>
                  </td>
                  <td className="max-w-[210px] px-3 py-3.5 align-top">
                    {f.groupPendidikan && <p className="text-xs font-semibold text-slate-700">{f.groupPendidikan}</p>}
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                      {getOrderedProdiText(f, activeProdiQuery, 2)}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 align-top">
                    <ProdiCompetitionBadge formation={f} />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right align-top text-xs font-bold tabular-nums text-slate-900">
                    {formatNumber(f.kebutuhan)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 align-top text-xs text-slate-600">
                    {formatUsiaRange(f)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 align-top text-xs font-semibold text-slate-800">
                    {formatGajiRange(f)}
                  </td>
                  <td className="px-2 py-2.5 align-top">
                    <WatchButton active={isWatched(f.id)} onClick={() => onToggleWatch(f)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pagination                                                          */
/* ------------------------------------------------------------------ */

export function Pagination({ page, totalPages, onChange, total, pageSize }) {
  if (totalPages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  const pages = [];
  const add = (p) => pages.push(p);
  const span = 1;
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || Math.abs(p - page) <= span) add(p);
    else if (pages[pages.length - 1] !== '…') add('…');
  }

  const Btn = ({ children, disabled, onClick, active, label }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cx(
        'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-semibold transition disabled:opacity-35',
        active ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
      )}
    >
      {children}
    </button>
  );

  return (
    <div className="flex flex-col items-center justify-between gap-3 pt-3 sm:flex-row">
      <p className="text-xs text-slate-500">
        Menampilkan <span className="font-semibold text-slate-800">{formatNumber(from)}–{formatNumber(to)}</span> dari{' '}
        <span className="font-semibold text-slate-800">{formatNumber(total)}</span> formasi
      </p>
      <div className="flex items-center gap-1">
        <Btn disabled={page === 1} onClick={() => onChange(1)} label="Halaman pertama">
          <ChevronsLeft className="h-3.5 w-3.5" />
        </Btn>
        <Btn disabled={page === 1} onClick={() => onChange(page - 1)} label="Sebelumnya">
          <ChevronLeft className="h-3.5 w-3.5" />
        </Btn>
        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`e${i}`} className="px-1 text-xs text-slate-400">
              …
            </span>
          ) : (
            <Btn key={p} active={p === page} onClick={() => onChange(p)}>
              {formatNumber(p)}
            </Btn>
          ),
        )}
        <Btn disabled={page === totalPages} onClick={() => onChange(page + 1)} label="Berikutnya">
          <ChevronRight className="h-3.5 w-3.5" />
        </Btn>
        <Btn disabled={page === totalPages} onClick={() => onChange(totalPages)} label="Halaman terakhir">
          <ChevronsRight className="h-3.5 w-3.5" />
        </Btn>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Skeleton & Empty                                                    */
/* ------------------------------------------------------------------ */

export function ResultsSkeleton({ viewMode }) {
  if (viewMode === 'grid') {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="animate-pulse rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex gap-3.5">
              <div className="h-11 w-11 rounded-lg bg-slate-200" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
                <div className="h-3 w-2/3 rounded bg-slate-100" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-3 w-1/2 rounded bg-slate-100" />
              <div className="h-5 w-40 rounded-full bg-slate-100" />
            </div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <div className="h-6 w-24 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="h-10 border-b border-slate-100 bg-[#fafafa]" />
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 border-b border-slate-100 px-4 py-4">
          <div className="h-6 w-20 rounded bg-slate-200" />
          <div className="h-9 w-9 rounded-lg bg-slate-200" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-2/5 rounded bg-slate-200" />
            <div className="h-3 w-1/4 rounded bg-slate-100" />
          </div>
          <div className="hidden h-3 w-40 rounded bg-slate-100 md:block" />
          <div className="h-5 w-16 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ onReset, hasFilters, errorMessage, onRetry }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
        <SearchX className="h-5 w-5 text-slate-400" />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">
        {errorMessage ? 'Gagal Memuat Data SSCASN' : 'Tidak Ada Formasi Ditemukan'}
      </h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
        {errorMessage
          ? errorMessage
          : hasFilters
            ? 'Tidak ada formasi yang cocok dengan kombinasi filter Anda. Coba ubah atau reset filter pencarian.'
            : 'Belum ada data formasi pada event ini.'}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {errorMessage && onRetry && (
          <button type="button" onClick={onRetry} className="btn-blue">
            <RefreshCw className="h-3.5 w-3.5" /> Coba Muat Ulang
          </button>
        )}
        {hasFilters && (
          <button type="button" onClick={onReset} className="btn-outline">
            <RotateCcw className="h-3.5 w-3.5" /> Reset Semua Filter
          </button>
        )}
      </div>
    </div>
  );
}
