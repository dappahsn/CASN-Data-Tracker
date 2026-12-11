import { useEffect, useState } from 'react';
import {
  Armchair,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Columns2,
  ExternalLink,
  FileText,
  GraduationCap,
  Heart,
  Loader2,
  MapPin,
  Search,
  Users,
  Wallet,
} from 'lucide-react';
import { PELAMAR_INSTANSI_SHORT_DATE, formatRatio } from '../data/pelamarInstansi';
import { SSCASN_DAFTAR_URL, SSCASN_FORMASI_URL } from '../data/references';
import { useFormationDetail } from '../hooks/useFormationDetail';
import { cx, formatGajiRange, formatNumber, formatUsiaRange, getProdiCompetition } from '../lib/utils';
import SafeFormattedText from './SafeFormattedText';
import { JenisFormasiBadge, Modal, PengadaanBadge, ProdiCompetitionBadge, TagPill } from './ui';

const PRODI_PREVIEW_LIMIT = 20;

function StatBox({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-[#fafafb] p-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="mt-0.5 text-sm font-semibold leading-snug text-slate-900">{value}</p>
      </div>
    </div>
  );
}

export default function DetailModal({
  formation: f,
  activeProdiQuery = '',
  instansiPelamarMap,
  onClose,
  isWatched,
  onToggleWatch,
  compareSlot,
  onSetCompareSlot,
  onOpenCompare,
}) {
  const [prodiSearch, setProdiSearch] = useState('');
  const [showAllProdi, setShowAllProdi] = useState(false);

  useEffect(() => {
    setProdiSearch('');
    setShowAllProdi(false);
  }, [f?.id]);

  const { data: detail, loading } = useFormationDetail(f, Boolean(f));

  if (!f) return null;

  const watched = isWatched(f.id);
  const slot = compareSlot(f.id);
  const instStat = instansiPelamarMap?.get(f.instansiLower);
  const isRegistrationOpen = /casn nasional/i.test(f.namaEvent);
  const jobdesc = detail?.jobdesc || '';
  const persyaratan = detail?.persyaratan || [];
  const pc = getProdiCompetition(f);

  const qActive = activeProdiQuery.trim().toLowerCase();
  const prodiList = f.prodiList || [];
  const userMatchedProdi = qActive ? prodiList.filter((p) => p.toLowerCase().includes(qActive)) : [];
  const rivalProdiBase =
    qActive && userMatchedProdi.length > 0
      ? prodiList.filter((p) => !p.toLowerCase().includes(qActive))
      : prodiList;

  const qModal = prodiSearch.trim().toLowerCase();
  const filteredProdi = qModal
    ? rivalProdiBase.filter((p) => p.toLowerCase().includes(qModal))
    : rivalProdiBase;
  const displayedProdi = showAllProdi || qModal ? filteredProdi : filteredProdi.slice(0, PRODI_PREVIEW_LIMIT);
  const prodiPerKursi =
    f.kebutuhan > 0 && f.totalProdi > 0
      ? (f.totalProdi / f.kebutuhan).toLocaleString('id-ID', { maximumFractionDigits: 1 })
      : null;

  return (
    <Modal
      open={Boolean(f)}
      onClose={onClose}
      size="lg"
      logoUrl={f.logoUrl}
      title={f.jabatan}
      subtitle={f.instansi}
      footer={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleWatch(f)}
            className={cx(
              'btn-outline py-1.5 text-xs',
              watched && 'border-slate-300 bg-slate-100 text-slate-900',
            )}
          >
            <Heart className={cx('h-3.5 w-3.5', watched ? 'fill-rose-500 text-rose-500' : 'text-slate-400')} />
            {watched ? 'Tersimpan' : 'Wishlist'}
          </button>

          <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white text-xs font-semibold">
            <span className="border-r border-slate-200 bg-[#fafafa] px-2.5 py-1.5 text-slate-500">Bandingkan:</span>
            <button
              type="button"
              onClick={() => onSetCompareSlot('left', f)}
              className={cx(
                'px-2.5 py-1.5 transition',
                slot === 'left' ? 'bg-zinc-900 text-white' : 'text-slate-700 hover:bg-slate-50',
              )}
            >
              {slot === 'left' ? '✓ Slot Kiri' : 'Taruh Kiri'}
            </button>
            <button
              type="button"
              onClick={() => onSetCompareSlot('right', f)}
              className={cx(
                'border-l border-slate-200 px-2.5 py-1.5 transition',
                slot === 'right' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-50',
              )}
            >
              {slot === 'right' ? '✓ Slot Kanan' : 'Taruh Kanan'}
            </button>
          </div>

          {slot && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCompare();
              }}
              className="btn-outline border-blue-200 bg-blue-50/60 py-1.5 text-xs text-blue-700 hover:bg-blue-50"
            >
              <Columns2 className="h-3.5 w-3.5" /> Buka Layar Kiri–Kanan
            </button>
          )}

          {isRegistrationOpen ? (
            <a
              href={SSCASN_DAFTAR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-dark ml-auto py-1.5 text-xs"
            >
              Daftar di SSCASN <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <a
              href={SSCASN_FORMASI_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline ml-auto py-1.5 text-xs"
            >
              Portal SSCASN <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      }
    >
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center gap-1.5">
          {f.namaEvent && <TagPill tone="neutral">{f.namaEvent}</TagPill>}
          <PengadaanBadge value={f.pengadaan} />
          <JenisFormasiBadge value={f.jenisFormasi} showUmum />
          {f.jabatanKode && <TagPill tone="subtle">Kode: {f.jabatanKode}</TagPill>}
          {!isRegistrationOpen && <TagPill tone="subtle">Pendaftaran Telah Selesai</TagPill>}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <StatBox icon={Armchair} label="Kebutuhan" value={`${formatNumber(f.kebutuhan)} orang`} />
          <StatBox icon={Briefcase} label="Jenis Formasi" value={f.jenisFormasi} />
          <StatBox icon={CalendarDays} label="Rentang Usia" value={formatUsiaRange(f)} />
          <StatBox icon={Wallet} label="Estimasi Gaji" value={formatGajiRange(f, { full: true })} />
        </div>

        {instStat && (
          <section className="rounded-xl border border-slate-200/90 bg-[#fafafb] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Statistik Pelamar Tingkat Instansi
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Data BKN hingga {PELAMAR_INSTANSI_SHORT_DATE}
                </p>
              </div>
              <span
                className={cx(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums',
                  instStat.competition.badge,
                )}
              >
                <span className={cx('h-1.5 w-1.5 rounded-full', instStat.competition.dot)} />
                {formatRatio(instStat.rasioSubmit)} · {instStat.competition.label}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-200/80 bg-white px-3 py-2">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Kursi Instansi</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                  {formatNumber(instStat.totalKursi)}
                </p>
                <p className="text-[10px] text-slate-400">{formatNumber(instStat.jumlahFormasi)} formasi</p>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-white px-3 py-2">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Pelamar</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                  {formatNumber(instStat.pelamar)}
                </p>
                <p className="text-[10px] text-slate-400">{formatRatio(instStat.rasioPelamar)}</p>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-white px-3 py-2">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Submit (Final)</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                  {formatNumber(instStat.submit)}
                </p>
                <p className="text-[10px] text-slate-400">{instStat.submitRatePct.toFixed(1)}% submit</p>
              </div>
              <div className="rounded-lg border border-slate-200/80 bg-white px-3 py-2">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Rasio Submit</p>
                <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                  {formatRatio(instStat.rasioSubmit)}
                </p>
                <p className="text-[10px] text-slate-400">per kursi instansi</p>
              </div>
            </div>

            <p className="mt-2.5 text-[11px] text-slate-400">
              Data agregat seluruh formasi pada instansi ini, bukan per jabatan tunggal.
            </p>
          </section>
        )}

        <section>
          <h3 className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-slate-400" /> Lokasi Penempatan
          </h3>
          <p className="rounded-xl border border-slate-200/80 bg-[#fafafb] p-3.5 text-sm leading-relaxed text-slate-800">
            {f.lokasiFormasi}
          </p>
        </section>

        {(f.groupPendidikan || prodiList.length > 0) && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <GraduationCap className="h-3.5 w-3.5 text-slate-400" /> Kualifikasi &amp; Saingan Program Studi
                {f.groupPendidikan && <TagPill tone="neutral">{f.groupPendidikan}</TagPill>}
              </h3>
              <ProdiCompetitionBadge formation={f} />
            </div>

            {prodiList.length > 0 && (
              <div className={cx('rounded-xl border p-3.5', pc.badge)}>
                <div className="flex items-start gap-2.5">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 opacity-80" />
                  <div>
                    <p className="text-xs font-semibold sm:text-sm">
                      {pc.sainganCount === 0
                        ? 'Eksklusif 1 Program Studi (0 Prodi Saingan)'
                        : f.isSemuaJurusan
                          ? 'Terbuka untuk Semua Jurusan pada Jenjang Ini'
                          : `${formatNumber(pc.sainganCount)} Program Studi Saingan (Total ${formatNumber(f.totalProdi)} Prodi Diterima)`}
                    </p>
                    <p className="mt-0.5 text-xs opacity-85">
                      {pc.sainganCount === 0
                        ? `Alokasi ${formatNumber(f.kebutuhan)} kursi hanya diperebutkan oleh lulusan program studi di bawah ini.`
                        : `Sebanyak ${formatNumber(f.totalProdi)} program studi berbeda memperebutkan ${formatNumber(f.kebutuhan)} kursi${prodiPerKursi ? ` (±${prodiPerKursi} prodi per kursi)` : ''}.`}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {prodiList.length > 0 ? (
              <div className="space-y-3 rounded-xl border border-slate-200/80 bg-[#fafafb] p-3.5">
                {userMatchedProdi.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                      Program Studi Pencarian Anda ({userMatchedProdi.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {userMatchedProdi.map((p) => (
                        <span
                          key={p}
                          className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {rivalProdiBase.length > 0 && (
                  <div>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {userMatchedProdi.length > 0
                          ? `Program Studi Saingan (${formatNumber(rivalProdiBase.length)} jurusan lain)`
                          : `Daftar Program Studi Diterima (${formatNumber(rivalProdiBase.length)} jurusan)`}
                      </p>
                      {rivalProdiBase.length > 8 && (
                        <div className="relative w-full sm:w-56">
                          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={prodiSearch}
                            onChange={(e) => setProdiSearch(e.target.value)}
                            placeholder="Cari di daftar prodi ini…"
                            className="input py-1 pl-8 text-xs"
                          />
                        </div>
                      )}
                    </div>

                    {displayedProdi.length === 0 ? (
                      <p className="py-2 text-xs text-slate-400">
                        Tidak ada prodi yang cocok dengan &ldquo;{prodiSearch}&rdquo;.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {displayedProdi.map((p) => (
                          <span
                            key={p}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    )}

                    {!qModal && filteredProdi.length > PRODI_PREVIEW_LIMIT && (
                      <button
                        type="button"
                        onClick={() => setShowAllProdi((s) => !s)}
                        className="mt-2.5 text-xs font-semibold text-blue-600 hover:underline"
                      >
                        {showAllProdi
                          ? 'Ringkas daftar program studi'
                          : `Lihat seluruh ${formatNumber(filteredProdi.length)} program studi (+${formatNumber(filteredProdi.length - PRODI_PREVIEW_LIMIT)} lainnya)`}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-600">{f.namaPendidikan || '-'}</p>
            )}
          </section>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#fafafb] py-10 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
            Memuat deskripsi pekerjaan &amp; persyaratan resmi…
          </div>
        ) : (
          <>
            {jobdesc && (
              <section>
                <h3 className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <FileText className="h-3.5 w-3.5 text-slate-400" /> Deskripsi Pekerjaan
                </h3>
                <p className="whitespace-pre-line rounded-xl border border-slate-200/80 bg-[#fafafb] p-3.5 text-sm leading-relaxed text-slate-700">
                  {jobdesc}
                </p>
              </section>
            )}

            {persyaratan.length > 0 && (
              <section>
                <div className="mb-2 flex items-center gap-2">
                  <h3 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <ClipboardList className="h-3.5 w-3.5 text-slate-400" /> Persyaratan Administrasi
                  </h3>
                  <TagPill tone="subtle">{persyaratan.length} dokumen</TagPill>
                </div>
                <ol className="space-y-2">
                  {persyaratan.map((item, idx) => (
                    <li
                      key={item.id ?? idx}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-[#fafafb] px-3.5 py-2.5"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-[11px] font-semibold text-slate-700">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <SafeFormattedText text={item.nama} className="text-sm leading-relaxed text-slate-700" />
                        {item.jenis_formasi_id && item.jenis_formasi_nama ? (
                          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600 ring-1 ring-rose-600/15">
                            <CheckCircle2 className="h-3 w-3" /> Wajib bagi pelamar formasi {item.jenis_formasi_nama}
                          </span>
                        ) : (
                          item.mandatory === 1 && (
                            <span
                              className={cx(
                                'mt-1.5 inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600 ring-1 ring-rose-600/15',
                                !item.wajib_label && 'uppercase tracking-wide',
                              )}
                            >
                              <CheckCircle2 className="h-3 w-3" /> {item.wajib_label ?? 'Wajib'}
                            </span>
                          )
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
