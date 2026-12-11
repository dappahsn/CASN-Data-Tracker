import { TINGKAT_LABEL } from '../data/references';
import {
  JENIS_FORMASI_META,
  PRODI_COMPETITION_META,
  cx,
  formatNumber,
  formatRupiahShort,
  getProdiCompetition,
} from '../lib/utils';

export function computeStats(rows) {
  let totalKebutuhan = 0;
  let maxGaji = 0;
  let sumGajiMid = 0;
  let gajiCount = 0;
  let sumSainganProdi = 0;
  let sainganValidCount = 0;

  const instansiSet = new Set();
  const byJenisFormasi = { UMUM: 0, PAPUA: 0, DISABILITAS: 0, CUMLAUDE: 0, LAINNYA: 0 };
  const byProdiComp = { exclusive: 0, low: 0, medium: 0, high: 0, unknown: 0 };
  const byTingkat = {};
  const byInstansi = {};

  for (let i = 0; i < rows.length; i++) {
    const f = rows[i];
    const keb = f.kebutuhan || 0;
    totalKebutuhan += keb;
    if (f.instansi) instansiSet.add(f.instansi);

    const gMax = f.gajiMax || f.gajiMin || 0;
    const gMin = f.gajiMin || f.gajiMax || 0;
    if (gMax > maxGaji) maxGaji = gMax;
    if (gMax > 0) {
      sumGajiMid += (gMin + gMax) / 2;
      gajiCount++;
    }

    const pc = getProdiCompetition(f);
    byProdiComp[pc.key] = (byProdiComp[pc.key] || 0) + 1;
    if (Number.isFinite(pc.sainganCount)) {
      sumSainganProdi += pc.sainganCount;
      sainganValidCount++;
    }

    const jfTag = f.jenisFormasiTag || 'UMUM';
    byJenisFormasi[jfTag] = (byJenisFormasi[jfTag] || 0) + 1;

    if (f.tingkatTags?.length) {
      for (const tg of f.tingkatTags) {
        byTingkat[tg] = (byTingkat[tg] || 0) + keb;
      }
    } else {
      byTingkat.LAINNYA = (byTingkat.LAINNYA || 0) + keb;
    }

    byInstansi[f.instansi] = (byInstansi[f.instansi] || 0) + keb;
  }

  const topInstansi = Object.entries(byInstansi)
    .map(([name, kebutuhan]) => ({ name, kebutuhan }))
    .sort((a, b) => b.kebutuhan - a.kebutuhan)
    .slice(0, 8);

  const tingkatRows = Object.entries(byTingkat)
    .map(([key, kebutuhan]) => ({
      key,
      label: key === 'LAINNYA' ? 'Sesuai Ketentuan Jabatan' : TINGKAT_LABEL[key] || key,
      kebutuhan,
    }))
    .sort((a, b) => b.kebutuhan - a.kebutuhan)
    .slice(0, 6);

  return {
    total: rows.length,
    totalKebutuhan,
    totalInstansi: instansiSet.size,
    maxGaji,
    avgGaji: gajiCount > 0 ? sumGajiMid / gajiCount : 0,
    avgSainganProdi: sainganValidCount > 0 ? sumSainganProdi / sainganValidCount : 0,
    exclusiveCount: byProdiComp.exclusive || 0,
    byProdiComp,
    byJenisFormasi,
    tingkatRows,
    topInstansi,
  };
}

/**
 * Kartu ringkasan tunggal putih bersih (gaya referensi Cadre: strip abu-abu angka utama + baris metadata di bawahnya).
 */
export function UnifiedSummaryCard({ stats, filters, fetchedAt, loading }) {
  if (loading) {
    return (
      <div className="surface animate-pulse p-5">
        <div className="h-20 rounded-lg bg-slate-100" />
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-2.5 w-20 rounded bg-slate-100" />
              <div className="h-4 w-28 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const timeLabel = fetchedAt
    ? new Date(fetchedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB'
    : 'Tersinkron';

  const topMetrics = [
    {
      value: formatNumber(stats.total),
      label: 'FORMASI DITEMUKAN',
    },
    {
      value: formatNumber(stats.totalKebutuhan),
      label: 'ALOKASI KURSI',
    },
    {
      value: formatNumber(stats.exclusiveCount),
      label: 'KHUSUS 1 PRODI (0 SAINGAN)',
    },
    {
      value:
        stats.total > 0
          ? `${stats.avgSainganProdi.toLocaleString('id-ID', { maximumFractionDigits: 1 })}`
          : '0',
      label: 'RATA-RATA SAINGAN PRODI',
    },
    {
      value: stats.maxGaji > 0 ? formatRupiahShort(stats.maxGaji) : '-',
      label: 'ESTIMASI GAJI TERTINGGI',
    },
  ];

  const metaItems = [
    { label: 'INSTANSI TERKAIT', value: `${formatNumber(stats.totalInstansi)} Kementerian/Lembaga` },
    { label: 'FILTER PROGRAM STUDI', value: filters.prodi || 'Semua Program Studi' },
    {
      label: 'JENJANG PENDIDIKAN',
      value: filters.tingkat === 'Semua' ? 'Semua Jenjang' : TINGKAT_LABEL[filters.tingkat] || filters.tingkat,
    },
    { label: 'LOKASI / UNIT KERJA', value: filters.lokasi || filters.instansi || 'Seluruh Indonesia' },
    { label: 'SINKRONISASI DATA', value: timeLabel },
  ];

  return (
    <div className="surface p-5">
      {/* Top gray metric strip */}
      <div className="grid grid-cols-2 gap-y-4 rounded-lg bg-[#f6f7f9] px-5 py-4 sm:grid-cols-5 sm:gap-y-0 sm:divide-x sm:divide-slate-200/80">
        {topMetrics.map((m, idx) => (
          <div key={m.label} className={cx(idx > 0 && 'sm:pl-5', idx < topMetrics.length - 1 && 'sm:pr-3')}>
            <p className="text-xl font-semibold tracking-tight tabular-nums text-slate-900">{m.value}</p>
            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{m.label}</p>
          </div>
        ))}
      </div>

      {/* Bottom metadata row */}
      <div className="mt-4 grid grid-cols-2 gap-4 px-1 sm:grid-cols-5">
        {metaItems.map((item) => (
          <div key={item.label} className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{item.label}</p>
            <p className="mt-1 truncate text-xs font-semibold text-slate-800 sm:text-[13px]" title={item.value}>
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Halaman tab "Statistik & Sebaran" yang bersih dan editorial (tanpa dekorasi berlebihan).
 */
export function StatsOverviewPanel({ stats, loading }) {
  if (loading) {
    return (
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="surface h-64 animate-pulse p-5" />
        ))}
      </div>
    );
  }

  const pcEntries = ['exclusive', 'low', 'medium', 'high'].map((k) => ({
    meta: PRODI_COMPETITION_META[k],
    count: stats.byProdiComp?.[k] || 0,
  }));
  const totalPc = pcEntries.reduce((s, x) => s + x.count, 0) || 1;

  const jfEntries = ['UMUM', 'PAPUA', 'DISABILITAS', 'CUMLAUDE', 'LAINNYA']
    .map((k) => ({ meta: JENIS_FORMASI_META[k], count: stats.byJenisFormasi[k] || 0 }))
    .filter((item) => item.count > 0 || item.meta.key !== 'LAINNYA');
  const totalJf = jfEntries.reduce((s, x) => s + x.count, 0) || 1;

  const maxInst = Math.max(1, ...stats.topInstansi.map((i) => i.kebutuhan));

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {/* Tingkat Saingan Program Studi */}
      <div className="surface p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">PERSAINGAN JURUSAN</p>
        <h3 className="mt-1 text-sm font-semibold text-slate-900">Tingkat Saingan Program Studi</h3>
        <ul className="mt-5 space-y-3.5">
          {pcEntries.map(({ meta, count }) => {
            const pct = stats.total ? Math.round((count / totalPc) * 100) : 0;
            return (
              <li key={meta.key}>
                <div className="mb-1.5 flex items-baseline justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    {meta.label} <span className="text-slate-400">({meta.range})</span>
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {formatNumber(count)} <span className="font-normal text-slate-400">({pct}%)</span>
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-800 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Sebaran Jenis Formasi & Jenjang */}
      <div className="surface p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">KATEGORI KUOTA</p>
        <h3 className="mt-1 text-sm font-semibold text-slate-900">Sebaran Jenis Formasi</h3>
        <ul className="mt-5 divide-y divide-slate-100">
          {jfEntries.map(({ meta, count }) => {
            const pct = stats.total ? ((count / totalJf) * 100).toFixed(1) : '0.0';
            return (
              <li key={meta.key} className="flex items-center justify-between py-2.5 text-xs first:pt-0 last:pb-0">
                <span className="font-medium text-slate-700">{meta.label}</span>
                <span className="tabular-nums">
                  <strong className="font-semibold text-slate-900">{formatNumber(count)}</strong>
                  <span className="ml-1.5 text-slate-400">{pct}%</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Top Instansi */}
      <div className="surface p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">ALOKASI TERBESAR</p>
        <h3 className="mt-1 text-sm font-semibold text-slate-900">Instansi dengan Kursi Terbanyak</h3>
        {stats.topInstansi.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">Tidak ada data</p>
        ) : (
          <ul className="mt-5 space-y-3">
            {stats.topInstansi.map((i) => (
              <li key={i.name}>
                <div className="mb-1 flex justify-between gap-3 text-xs">
                  <span className="truncate font-medium text-slate-700" title={i.name}>
                    {i.name}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-slate-900">
                    {formatNumber(i.kebutuhan)}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-500"
                    style={{ width: `${(i.kebutuhan / maxInst) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
