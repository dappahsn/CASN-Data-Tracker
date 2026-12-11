// Referensi konstanta & pemetaan logo resmi sesuai portal https://sscasn.bkn.go.id/daftar-formasi/

export const SSCASN_PORTAL_URL = 'https://sscasn.bkn.go.id/';
export const SSCASN_FORMASI_URL = 'https://sscasn.bkn.go.id/daftar-formasi/';
export const SSCASN_DAFTAR_URL = 'https://daftar-sscasn.bkn.go.id/login';

export const PENGADAAN_OPTIONS = [
  'Semua',
  'CPNS',
  'PPPK Guru',
  'PPPK Teknis',
  'PPPK Tenaga Kesehatan',
];

export const TINGKAT_OPTIONS = [
  { value: 'Semua', label: 'Semua Tingkat Pendidikan' },
  { value: 'SLTA', label: 'SLTA / SMA / SMK / Sederajat' },
  { value: 'D3', label: 'Diploma III (D-III)' },
  { value: 'S1', label: 'Diploma IV / S-1 (Sarjana)' },
  { value: 'PROFESI', label: 'Profesi' },
  { value: 'S2', label: 'S-2 (Magister / Spesialis)' },
  { value: 'S3', label: 'S-3 (Doktor / Subspesialis)' },
];

export const TINGKAT_LABEL = Object.fromEntries(TINGKAT_OPTIONS.map((t) => [t.value, t.label]));

export const MAX_PRODI_OPTIONS = [
  { value: 0, label: 'Semua Jumlah Jurusan' },
  { value: 1, label: 'Khusus 1 Prodi (0 prodi saingan)' },
  { value: 3, label: 'Maks. 3 Prodi (≤ 2 prodi saingan)' },
  { value: 5, label: 'Maks. 5 Prodi (≤ 4 prodi saingan)' },
  { value: 10, label: 'Maks. 10 Prodi (≤ 9 prodi saingan)' },
];

export const SORT_OPTIONS = [
  { value: 'saingan_asc', label: 'Peluang Terbesar (Minim Saingan)', hint: '0 saingan (khusus 1 jurusan) di urutan teratas' },
  { value: 'instansi_rasio_asc', label: 'Instansi Terlonggar (Rasio Submit Terendah)', hint: 'Instansi dengan rasio submit per kursi paling longgar' },
  { value: 'instansi_rasio_desc', label: 'Instansi Terketat (Rasio Submit Tertinggi)', hint: 'Instansi dengan rasio submit per kursi paling ketat' },
  { value: 'kebutuhan', label: 'Kebutuhan Terbanyak', hint: 'Jumlah kursi / alokasi tertinggi' },
  { value: 'gaji_desc', label: 'Estimasi Gaji Tertinggi', hint: 'Batas atas penghasilan tertinggi' },
  { value: 'gaji_asc', label: 'Estimasi Gaji Terendah', hint: 'Batas bawah penghasilan terendah' },
  { value: 'saingan_desc', label: 'Saingan Prodi Terbanyak', hint: 'Formasi lintas jurusan terbanyak' },
  { value: 'jabatan_asc', label: 'Nama Jabatan (A – Z)', hint: 'Urutan abjad nama jabatan' },
];

// Pemetaan logo instansi resmi dari https://sscasn.bkn.go.id/_astro/logos.CnnXZVhS.js
const LOGO_GENERAL = [
  { match: 'pendidikan tinggi', file: 'pancasila.webp' },
  { match: 'dalam negeri', file: 'logokemendagri.webp' },
  { match: 'keuangan', file: 'logo_kemenkeu.webp' },
  { match: 'pertahanan', file: 'logo_kemhan.webp' },
  { match: 'kepegawaian negara', file: 'logo_bkn.webp' },
  { match: 'siber dan sandi', file: 'logo_bssn.webp' },
  { match: 'koperasi', file: 'logo_kemenkop.webp' },
  { match: 'pendayagunaan aparatur', file: 'logo_kemenpanrb.webp' },
  { match: 'komunikasi dan digital', file: 'logo_komdigi.webp' },
  { match: 'sekretariat negara', file: 'logo_setneg.webp' },
  { match: 'kementerian sosial', file: 'logo_kemensos.webp' },
];

const LOGO_NASIONAL_2026 = [
  { match: 'badan pengawasan keuangan dan pembangunan', file: 'logo_badan_pengawasan_keuangan_dan_pembangunan_bpkp.webp' },
  { match: 'badan pemeriksa keuangan', file: 'logo_badan_pemeriksa_keuangan_bpk.webp' },
  { match: 'badan gizi nasional', file: 'logo_badan_gizi_nasional_bgn.webp' },
  { match: 'badan intelijen negara', file: 'logo_badan_intelijen_negara_bin.webp' },
  { match: 'badan pusat statistik', file: 'logo_badan_pusat_statistik_bps.webp' },
  { match: 'badan siber dan sandi negara', file: 'logo_badan_siber_dan_sandi_negara_bssn.webp' },
  { match: 'kejaksaan republik indonesia', file: 'logo_kejaksaan_agung_kejagung.webp' },
  { match: 'kementerian agama', file: 'logo_kementerian_agama_kemenag.webp' },
  { match: 'kementerian hak asasi manusia', file: 'logo_kementerian_hak_asasi_manusia_kemenham.webp' },
  { match: 'kementerian hukum', file: 'logo_kementerian_hukum_kemenkum.webp' },
  { match: 'kementerian imigrasi dan pemasyarakatan', file: 'logo_kementerian_imigrasi_dan_pemasyarakatan_kemenimipas.webp' },
  { match: 'kementerian kehutanan', file: 'logo_kementerian_kehutanan_kemenhut.webp' },
  { match: 'kementerian kelautan dan perikanan', file: 'logo_kementerian_kelautan_dan_perikanan_kkp.webp' },
  { match: 'kementerian kependudukan dan pembangunan keluarga', file: 'logo_kementerian_kependudukan_dan_pembangunan_keluarga_kemendukbangga.webp' },
  { match: 'kementerian kesehatan', file: 'logo_kementerian_kesehatan_kemenkes.webp' },
  { match: 'kementerian keuangan', file: 'logo_kementerian_keuangan_kemenkeu.webp' },
  { match: 'kementerian koperasi', file: 'logo_kementerian_koperasi_kemenkop.webp' },
  { match: 'kementerian luar negeri', file: 'logo_kementerian_luar_negeri_kemlu.webp' },
  { match: 'kementerian pemuda dan olahraga', file: 'logo_kementerian_pemuda_dan_olahraga_kemenpora.webp' },
  { match: 'kementerian pendidikan dasar dan menengah', file: 'logo_kementerian_pendidikan_dasar_dan_menengah_kemendikdasmen.webp' },
  { match: 'kementerian pendidikan tinggi, sains, dan teknologi', file: 'logo_kementerian_pendidikan_tinggi_sains_dan_teknologi_kemdiktisaintek.webp' },
  { match: 'kementerian pertanian', file: 'logo_kementerian_pertanian_kementan.webp' },
  { match: 'kepolisian negara', file: 'logo_kepolisian_negara_republik_indonesia_polri.webp' },
  { match: 'mahkamah agung ri', file: 'logo_mahkamah_agung_ma.webp' },
];

export function getInstansiLogoUrl(instansi = '', namaEvent = '') {
  const lower = String(instansi).toLowerCase();
  if (/casn nasional|phtc/i.test(namaEvent)) {
    const found = LOGO_NASIONAL_2026.find((item) => lower.includes(item.match));
    return found
      ? `https://sscasn.bkn.go.id/assets/logo/casn_phtc_2026/${found.file}`
      : 'https://sscasn.bkn.go.id/assets/logo/pancasila.webp';
  }
  const found = LOGO_GENERAL.find((item) => lower.includes(item.match));
  return `https://sscasn.bkn.go.id/assets/logo/${found?.file ?? 'pancasila.webp'}`;
}
