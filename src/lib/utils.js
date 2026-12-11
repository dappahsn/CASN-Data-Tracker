const nf = new Intl.NumberFormat('id-ID');

export const cx = (...c) => c.filter(Boolean).join(' ');

export const formatNumber = (n) => nf.format(Number(n) || 0);

export function formatRupiah(n) {
  if (n == null || Number(n) <= 0) return '-';
  return `Rp ${nf.format(Math.round(Number(n)))}`;
}

export function formatRupiahShort(n) {
  const num = Number(n);
  if (!num || num <= 0) return '-';
  if (num >= 1_000_000) return `Rp${(num / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`;
  if (num >= 1_000) return `Rp${(num / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 0 })} rb`;
  return `Rp${num}`;
}

export function formatGajiRange(f, { full = false } = {}) {
  const min = f.gajiMin;
  const max = f.gajiMax;
  if (!min && !max) return '-';
  const fmt = full ? formatRupiah : formatRupiahShort;
  if (min && max && min !== max) return `${fmt(min)} – ${fmt(max)}`;
  return fmt(min || max);
}

export function formatUsiaRange(f) {
  if (f.usiaMin == null && f.usiaMax == null) return '-';
  if (f.usiaMin != null && f.usiaMax != null) return `${f.usiaMin} – ${f.usiaMax} thn`;
  return `${f.usiaMin ?? f.usiaMax} thn`;
}

export const PENGADAAN_STYLE = Object.freeze({
  CPNS: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  'PPPK Guru': 'bg-violet-50 text-violet-700 ring-violet-600/20',
  'PPPK Tenaga Kesehatan': 'bg-teal-50 text-teal-700 ring-teal-600/20',
  'PPPK Teknis': 'bg-sky-50 text-sky-700 ring-sky-600/20',
});

export const JENIS_FORMASI_META = Object.freeze({
  UMUM: {
    key: 'UMUM',
    label: 'Umum',
    badge: 'bg-slate-100 text-slate-700 ring-slate-500/20',
    bar: 'bg-slate-800',
  },
  DISABILITAS: {
    key: 'DISABILITAS',
    label: 'Penyandang Disabilitas',
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    bar: 'bg-indigo-500',
  },
  CUMLAUDE: {
    key: 'CUMLAUDE',
    label: 'Lulusan Terbaik',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    bar: 'bg-amber-500',
  },
  PAPUA: {
    key: 'PAPUA',
    label: 'Putra/Putri Papua',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    bar: 'bg-emerald-500',
  },
  LAINNYA: {
    key: 'LAINNYA',
    label: 'Formasi Khusus Lainnya',
    badge: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    bar: 'bg-sky-500',
  },
});

export function classifyJenisFormasi(rawStr = '') {
  const up = String(rawStr).toUpperCase();
  if (up.includes('DISABILITAS')) return 'DISABILITAS';
  if (up.includes('LULUSAN TERBAIK') || up.includes('CUMLAUDE')) return 'CUMLAUDE';
  if (up.includes('PAPUA')) return 'PAPUA';
  if (!up.trim() || up.includes('UMUM')) return 'UMUM';
  return 'LAINNYA';
}

/* ------------------------------------------------------------------ */
/* Analisis Persaingan Program Studi (Prodi Rivals)                    */
/* ------------------------------------------------------------------ */

export const PRODI_COMPETITION_META = Object.freeze({
  exclusive: {
    key: 'exclusive',
    label: 'Khusus 1 Prodi',
    short: '0 Saingan',
    range: '0 prodi lain',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
    bar: 'bg-emerald-500',
    text: 'text-emerald-700',
  },
  low: {
    key: 'low',
    label: 'Minim Saingan',
    short: 'Minim',
    range: '1–2 prodi lain',
    badge: 'bg-teal-50 text-teal-700 ring-teal-600/20',
    dot: 'bg-teal-500',
    bar: 'bg-teal-500',
    text: 'text-teal-700',
  },
  medium: {
    key: 'medium',
    label: 'Serumpun',
    short: 'Serumpun',
    range: '3–9 prodi lain',
    badge: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    dot: 'bg-amber-500',
    bar: 'bg-amber-400',
    text: 'text-amber-700',
  },
  high: {
    key: 'high',
    label: 'Lintas Jurusan',
    short: 'Lintas Prodi',
    range: '≥ 10 prodi lain',
    badge: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    dot: 'bg-rose-500',
    bar: 'bg-rose-500',
    text: 'text-rose-700',
  },
  unknown: {
    key: 'unknown',
    label: 'Sesuai Jabatan',
    short: 'Umum',
    range: 'Tanpa rincian prodi',
    badge: 'bg-slate-100 text-slate-600 ring-slate-500/20',
    dot: 'bg-slate-400',
    bar: 'bg-slate-400',
    text: 'text-slate-600',
  },
});

export function getProdiCompetition(formation) {
  if (formation.isSemuaJurusan) {
    return {
      ...PRODI_COMPETITION_META.high,
      totalProdi: Infinity,
      sainganCount: Infinity,
      displayMain: 'Semua Jurusan',
      displaySub: 'Terbuka lintas prodi',
    };
  }
  const total = formation.totalProdi || 0;
  if (total === 0) {
    return {
      ...PRODI_COMPETITION_META.unknown,
      totalProdi: 0,
      sainganCount: null,
      displayMain: 'Sesuai Jabatan',
      displaySub: formation.groupPendidikan || 'Lihat persyaratan',
    };
  }
  const saingan = Math.max(0, total - 1);
  let meta;
  if (saingan === 0) meta = PRODI_COMPETITION_META.exclusive;
  else if (saingan <= 2) meta = PRODI_COMPETITION_META.low;
  else if (saingan <= 9) meta = PRODI_COMPETITION_META.medium;
  else meta = PRODI_COMPETITION_META.high;

  return {
    ...meta,
    totalProdi: total,
    sainganCount: saingan,
    displayMain: saingan === 0 ? '0 prodi lain' : `${formatNumber(saingan)} prodi lain`,
    displaySub: total === 1 ? 'Eksklusif 1 prodi' : `Total ${formatNumber(total)} prodi diterima`,
  };
}

/**
 * Pemecah string `nama_pendidikan` sesuai logika resmi portal SSCASN BKN:
 * memisahkan berdasarkan `|` atau `/` di luar tanda kurung `(...)`.
 */
export function splitPendidikan(str) {
  if (!str) return [];
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of String(str)) {
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);

    if ((ch === '|' || ch === '/') && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const normUpper = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, ' ');

function splitJenjangJurusan(s) {
  const t = normUpper(s);
  const idx = t.indexOf(' ');
  if (idx === -1) return { jenjang: t, jurusan: '' };
  return { jenjang: t.slice(0, idx), jurusan: t.slice(idx + 1).trim() };
}

export function matchesPendidikanQuery(formation, query) {
  const qNorm = normUpper(query);
  if (!qNorm) return true;

  if (formation.pendidikanUpper.includes(qNorm)) return true;

  const qParts = splitJenjangJurusan(qNorm);
  if (!qParts.jurusan) return false;

  for (const item of formation.prodiUpper) {
    if (item === qNorm) return true;
    const iParts = splitJenjangJurusan(item);
    if (
      iParts.jenjang === qParts.jenjang &&
      (iParts.jurusan === 'SEMUA JURUSAN' || qParts.jurusan === 'SEMUA JURUSAN')
    ) {
      return true;
    }
  }
  return false;
}

export function extractTingkatTags(groupPendidikan = '', namaPendidikan = '') {
  const src = `${groupPendidikan || ''} | ${namaPendidikan || ''}`.toUpperCase();
  const tags = [];
  if (/SLTA|SMA\b|SMK\b|SEDERAJAT/.test(src)) tags.push('SLTA');
  if (/DIPLOMA III|\bD-?III\b|SARJANA MUDA/.test(src)) tags.push('D3');
  if (/DIPLOMA IV|\bD-?IV\b|\bS-?1\b|SARJANA(?!\s+MUDA)/.test(src)) tags.push('S1');
  if (/PROFESI|\bNERS\b|APOTEKER/.test(src)) tags.push('PROFESI');
  if (/\bS-?2\b|MAGISTER|\bSPESIALIS\b/.test(src)) tags.push('S2');
  if (/\bS-?3\b|DOKTOR|SUBSPESIALIS/.test(src)) tags.push('S3');
  return tags;
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Sanitasi sel CSV terhadap serangan Excel Formula / DDE Injection (OWASP CWE-1236).
 * Teks yang diawali karakter formula (`=`, `+`, `-`, `@`, Tab, CR) diberi prefix tanda kutip tunggal `'`.
 */
function escapeSafeCsvCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return /["\n\r;,]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export function exportToCsv(rows, { delimiter = ';', filename } = {}) {
  const safeDelimiter = delimiter === ',' ? ',' : ';';
  const headers = [
    'ID Formasi',
    'Event Seleksi',
    'Kode Jabatan',
    'Nama Jabatan',
    'Instansi',
    'Jenis Pengadaan',
    'Jenis Formasi',
    'Lokasi Penempatan',
    'Kelompok Pendidikan',
    'Total Prodi Diterima',
    'Jumlah Saingan Prodi',
    'Kategori Saingan Prodi',
    'Kualifikasi Pendidikan',
    'Jumlah Kebutuhan',
    'Usia Min',
    'Usia Max',
    'Penghasilan Minimum',
    'Penghasilan Maksimum',
  ];

  const lines = rows.map((f) => {
    const pc = getProdiCompetition(f);
    return [
      f.id,
      f.namaEvent,
      f.jabatanKode,
      f.jabatan,
      f.instansi,
      f.pengadaan,
      f.jenisFormasi,
      f.lokasiFormasi,
      f.groupPendidikan || '',
      f.isSemuaJurusan ? 'Semua Jurusan' : f.totalProdi || '',
      f.isSemuaJurusan ? 'Semua Jurusan' : pc.sainganCount ?? '',
      pc.label,
      f.namaPendidikan || '',
      f.kebutuhan,
      f.usiaMin ?? '',
      f.usiaMax ?? '',
      f.gajiMin ?? '',
      f.gajiMax ?? '',
    ]
      .map(escapeSafeCsvCell)
      .join(safeDelimiter);
  });

  const csv = '\uFEFF' + [headers.map(escapeSafeCsvCell).join(safeDelimiter), ...lines].join('\r\n');
  const stamp = new Date().toISOString().slice(0, 10);
  const safeName = String(filename || `daftar-formasi-sscasn-${stamp}.csv`).replace(/[^a-zA-Z0-9._-]/g, '_');
  downloadFile(csv, safeName, 'text/csv;charset=utf-8');
}

export function exportPelamarCsv(rows, { delimiter = ';', filename } = {}) {
  const safeDelimiter = delimiter === ',' ? ',' : ';';
  const headers = [
    'No',
    'Instansi',
    'Jumlah Formasi',
    'Total Kuota Kursi',
    'Pelamar',
    'Submit',
    'Belum Submit',
    'Persentase Submit (%)',
    'Rasio Pelamar per Kursi',
    'Rasio Submit per Kursi',
    'Kategori Keketatan',
  ];

  const lines = rows.map((r, idx) =>
    [
      idx + 1,
      r.instansi,
      r.jumlahFormasi ?? 0,
      r.totalKursi ?? 0,
      r.pelamar ?? 0,
      r.submit ?? 0,
      r.belumSubmit ?? 0,
      Number.isFinite(r.submitRatePct) ? r.submitRatePct.toFixed(1) : '0.0',
      Number.isFinite(r.rasioPelamar) ? `1:${r.rasioPelamar.toFixed(1)}` : '-',
      Number.isFinite(r.rasioSubmit) ? `1:${r.rasioSubmit.toFixed(1)}` : '-',
      r.competition?.label || '',
    ]
      .map(escapeSafeCsvCell)
      .join(safeDelimiter),
  );

  const csv = '\uFEFF' + [headers.map(escapeSafeCsvCell).join(safeDelimiter), ...lines].join('\r\n');
  const stamp = new Date().toISOString().slice(0, 10);
  const safeName = String(filename || `pelamar-submit-instansi-casn-${stamp}.csv`).replace(/[^a-zA-Z0-9._-]/g, '_');
  downloadFile(csv, safeName, 'text/csv;charset=utf-8');
}
