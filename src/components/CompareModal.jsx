import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ClipboardList,
  Columns2,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { SSCASN_DAFTAR_URL } from '../data/references';
import { useFormationDetail } from '../hooks/useFormationDetail';
import {
  cx,
  formatGajiRange,
  formatNumber,
  formatRupiah,
  formatRupiahShort,
  formatUsiaRange,
  getProdiCompetition,
} from '../lib/utils';
import SafeFormattedText from './SafeFormattedText';
import { InstansiLogo, JenisFormasiBadge, Modal, PengadaanBadge, ProdiCompetitionBadge } from './ui';

/* ------------------------------------------------------------------ */
/* Floating Compare Bar (Slot Kiri vs Slot Kanan)                      */
/* ------------------------------------------------------------------ */

function MiniSlot({ sideLabel, badgeCls, item, onClear, onOpenPicker }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2">
      <span className={cx('shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase', badgeCls)}>
        {sideLabel}
      </span>
      {item ? (
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-white">{item.jabatan}</p>
            <p className="truncate text-[11px] text-navy-200">{item.instansi}</p>
          </div>
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 rounded-md p-1 text-navy-200 hover:bg-white/15 hover:text-white"
            aria-label={`Kosongkan slot ${sideLabel}`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={onOpenPicker}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-xs text-navy-200 hover:text-amber-300"
        >
          <Plus className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Pilih formasi {sideLabel.toLowerCase()}…</span>
        </button>
      )}
    </div>
  );
}

export function CompareBar({ pair, onClearSide, onSwap, onClearAll, onOpen }) {
  if (!pair.left && !pair.right) return null;
  const bothReady = Boolean(pair.left && pair.right);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-6 sm:pb-5">
      <div className="mx-auto flex max-w-5xl animate-slide-up flex-col gap-2.5 rounded-2xl border border-navy-700 bg-navy-900/95 p-3 text-white shadow-2xl shadow-navy-950/50 backdrop-blur-md lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <MiniSlot
            sideLabel="Kiri"
            badgeCls="bg-sky-400/20 text-sky-300 ring-1 ring-sky-400/30"
            item={pair.left}
            onClear={() => onClearSide('left')}
            onOpenPicker={onOpen}
          />
          <button
            type="button"
            onClick={onSwap}
            title="Tukar posisi Kiri & Kanan"
            className="mx-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-amber-300 transition hover:bg-white/20 sm:mx-0"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
          <MiniSlot
            sideLabel="Kanan"
            badgeCls="bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/30"
            item={pair.right}
            onClear={() => onClearSide('right')}
            onOpenPicker={onOpen}
          />
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <button type="button" onClick={onClearAll} className="btn py-1.5 text-xs text-navy-200 hover:bg-white/10">
            Reset
          </button>
          <button
            type="button"
            onClick={onOpen}
            className="btn bg-amber-400 py-2 text-xs font-extrabold text-navy-950 hover:bg-amber-300"
          >
            <Columns2 className="h-4 w-4" />
            {bothReady ? 'Bandingkan Kiri vs Kanan' : 'Pilih & Bandingkan'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Split-Screen Left vs Right Comparison Modal                         */
/* ------------------------------------------------------------------ */

function PickerRow({ f, onSelect }) {
  const pc = getProdiCompetition(f);
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-navy-400 hover:shadow-sm"
    >
      <InstansiLogo src={f.logoUrl} alt={f.instansi} className="mt-0.5 h-8 w-8 rounded-lg" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-slate-900">{f.jabatan}</p>
        <p className="truncate text-[11px] text-slate-500">
          {f.instansi} · {f.unitKerja}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
          <span className="rounded bg-navy-50 px-1.5 py-0.5 text-navy-700">{formatNumber(f.kebutuhan)} kursi</span>
          <span className={cx('rounded px-1.5 py-0.5 ring-1 ring-inset', pc.badge)}>{pc.displayMain}</span>
          {(f.gajiMin || f.gajiMax) && <span className="text-slate-500">{formatGajiRange(f)}</span>}
        </div>
      </div>
    </button>
  );
}

function SlotPickerPanel({ side, otherId, candidateRows, watchlist, onSelect, onCancel, canCancel }) {
  const [query, setQuery] = useState('');
  const sideTitle = side === 'left' ? 'Formasi Kiri (A)' : 'Formasi Kanan (B)';
  const accent = side === 'left' ? 'border-sky-300 bg-sky-50/50' : 'border-emerald-300 bg-emerald-50/50';

  const watchOptions = useMemo(() => watchlist.filter((w) => w.id !== otherId), [watchlist, otherId]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = [];
    for (let i = 0; i < candidateRows.length && out.length < 18; i++) {
      const f = candidateRows[i];
      if (f.id === otherId) continue;
      if (!q || f.searchText?.includes(q) || f.pendidikanUpper?.toLowerCase().includes(q)) {
        out.push(f);
      }
    }
    return out;
  }, [candidateRows, otherId, query]);

  return (
    <div className={cx('flex flex-col rounded-2xl border-2 border-dashed p-4', accent)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">Pilih {sideTitle}</span>
        {canCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md px-2 py-0.5 text-xs font-semibold text-slate-500 hover:bg-white"
          >
            Batal
          </button>
        )}
      </div>

      <div className="relative mt-2.5">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari jabatan, instansi, lokasi, atau jurusan…"
          className="input bg-white pl-9 text-xs"
        />
      </div>

      {!query && watchOptions.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-amber-700">
            <Star className="h-3 w-3 fill-amber-400 text-amber-500" /> Dari Watchlist Anda
          </p>
          <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
            {watchOptions.slice(0, 6).map((f) => (
              <PickerRow key={`w-${f.id}`} f={f} onSelect={() => onSelect(f)} />
            ))}
          </div>
        </div>
      )}

      <div className="mt-3">
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
          {query ? 'Hasil Pencarian' : 'Dari Daftar Hasil Filter Saat Ini'}
        </p>
        <div className="scrollbar-thin max-h-60 space-y-1.5 overflow-y-auto pr-1">
          {searchResults.length === 0 ? (
            <p className="rounded-xl bg-white p-4 text-center text-xs text-slate-400">
              Tidak ditemukan formasi yang cocok.
            </p>
          ) : (
            searchResults.map((f) => <PickerRow key={f.id} f={f} onSelect={() => onSelect(f)} />)
          )}
        </div>
      </div>
    </div>
  );
}

function FormationHeaderCard({ side, item, winsCount, onReplace, onRemove, onOpenDetail }) {
  const isLeft = side === 'left';
  const isRegistrationOpen = /casn nasional/i.test(item.namaEvent);

  return (
    <div
      className={cx(
        'flex flex-col justify-between rounded-2xl border p-4 text-white shadow-sm',
        isLeft
          ? 'border-sky-200 bg-gradient-to-br from-navy-900 to-navy-800'
          : 'border-emerald-200 bg-gradient-to-br from-slate-900 to-navy-900',
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className={cx(
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider',
              isLeft
                ? 'bg-sky-400/20 text-sky-300 ring-1 ring-sky-400/30'
                : 'bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/30',
            )}
          >
            {isLeft ? 'Formasi Kiri (A)' : 'Formasi Kanan (B)'}
          </span>
          <div className="flex items-center gap-1">
            {winsCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-bold text-amber-300 ring-1 ring-amber-400/30">
                <Trophy className="h-3 w-3" /> Unggul {winsCount} poin
              </span>
            )}
            <button
              type="button"
              onClick={onReplace}
              className="rounded-lg px-2 py-1 text-[11px] font-semibold text-navy-200 hover:bg-white/10 hover:text-white"
            >
              <RefreshCw className="mr-1 inline h-3 w-3" />
              Ganti
            </button>
            <button
              type="button"
              onClick={onRemove}
              className="rounded-lg p-1 text-navy-300 hover:bg-white/10 hover:text-white"
              aria-label="Hapus dari slot"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-3">
          <InstansiLogo src={item.logoUrl} alt={item.instansi} className="h-12 w-12 rounded-xl" />
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-extrabold leading-snug text-white">{item.jabatan}</h3>
            <p className="mt-0.5 text-xs font-medium text-navy-200">{item.instansi}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <PengadaanBadge value={item.pengadaan} />
              <JenisFormasiBadge value={item.jenisFormasi} showUmum />
              {item.jabatanKode && (
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-navy-100">
                  {item.jabatanKode}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
        <button type="button" onClick={() => onOpenDetail(item)} className="font-semibold text-amber-300 hover:underline">
          Buka modal detail penuh →
        </button>
        {isRegistrationOpen && (
          <a
            href={SSCASN_DAFTAR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 font-bold text-white hover:bg-white/25"
          >
            Daftar SSCASN <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </div>
  );
}

function MetricTugRow({ label, leftDisplay, rightDisplay, leftNum, rightNum, higherIsBetter = true, diffText }) {
  const validLeft = leftNum != null && Number.isFinite(leftNum);
  const validRight = rightNum != null && Number.isFinite(rightNum);
  let winner = 'tie';
  if (validLeft && validRight && leftNum !== rightNum) {
    winner = higherIsBetter ? (leftNum > rightNum ? 'left' : 'right') : leftNum < rightNum ? 'left' : 'right';
  }

  let leftPct = 50;
  if (validLeft && validRight && leftNum + rightNum > 0) {
    if (higherIsBetter) {
      leftPct = Math.min(88, Math.max(12, (leftNum / (leftNum + rightNum)) * 100));
    } else {
      const invL = rightNum + 1;
      const invR = leftNum + 1;
      leftPct = Math.min(88, Math.max(12, (invL / (invL + invR)) * 100));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span
          className={cx(
            'inline-flex items-center gap-1 text-sm font-extrabold tabular-nums',
            winner === 'left' ? 'text-sky-700' : 'text-slate-700',
          )}
        >
          {winner === 'left' && <Trophy className="h-3.5 w-3.5 text-amber-500" />}
          {leftDisplay}
        </span>

        <span className="text-center text-[11px] font-bold uppercase tracking-wide text-slate-400">
          {label}
          {diffText && (
            <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-semibold normal-case text-slate-600">
              {diffText}
            </span>
          )}
        </span>

        <span
          className={cx(
            'inline-flex items-center gap-1 text-sm font-extrabold tabular-nums',
            winner === 'right' ? 'text-emerald-700' : 'text-slate-700',
          )}
        >
          {rightDisplay}
          {winner === 'right' && <Trophy className="h-3.5 w-3.5 text-amber-500" />}
        </span>
      </div>

      <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={cx('h-full transition-all duration-500', winner === 'left' ? 'bg-sky-600' : 'bg-slate-300')}
          style={{ width: `${leftPct}%` }}
        />
        <div className="w-0.5 bg-white" />
        <div
          className={cx(
            'h-full flex-1 transition-all duration-500',
            winner === 'right' ? 'bg-emerald-600' : 'bg-slate-300',
          )}
        />
      </div>
    </div>
  );
}

export function CompareModal({
  open,
  pair,
  candidateRows = [],
  watchlist = [],
  onSetSlot,
  onSwap,
  onClearAll,
  onClose,
  onOpenDetail,
}) {
  const [replacingSide, setReplacingSide] = useState(null);
  const [showAllLeftProdi, setShowAllLeftProdi] = useState(false);
  const [showAllRightProdi, setShowAllRightProdi] = useState(false);

  const left = pair.left;
  const right = pair.right;

  useEffect(() => {
    if (!open) {
      setReplacingSide(null);
      setShowAllLeftProdi(false);
      setShowAllRightProdi(false);
    }
  }, [open, left?.id, right?.id]);

  const leftDetail = useFormationDetail(left, open);
  const rightDetail = useFormationDetail(right, open);

  const sharedProdiUpper = useMemo(() => {
    if (!left?.prodiUpper?.length || !right?.prodiUpper?.length) return new Set();
    const rSet = new Set(right.prodiUpper);
    return new Set(left.prodiUpper.filter((p) => rSet.has(p)));
  }, [left, right]);

  if (!open) return null;

  const leftPc = left ? getProdiCompetition(left) : null;
  const rightPc = right ? getProdiCompetition(right) : null;

  let leftWins = 0;
  let rightWins = 0;
  if (left && right) {
    if (left.kebutuhan !== right.kebutuhan) {
      left.kebutuhan > right.kebutuhan ? leftWins++ : rightWins++;
    }
    if (
      leftPc.sainganCount !== null &&
      rightPc.sainganCount !== null &&
      Number.isFinite(leftPc.sainganCount) &&
      Number.isFinite(rightPc.sainganCount) &&
      leftPc.sainganCount !== rightPc.sainganCount
    ) {
      leftPc.sainganCount < rightPc.sainganCount ? leftWins++ : rightWins++;
    }
    const lGajiMax = left.gajiMax || left.gajiMin || 0;
    const rGajiMax = right.gajiMax || right.gajiMin || 0;
    if (lGajiMax > 0 && rGajiMax > 0 && lGajiMax !== rGajiMax) {
      lGajiMax > rGajiMax ? leftWins++ : rightWins++;
    }
    const lGajiMin = left.gajiMin || 0;
    const rGajiMin = right.gajiMin || 0;
    if (lGajiMin > 0 && rGajiMin > 0 && lGajiMin !== rGajiMin) {
      lGajiMin > rGajiMin ? leftWins++ : rightWins++;
    }
  }

  const diffKursi =
    left && right && left.kebutuhan !== right.kebutuhan
      ? `Selisih ${formatNumber(Math.abs(left.kebutuhan - right.kebutuhan))} kursi`
      : '';
  const diffSaingan =
    leftPc &&
    rightPc &&
    Number.isFinite(leftPc.sainganCount) &&
    Number.isFinite(rightPc.sainganCount) &&
    leftPc.sainganCount !== rightPc.sainganCount
      ? `Selisih ${formatNumber(Math.abs(leftPc.sainganCount - rightPc.sainganCount))} prodi`
      : '';
  const diffGajiMax =
    left?.gajiMax && right?.gajiMax && left.gajiMax !== right.gajiMax
      ? `Selisih ${formatRupiahShort(Math.abs(left.gajiMax - right.gajiMax))}`
      : '';

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="full"
      icon={Columns2}
      title="Perbandingan Formasi Kiri vs Kanan"
      subtitle="Bandingkan dua formasi pilihan secara berdampingan (kuota kursi, saingan jurusan, gaji, tugas, & persyaratan)"
      headerExtra={
        (left || right) && (
          <div className="hidden items-center gap-1.5 sm:flex">
            <button type="button" onClick={onSwap} className="btn-secondary py-1.5 text-xs">
              <ArrowLeftRight className="h-3.5 w-3.5" /> Tukar Kiri–Kanan
            </button>
            <button type="button" onClick={onClearAll} className="btn-ghost py-1.5 text-xs text-rose-600">
              Kosongkan
            </button>
          </div>
        )
      }
    >
      <div className="space-y-6 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {!left || replacingSide === 'left' ? (
            <SlotPickerPanel
              side="left"
              otherId={right?.id}
              candidateRows={candidateRows}
              watchlist={watchlist}
              canCancel={Boolean(left)}
              onCancel={() => setReplacingSide(null)}
              onSelect={(f) => {
                onSetSlot('left', f);
                setReplacingSide(null);
              }}
            />
          ) : (
            <FormationHeaderCard
              side="left"
              item={left}
              winsCount={leftWins}
              onReplace={() => setReplacingSide('left')}
              onRemove={() => onSetSlot('left', null)}
              onOpenDetail={onOpenDetail}
            />
          )}

          {!right || replacingSide === 'right' ? (
            <SlotPickerPanel
              side="right"
              otherId={left?.id}
              candidateRows={candidateRows}
              watchlist={watchlist}
              canCancel={Boolean(right)}
              onCancel={() => setReplacingSide(null)}
              onSelect={(f) => {
                onSetSlot('right', f);
                setReplacingSide(null);
              }}
            />
          ) : (
            <FormationHeaderCard
              side="right"
              item={right}
              winsCount={rightWins}
              onReplace={() => setReplacingSide('right')}
              onRemove={() => onSetSlot('right', null)}
              onOpenDetail={onOpenDetail}
            />
          )}
        </div>

        {(left || right) && (
          <div className="flex items-center justify-center gap-2 sm:hidden">
            <button type="button" onClick={onSwap} className="btn-secondary py-1.5 text-xs">
              <ArrowLeftRight className="h-3.5 w-3.5" /> Tukar Posisi Kiri–Kanan
            </button>
            <button type="button" onClick={onClearAll} className="btn-ghost py-1.5 text-xs text-rose-600">
              Kosongkan
            </button>
          </div>
        )}

        {left && right && (
          <>
            <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Head-to-Head Indikator Utama (Kiri vs Kanan)
              </h4>
              <div className="grid gap-2.5 md:grid-cols-2">
                <MetricTugRow
                  label="Alokasi Kursi"
                  leftDisplay={`${formatNumber(left.kebutuhan)} kursi`}
                  rightDisplay={`${formatNumber(right.kebutuhan)} kursi`}
                  leftNum={left.kebutuhan}
                  rightNum={right.kebutuhan}
                  higherIsBetter
                  diffText={diffKursi}
                />
                <MetricTugRow
                  label="Saingan Prodi"
                  leftDisplay={leftPc.displayMain}
                  rightDisplay={rightPc.displayMain}
                  leftNum={leftPc.sainganCount}
                  rightNum={rightPc.sainganCount}
                  higherIsBetter={false}
                  diffText={diffSaingan}
                />
                <MetricTugRow
                  label="Gaji Minimum"
                  leftDisplay={formatRupiah(left.gajiMin)}
                  rightDisplay={formatRupiah(right.gajiMin)}
                  leftNum={left.gajiMin}
                  rightNum={right.gajiMin}
                  higherIsBetter
                />
                <MetricTugRow
                  label="Gaji Maksimum"
                  leftDisplay={formatRupiah(left.gajiMax)}
                  rightDisplay={formatRupiah(right.gajiMax)}
                  leftNum={left.gajiMax}
                  rightNum={right.gajiMax}
                  higherIsBetter
                  diffText={diffGajiMax}
                />
              </div>

              <div className="grid grid-cols-1 gap-2.5 pt-1 md:grid-cols-2">
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-slate-500">Batas Usia Kiri:</span>
                  <span className="font-bold text-slate-900">{formatUsiaRange(left)}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                  <span className="font-semibold text-slate-500">Batas Usia Kanan:</span>
                  <span className="font-bold text-slate-900">{formatUsiaRange(right)}</span>
                </div>
              </div>
            </section>

            <section className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                <MapPin className="h-4 w-4 text-navy-600" /> Lokasi Penempatan &amp; Unit Kerja
              </h4>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-sky-200/80 bg-sky-50/30 p-3.5 text-sm leading-relaxed text-slate-800">
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-sky-700">Kiri (A)</span>
                  {left.lokasiFormasi}
                </div>
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-3.5 text-sm leading-relaxed text-slate-800">
                  <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-emerald-700">Kanan (B)</span>
                  {right.lokasiFormasi}
                </div>
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  <GraduationCap className="h-4 w-4 text-navy-600" /> Perbandingan Program Studi &amp; Irisan Jurusan
                </h4>
                <span
                  className={cx(
                    'rounded-full px-2.5 py-0.5 text-xs font-bold',
                    sharedProdiUpper.size > 0
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                      : 'bg-slate-100 text-slate-600',
                  )}
                >
                  {sharedProdiUpper.size > 0
                    ? `${formatNumber(sharedProdiUpper.size)} prodi sama-sama bisa melamar keduanya`
                    : 'Tidak ada prodi yang sama persis di keduanya'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {[
                  { side: 'left', item: left, pc: leftPc, showAll: showAllLeftProdi, setShowAll: setShowAllLeftProdi },
                  { side: 'right', item: right, pc: rightPc, showAll: showAllRightProdi, setShowAll: setShowAllRightProdi },
                ].map(({ side, item, pc, showAll, setShowAll }) => {
                  const list = item.prodiList || [];
                  const shown = showAll ? list : list.slice(0, 14);
                  return (
                    <div key={side} className="rounded-xl border border-slate-200 bg-white p-3.5">
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                        <span className="text-xs font-bold text-slate-700">
                          {item.groupPendidikan || 'Kualifikasi Pendidikan'}
                        </span>
                        <ProdiCompetitionBadge formation={item} />
                      </div>
                      {list.length === 0 ? (
                        <p className="text-xs text-slate-400">Sesuai ketentuan jabatan instansi</p>
                      ) : (
                        <>
                          <div className="flex flex-wrap gap-1.5">
                            {shown.map((p, idx) => {
                              const isShared = sharedProdiUpper.has(item.prodiUpper?.[idx]);
                              return (
                                <span
                                  key={p}
                                  title={isShared ? 'Jurusan ini diterima di Formasi Kiri maupun Kanan' : undefined}
                                  className={cx(
                                    'inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-medium',
                                    isShared
                                      ? 'border-emerald-300 bg-emerald-50 font-bold text-emerald-800'
                                      : 'border-slate-200 bg-slate-50 text-slate-700',
                                  )}
                                >
                                  {isShared && <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />}
                                  {p}
                                </span>
                              );
                            })}
                          </div>
                          {list.length > 14 && (
                            <button
                              type="button"
                              onClick={() => setShowAll((s) => !s)}
                              className="mt-2 text-xs font-bold text-navy-700 hover:underline"
                            >
                              {showAll
                                ? 'Ringkas daftar'
                                : `Lihat semua ${formatNumber(list.length)} prodi (+${formatNumber(list.length - 14)})`}
                            </button>
                          )}
                          <p className="mt-2 text-[11px] text-slate-400">{pc.displaySub}</p>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                <FileText className="h-4 w-4 text-navy-600" /> Deskripsi Tugas Jabatan (Kiri vs Kanan)
              </h4>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {[
                  { side: 'Kiri (A)', state: leftDetail },
                  { side: 'Kanan (B)', state: rightDetail },
                ].map(({ side, state }) => (
                  <div key={side} className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {side}
                    </span>
                    {state.loading ? (
                      <p className="flex items-center gap-2 py-4 text-xs text-slate-400">
                        <Loader2 className="h-4 w-4 animate-spin" /> Memuat deskripsi…
                      </p>
                    ) : (
                      <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700">
                        {state.data?.jobdesc || 'Deskripsi pekerjaan tidak dicantumkan untuk formasi ini.'}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                <ClipboardList className="h-4 w-4 text-navy-600" /> Persyaratan Dokumen Administrasi (Kiri vs Kanan)
              </h4>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {[
                  { side: 'Kiri (A)', state: leftDetail },
                  { side: 'Kanan (B)', state: rightDetail },
                ].map(({ side, state }) => {
                  const docs = state.data?.persyaratan || [];
                  return (
                    <div key={side} className="rounded-xl border border-slate-200 bg-white p-3.5">
                      <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{side}</span>
                        <span className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-bold text-navy-700">
                          {state.loading ? '…' : `${docs.length} dokumen`}
                        </span>
                      </div>
                      {state.loading ? (
                        <p className="flex items-center gap-2 py-4 text-xs text-slate-400">
                          <Loader2 className="h-4 w-4 animate-spin" /> Memuat persyaratan…
                        </p>
                      ) : docs.length === 0 ? (
                        <p className="text-xs text-slate-400">Tidak ada rincian dokumen khusus.</p>
                      ) : (
                        <ol className="scrollbar-thin max-h-72 space-y-2 overflow-y-auto pr-1">
                          {docs.map((doc, idx) => (
                            <li key={doc.id ?? idx} className="flex items-start gap-2 rounded-lg bg-slate-50 p-2.5 text-xs">
                              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-100 text-[10px] font-bold text-navy-800">
                                {idx + 1}
                              </span>
                              <SafeFormattedText text={doc.nama} className="leading-relaxed text-slate-700" />
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </div>
    </Modal>
  );
}
