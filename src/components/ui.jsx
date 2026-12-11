import { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, X } from 'lucide-react';
import {
  JENIS_FORMASI_META,
  PENGADAAN_STYLE,
  classifyJenisFormasi,
  cx,
  formatNumber,
  getProdiCompetition,
} from '../lib/utils';

/* ------------------------------------------------------------------ */
/* Modal & Drawer                                                      */
/* ------------------------------------------------------------------ */

function useEscAndLock(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
}

const SIZES = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-xl',
  lg: 'sm:max-w-3xl',
  xl: 'sm:max-w-5xl',
  full: 'sm:max-w-6xl',
};

export function Modal({ open, onClose, title, subtitle, icon: Icon, logoUrl, size = 'lg', children, footer, headerExtra }) {
  useEscAndLock(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-navy-950/60 backdrop-blur-sm" onClick={onClose} />
      <div
        className={cx(
          'relative flex max-h-[94vh] w-full animate-slide-up flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl',
          SIZES[size],
        )}
      >
        <div className="flex items-start gap-3 border-b border-slate-200 px-5 py-4">
          {logoUrl ? (
            <InstansiLogo src={logoUrl} alt={subtitle || title} className="h-12 w-12 rounded-xl" />
          ) : (
            Icon && (
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                <Icon className="h-5 w-5" />
              </div>
            )
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold leading-snug text-slate-900 sm:text-lg">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm font-medium text-slate-500">{subtitle}</p>}
          </div>
          {headerExtra}
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-slate-200 bg-slate-50 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, subtitle, icon: Icon, children, footer }) {
  useEscAndLock(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-navy-950/50 backdrop-blur-sm" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md animate-slide-left flex-col bg-white shadow-2xl">
        <div className="flex items-start gap-3 border-b border-slate-200 px-5 py-4">
          {Icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Tutup">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-slate-200 bg-slate-50 px-5 py-3">{footer}</div>}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Logo & Badges                                                       */
/* ------------------------------------------------------------------ */

const ALLOWED_LOGO_PREFIX = 'https://sscasn.bkn.go.id/assets/logo/';

export function InstansiLogo({ src, alt = '', className = 'h-10 w-10 rounded-lg' }) {
  const [failed, setFailed] = useState(false);
  const isAllowedSrc = typeof src === 'string' && src.startsWith(ALLOWED_LOGO_PREFIX);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className={cx(
        'flex shrink-0 items-center justify-center overflow-hidden border border-slate-200 bg-white p-1',
        className,
      )}
    >
      {!isAllowedSrc || failed ? (
        <Building2 className="h-5 w-5 text-slate-400" />
      ) : (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      )}
    </div>
  );
}

export function Pill({ className, children, title }) {
  return (
    <span
      title={title}
      className={cx(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function PengadaanBadge({ value }) {
  return <Pill className={PENGADAAN_STYLE[value] || PENGADAAN_STYLE.CPNS}>{value}</Pill>;
}

export function JenisFormasiBadge({ value, showUmum = false }) {
  if (!value) return null;
  const tag = classifyJenisFormasi(value);
  if (tag === 'UMUM' && !showUmum) return null;
  const meta = JENIS_FORMASI_META[tag] || JENIS_FORMASI_META.UMUM;
  return <Pill className={meta.badge}>{tag === 'LAINNYA' ? value : meta.label}</Pill>;
}

export function ProdiCompetitionBadge({ formation, size = 'sm', showLabel = true }) {
  const c = getProdiCompetition(formation);
  return (
    <span
      title={`${c.label} — ${c.displaySub}`}
      className={cx(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold ring-1 ring-inset',
        c.badge,
        size === 'lg' ? 'px-3 py-1 text-xs sm:text-sm' : 'px-2.5 py-0.5 text-[11px]',
      )}
    >
      <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', c.dot)} />
      <span className="tabular-nums">{c.displayMain}</span>
      {showLabel && c.key !== 'unknown' && <span className="font-medium opacity-80">· {c.short}</span>}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Autocomplete (dioptimalkan untuk ribuan program studi BKN)          */
/* ------------------------------------------------------------------ */

function Highlight({ text, query }) {
  if (!query) return text;
  const i = text.toLowerCase().indexOf(query.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-amber-100 px-0.5 text-slate-900">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  );
}

export function Autocomplete({
  value,
  onChange,
  options,
  counts,
  placeholder,
  icon: Icon,
  id,
  emptyText = 'Tidak ditemukan di daftar ini',
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);

  const filtered = useMemo(() => {
    if (!open) return [];
    const q = value.trim().toLowerCase();
    const matches = q ? options.filter((o) => o.toLowerCase().includes(q)) : options;
    return matches.slice(0, 25);
  }, [open, value, options]);

  useEffect(() => {
    const onDoc = (e) => !wrapRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  useEffect(() => setActive(0), [value]);

  const select = (opt) => {
    onChange(opt);
    setOpen(false);
  };

  const onKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) return setOpen(true);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && open && filtered[active]) {
      e.preventDefault();
      select(filtered[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative" ref={wrapRef}>
      {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />}
      <input
        id={id}
        className={cx('input', Icon && 'pl-9', value && 'pr-8')}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Bersihkan"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      {open && (
        <ul className="scrollbar-thin absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate-400">{emptyText}</li>
          ) : (
            filtered.map((opt, i) => {
              const cnt = counts?.[opt];
              return (
                <li key={opt}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => select(opt)}
                    onMouseEnter={() => setActive(i)}
                    className={cx(
                      'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs sm:text-sm',
                      i === active ? 'bg-navy-50 text-navy-800' : 'text-slate-700',
                    )}
                  >
                    <span className="truncate">
                      <Highlight text={opt} query={value.trim()} />
                    </span>
                    {cnt !== undefined && (
                      <span className="shrink-0 rounded-full bg-navy-100 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-navy-700">
                        {formatNumber(cnt)}
                      </span>
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toast & Toggle                                                      */
/* ------------------------------------------------------------------ */

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(onClose, toast.duration || 3200);
    return () => clearTimeout(t);
  }, [toast, onClose]);
  if (!toast) return null;
  const tone =
    toast.tone === 'error'
      ? 'bg-rose-600'
      : toast.tone === 'success'
        ? 'bg-emerald-600'
        : toast.tone === 'warning'
          ? 'bg-amber-500'
          : 'bg-navy-800';
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
      <div
        className={cx(
          'pointer-events-auto flex max-w-md animate-slide-up items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-xl',
          tone,
        )}
      >
        <span>{toast.message}</span>
        <button onClick={onClose} className="opacity-70 hover:opacity-100" aria-label="Tutup notifikasi">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, icon: Icon, tone = 'navy', count }) {
  const tones = {
    navy: 'border-navy-600 bg-navy-700 text-white',
    emerald: 'border-emerald-600 bg-emerald-600 text-white',
    amber: 'border-amber-500 bg-amber-500 text-white',
    indigo: 'border-indigo-600 bg-indigo-600 text-white',
  };
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
        checked ? tones[tone] : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50',
      )}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {label}
      {count !== undefined && (
        <span
          className={cx(
            'rounded-full px-1.5 text-[10px] tabular-nums',
            checked ? 'bg-white/25' : 'bg-slate-100 text-slate-500',
          )}
        >
          {formatNumber(count)}
        </span>
      )}
    </button>
  );
}
