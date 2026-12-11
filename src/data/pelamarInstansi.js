// Data resmi Pelamar & Submit per Instansi (BKN) dipadukan dinamis dengan jumlah formasi & kuota kursi live.
import { getInstansiLogoUrl } from './references';

export const PELAMAR_INSTANSI_UPDATED_AT = '11 Desember 2026 Pukul 12.30 WIB';
export const PELAMAR_INSTANSI_SHORT_DATE = '11 Des 2026, 12.30 WIB';

export const PELAMAR_INSTANSI_DATA = Object.freeze([
  { instansi: 'Kementerian Luar Negeri', pelamar: 4167, submit: 1238 },
  { instansi: 'Kementerian Keuangan', pelamar: 25610, submit: 12391 },
  { instansi: 'Kementerian Pertanian', pelamar: 64088, submit: 31117 },
  { instansi: 'Kementerian Kesehatan', pelamar: 27923, submit: 12190 },
  { instansi: 'Kementerian Agama', pelamar: 20514, submit: 10441 },
  { instansi: 'Kementerian Kelautan dan Perikanan', pelamar: 32731, submit: 16144 },
  { instansi: 'Kementerian Hak Asasi Manusia', pelamar: 91746, submit: 49375 },
  { instansi: 'Kementerian Imigrasi dan Pemasyarakatan', pelamar: 156041, submit: 75737 },
  { instansi: 'Kementerian Pendidikan Tinggi, Sains, dan Teknologi', pelamar: 25658, submit: 8258 },
  { instansi: 'Kementerian Koperasi', pelamar: 40428, submit: 21095 },
  { instansi: 'Kementerian Kehutanan', pelamar: 188965, submit: 93205 },
  { instansi: 'Kementerian Pendidikan Dasar dan Menengah', pelamar: 51824, submit: 17266 },
  { instansi: 'Kementerian Hukum', pelamar: 114905, submit: 62116 },
  { instansi: 'Kejaksaan Republik Indonesia', pelamar: 5597, submit: 1401 },
  { instansi: 'Badan Intelijen Negara', pelamar: 4750, submit: 784 },
  { instansi: 'Mahkamah Agung RI', pelamar: 51595, submit: 13292 },
  { instansi: 'Badan Pemeriksa Keuangan', pelamar: 35980, submit: 15032 },
  { instansi: 'Badan Siber dan Sandi Negara', pelamar: 19605, submit: 3344 },
  { instansi: 'Badan Pusat Statistik', pelamar: 88167, submit: 42152 },
  {
    instansi:
      'Kementerian Kependudukan Dan Pembangunan Keluarga/Badan Kependudukan Dan Keluarga Berencana Nasional',
    pelamar: 12257,
    submit: 4736,
  },
  { instansi: 'Badan Pengawasan Keuangan dan Pembangunan', pelamar: 51390, submit: 26053 },
  { instansi: 'Kepolisian Negara', pelamar: 12667, submit: 4192 },
  { instansi: 'Badan Gizi Nasional', pelamar: 44208, submit: 17680 },
]);

export function formatRatio(ratio) {
  if (!Number.isFinite(ratio)) return '-';
  return `1 : ${ratio.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
}

export function classifyInstansiRatio(rasioSubmit) {
  if (!Number.isFinite(rasioSubmit)) {
    return {
      key: 'unknown',
      label: 'Belum Terpetakan',
      tone: 'neutral',
      dot: 'bg-slate-400',
      badge: 'border-slate-200 bg-slate-50 text-slate-600',
    };
  }
  if (rasioSubmit < 5) {
    return {
      key: 'low',
      label: 'Peluang Besar',
      tone: 'green',
      dot: 'bg-emerald-500',
      badge: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    };
  }
  if (rasioSubmit <= 20) {
    return {
      key: 'medium',
      label: 'Persaingan Sedang',
      tone: 'amber',
      dot: 'bg-amber-500',
      badge: 'border-amber-200 bg-amber-50 text-amber-700',
    };
  }
  return {
    key: 'high',
    label: 'Sangat Ketat',
    tone: 'red',
    dot: 'bg-rose-500',
    badge: 'border-rose-200 bg-rose-50 text-rose-700',
  };
}

export function buildInstansiPelamarStats(formations = [], activeEventName = '') {
  const liveMap = new Map();
  for (let i = 0; i < formations.length; i++) {
    const f = formations[i];
    const key = f.instansiLower || String(f.instansi || '').toLowerCase();
    if (!key) continue;
    let agg = liveMap.get(key);
    if (!agg) {
      agg = { jumlahFormasi: 0, totalKursi: 0, logoUrl: f.logoUrl };
      liveMap.set(key, agg);
    }
    agg.jumlahFormasi += 1;
    agg.totalKursi += Number(f.kebutuhan) || 0;
  }

  let matchedInstansi = 0;
  let totalFormasi = 0;
  let totalKursi = 0;
  let totalPelamar = 0;
  let totalSubmit = 0;

  const byInstansiLower = new Map();
  const rows = PELAMAR_INSTANSI_DATA.map((item, idx) => {
    const instansiLower = item.instansi.toLowerCase();
    const live = liveMap.get(instansiLower);
    const jumlahFormasi = live?.jumlahFormasi || 0;
    const kursi = live?.totalKursi || 0;
    const belumSubmit = Math.max(0, item.pelamar - item.submit);
    const submitRatePct = item.pelamar > 0 ? (item.submit / item.pelamar) * 100 : 0;
    const rasioPelamar = kursi > 0 ? item.pelamar / kursi : null;
    const rasioSubmit = kursi > 0 ? item.submit / kursi : null;
    const competition = classifyInstansiRatio(rasioSubmit);

    if (live && kursi > 0) matchedInstansi += 1;
    totalFormasi += jumlahFormasi;
    totalKursi += kursi;
    totalPelamar += item.pelamar;
    totalSubmit += item.submit;

    const row = {
      no: idx + 1,
      instansi: item.instansi,
      instansiLower,
      logoUrl:
        live?.logoUrl || getInstansiLogoUrl(item.instansi, activeEventName || 'Seleksi CASN Nasional 2026'),
      pelamar: item.pelamar,
      submit: item.submit,
      belumSubmit,
      submitRatePct,
      jumlahFormasi,
      totalKursi: kursi,
      rasioPelamar,
      rasioSubmit,
      competition,
    };

    if (row.totalKursi > 0) {
      byInstansiLower.set(instansiLower, row);
    }
    return row;
  });

  return {
    rows,
    byInstansiLower,
    totals: {
      totalInstansi: rows.length,
      matchedInstansi,
      totalFormasi,
      totalKursi,
      totalPelamar,
      totalSubmit,
      avgSubmitRatePct: totalPelamar > 0 ? (totalSubmit / totalPelamar) * 100 : 0,
      overallRasioSubmit: totalKursi > 0 ? totalSubmit / totalKursi : null,
      overallRasioPelamar: totalKursi > 0 ? totalPelamar / totalKursi : null,
    },
  };
}
