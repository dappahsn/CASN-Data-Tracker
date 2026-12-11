import { AlertTriangle, ExternalLink, Landmark, Layers, Loader2, RefreshCw, Star } from 'lucide-react';
import { SSCASN_FORMASI_URL } from '../data/references';
import { cx, formatNumber } from '../lib/utils';

export function Header({ loading, error, watchCount, onRefresh, onOpenWatchlist }) {
  return (
    <header className="sticky top-0 z-40 border-b border-navy-950 bg-navy-900 text-white shadow-lg shadow-navy-950/20">
      <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-navy-950 shadow-inner">
            <Landmark className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-extrabold tracking-tight sm:text-lg">CASN Data Tracker</h1>
            <p className="hidden truncate text-xs text-navy-200 sm:block">
              Daftar Formasi Calon Aparatur Sipil Negara · Data Resmi Portal SSCASN BKN
            </p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {/* Status Sinkronisasi */}
          {loading ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-navy-100 ring-1 ring-inset ring-white/20">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span className="hidden sm:inline">Memuat data BKN…</span>
            </span>
          ) : error ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300 ring-1 ring-inset ring-rose-400/30">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Gangguan Server</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <span className="hidden sm:inline">Data Resmi SSCASN</span>
            </span>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Sinkronkan ulang dari server SSCASN BKN"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-navy-100 hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={cx('h-4 w-4', loading && 'animate-spin')} />
            <span className="hidden md:inline">Segarkan</span>
          </button>

          <a
            href={SSCASN_FORMASI_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Buka halaman Daftar Formasi resmi SSCASN BKN"
            className="hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-navy-100 hover:bg-white/10 hover:text-white lg:inline-flex"
          >
            <span>Portal SSCASN</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            onClick={onOpenWatchlist}
            className="relative inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold hover:bg-white/15"
            title="Formasi Tersimpan (Watchlist)"
          >
            <Star className={cx('h-4 w-4', watchCount > 0 && 'fill-amber-400 text-amber-400')} />
            <span className="hidden sm:inline">Watchlist</span>
            {watchCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-navy-950">
                {watchCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

/**
 * Tab pemilih Event Seleksi resmi SSCASN BKN (sama seperti tab di https://sscasn.bkn.go.id/daftar-formasi/)
 */
export function EventTabsBar({ events, activeEventId, onSelectEvent, datasetSize, loading, fetchedAt }) {
  if (!events.length && loading) {
    return (
      <div className="card flex animate-pulse items-center gap-2 p-3">
        <div className="h-8 w-52 rounded-lg bg-slate-200" />
        <div className="h-8 w-56 rounded-lg bg-slate-100" />
        <div className="h-8 w-52 rounded-lg bg-slate-100" />
      </div>
    );
  }
  if (!events.length) return null;

  const timeLabel = fetchedAt
    ? new Date(fetchedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <div className="card flex flex-col gap-3 p-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
        <span className="hidden shrink-0 items-center gap-1.5 pl-1 text-xs font-bold uppercase tracking-wide text-slate-400 sm:inline-flex">
          <Layers className="h-3.5 w-3.5" /> Event:
        </span>
        {events.map((ev) => {
          const active = ev.event_id === activeEventId;
          return (
            <button
              key={ev.event_id}
              type="button"
              onClick={() => onSelectEvent(ev.event_id)}
              disabled={loading && active}
              className={cx(
                'shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm',
                active
                  ? 'bg-navy-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900',
              )}
            >
              {ev.nama_event}
            </button>
          );
        })}
      </div>

      <p className="shrink-0 px-1 text-xs text-slate-500">
        {loading ? (
          'Mengambil daftar formasi resmi…'
        ) : (
          <>
            Total event ini: <strong className="text-slate-800">{formatNumber(datasetSize)}</strong> formasi
            {timeLabel ? ` · disinkronkan ${timeLabel}` : ''}
          </>
        )}
      </p>
    </div>
  );
}
