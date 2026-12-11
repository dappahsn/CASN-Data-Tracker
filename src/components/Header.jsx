import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FileSpreadsheet,
  Menu,
  RefreshCw,
  X,
} from 'lucide-react';
import { SSCASN_DAFTAR_URL, SSCASN_FORMASI_URL } from '../data/references';
import { cx, formatNumber } from '../lib/utils';
import { BrandLogo } from './BrandLogo';

function shortenEventName(name = '') {
  return name.replace(/^Seleksi\s+/i, '').trim() || name;
}

export function PortalHeader({
  events,
  activeEventId,
  onSelectEvent,
  activeTab,
  onSelectTab,
  watchCount,
  compareCount,
  loading,
  exportDisabled,
  onRefresh,
  onOpenWatchlist,
  onExport,
}) {
  const [eventDropdownOpen, setEventDropdownOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const eventRef = useRef(null);
  const exportRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (!eventRef.current?.contains(e.target)) setEventDropdownOpen(false);
      if (!exportRef.current?.contains(e.target)) setExportOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const navBtnCls = (active) =>
    cx(
      'rounded-lg px-3.5 py-1.5 text-[13px] transition',
      active ? 'bg-blue-50 font-semibold text-blue-600' : 'font-medium text-slate-600 hover:text-slate-900',
    );

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs">
      {/* Slim Top Info Strip */}
      <div className="border-b border-blue-100/80 bg-[#f1f6fe] py-1.5 text-[11px] text-slate-600">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
            <span>SSCASN BKN</span>
          </span>
          <span className="hidden text-slate-300 sm:inline">|</span>
          <span className="hidden text-slate-500 sm:inline">Data Tersinkron Portal Rekrutmen</span>
          <span className="hidden text-slate-300 md:inline">|</span>
          <a
            href={SSCASN_FORMASI_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-blue-600"
          >
            <span>sscasn.bkn.go.id</span>
            <ExternalLink className="h-3 w-3 text-slate-400" />
          </a>
          <a
            href={SSCASN_DAFTAR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1 font-medium text-slate-700 hover:text-blue-600 sm:inline-flex"
          >
            <span>daftar-sscasn.bkn.go.id</span>
            <ExternalLink className="h-3 w-3 text-slate-400" />
          </a>
        </div>
      </div>

      {/* Main Sticky Horizontal Navbar */}
      <div className="border-b border-slate-100">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Brand Logo */}
          <button
            type="button"
            onClick={() => {
              onSelectTab('formasi');
              setMobileMenuOpen(false);
            }}
            className="group flex shrink-0 items-center text-left transition-opacity hover:opacity-90"
            aria-label="CASNhub — Kembali ke daftar formasi"
          >
            <BrandLogo size="md" />
          </button>

          {/* Center Nav */}
          <nav className="hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              onClick={() => onSelectTab('formasi')}
              className={navBtnCls(activeTab === 'formasi')}
            >
              Formasi
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('compare')}
              className={cx(navBtnCls(activeTab === 'compare'), 'inline-flex items-center gap-1.5')}
            >
              <span>Bandingkan</span>
              {compareCount > 0 && (
                <span className="rounded-full bg-blue-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {compareCount}/2
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('pelamar')}
              className={navBtnCls(activeTab === 'pelamar')}
            >
              Pelamar
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('statistik')}
              className={navBtnCls(activeTab === 'statistik')}
            >
              Statistik
            </button>

            {/* Event Seleksi Dropdown */}
            <div className="relative" ref={eventRef}>
              <button
                type="button"
                onClick={() => setEventDropdownOpen((o) => !o)}
                className="inline-flex items-center gap-1 rounded-lg px-3.5 py-1.5 text-[13px] font-medium text-slate-600 transition hover:text-slate-900"
              >
                <span>Event Seleksi</span>
                <ChevronDown className={cx('h-3.5 w-3.5 transition-transform', eventDropdownOpen && 'rotate-180')} />
              </button>

              {eventDropdownOpen && events.length > 0 && (
                <div className="absolute left-0 z-40 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
                  <p className="px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Pilih Event Seleksi BKN
                  </p>
                  {events.map((ev) => {
                    const active = ev.event_id === activeEventId;
                    return (
                      <button
                        key={ev.event_id}
                        type="button"
                        onClick={() => {
                          onSelectEvent(ev.event_id);
                          onSelectTab('formasi');
                          setEventDropdownOpen(false);
                        }}
                        className={cx(
                          'flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition',
                          active ? 'bg-blue-50 font-semibold text-blue-600' : 'text-slate-700 hover:bg-slate-50',
                        )}
                      >
                        <span className="truncate">{ev.nama_event}</span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-blue-600" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenWatchlist}
              className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[13px] font-medium text-slate-600 transition hover:text-slate-900"
            >
              <span>Watchlist</span>
              {watchCount > 0 && (
                <span className="rounded-full bg-slate-100 px-1.5 py-0.2 text-[10px] font-semibold text-slate-700">
                  {watchCount}
                </span>
              )}
            </button>
          </nav>

          {/* Right: Refresh + Ekspor CSV + Mobile Menu */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              title="Segarkan data dari server SSCASN"
              className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40"
              aria-label="Segarkan data"
            >
              <RefreshCw className={cx('h-4 w-4', loading && 'animate-spin')} />
            </button>

            <div className="relative" ref={exportRef}>
              <button
                type="button"
                disabled={exportDisabled}
                onClick={() => setExportOpen((o) => !o)}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Ekspor CSV</span>
                <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
              </button>

              {exportOpen && (
                <div className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      onExport(';');
                      setExportOpen(false);
                    }}
                    className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-slate-50"
                  >
                    <FileSpreadsheet className="mt-0.5 h-4 w-4 text-blue-600" />
                    <span>
                      <span className="block text-xs font-semibold text-slate-800">Excel (Indonesia)</span>
                      <span className="block text-[11px] text-slate-400">Pemisah titik koma ( ; )</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onExport(',');
                      setExportOpen(false);
                    }}
                    className="flex w-full items-start gap-2.5 border-t border-slate-100 px-3.5 py-2.5 text-left hover:bg-slate-50"
                  >
                    <FileSpreadsheet className="mt-0.5 h-4 w-4 text-slate-600" />
                    <span>
                      <span className="block text-xs font-semibold text-slate-800">CSV Standar</span>
                      <span className="block text-[11px] text-slate-400">Pemisah koma ( , )</span>
                    </span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 md:hidden"
              aria-label="Menu navigasi"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  onSelectTab('formasi');
                  setMobileMenuOpen(false);
                }}
                className={cx('w-full text-left', navBtnCls(activeTab === 'formasi'))}
              >
                Formasi
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectTab('compare');
                  setMobileMenuOpen(false);
                }}
                className={cx('flex w-full items-center justify-between text-left', navBtnCls(activeTab === 'compare'))}
              >
                <span>Bandingkan</span>
                {compareCount > 0 && (
                  <span className="rounded-full bg-blue-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                    {compareCount}/2
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectTab('pelamar');
                  setMobileMenuOpen(false);
                }}
                className={cx('w-full text-left', navBtnCls(activeTab === 'pelamar'))}
              >
                Pelamar
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectTab('statistik');
                  setMobileMenuOpen(false);
                }}
                className={cx('w-full text-left', navBtnCls(activeTab === 'statistik'))}
              >
                Statistik
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenWatchlist();
                  setMobileMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-lg px-3.5 py-1.5 text-left text-[13px] font-medium text-slate-600 hover:text-slate-900"
              >
                <span>Watchlist</span>
                {watchCount > 0 && (
                  <span className="rounded-full bg-slate-100 px-1.5 py-0.2 text-[10px] font-semibold text-slate-700">
                    {watchCount}
                  </span>
                )}
              </button>

              {events.length > 0 && (
                <div className="mt-2 border-t border-slate-100 pt-2">
                  <p className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Event Seleksi
                  </p>
                  {events.map((ev) => {
                    const active = ev.event_id === activeEventId;
                    return (
                      <button
                        key={ev.event_id}
                        type="button"
                        onClick={() => {
                          onSelectEvent(ev.event_id);
                          onSelectTab('formasi');
                          setMobileMenuOpen(false);
                        }}
                        className={cx(
                          'flex w-full items-center justify-between rounded-lg px-3.5 py-1.5 text-left text-xs',
                          active ? 'bg-blue-50 font-semibold text-blue-600' : 'text-slate-600',
                        )}
                      >
                        <span className="truncate">{shortenEventName(ev.nama_event)}</span>
                        {active && <Check className="h-3.5 w-3.5 text-blue-600" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export function PageTitleBanner({
  title,
  totalFound,
  totalKursi,
  eventName,
  loading,
  error,
}) {
  return (
    <div className="border-b border-slate-200/80 bg-white">
      <div className="mx-auto max-w-[1160px] px-4 py-7 sm:px-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{title}</h1>

        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
          {loading ? (
            <span>Memuat daftar formasi resmi SSCASN BKN…</span>
          ) : error ? (
            <span className="text-rose-600">{error}</span>
          ) : (
            <>
              <span>
                Ditemukan <strong className="font-bold text-slate-700">{formatNumber(totalFound)}</strong> formasi aktif
              </span>
              {eventName && (
                <span>
                  · {eventName} ({formatNumber(totalKursi)} kuota kursi)
                </span>
              )}
            </>
          )}
        </p>
      </div>
    </div>
  );
}
