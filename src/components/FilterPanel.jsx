import {
  Accessibility,
  ArrowDownUp,
  Award,
  Building2,
  CheckCircle2,
  Filter,
  GraduationCap,
  MapPin,
  Mountain,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  Users,
  Wallet,
} from 'lucide-react';
import { MAX_PRODI_OPTIONS, PENGADAAN_OPTIONS, SORT_OPTIONS, TINGKAT_OPTIONS } from '../data/references';
import { cx, formatRupiah } from '../lib/utils';
import { Autocomplete, Toggle } from './ui';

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
  sort: 'kebutuhan',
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

const GAJI_MAX_SLIDER = 20_000_000;

function Section({ label, icon: Icon, children, htmlFor }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label flex items-center gap-1.5">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </label>
      {children}
    </div>
  );
}

export default function FilterPanel({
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
  const active = countActiveFilters(filters);

  return (
    <div className="card overflow-visible">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-navy-700" />
          <h2 className="text-sm font-bold text-slate-900">Filter Pencarian</h2>
          {active > 0 && (
            <span className="rounded-full bg-navy-700 px-2 py-0.5 text-[10px] font-bold text-white">
              {active} aktif
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onReset}
          disabled={active === 0}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      <div className="space-y-5 p-4">
        <Section label="Kata Kunci Jabatan / Kode" icon={Search} htmlFor="f-keyword">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="f-keyword"
              className="input pl-9"
              placeholder="mis. Pranata Komputer, Sandiman, Guru"
              value={filters.keyword}
              onChange={(e) => setFilter('keyword', e.target.value)}
            />
          </div>
        </Section>

        <Section label="Jenis Pengadaan" icon={Sparkles}>
          <div className="flex flex-wrap gap-1.5">
            {PENGADAAN_OPTIONS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setFilter('pengadaan', p)}
                className={cx(
                  'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
                  filters.pengadaan === p
                    ? 'border-navy-700 bg-navy-700 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
                )}
              >
                {p === 'PPPK Tenaga Kesehatan' ? 'PPPK Nakes' : p}
              </button>
            ))}
          </div>
        </Section>

        <Section label="Tingkat Pendidikan" icon={GraduationCap} htmlFor="f-tingkat">
          <select
            id="f-tingkat"
            className="input"
            value={filters.tingkat}
            onChange={(e) => setFilter('tingkat', e.target.value)}
          >
            {TINGKAT_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Section>

        <Section label="Program Studi / Jurusan" icon={GraduationCap} htmlFor="f-prodi">
          <Autocomplete
            id="f-prodi"
            value={filters.prodi}
            onChange={(v) => setFilter('prodi', v)}
            options={prodiOptions}
            counts={prodiCounts}
            placeholder="mis. S-1 TEKNIK KOMPUTER"
          />
        </Section>

        <Section label="Batas Saingan Program Studi" icon={Users} htmlFor="f-max-prodi">
          <select
            id="f-max-prodi"
            className="input"
            value={filters.maxProdi}
            onChange={(e) => setFilter('maxProdi', Number(e.target.value))}
          >
            {MAX_PRODI_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </Section>

        <Section label="Instansi" icon={Building2} htmlFor="f-instansi">
          <Autocomplete
            id="f-instansi"
            value={filters.instansi}
            onChange={(v) => setFilter('instansi', v)}
            options={instansiOptions}
            counts={instansiCounts}
            placeholder="Kementerian / Lembaga"
          />
        </Section>

        <Section label="Lokasi Penempatan / Unit Kerja" icon={MapPin} htmlFor="f-lokasi">
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="f-lokasi"
              className="input pl-9"
              placeholder="Provinsi, kab/kota, atau direktorat/unit"
              value={filters.lokasi}
              onChange={(e) => setFilter('lokasi', e.target.value)}
            />
          </div>
        </Section>

        <Section label="Estimasi Gaji Minimum" icon={Wallet} htmlFor="f-gaji">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-sm font-bold text-navy-800">
                {filters.gajiMin > 0 ? `≥ ${formatRupiah(filters.gajiMin)}` : 'Semua rentang'}
              </span>
              {filters.gajiMin > 0 && (
                <button
                  type="button"
                  onClick={() => setFilter('gajiMin', 0)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-700"
                >
                  hapus
                </button>
              )}
            </div>
            <input
              id="f-gaji"
              type="range"
              min={0}
              max={GAJI_MAX_SLIDER}
              step={500_000}
              value={Math.min(filters.gajiMin, GAJI_MAX_SLIDER)}
              onChange={(e) => setFilter('gajiMin', Number(e.target.value))}
              className="w-full"
            />
            <div className="mt-1 flex justify-between text-[10px] font-medium text-slate-400">
              <span>Rp0</span>
              <span>Rp5 jt</span>
              <span>Rp10 jt</span>
              <span>Rp15 jt</span>
              <span>Rp20 jt</span>
            </div>
            <input
              type="number"
              min={0}
              step={250000}
              className="input mt-2 py-1.5 text-xs"
              value={filters.gajiMin || ''}
              placeholder="Atau ketik nominal, mis. 7000000"
              onChange={(e) => setFilter('gajiMin', Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
        </Section>

        <Section label="Filter Cepat & Jenis Formasi" icon={Sparkles}>
          <div className="flex flex-wrap gap-1.5">
            <Toggle
              checked={filters.eksklusifProdi}
              onChange={(v) => setFilter('eksklusifProdi', v)}
              label="0 Saingan Prodi"
              icon={ShieldAlert}
              tone="emerald"
              count={quickCounts.eksklusifProdi}
            />
            <Toggle
              checked={filters.watchlistOnly}
              onChange={(v) => setFilter('watchlistOnly', v)}
              label="Watchlist"
              icon={Star}
              tone="amber"
              count={watchCount}
            />
            <Toggle
              checked={filters.umum}
              onChange={(v) => setFilter('umum', v)}
              label="Umum"
              icon={CheckCircle2}
              tone="navy"
              count={quickCounts.umum}
            />
            <Toggle
              checked={filters.disabilitas}
              onChange={(v) => setFilter('disabilitas', v)}
              label="Disabilitas"
              icon={Accessibility}
              tone="indigo"
              count={quickCounts.disabilitas}
            />
            <Toggle
              checked={filters.cumlaude}
              onChange={(v) => setFilter('cumlaude', v)}
              label="Lulusan Terbaik"
              icon={Award}
              tone="amber"
              count={quickCounts.cumlaude}
            />
            <Toggle
              checked={filters.papua}
              onChange={(v) => setFilter('papua', v)}
              label="Putra/Putri Papua"
              icon={Mountain}
              tone="emerald"
              count={quickCounts.papua}
            />
          </div>
        </Section>

        <Section label="Urutkan Berdasarkan" icon={ArrowDownUp}>
          <div className="grid grid-cols-1 gap-1.5">
            {SORT_OPTIONS.map((s) => (
              <label
                key={s.value}
                className={cx(
                  'flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 transition',
                  filters.sort === s.value ? 'border-navy-600 bg-navy-50' : 'border-slate-200 hover:bg-slate-50',
                )}
              >
                <input
                  type="radio"
                  name="sort"
                  className="accent-navy-700"
                  checked={filters.sort === s.value}
                  onChange={() => setFilter('sort', s.value)}
                />
                <span className="min-w-0">
                  <span
                    className={cx(
                      'block text-sm font-semibold',
                      filters.sort === s.value ? 'text-navy-800' : 'text-slate-700',
                    )}
                  >
                    {s.label}
                  </span>
                  <span className="block text-[11px] text-slate-400">{s.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
