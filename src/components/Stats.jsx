import { Armchair, BarChart3, Briefcase, GraduationCap, PieChart, Users, Wallet } from 'lucide-react';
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
    .slice(0, 5);

  const tingkatRows = Object.entries(byTingkat)
    .map(([key, kebutuhan]) => ({
      key,
      label: key === 'LAINNYA' ? 'Sesuai Ketentuan Jabatan' : TINGKAT_LABEL[key] || key,
      kebutuhan,
    }))
    .sort((a, b) => b.kebutuhan - a.kebutuhan)
    .slice(0, 5);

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

function Kpi({ icon: Icon, label, value, sub, accent }) {
  return (
    <div className="card relative overflow-hidden p-4">
      <div className={cx('absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-10', accent)} />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-1.5 truncate text-2xl font-extrabold tabular-nums text-slate-900 sm:text-[1.7rem]">
            {value}
          </p>
        </div>
        <div className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm', accent)}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {sub && <p className="mt-1 truncate text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

export function KpiCards({ stats, loading }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card animate-pulse p-4">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="mt-3 h-7 w-20 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Kpi
        icon={Briefcase}
        label="Formasi Ditemukan"
        value={formatNumber(stats.total)}
        sub={`${formatNumber(stats.totalInstansi)} Kementerian / Lembaga`}
        accent="bg-navy-700"
      />
      <Kpi
        icon={Armchair}
        label="Total Kebutuhan"
        value={formatNumber(stats.totalKebutuhan)}
        sub="Total alokasi kursi dibuka"
        accent="bg-sky-600"
      />
      <Kpi
        icon={Users}
        label="Rata-Rata Saingan Prodi"
        value={
          stats.total > 0
            ? `${stats.avgSainganProdi.toLocaleString('id-ID', { maximumFractionDigits: 1 })} prodi`
            : '0 prodi'
        }
        sub={`${formatNumber(stats.exclusiveCount)} formasi khusus 1 prodi (0 saingan)`}
        accent="bg-violet-600"
      />
      <Kpi
        icon={Wallet}
        label="Gaji Tertinggi"
        value={stats.maxGaji > 0 ? formatRupiahShort(stats.maxGaji) : '-'}
        sub={stats.avgGaji > 0 ? `Rata-rata estimasi ${formatRupiahShort(stats.avgGaji)}` : 'Estimasi penghasilan belum dicantumkan'}
        accent="bg-emerald-600"
      />
    </div>
  );
}

export function StatsVisualization({ stats, loading }) {
  if (loading) {
    return (
      <div className="grid gap-3 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card h-48 animate-pulse p-4">
            <div className="h-3 w-32 rounded bg-slate-200" />
            <div className="mt-6 space-y-3">
              <div className="h-3 rounded bg-slate-100" />
              <div className="h-3 w-4/5 rounded bg-slate-100" />
              <div className="h-3 w-3/5 rounded bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const pcEntries = ['exclusive', 'low', 'medium', 'high']
    .map((k) => ({ meta: PRODI_COMPETITION_META[k], count: stats.byProdiComp?.[k] || 0 }));
  const totalPc = pcEntries.reduce((s, x) => s + x.count, 0) || 1;

  const jfEntries = ['UMUM', 'PAPUA', 'DISABILITAS', 'CUMLAUDE', 'LAINNYA']
    .map((k) => ({ meta: JENIS_FORMASI_META[k], count: stats.byJenisFormasi[k] || 0 }))
    .filter((item) => item.count > 0 || item.meta.key !== 'LAINNYA');

  const totalJf = jfEntries.reduce((s, x) => s + x.count, 0) || 1;
  const maxInst = Math.max(1, ...stats.topInstansi.map((i) => i.kebutuhan));

  return (
    <div className="grid gap-3 lg:grid-cols-3">
      {/* Distribusi Saingan Program Studi */}
      <div className="card p-4">
        <div className="mb-3 flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-navy-600" />
          <h3 className="text-sm font-bold text-slate-800">Tingkat Saingan Program Studi</h3>
        </div>
        <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
          {pcEntries.map(({ meta, count }) =>
            count > 0 ? (
              <div
                key={meta.key}
                className={cx('h-full transition-all duration-500', meta.bar)}
                style={{ width: `${Math.max((count / totalPc) * 100, 1.5)}%` }}
                title={`${meta.label} (${meta.range}): ${formatNumber(count)}`}
              />
            ) : null,
          )}
        </div>
        <ul className="mt-3.5 space-y-2">
          {pcEntries.map(({ meta, count }) => (
            <li key={meta.key} className="flex items-center justify-between text-xs sm:text-sm">
              <span className="flex items-center gap-2">
                <span className={cx('h-2.5 w-2.5 rounded-sm', meta.bar)} />
                <span className="font-medium text-slate-700">{meta.label}</span>
                <span className="text-[11px] text-slate-400">({meta.range})</span>
              </span>
              <span className="tabular-nums">
                <span className="font-bold text-slate-900">{formatNumber(count)}</span>
                <span className="ml-1 text-xs text-slate-400">
                  ({stats.total ? Math.round((count / totalPc) * 100) : 0}%)
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Sebaran Jenis Formasi */}
      <div className="card p-4">
        <div className="mb-3 flex items-center gap-2">
          <PieChart className="h-4 w-4 text-navy-600" />
          <h3 className="text-sm font-bold text-slate-800">Sebaran Jenis Formasi</h3>
        </div>
        <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
          {jfEntries.map(({ meta, count }) =>
            count > 0 ? (
              <div
                key={meta.key}
                className={cx('h-full transition-all duration-500', meta.bar)}
                style={{ width: `${Math.max((count / totalJf) * 100, 1.5)}%` }}
                title={`${meta.label}: ${formatNumber(count)}`}
              />
            ) : null,
          )}
        </div>
        <ul className="mt-3.5 space-y-2">
          {jfEntries.map(({ meta, count }) => (
            <li key={meta.key} className="flex items-center justify-between text-xs sm:text-sm">
              <span className="flex items-center gap-2">
                <span className={cx('h-2.5 w-2.5 rounded-sm', meta.bar)} />
                <span className="font-medium text-slate-700">{meta.label}</span>
              </span>
              <span className="tabular-nums">
                <span className="font-bold text-slate-900">{formatNumber(count)}</span>
                <span className="ml-1 text-xs text-slate-400">
                  ({stats.total ? Math.round((count / totalJf) * 100) : 0}%)
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Top 5 Instansi */}
      <div className="card p-4">
        <div className="mb-3 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-navy-600" />
          <h3 className="text-sm font-bold text-slate-800">Top 5 Instansi (Kebutuhan Kursi)</h3>
        </div>
        {stats.topInstansi.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">Tidak ada data</p>
        ) : (
          <ul className="space-y-2.5">
            {stats.topInstansi.map((i) => (
              <li key={i.name}>
                <div className="mb-1 flex justify-between gap-2 text-xs">
                  <span className="truncate font-semibold text-slate-700" title={i.name}>
                    {i.name}
                  </span>
                  <span className="shrink-0 tabular-nums text-slate-500">{formatNumber(i.kebutuhan)} kursi</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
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
