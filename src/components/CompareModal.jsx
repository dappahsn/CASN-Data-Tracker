import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ClipboardList,
  Columns2,
  ExternalLink,
  FileText,
  GraduationCap,
  Heart,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Trophy,
  X,
} from 'lucide-react';
import { formatRatio } from '../data/pelamarInstansi';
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
import { InstansiLogo, JenisFormasiBadge, PengadaanBadge, ProdiCompetitionBadge, TagPill } from './ui';

/* ------------------------------------------------------------------ */
/* Floating Compare Bar (Clean Editorial White Bar)                    */
/* ------------------------------------------------------------------ */

function MiniSlot({ sideLabel, tone, item, onClear, onOpenCompare }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-[#fafafb] px-3 py-1.5">
      <TagPill tone={tone} className="shrink-0 text-[10px] font-semibold uppercase">
        {sideLabel}
      </TagPill>
      {item ? (
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-900">{item.jabatan}</p>
            <p className="truncate text-[11px] text-slate-500">{item.instansi}</p>
          </div>
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
            aria-label={`Kosongkan slot ${sideLabel}`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={onOpenCompare}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-xs text-slate-500 hover:text-blue-600"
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
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-6 sm:pb-4">
      <div className="mx-auto flex max-w-5xl animate-slide-up flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white/95 p-3 text-slate-800 shadow-lg backdrop-blur-md lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <MiniSlot
            sideLabel="Kiri"
            tone="blue"
            item={pair.left}
            onClear={() => onClearSide('left')}
            onOpenCompare={onOpen}
          />
          <button
            type="button"
            onClick={onSwap}
            title="Tukar posisi Kiri & Kanan"
            className="mx-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 sm:mx-0"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>
          <MiniSlot
            sideLabel="Kanan"
            tone="green"
            item={pair.right}
            onClear={() => onClearSide('right')}
            onOpenCompare={onOpen}
          />
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <button type="button" onClick={onClearAll} className="btn-ghost py-1.5 text-xs">
            Reset
          </button>
          <button type="button" onClick={onOpen} className="btn-dark py-2 text-xs">
            <Columns2 className="h-3.5 w-3.5" />
            <span>{bothReady ? 'Bandingkan Kiri vs Kanan' : 'Pilih & Bandingkan'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Inline Split-Screen Left vs Right Comparison Panel                  */
/* ------------------------------------------------------------------ */

function PickerRow({ f, onSelect }) {
  const pc = getProdiCompetition(f);
  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex w-full items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-blue-500 hover:shadow-xs"
    >
      <InstansiLogo src={f.logoUrl} alt={f.instansi} className="mt-0.5 h-8 w-8 rounded-full" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-slate-900">{f.jabatan}</p>
        <p className="truncate text-[11px] text-slate-500">
          {f.instansi} · {f.unitKerja}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-medium">
          <TagPill tone="subtle">{formatNumber(f.kebutuhan)} kursi</TagPill>
          <TagPill tone={pc.key === 'exclusive' ? 'green' : pc.key === 'high' ? 'rose' : 'neutral'}>
            {pc.displayMain}
          </TagPill>
          {(f.gajiMin || f.gajiMax) && <span className="text-slate-500">{formatGajiRange(f)}</span>}
        </div>
      </div>
    </button>
  );
}

function SlotPickerPanel({ side, otherId, candidateRows, watchlist, onSelect, onCancel, canCancel }) {
  const [query, setQuery] = useState('');
  const sideTitle = side === 'left' ? 'Formasi Kiri (A)' : 'Formasi Kanan (B)';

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
    <div className="surface flex flex-col border-dashed p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TagPill tone={side === 'left' ? 'blue' : 'green'}>
            {side === 'left' ? 'KIRI (A)' : 'KANAN (B)'}
          </TagPill>
          <span className="text-xs font-semibold text-slate-700">Pilih {sideTitle}</span>
        </div>
        {canCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
          >
            Batal
          </button>
        )}
      </div>

      <div className="relative mt-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari jabatan, instansi, lokasi, atau jurusan…"
          className="input pl-8 text-xs"
        />
      </div>

      {!query && watchOptions.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Heart className="h-3 w-3 text-rose-500" /> Dari Wishlist Anda
          </p>
          <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1">
            {watchOptions.slice(0, 6).map((f) => (
              <PickerRow key={`w-${f.id}`} f={f} onSelect={() => onSelect(f)} />
            ))}
          </div>
        </div>
      )}

      <div className="mt-3">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {query ? 'Hasil Pencarian' : 'Dari Daftar Hasil Filter Saat Ini'}
        </p>
        <div className="scrollbar-thin max-h-60 space-y-1.5 overflow-y-auto pr-1">
          {searchResults.length === 0 ? (
            <p className="rounded-xl border border-slate-100 bg-[#fafafb] p-4 text-center text-xs text-slate-400">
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
    <div className="surface flex flex-col justify-between p-5">
      <div>
        <div className="flex items-center justify-between gap-2">
          <TagPill tone={isLeft ? 'blue' : 'green'}>
            {isLeft ? 'Formasi Kiri (A)' : 'Formasi Kanan (B)'}
          </TagPill>
          <div className="flex items-center gap-1">
            {winsCount > 0 && (
              <TagPill tone="amber">
                <Trophy className="h-3 w-3" /> Unggul {winsCount} poin
              </TagPill>
            )}
            <button
              type="button"
              onClick={onReplace}
              className="btn-ghost px-2 py-1 text-[11px]"
            >
              <RefreshCw className="h-3 w-3" /> Ganti
            </button>
            <button
              type="button"
              onClick={onRemove}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Hapus dari slot"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-3.5 flex items-start gap-3">
          <InstansiLogo src={item.logoUrl} alt={item.instansi} className="h-11 w-11 rounded-full" />
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-semibold leading-snug text-slate-900">{item.jabatan}</h3>
            <p className="mt-0.5 text-xs font-medium text-slate-500">{item.instansi}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <PengadaanBadge value={item.pengadaan} />
              <JenisFormasiBadge value={item.jenisFormasi} showUmum />
              {item.jabatanKode && <TagPill tone="subtle">{item.jabatanKode}</TagPill>}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          className="font-semibold text-blue-600 hover:underline"
        >
          Buka modal detail penuh →
        </button>
        {isRegistrationOpen && (
          <a
            href={SSCASN_DAFTAR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-dark py-1 text-[11px]"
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
    <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2 text-xs">
        <span
          className={cx(
            'inline-flex items-center gap-1 text-sm font-semibold tabular-nums',
            winner === 'left' ? 'text-blue-600' : 'text-slate-700',
          )}
        >
          {winner === 'left' && <Trophy className="h-3.5 w-3.5 text-amber-500" />}
          {leftDisplay}
        </span>

        <span className="text-center text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {label}
          {diffText && (
            <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-medium normal-case text-slate-600">
              {diffText}
            </span>
          )}
        </span>

        <span
          className={cx(
            'inline-flex items-center gap-1 text-sm font-semibold tabular-nums',
            winner === 'right' ? 'text-emerald-600' : 'text-slate-700',
          )}
        >
          {rightDisplay}
          {winner === 'right' && <Trophy className="h-3.5 w-3.5 text-amber-500" />}
        </span>
      </div>

      <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={cx('h-full transition-all duration-500', winner === 'left' ? 'bg-blue-600' : 'bg-slate-300')}
          style={{ width: `${leftPct}%` }}
        />
        <div className="w-0.5 bg-white" />
        <div
          className={cx(
            'h-full flex-1 transition-all duration-500',
            winner === 'right' ? 'bg-zinc-900' : 'bg-slate-300',
          )}
        />
      </div>
    </div>
  );
}

export function CompareSplitView({
  pair,
  candidateRows = [],
  watchlist = [],
  instansiPelamarMap,
  onSetSlot,
  onSwap,
  onClearAll,
  onOpenDetail,
}) {
  const [replacingSide, setReplacingSide] = useState(null);
  const [showAllLeftProdi, setShowAllLeftProdi] = useState(false);
  const [showAllRightProdi, setShowAllRightProdi] = useState(false);

  const left = pair.left;
  const right = pair.right;

  useEffect(() => {
    setShowAllLeftProdi(false);
    setShowAllRightProdi(false);
  }, [left?.id, right?.id]);

  const leftDetail = useFormationDetail(left, Boolean(left));
  const rightDetail = useFormationDetail(right, Boolean(right));

  const sharedProdiUpper = useMemo(() => {
    if (!left?.prodiUpper?.length || !right?.prodiUpper?.length) return new Set();
    const rSet = new Set(right.prodiUpper);
    return new Set(left.prodiUpper.filter((p) => rSet.has(p)));
  }, [left, right]);

  const leftPc = left ? getProdiCompetition(left) : null;
  const rightPc = right ? getProdiCompetition(right) : null;
  const leftInstStat = left ? instansiPelamarMap?.get(left.instansiLower) : null;
  const rightInstStat = right ? instansiPelamarMap?.get(right.instansiLower) : null;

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
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Perbandingan Formasi Kiri vs Kanan</h2>
          <p className="text-xs text-slate-500">
            Pilih dua formasi untuk membandingkan kuota, saingan jurusan, gaji, lokasi, tugas, dan dokumen.
          </p>
        </div>
        {(left || right) && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={onSwap} className="btn-outline py-1.5 text-xs">
              <ArrowLeftRight className="h-3.5 w-3.5" /> Tukar Kiri–Kanan
            </button>
            <button type="button" onClick={onClearAll} className="btn-ghost py-1.5 text-xs text-rose-600">
              Kosongkan
            </button>
          </div>
        )}
      </div>

      {/* Left vs Right Slots */}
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

      {left && right && (
        <>
          {/* Head-to-Head Metrics */}
          <section className="surface space-y-3 p-5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Head-to-Head Indikator Utama (Kiri vs Kanan)
            </h3>
            <div className="grid gap-3 md:grid-cols-2">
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
              {(leftInstStat?.rasioSubmit != null || rightInstStat?.rasioSubmit != null) && (
                <MetricTugRow
                  label="Rasio Submit Instansi (11 Des 2026)"
                  leftDisplay={leftInstStat ? formatRatio(leftInstStat.rasioSubmit) : '-'}
                  rightDisplay={rightInstStat ? formatRatio(rightInstStat.rasioSubmit) : '-'}
                  leftNum={leftInstStat?.rasioSubmit ?? null}
                  rightNum={rightInstStat?.rasioSubmit ?? null}
                  higherIsBetter={false}
                />
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-[#fafafb] px-3.5 py-2 text-xs">
                <span className="font-medium text-slate-500">Batas Usia Kiri</span>
                <span className="font-semibold text-slate-900">{formatUsiaRange(left)}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-[#fafafb] px-3.5 py-2 text-xs">
                <span className="font-medium text-slate-500">Batas Usia Kanan</span>
                <span className="font-semibold text-slate-900">{formatUsiaRange(right)}</span>
              </div>
            </div>

            {(leftInstStat || rightInstStat) && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-[#fafafb] px-3.5 py-2 text-xs">
                  <span className="font-medium text-slate-500">Pelamar / Submit Instansi Kiri</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {leftInstStat
                      ? `${formatNumber(leftInstStat.pelamar)} / ${formatNumber(leftInstStat.submit)} (${formatNumber(leftInstStat.totalKursi)} kursi)`
                      : 'Tidak terdata'}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-[#fafafb] px-3.5 py-2 text-xs">
                  <span className="font-medium text-slate-500">Pelamar / Submit Instansi Kanan</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {rightInstStat
                      ? `${formatNumber(rightInstStat.pelamar)} / ${formatNumber(rightInstStat.submit)} (${formatNumber(rightInstStat.totalKursi)} kursi)`
                      : 'Tidak terdata'}
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Lokasi */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <MapPin className="h-3.5 w-3.5" /> Lokasi Penempatan &amp; Unit Kerja
            </h3>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="surface p-4 text-sm leading-relaxed text-slate-700">
                <TagPill tone="blue" className="mb-2">Kiri (A)</TagPill>
                <p>{left.lokasiFormasi}</p>
              </div>
              <div className="surface p-4 text-sm leading-relaxed text-slate-700">
                <TagPill tone="green" className="mb-2">Kanan (B)</TagPill>
                <p>{right.lokasiFormasi}</p>
              </div>
            </div>
          </section>

          {/* Irisan Prodi */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <GraduationCap className="h-3.5 w-3.5" /> Perbandingan Program Studi &amp; Irisan Jurusan
              </h3>
              <TagPill tone={sharedProdiUpper.size > 0 ? 'green' : 'neutral'}>
                {sharedProdiUpper.size > 0
                  ? `${formatNumber(sharedProdiUpper.size)} prodi sama-sama diterima keduanya`
                  : 'Tidak ada prodi yang sama persis di keduanya'}
              </TagPill>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {[
                { side: 'left', item: left, pc: leftPc, showAll: showAllLeftProdi, setShowAll: setShowAllLeftProdi },
                { side: 'right', item: right, pc: rightPc, showAll: showAllRightProdi, setShowAll: setShowAllRightProdi },
              ].map(({ side, item, pc, showAll, setShowAll }) => {
                const list = item.prodiList || [];
                const shown = showAll ? list : list.slice(0, 14);
                return (
                  <div key={side} className="surface p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <span className="text-xs font-semibold text-slate-700">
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
                                  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium',
                                  isShared
                                    ? 'border-emerald-200 bg-emerald-50 font-semibold text-emerald-800'
                                    : 'border-slate-200 bg-[#fafafb] text-slate-700',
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
                            className="mt-2.5 text-xs font-semibold text-blue-600 hover:underline"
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

          {/* Deskripsi Pekerjaan */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <FileText className="h-3.5 w-3.5" /> Deskripsi Tugas Jabatan (Kiri vs Kanan)
            </h3>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {[
                { side: 'Kiri (A)', state: leftDetail },
                { side: 'Kanan (B)', state: rightDetail },
              ].map(({ side, state }) => (
                <div key={side} className="surface p-4">
                  <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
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

          {/* Persyaratan Administrasi */}
          <section className="space-y-2.5">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <ClipboardList className="h-3.5 w-3.5" /> Persyaratan Dokumen Administrasi (Kiri vs Kanan)
            </h3>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {[
                { side: 'Kiri (A)', state: leftDetail },
                { side: 'Kanan (B)', state: rightDetail },
              ].map(({ side, state }) => {
                const docs = state.data?.persyaratan || [];
                return (
                  <div key={side} className="surface p-4">
                    <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{side}</span>
                      <TagPill tone="subtle">{state.loading ? '…' : `${docs.length} dokumen`}</TagPill>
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
                          <li
                            key={doc.id ?? idx}
                            className="flex items-start gap-2 rounded-lg border border-slate-100 bg-[#fafafb] p-2.5 text-xs"
                          >
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-[10px] font-semibold text-slate-700">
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
  );
}
