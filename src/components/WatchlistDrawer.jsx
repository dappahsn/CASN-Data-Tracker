import { Heart, Trash2 } from 'lucide-react';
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
      title="Watchlist Formasi"
      subtitle={`${items.length} formasi incaran tersimpan di perangkat ini`}
      footer={
        items.length > 0 && (
          <div className="flex gap-2">
            <button type="button" onClick={onShowOnly} className="btn-dark flex-1">
              Filter Watchlist di Daftar
            </button>
            <button type="button" onClick={onClear} className="btn-outline text-rose-600 hover:bg-rose-50">
              <Trash2 className="h-3.5 w-3.5" /> Hapus Semua
            </button>
          </div>
        )
      }
    >
      {items.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
            <Heart className="h-5 w-5 text-slate-400" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800">Watchlist masih kosong</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Klik tombol Wishlist pada kartu atau tabel formasi untuk menyimpannya agar tidak hilang saat halaman di-refresh.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {items.map((f) => {
            const slot = compareSlot?.(f.id);
            return (
              <li key={f.id} className="group px-6 py-3.5 hover:bg-slate-50/70">
                <div className="flex items-start gap-3">
                  <InstansiLogo src={f.logoUrl} alt={f.instansi} className="mt-0.5 h-9 w-9 rounded-full" />
                  <button type="button" onClick={() => onOpen(f)} className="min-w-0 flex-1 text-left">
                    <p className="text-xs font-semibold leading-snug text-slate-900 group-hover:text-blue-600">
                      {f.jabatan}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">{f.instansi}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <PengadaanBadge value={f.pengadaan} />
                      <span className="text-[11px] font-semibold text-slate-700">{formatNumber(f.kebutuhan)} kursi</span>
                      <span className="text-[11px] text-slate-400">· {formatGajiRange(f)}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(f)}
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-500"
                    aria-label="Hapus dari watchlist"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {onSetCompareSlot && (
                  <div className="mt-2 flex items-center gap-1.5 pl-12 text-[11px]">
                    <span className="text-slate-400">Bandingkan:</span>
                    <button
                      type="button"
                      onClick={() => onSetCompareSlot('left', f)}
                      className={cx(
                        'rounded-md border px-2 py-0.5 font-medium transition',
                        slot === 'left'
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
                      )}
                    >
                      {slot === 'left' ? '✓ Kiri' : 'Taruh Kiri'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetCompareSlot('right', f)}
                      className={cx(
                        'rounded-md border px-2 py-0.5 font-medium transition',
                        slot === 'right'
                          ? 'border-blue-600 bg-blue-600 text-white'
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
                        className="ml-auto font-semibold text-blue-600 hover:underline"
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
