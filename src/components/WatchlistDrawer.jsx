import { Star, Trash2 } from 'lucide-react';
import { cx, formatGajiRange, formatNumber } from '../lib/utils';
import { Drawer, InstansiLogo, PengadaanBadge } from './ui';

export default function WatchlistDrawer({
  open,
  onClose,
  items,
  onRemove,
  onOpen,
  onClear,
  onShowOnly,
  compareSlot,
  onSetCompareSlot,
  onOpenCompare,
}) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      icon={Star}
      title="Watchlist Formasi"
      subtitle={`${items.length} formasi incaran tersimpan di perangkat ini`}
      footer={
        items.length > 0 && (
          <div className="flex gap-2">
            <button type="button" onClick={onShowOnly} className="btn-primary flex-1">
              Filter Watchlist di Tabel
            </button>
            <button type="button" onClick={onClear} className="btn-secondary text-rose-600">
              <Trash2 className="h-4 w-4" /> Hapus Semua
            </button>
          </div>
        )
      }
    >
      {items.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50">
            <Star className="h-7 w-7 text-amber-400" />
          </div>
          <p className="mt-3 font-semibold text-slate-800">Watchlist masih kosong</p>
          <p className="mt-1 text-sm text-slate-500">
            Klik ikon bintang pada formasi incaran Anda untuk menyimpannya agar tidak hilang saat halaman di-refresh.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((f) => {
            const slot = compareSlot?.(f.id);
            return (
              <li key={f.id} className="group px-5 py-3.5 hover:bg-slate-50">
                <div className="flex items-start gap-3">
                  <InstansiLogo src={f.logoUrl} alt={f.instansi} className="mt-0.5 h-9 w-9 rounded-lg" />
                  <button type="button" onClick={() => onOpen(f)} className="min-w-0 flex-1 text-left">
                    <p className="font-semibold leading-snug text-slate-900 group-hover:text-navy-700">{f.jabatan}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{f.instansi}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <PengadaanBadge value={f.pengadaan} />
                      <span className="text-[11px] font-semibold text-navy-700">{formatNumber(f.kebutuhan)} kursi</span>
                      <span className="text-[11px] text-slate-500">· {formatGajiRange(f)}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(f)}
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-500"
                    aria-label="Hapus dari watchlist"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {onSetCompareSlot && (
                  <div className="mt-2 flex items-center gap-1.5 pl-12 text-[11px]">
                    <span className="text-slate-400">Bandingkan:</span>
                    <button
                      type="button"
                      onClick={() => onSetCompareSlot('left', f)}
                      className={cx(
                        'rounded-md border px-2 py-0.5 font-semibold transition',
                        slot === 'left'
                          ? 'border-sky-600 bg-sky-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
                      )}
                    >
                      {slot === 'left' ? '✓ Kiri' : 'Taruh Kiri'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetCompareSlot('right', f)}
                      className={cx(
                        'rounded-md border px-2 py-0.5 font-semibold transition',
                        slot === 'right'
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
                      )}
                    >
                      {slot === 'right' ? '✓ Kanan' : 'Taruh Kanan'}
                    </button>
                    {slot && onOpenCompare && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCompare();
                        }}
                        className="ml-auto font-bold text-navy-700 hover:underline"
                      >
                        Buka →
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Drawer>
  );
}
