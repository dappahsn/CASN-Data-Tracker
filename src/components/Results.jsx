import { useEffect, useRef, useState } from 'react';
import {
  Armchair,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Columns2,
  Download,
  FileSpreadsheet,
  GraduationCap,
  LayoutGrid,
  MapPin,
  RefreshCw,
  RotateCcw,
  SearchX,
  Star,
  Table2,
  Wallet,
} from 'lucide-react';
import { cx, formatGajiRange, formatNumber, formatUsiaRange, getProdiCompetition } from '../lib/utils';
import { InstansiLogo, JenisFormasiBadge, PengadaanBadge, ProdiCompetitionBadge } from './ui';

/* ------------------------------------------------------------------ */
/* Toolbar                                                             */
/* ------------------------------------------------------------------ */

export function ResultsToolbar({
  total,
  viewMode,
  setViewMode,
  pageSize,
  setPageSize,
  onExport,
  compareCount,
  onOpenCompare,
  disabled,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="mr-auto text-sm text-slate-600">
        Menampilkan <span className="font-bold text-slate-900">{formatNumber(total)}</span> formasi
      </p>

      <button
        type="button"
        onClick={onOpenCompare}
        disabled={disabled && compareCount === 0}
        className={cx(
          'btn py-1.5 text-xs',
          compareCount > 0
            ? 'border border-navy-300 bg-navy-50 text-navy-900 hover:bg-navy-100'
            : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
        )}
      >
        <Columns2 className="h-3.5 w-3.5 text-navy-700" />
        <span>Bandingkan Kiri–Kanan</span>
        <span
          className={cx(
            'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
            compareCount === 2
              ? 'bg-emerald-600 text-white'
              : compareCount === 1
                ? 'bg-navy-700 text-white'
                : 'bg-slate-100 text-slate-500',
          )}
        >
          {compareCount}/2
        </span>
      </button>

      <label className="flex items-center gap-1.5 text-xs text-slate-500">
        <span className="hidden sm:inline">Baris/hal</span>
        <select
          className="input w-auto py-1.5 pr-7 text-xs"
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value))}
        >
          {[12, 24, 48, 96].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>

      <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
        {[
          { v: 'table', icon: Table2, label: 'Tabel' },
          { v: 'grid', icon: LayoutGrid, label: 'Kartu' },
        ].map(({ v, icon: Icon, label }) => (
          <button
            key={v}
            onClick={() => setViewMode(v)}
            className={cx(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition',
              viewMode === v ? 'bg-navy-800 text-white' : 'text-slate-500 hover:text-slate-800',
            )}
            aria-pressed={viewMode === v}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      <div className="relative" ref={ref}>
        <button onClick={() => setOpen((o) => !o)} disabled={disabled} className="btn-primary py-1.5 text-xs">
          <Download className="h-3.5 w-3.5" /> Ekspor CSV <ChevronDown className="h-3.5 w-3.5 opacity-70" />
        </button>
        {open && (
          <div className="absolute right-0 z-30 mt-1 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
            <button
              onClick={() => {
                onExport(';');
                setOpen(false);
              }}
              className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-slate-50"
            >
              <FileSpreadsheet className="mt-0.5 h-4 w-4 text-emerald-600" />
              <span>
                <span className="block text-sm font-semibold text-slate-800">Excel (Regional Indonesia)</span>
                <span className="block text-[11px] text-slate-500">Pemisah titik koma ( ; ) + UTF-8 BOM</span>
              </span>
            </button>
            <button
              onClick={() => {
                onExport(',');
                setOpen(false);
              }}
              className="flex w-full items-start gap-2.5 border-t border-slate-100 px-3 py-2.5 text-left hover:bg-slate-50"
            >
              <FileSpreadsheet className="mt-0.5 h-4 w-4 text-sky-600" />
              <span>
                <span className="block text-sm font-semibold text-slate-800">CSV Standar</span>
                <span className="block text-[11px] text-slate-500">Pemisah koma ( , ) — Google Sheets</span>
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function WatchButton({ active, onClick, className }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      title={active ? 'Hapus dari Watchlist' : 'Simpan ke Watchlist'}
      className={cx('rounded-lg p-1.5 transition hover:bg-amber-50', className)}
    >
      <Star className={cx('h-4 w-4', active ? 'fill-amber-400 text-amber-500' : 'text-slate-300 hover:text-amber-500')} />
    </button>
  );
}

/**
 * Tombol pilih langsung Slot Kiri atau Slot Kanan pada setiap baris/kartu formasi.
 */
function CompareSlotButtons({ slot, onSetSlot }) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-white text-[11px] font-bold shadow-2xs"
      title="Pilih formasi ini untuk dibandingkan di sisi Kiri atau Kanan"
    >
      <button
        type="button"
        onClick={() => onSetSlot('left')}
        className={cx(
          'px-2 py-1 transition',
          slot === 'left'
            ? 'bg-sky-600 text-white'
            : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700',
        )}
      >
        {slot === 'left' ? '✓ Kiri' : 'Kiri'}
      </button>
      <button
        type="button"
        onClick={() => onSetSlot('right')}
        className={cx(
          'border-l border-slate-200 px-2 py-1 transition',
          slot === 'right'
            ? 'bg-emerald-600 text-white'
            : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700',
        )}
      >
        {slot === 'right' ? '✓ Kanan' : 'Kanan'}
      </button>
    </div>
  );
}

function summarizeProdi(f, activeProdiQuery = '') {
  if (!f.prodiList?.length) return f.groupPendidikan || 'Sesuai ketentuan instansi';
  let ordered = f.prodiList;
  const q = activeProdiQuery.trim().toLowerCase();
  if (q) {
    const matched = f.prodiList.filter((p) => p.toLowerCase().includes(q));
    const others = f.prodiList.filter((p) => !p.toLowerCase().includes(q));
    if (matched.length) ordered = [...matched, ...others];
  }
  const shown = ordered.slice(0, 2).join(', ');
  const rest = ordered.length - 2;
  return rest > 0 ? `${shown} (+${rest} prodi saingan)` : shown;
}

/* ------------------------------------------------------------------ */
/* Table View                                                          */
/* ------------------------------------------------------------------ */

export function ResultsTable({
  rows,
  activeProdiQuery = '',
  isWatched,
  compareSlot,
  onSetCompareSlot,
  onToggleWatch,
  onOpen,
}) {
  return (
    <div className="card overflow-hidden">
      <div className="scrollbar-thin overflow-x-auto">
        <table className="w-full min-w-[1120px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-3">Bandingkan</th>
              <th className="px-3 py-3">Jabatan &amp; Instansi</th>
              <th className="px-3 py-3">Lokasi Penempatan / Unit Kerja</th>
              <th className="px-3 py-3">Kualifikasi Pendidikan</th>
              <th className="px-3 py-3">Saingan Prodi</th>
              <th className="px-3 py-3 text-right">Kebutuhan</th>
              <th className="px-3 py-3">Usia</th>
              <th className="px-3 py-3">Estimasi Gaji</th>
              <th className="w-10 px-3 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((f) => {
              const slot = compareSlot(f.id);
              const pc = getProdiCompetition(f);
              return (
                <tr
                  key={f.id}
                  onClick={() => onOpen(f)}
                  className={cx(
                    'cursor-pointer transition hover:bg-navy-50/50',
                    slot === 'left' && 'bg-sky-50/70',
                    slot === 'right' && 'bg-emerald-50/70',
                  )}
                >
                  <td className="whitespace-nowrap px-3 py-3 align-top">
                    <CompareSlotButtons slot={slot} onSetSlot={(side) => onSetCompareSlot(side, f)} />
                  </td>
                  <td className="max-w-[300px] px-3 py-3 align-top">
                    <div className="flex items-start gap-2.5">
                      <InstansiLogo src={f.logoUrl} alt={f.instansi} className="mt-0.5 h-9 w-9 rounded-lg" />
                      <div className="min-w-0">
                        <p className="font-semibold leading-snug text-slate-900">{f.jabatan}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500" title={f.instansi}>
                          {f.instansi}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          <PengadaanBadge value={f.pengadaan} />
                          <JenisFormasiBadge value={f.jenisFormasi} showUmum />
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-[230px] px-3 py-3 align-top">
                    <p className="line-clamp-3 text-xs leading-relaxed text-slate-700" title={f.lokasiFormasi}>
                      {f.unitKerja}
                    </p>
                  </td>
                  <td className="max-w-[220px] px-3 py-3 align-top">
                    {f.groupPendidikan && (
                      <p className="text-xs font-semibold text-slate-700">{f.groupPendidikan}</p>
                    )}
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                      {summarizeProdi(f, activeProdiQuery)}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 align-top">
                    <ProdiCompetitionBadge formation={f} />
                    <p className="mt-1 text-[11px] text-slate-400">{pc.displaySub}</p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-right align-top">
                    <span className="inline-flex items-center rounded-lg bg-navy-50 px-2.5 py-1 text-xs font-extrabold tabular-nums text-navy-800">
                      {formatNumber(f.kebutuhan)} kursi
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 align-top text-xs text-slate-600">
                    {formatUsiaRange(f)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 align-top text-xs font-semibold text-slate-800">
                    {formatGajiRange(f)}
                  </td>
                  <td className="px-2 py-2 align-top">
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
/* Grid Card View                                                      */
/* ------------------------------------------------------------------ */

export function ResultsGrid({
  rows,
  activeProdiQuery = '',
  isWatched,
  compareSlot,
  onSetCompareSlot,
  onToggleWatch,
  onOpen,
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
      {rows.map((f) => {
        const slot = compareSlot(f.id);
        const pc = getProdiCompetition(f);
        return (
          <article
            key={f.id}
            onClick={() => onOpen(f)}
            className={cx(
              'card group flex cursor-pointer flex-col p-4 transition hover:-translate-y-0.5 hover:border-navy-300 hover:shadow-md',
              slot === 'left' && 'border-sky-400 ring-2 ring-sky-500/20',
              slot === 'right' && 'border-emerald-400 ring-2 ring-emerald-500/20',
            )}
          >
            <div className="flex items-start gap-2.5">
              <InstansiLogo src={f.logoUrl} alt={f.instansi} className="h-11 w-11 rounded-xl" />
              <div className="min-w-0 flex-1">
                <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 group-hover:text-navy-800">
                  {f.jabatan}
                </h3>
                <p className="mt-0.5 truncate text-xs font-medium text-slate-500">{f.instansi}</p>
              </div>
              <WatchButton active={isWatched(f.id)} onClick={() => onToggleWatch(f)} className="-mr-1.5 -mt-1" />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1">
                <PengadaanBadge value={f.pengadaan} />
                <JenisFormasiBadge value={f.jenisFormasi} showUmum />
                <ProdiCompetitionBadge formation={f} showLabel={false} />
              </div>
              <CompareSlotButtons slot={slot} onSetSlot={(side) => onSetCompareSlot(side, f)} />
            </div>

            <p className="mt-2.5 flex items-start gap-1.5 text-xs text-slate-600">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="line-clamp-2 leading-snug">{f.unitKerja}</span>
            </p>
            <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-500">
              <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="line-clamp-2 leading-snug">{summarizeProdi(f, activeProdiQuery)}</span>
            </p>

            <div className="mt-auto pt-3">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">{pc.displaySub}</span>
                <span className={cx('font-semibold', pc.text)}>{pc.label}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center">
                <div>
                  <p className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase text-slate-400">
                    <Armchair className="h-3 w-3" /> Kebutuhan
                  </p>
                  <p className="text-sm font-extrabold tabular-nums text-navy-900">
                    {formatNumber(f.kebutuhan)}
                  </p>
                </div>
                <div className="border-x border-slate-200">
                  <p className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase text-slate-400">
                    <CalendarDays className="h-3 w-3" /> Usia
                  </p>
                  <p className="truncate text-xs font-bold leading-5 text-slate-800">{formatUsiaRange(f)}</p>
                </div>
                <div>
                  <p className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase text-slate-400">
                    <Wallet className="h-3 w-3" /> Gaji
                  </p>
                  <p className="truncate text-xs font-bold leading-5 text-slate-800">
                    {f.gajiMin || f.gajiMax ? formatGajiRange(f).split(' – ')[0] : '-'}
                  </p>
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
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cx(
        'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-semibold transition disabled:opacity-40',
        active ? 'bg-navy-800 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/70',
      )}
    >
      {children}
    </button>
  );

  return (
    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-xs text-slate-500">
        Baris <span className="font-semibold text-slate-700">{formatNumber(from)}–{formatNumber(to)}</span> dari{' '}
        <span className="font-semibold text-slate-700">{formatNumber(total)}</span>
      </p>
      <div className="flex items-center gap-1">
        <Btn disabled={page === 1} onClick={() => onChange(1)} label="Halaman pertama">
          <ChevronsLeft className="h-4 w-4" />
        </Btn>
        <Btn disabled={page === 1} onClick={() => onChange(page - 1)} label="Sebelumnya">
          <ChevronLeft className="h-4 w-4" />
        </Btn>
        {pages.map((p, i) =>
          p === '…' ? (
            <span key={`e${i}`} className="px-1 text-slate-400">
              …
            </span>
          ) : (
            <Btn key={p} active={p === page} onClick={() => onChange(p)}>
              {formatNumber(p)}
            </Btn>
          ),
        )}
        <Btn disabled={page === totalPages} onClick={() => onChange(page + 1)} label="Berikutnya">
          <ChevronRight className="h-4 w-4" />
        </Btn>
        <Btn disabled={page === totalPages} onClick={() => onChange(totalPages)} label="Halaman terakhir">
          <ChevronsRight className="h-4 w-4" />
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
      <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card animate-pulse p-4">
            <div className="flex gap-2.5">
              <div className="h-11 w-11 rounded-xl bg-slate-200" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-4/5 rounded bg-slate-200" />
                <div className="h-3 w-3/5 rounded bg-slate-100" />
              </div>
            </div>
            <div className="mt-3 h-3 w-3/4 rounded bg-slate-100" />
            <div className="mt-2 h-3 w-2/3 rounded bg-slate-100" />
            <div className="mt-4 h-14 rounded-xl bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="card overflow-hidden">
      <div className="h-11 border-b border-slate-200 bg-slate-50" />
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex animate-pulse items-center gap-4 border-b border-slate-100 px-4 py-4">
          <div className="h-6 w-20 rounded bg-slate-200" />
          <div className="h-9 w-9 rounded-lg bg-slate-200" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-2/5 rounded bg-slate-200" />
            <div className="h-3 w-1/4 rounded bg-slate-100" />
          </div>
          <div className="hidden h-3 w-40 rounded bg-slate-100 md:block" />
          <div className="h-6 w-16 rounded-lg bg-slate-200" />
          <div className="h-3 w-20 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ onReset, hasFilters, errorMessage, onRetry }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div
        className={cx(
          'flex h-16 w-16 items-center justify-center rounded-2xl',
          errorMessage ? 'bg-rose-50' : 'bg-slate-100',
        )}
      >
        <SearchX className={cx('h-8 w-8', errorMessage ? 'text-rose-500' : 'text-slate-400')} />
      </div>
      <h3 className="mt-4 text-lg font-bold text-slate-800">
        {errorMessage ? 'Gagal Memuat Data SSCASN' : 'Tidak Ada Formasi Ditemukan'}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
        {errorMessage
          ? errorMessage
          : hasFilters
            ? 'Tidak ada formasi yang cocok dengan kombinasi filter Anda pada event seleksi ini. Coba ubah atau reset filter pencarian.'
            : 'Belum ada data formasi pada event ini.'}
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {errorMessage && onRetry && (
          <button onClick={onRetry} className="btn-primary">
            <RefreshCw className="h-4 w-4" /> Coba Muat Ulang
          </button>
        )}
        {hasFilters && (
          <button onClick={onReset} className="btn-primary">
            <RotateCcw className="h-4 w-4" /> Reset Semua Filter
          </button>
        )}
      </div>
    </div>
  );
}
