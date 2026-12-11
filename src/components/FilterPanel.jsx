import { useMemo, useState } from 'react';
import { Check, Filter, Search, X } from 'lucide-react';
import { MAX_PRODI_OPTIONS, PENGADAAN_OPTIONS } from '../data/references';
import { cx, formatNumber } from '../lib/utils';

export const DEFAULT_FILTERS = {
  keyword: '',
  pengadaan: 'Semua',
  tingkat: 'Semua',
  prodi: '',
  maxProdi: 0,
  instansi: '',
  lokasi: '',
  gajiMin: 0,
  eksklusifProdi: false,
  umum: false,
  disabilitas: false,
  cumlaude: false,
  papua: false,
  watchlistOnly: false,
  sort: 'saingan_asc',
};

export function countActiveFilters(f) {
  let n = 0;
  if (f.keyword) n++;
  if (f.pengadaan !== 'Semua') n++;
  if (f.tingkat !== 'Semua') n++;
  if (f.prodi) n++;
  if (f.maxProdi > 0) n++;
  if (f.instansi) n++;
  if (f.lokasi) n++;
  if (f.gajiMin > 0) n++;
  ['eksklusifProdi', 'umum', 'disabilitas', 'cumlaude', 'papua', 'watchlistOnly'].forEach((k) => f[k] && n++);
  return n;
}

const JENJANG_RADIO_OPTIONS = [
  { value: 'Semua', label: 'Semua Jenjang' },
  { value: 'SLTA', label: 'SLTA / Sederajat' },
  { value: 'D3', label: 'Diploma III' },
  { value: 'S1', label: 'Diploma IV / S-1' },
  { value: 'PROFESI', label: 'Profesi' },
  { value: 'S2', label: 'S-2' },
  { value: 'S3', label: 'S-3' },
];

const GAJI_PRESETS = [
  { value: 0, label: 'Semua' },
  { value: 5_000_000, label: '≥ Rp 5 Juta' },
  { value: 8_000_000, label: '≥ Rp 8 Juta' },
  { value: 10_000_000, label: '≥ Rp 10 Juta' },
  { value: 12_000_000, label: '≥ Rp 12 Juta' },
];

function RadioItem({ checked, onClick, label, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center justify-between gap-2 text-left"
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          className={cx(
            'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition',
            checked ? 'border-blue-600' : 'border-slate-300 group-hover:border-blue-400',
          )}
        >
          {checked && <span className="h-2 w-2 rounded-full bg-blue-600" />}
        </span>
        <span
          className={cx(
            'truncate text-[13px]',
            checked ? 'font-semibold text-slate-900' : 'text-slate-700 group-hover:text-slate-900',
          )}
          title={label}
        >
          {label}
        </span>
      </span>
      {count !== undefined && (
        <span className="shrink-0 text-[11px] tabular-nums text-slate-400">{formatNumber(count)}</span>
      )}
    </button>
  );
}

function CheckboxItem({ checked, onClick, label, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center justify-between gap-2 text-left"
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          className={cx(
            'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition',
            checked ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white group-hover:border-blue-400',
          )}
        >
          {checked && <Check className="h-3 w-3 stroke-[3]" />}
        </span>
        <span
          className={cx(
            'truncate text-[13px]',
            checked ? 'font-semibold text-slate-900' : 'text-slate-700 group-hover:text-slate-900',
          )}
        >
          {label}
        </span>
      </span>
      {count !== undefined && (
        <span className="shrink-0 text-[11px] tabular-nums text-slate-400">{formatNumber(count)}</span>
      )}
    </button>
  );
}

export default function FilterSidebarCard({
  filters,
  setFilter,
  onReset,
  prodiOptions,
  prodiCounts,
  instansiOptions,
  instansiCounts,
  quickCounts,
  watchCount,
}) {
  const [prodiQuery, setProdiQuery] = useState('');
  const [instansiQuery, setInstansiQuery] = useState('');

  const active = countActiveFilters(filters);

  const visibleProdi = useMemo(() => {
    const q = prodiQuery.trim().toLowerCase();
    const list = q ? prodiOptions.filter((p) => p.toLowerCase().includes(q)) : prodiOptions;
    const sliced = list.slice(0, 15);
    if (filters.prodi && !sliced.includes(filters.prodi) && prodiOptions.includes(filters.prodi)) {
      return [filters.prodi, ...sliced.slice(0, 14)];
    }
    return sliced;
  }, [prodiOptions, prodiQuery, filters.prodi]);

  const visibleInstansi = useMemo(() => {
    const q = instansiQuery.trim().toLowerCase();
    const list = q ? instansiOptions.filter((i) => i.toLowerCase().includes(q)) : instansiOptions;
    const sliced = list.slice(0, 15);
    if (filters.instansi && !sliced.includes(filters.instansi) && instansiOptions.includes(filters.instansi)) {
      return [filters.instansi, ...sliced.slice(0, 14)];
    }
    return sliced;
  }, [instansiOptions, instansiQuery, filters.instansi]);

  const activeSainganValue = filters.eksklusifProdi ? 1 : filters.maxProdi;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
        <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <Filter className="h-3.5 w-3.5" />
          <span>Filter Formasi</span>
        </span>
        {active > 0 && (
          <button
            type="button"
            onClick={() => {
              setProdiQuery('');
              setInstansiQuery('');
              onReset();
            }}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Reset
          </button>
        )}
      </div>

      {/* Filter Groups */}
      <div className="mt-4 space-y-5 divide-y divide-slate-100 [&>div:not(:first-child)]:pt-5">
        {/* 1. Jenis Pengadaan */}
        <div>
          <h3 className="mb-3 text-xs font-semibold text-slate-800">Jenis Pengadaan</h3>
          <div className="space-y-2.5">
            {PENGADAAN_OPTIONS.map((p) => (
              <RadioItem
                key={p}
                checked={filters.pengadaan === p}
                onClick={() => setFilter('pengadaan', p)}
                label={p}
              />
            ))}
          </div>
        </div>

        {/* 2. Jenjang */}
        <div>
          <h3 className="mb-3 text-xs font-semibold text-slate-800">Jenjang</h3>
          <div className="space-y-2.5">
            {JENJANG_RADIO_OPTIONS.map((opt) => (
              <RadioItem
                key={opt.value}
                checked={filters.tingkat === opt.value}
                onClick={() => setFilter('tingkat', opt.value)}
                label={opt.label}
              />
            ))}
          </div>
        </div>

        {/* 3. Saingan Program Studi */}
        <div>
          <h3 className="mb-3 text-xs font-semibold text-slate-800">Saingan Program Studi</h3>
          <div className="space-y-2.5">
            {MAX_PRODI_OPTIONS.map((opt) => (
              <RadioItem
                key={opt.value}
                checked={activeSainganValue === opt.value}
                onClick={() => {
                  setFilter('maxProdi', opt.value);
                  setFilter('eksklusifProdi', opt.value === 1);
                }}
                label={opt.label}
              />
            ))}
          </div>
        </div>

        {/* 4. Kategori Formasi */}
        <div>
          <h3 className="mb-3 text-xs font-semibold text-slate-800">Kategori Formasi</h3>
          <div className="space-y-2.5">
            <CheckboxItem
              checked={filters.umum}
              onClick={() => setFilter('umum', !filters.umum)}
              label="Umum"
              count={quickCounts.umum}
            />
            <CheckboxItem
              checked={filters.disabilitas}
              onClick={() => setFilter('disabilitas', !filters.disabilitas)}
              label="Ramah Disabilitas"
              count={quickCounts.disabilitas}
            />
            <CheckboxItem
              checked={filters.cumlaude}
              onClick={() => setFilter('cumlaude', !filters.cumlaude)}
              label="Lulusan Terbaik"
              count={quickCounts.cumlaude}
            />
            <CheckboxItem
              checked={filters.papua}
              onClick={() => setFilter('papua', !filters.papua)}
              label="Putra/Putri Papua"
              count={quickCounts.papua}
            />
            <CheckboxItem
              checked={filters.watchlistOnly}
              onClick={() => setFilter('watchlistOnly', !filters.watchlistOnly)}
              label="Watchlist Tersimpan"
              count={watchCount}
            />
          </div>
        </div>

        {/* 5. Program Studi */}
        <div>
          <h3 className="mb-2.5 text-xs font-semibold text-slate-800">Program Studi</h3>
          <div className="relative">
            <input
              type="text"
              value={prodiQuery}
              onChange={(e) => setProdiQuery(e.target.value)}
              placeholder="Cari program studi..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-3 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
            {prodiQuery ? (
              <button
                type="button"
                onClick={() => setProdiQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Hapus pencarian prodi"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            )}
          </div>
          <div className="scrollbar-thin mt-3 max-h-44 space-y-2.5 overflow-y-auto pr-1">
            {visibleProdi.length === 0 ? (
              <p className="text-xs text-slate-400">Tidak ada prodi cocok</p>
            ) : (
              visibleProdi.map((p) => (
                <RadioItem
                  key={p}
                  checked={filters.prodi === p}
                  onClick={() => setFilter('prodi', filters.prodi === p ? '' : p)}
                  label={p}
                  count={prodiCounts?.[p]}
                />
              ))
            )}
          </div>
        </div>

        {/* 6. Instansi */}
        <div>
          <h3 className="mb-2.5 text-xs font-semibold text-slate-800">Instansi</h3>
          <div className="relative">
            <input
              type="text"
              value={instansiQuery}
              onChange={(e) => setInstansiQuery(e.target.value)}
              placeholder="Cari nama instansi..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-3 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
            {instansiQuery ? (
              <button
                type="button"
                onClick={() => setInstansiQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Hapus pencarian instansi"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            )}
          </div>
          <div className="scrollbar-thin mt-3 max-h-44 space-y-2.5 overflow-y-auto pr-1">
            {visibleInstansi.length === 0 ? (
              <p className="text-xs text-slate-400">Tidak ada instansi cocok</p>
            ) : (
              visibleInstansi.map((inst) => (
                <RadioItem
                  key={inst}
                  checked={filters.instansi === inst}
                  onClick={() => setFilter('instansi', filters.instansi === inst ? '' : inst)}
                  label={inst}
                  count={instansiCounts?.[inst]}
                />
              ))
            )}
          </div>
        </div>

        {/* 7. Lokasi Penempatan */}
        <div>
          <h3 className="mb-2.5 text-xs font-semibold text-slate-800">Lokasi</h3>
          <div className="relative">
            <input
              type="text"
              value={filters.lokasi}
              onChange={(e) => setFilter('lokasi', e.target.value)}
              placeholder="Cari lokasi / unit kerja..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-3 pr-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
            {filters.lokasi ? (
              <button
                type="button"
                onClick={() => setFilter('lokasi', '')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Hapus pencarian lokasi"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            )}
          </div>
        </div>

        {/* 8. Gaji Minimum */}
        <div>
          <h3 className="mb-3 text-xs font-semibold text-slate-800">Estimasi Gaji Minimum</h3>
          <div className="space-y-2.5">
            {GAJI_PRESETS.map((g) => (
              <RadioItem
                key={g.value}
                checked={filters.gajiMin === g.value}
                onClick={() => setFilter('gajiMin', g.value)}
                label={g.label}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
