// Klien frontend ke backend gateway internal (/api/sscasn/*) dengan validasi ID & timeout aman
import { getInstansiLogoUrl } from '../data/references';
import { classifyJenisFormasi, extractTingkatTags, splitPendidikan } from './utils';

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const CLIENT_TIMEOUT_MS = 30_000;

function assertValidId(value, label) {
  if (typeof value !== 'string' || !SAFE_ID_RE.test(value)) {
    throw new Error(`Parameter ${label} tidak valid.`);
  }
}

function withTimeoutSignal(outerSignal, timeoutMs = CLIENT_TIMEOUT_MS) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  if (!outerSignal) return timeoutSignal;
  if (typeof AbortSignal.any === 'function') {
    return AbortSignal.any([outerSignal, timeoutSignal]);
  }
  return outerSignal;
}

export function normalizeLiveFormation(raw) {
  const rawProdi = splitPendidikan(raw.nama_pendidikan);
  const seenProdi = new Set();
  const prodiList = [];
  const prodiUpper = [];

  for (let i = 0; i < rawProdi.length; i++) {
    const p = rawProdi[i];
    const up = p.toUpperCase().replace(/\s+/g, ' ');
    if (up && !seenProdi.has(up)) {
      seenProdi.add(up);
      prodiList.push(p);
      prodiUpper.push(up);
    }
  }

  const isSemuaJurusan = prodiUpper.some((p) => p.includes('SEMUA JURUSAN'));
  const totalProdi = prodiList.length;
  const sainganProdi = isSemuaJurusan ? 9999 : totalProdi > 0 ? totalProdi - 1 : null;

  const lokasiParts = String(raw.lokasi_formasi || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  const unitDisplay =
    lokasiParts.length > 1 && lokasiParts[0].toLowerCase() === String(raw.instansi || '').toLowerCase()
      ? lokasiParts.slice(1).join(' · ')
      : lokasiParts.join(' · ') || '-';

  const jenisFormasiTag = classifyJenisFormasi(raw.jenis_formasi);

  return {
    id: String(raw.id || ''),
    eventId: String(raw.event_id || ''),
    namaEvent: String(raw.nama_event || ''),
    rekrutmenId: String(raw.rekrutmen_id || ''),
    instansi: String(raw.instansi || '-'),
    instansiLower: String(raw.instansi || '').toLowerCase(),
    logoUrl: getInstansiLogoUrl(raw.instansi, raw.nama_event),
    pengadaan: String(raw.jenis_pengadaan || 'CPNS'),
    jenisFormasi: String(raw.jenis_formasi || 'UMUM'),
    jenisFormasiTag,
    isDisabilitas: String(raw.is_disabilitas) === '1' || jenisFormasiTag === 'DISABILITAS',
    periode: raw.periode ?? null,
    jabatanKode: String(raw.jabatan_kode || ''),
    jabatan: String(raw.nama_jabatan || '-'),
    groupPendidikan: String(raw.group_pendidikan || ''),
    namaPendidikan: String(raw.nama_pendidikan || ''),
    pendidikanUpper: String(raw.nama_pendidikan || '').toUpperCase().replace(/\s+/g, ' '),
    prodiList,
    prodiUpper,
    isSemuaJurusan,
    totalProdi,
    sainganProdi,
    tingkatTags: extractTingkatTags(raw.group_pendidikan, raw.nama_pendidikan),
    lokasiFormasi: String(raw.lokasi_formasi || '-'),
    unitKerja: unitDisplay,
    lokasiLower: String(raw.lokasi_formasi || '').toLowerCase(),
    kebutuhan: Number(raw.jumlah) || 0,
    usiaMin: raw.usia_min != null ? Number(raw.usia_min) : null,
    usiaMax: raw.usia_max != null ? Number(raw.usia_max) : null,
    gajiMin: raw.penghasilan_min != null ? Number(raw.penghasilan_min) : null,
    gajiMax: raw.penghasilan_max != null ? Number(raw.penghasilan_max) : null,
    isButuhStr: String(raw.is_butuh_str) === '1',
    searchText: `${raw.nama_jabatan || ''} ${raw.jabatan_kode || ''} ${raw.instansi || ''} ${raw.lokasi_formasi || ''}`.toLowerCase(),
  };
}

export async function fetchOfficialEvents({ refresh = false, signal } = {}) {
  const res = await fetch(`/api/sscasn/events${refresh ? '?refresh=1' : ''}`, {
    headers: { Accept: 'application/json' },
    signal: withTimeoutSignal(signal),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.error) {
    throw new Error(json?.message || `Gagal memuat daftar event SSCASN (HTTP ${res.status})`);
  }
  return { events: json.data || [], fetchedAt: json.fetchedAt };
}

export async function fetchOfficialFormasi(eventId, { refresh = false, signal } = {}) {
  assertValidId(eventId, 'event');
  const res = await fetch(
    `/api/sscasn/formasi/${encodeURIComponent(eventId)}${refresh ? '?refresh=1' : ''}`,
    {
      headers: { Accept: 'application/json' },
      signal: withTimeoutSignal(signal),
    },
  );
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.error || !Array.isArray(json.data)) {
    throw new Error(json?.message || `Gagal memuat daftar formasi SSCASN (HTTP ${res.status})`);
  }
  return {
    items: json.data.map(normalizeLiveFormation),
    fetchedAt: json.fetchedAt,
  };
}

export async function fetchOfficialFormationDetail(eventId, formationId, { signal } = {}) {
  assertValidId(eventId, 'event');
  assertValidId(formationId, 'formasi');
  const res = await fetch(
    `/api/sscasn/detail/${encodeURIComponent(eventId)}/${encodeURIComponent(formationId)}`,
    {
      headers: { Accept: 'application/json' },
      signal: withTimeoutSignal(signal, CLIENT_TIMEOUT_MS),
    },
  );
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.error || !json.data) {
    throw new Error(json?.message || `Gagal memuat detail formasi (HTTP ${res.status})`);
  }
  return json.data;
}
