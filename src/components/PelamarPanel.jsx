import { useMemo, useState } from 'react';
import { ArrowRight, CalendarClock, FileSpreadsheet, Info, Search, Trophy, Users, X } from 'lucide-react';
import {
  PELAMAR_INSTANSI_SHORT_DATE,
  PELAMAR_INSTANSI_UPDATED_AT,
  formatRatio,
} from '../data/pelamarInstansi';
import { cx, formatNumber } from '../lib/utils';
import { InstansiLogo } from './ui';

const LEVEL_TABS = [
  { key: 'all', label: 'Semua' },
  { key: 'low', label: 'Peluang Besar (< 1:5)' },
  { key: 'medium', label: 'Sedang (1:5 – 1:20)' },
  { key: 'high', label: 'Sangat Ketat (> 1:20)' },
];

const PELAMAR_SORT_OPTIONS = [
  { value: 'rasio_submit_asc', label: 'Peluang Terbesar (Rasio Submit Terendah)' },
  { value: 'rasio_submit_desc', label: 'Persaingan Terketat (Rasio Submit Tertinggi)' },
  { value: 'pelamar_desc', label: 'Pelamar Terbanyak' },
  { value: 'submit_desc', label: 'Submit Terbanyak' },
  { value: 'kursi_desc', label: 'Kuota Kursi Terbanyak' },
  { value: 'formasi_desc', label: 'Jumlah Formasi Terbanyak' },
  { value: 'submit_rate_desc', label: 'Persentase Submit Tertinggi' },
];

export function PelamarPanel({
  stats,
  loading,
  isNasionalEvent,
  onSwitchToNasional,
  onInspectInstansi,
  onExportCsv,
}) {
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [sortBy, setSortBy] = useState('rasio_submit_asc');

  const { rows = [], totals = {} } = stats || {};

  const insights = useMemo(() => {
    const matched = rows.filter((r) => Number.isFinite(r.rasioSubmit));
    if (!matched.length) return null;
    const loosest = [...matched].sort((a, b) => a.rasioSubmit - b.rasioSubmit)[0];
    const tightest = [...matched].sort((a, b) => b.rasioSubmit - a.rasioSubmit)[0];
    const mostSeats = [...matched].sort((a, b) => b.totalKursi - a.totalKursi)[0];
    return { loosest, tightest, mostSeats };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (q && !r.instansiLower.includes(q)) return false;
      if (levelFilter !== 'all' && r.competition?.key !== levelFilter) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'rasio_submit_asc') {
        const ra = a.rasioSubmit ?? Number.MAX_SAFE_INTEGER;
        const rb = b.rasioSubmit ?? Number.MAX_SAFE_INTEGER;
        return ra - rb || b.totalKursi - a.totalKursi;
      }
      if (sortBy === 'rasio_submit_desc') {
        const ra = a.rasioSubmit ?? -1;
        const rb = b.rasioSubmit ?? -1;
        return rb - ra || b.submit - a.submit;
      }
      if (sortBy === 'pelamar_desc') return b.pelamar - a.pelamar;
      if (sortBy === 'submit_desc') return b.submit - a.submit;
      if (sortBy === 'kursi_desc') return b.totalKursi - a.totalKursi || b.jumlahFormasi - a.jumlahFormasi;
      if (sortBy === 'formasi_desc') return b.jumlahFormasi - a.jumlahFormasi || b.totalKursi - a.totalKursi;
      if (sortBy === 'submit_rate_desc') return b.submitRatePct - a.submitRatePct;
      return a.no - b.no;
    });

    return list;
  }, [rows, query, levelFilter, sortBy]);

  const topMetrics = [
    {
      value: formatNumber(totals.totalInstansi || 0),
      label: 'TOTAL INSTANSI TERDATA',
      sub:
        totals.matchedInstansi > 0
          ? `${formatNumber(totals.matchedInstansi)} cocok dengan formasi aktif`
          : 'Menunggu sinkronisasi event nasional',
    },
    {
      value: totals.totalKursi > 0 ? formatNumber(totals.totalKursi) : '-',
      label: 'TOTAL KUOTA KURSI (LIVE)',
      sub:
        totals.totalFormasi > 0
          ? `${formatNumber(totals.totalFormasi)} formasi jabatan aktif`
          : 'Data kuota belum termuat',
    },
    {
      value: formatNumber(totals.totalPelamar || 0),
      label: 'TOTAL PELAMAR',
      sub: 'Pendaftar akun memilih instansi',
    },
    {
      value: formatNumber(totals.totalSubmit || 0),
      label: 'TOTAL SUBMIT (FINAL)',
      sub: `${(totals.avgSubmitRatePct || 0).toFixed(1)}% sudah resume / submit`,
    },
    {
      value: formatRatio(totals.overallRasioSubmit),
      label: 'RATA-RATA RASIO SUBMIT',
      sub:
        Number.isFinite(totals.overallRasioPelamar)
          ? `Rasio pelamar ${formatRatio(totals.overallRasioPelamar)}`
          : 'Memerlukan kuota kursi aktif',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Context Info Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 bg-[#f6f9fe] px-4 py-3 text-xs text-slate-600">
        <div className="flex items-start gap-2.5 sm:items-center">
          <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 sm:mt-0" />
          <p className="leading-relaxed">
            <strong className="font-semibold text-slate-800">Pembaruan Data BKN: {PELAMAR_INSTANSI_UPDATED_AT}</strong>
            {' — '}
            Jumlah pelamar &amp; submit disilangkan otomatis dengan total formasi dan kuota kursi live portal SSCASN.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-100">
          <Users className="h-3.5 w-3.5" />
          23 Instansi Pusat
        </span>
      </div>

      {/* Warning if not on Nasional event */}
      {!loading && totals.matchedInstansi === 0 && !isNasionalEvent && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Event aktif saat ini bukan Seleksi CASN Nasional 2026</p>
              <p className="mt-0.5 text-amber-800">
                Pindahkan event ke Seleksi CASN Nasional 2026 untuk menghitung rasio pelamar &amp; submit terhadap kuota kursi setiap instansi.
              </p>
            </div>
          </div>
          {onSwitchToNasional && (
            <button type="button" onClick={onSwitchToNasional} className="btn-blue py-1.5 text-xs">
              Muat Formasi Seleksi CASN Nasional 2026
            </button>
          )}
        </div>
      )}

      {/* Unified 5-Metric Summary Card */}
      <div className="surface p-5">
        <div className="grid grid-cols-2 gap-y-4 rounded-lg bg-[#f6f7f9] px-5 py-4 sm:grid-cols-5 sm:gap-y-0 sm:divide-x sm:divide-slate-200/80">
          {topMetrics.map((m, idx) => (
            <div key={m.label} className={cx(idx > 0 && 'sm:pl-5', idx < topMetrics.length - 1 && 'sm:pr-3')}>
              <p className="text-xl font-semibold tracking-tight tabular-nums text-slate-900">{m.value}</p>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{m.label}</p>
              <p className="mt-1 text-[11px] text-slate-500">{m.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 3 Compact Insight Cards */}
      {insights && (
        <div className="grid gap-3.5 md:grid-cols-3">
          {[
            {
              tag: 'PELUANG TERBESAR (TERLONGGAR)',
              tone: 'text-emerald-700 bg-emerald-50 border-emerald-200',
              item: insights.loosest,
              metric: formatRatio(insights.loosest.rasioSubmit),
              caption: `${formatNumber(insights.loosest.submit)} submit · ${formatNumber(insights.loosest.totalKursi)} kursi`,
            },
            {
              tag: 'PERSAINGAN TERKETAT',
              tone: 'text-rose-700 bg-rose-50 border-rose-200',
              item: insights.tightest,
              metric: formatRatio(insights.tightest.rasioSubmit),
              caption: `${formatNumber(insights.tightest.submit)} submit · ${formatNumber(insights.tightest.totalKursi)} kursi`,
            },
            {
              tag: 'KUOTA KURSI TERBANYAK',
              tone: 'text-blue-700 bg-blue-50 border-blue-200',
              item: insights.mostSeats,
              metric: `${formatNumber(insights.mostSeats.totalKursi)} kursi`,
              caption: `${formatNumber(insights.mostSeats.jumlahFormasi)} formasi · ${formatNumber(insights.mostSeats.submit)} submit`,
            },
          ].map((card) => (
            <button
              key={card.tag}
              type="button"
              onClick={() => onInspectInstansi?.(card.item.instansi)}
              className="surface group flex flex-col justify-between p-4 text-left transition hover:border-blue-300 hover:shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <Trophy className="h-3 w-3 text-slate-400" />
                    {card.tag}
                  </span>
                  <span className={cx('rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums', card.tone)}>
                    {card.metric}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs font-bold text-slate-900 group-hover:text-blue-600">
                  {card.item.instansi}
                </p>
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                <span>{card.caption}</span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-blue-600 opacity-80 group-hover:opacity-100">
                  Formasi <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Search + Level Filter Pills + Sort + Export */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama kementerian atau lembaga..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-4 pr-10 text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/10"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                aria-label="Hapus pencarian instansi"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm">
              <span className="text-slate-500">Urutkan:</span>
              <select
                aria-label="Urutkan instansi pelamar"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="cursor-pointer bg-transparent font-semibold text-slate-800 focus:outline-none"
              >
                {PELAMAR_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={filteredRows.length === 0}
              onClick={() => onExportCsv?.(filteredRows, ';')}
              className="btn-outline py-2.5 text-xs disabled:opacity-40"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-blue-600" />
              Ekspor CSV
            </button>
          </div>
        </div>

        {/* Tightness Level Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {LEVEL_TABS.map((t) => {
              const active = levelFilter === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setLevelFilter(t.key)}
                  className={cx(
                    'rounded-full border px-3 py-1 text-xs font-medium transition',
                    active
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-400">
            Menampilkan <strong className="font-semibold text-slate-600">{filteredRows.length}</strong> dari{' '}
            {rows.length} instansi ({PELAMAR_INSTANSI_SHORT_DATE})
          </p>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
        <div className="scrollbar-thin overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-[#fafafa] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="w-12 px-4 py-3 text-center">#</th>
                <th className="px-3 py-3">Instansi</th>
                <th className="px-3 py-3 text-right">Formasi &amp; Kuota (Live)</th>
                <th className="px-3 py-3 text-right">Pelamar</th>
                <th className="px-3 py-3 text-right">Submit (% Final)</th>
                <th className="px-3 py-3">Rasio Submit / Kursi</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-xs text-slate-400">
                    Tidak ada instansi yang cocok dengan pencarian atau filter keketatan saat ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => (
                  <tr key={row.instansi} className="transition hover:bg-slate-50/80">
                    <td className="px-4 py-3.5 text-center text-xs font-semibold tabular-nums text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="max-w-[300px] px-3 py-3.5">
                      <div className="flex items-center gap-3">
                        <InstansiLogo
                          src={row.logoUrl}
                          alt={row.instansi}
                          className="h-9 w-9 rounded-lg border-0 bg-transparent p-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold leading-snug text-slate-900">{row.instansi}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {row.jumlahFormasi > 0
                              ? `${formatNumber(row.jumlahFormasi)} jabatan formasi aktif`
                              : 'Formasi nasional belum dimuat'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right tabular-nums">
                      <p className="text-xs font-bold text-slate-900">
                        {row.totalKursi > 0 ? `${formatNumber(row.totalKursi)} kursi` : '-'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {row.jumlahFormasi > 0 ? `${formatNumber(row.jumlahFormasi)} formasi` : '-'}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right text-xs font-semibold tabular-nums text-slate-700">
                      {formatNumber(row.pelamar)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right tabular-nums">
                      <p className="text-xs font-bold text-slate-900">{formatNumber(row.submit)}</p>
                      <div className="mt-1 flex items-center justify-end gap-1.5">
                        <div className="h-1 w-14 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-600"
                            style={{ width: `${Math.min(100, row.submitRatePct)}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-slate-500">
                          {row.submitRatePct.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={cx(
                            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums',
                            row.competition.badge,
                          )}
                        >
                          <span className={cx('h-1.5 w-1.5 rounded-full', row.competition.dot)} />
                          {row.rasioSubmit !== null
                            ? `${formatRatio(row.rasioSubmit)} · ${row.competition.label}`
                            : row.competition.label}
                        </span>
                        {row.rasioPelamar !== null && (
                          <span className="pl-1 text-[11px] tabular-nums text-slate-400">
                            Pelamar {formatRatio(row.rasioPelamar)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onInspectInstansi?.(row.instansi)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-600"
                      >
                        <span>Lihat Formasi</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filteredRows.length === 0 ? (
          <div className="surface p-8 text-center text-xs text-slate-400">
            Tidak ada instansi yang cocok dengan pencarian atau filter keketatan saat ini.
          </div>
        ) : (
          filteredRows.map((row) => (
            <div key={row.instansi} className="surface space-y-3 p-4">
              <div className="flex items-start gap-3">
                <InstansiLogo
                  src={row.logoUrl}
                  alt={row.instansi}
                  className="h-10 w-10 rounded-lg border-0 bg-transparent p-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold leading-snug text-slate-900">{row.instansi}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {row.jumlahFormasi > 0
                      ? `${formatNumber(row.jumlahFormasi)} formasi · ${formatNumber(row.totalKursi)} kursi`
                      : 'Formasi nasional belum dimuat'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#f6f7f9] p-2.5 text-center">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Pelamar</p>
                  <p className="mt-0.5 text-xs font-bold tabular-nums text-slate-900">{formatNumber(row.pelamar)}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Submit</p>
                  <p className="mt-0.5 text-xs font-bold tabular-nums text-slate-900">
                    {formatNumber(row.submit)}{' '}
                    <span className="text-[10px] font-normal text-slate-500">({row.submitRatePct.toFixed(0)}%)</span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-400">Rasio Submit</p>
                  <p className="mt-0.5 text-xs font-bold tabular-nums text-slate-900">{formatRatio(row.rasioSubmit)}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span
                  className={cx(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                    row.competition.badge,
                  )}
                >
                  <span className={cx('h-1.5 w-1.5 rounded-full', row.competition.dot)} />
                  {row.competition.label}
                </span>

                <button
                  type="button"
                  onClick={() => onInspectInstansi?.(row.instansi)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-600"
                >
                  <span>Lihat Formasi</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
