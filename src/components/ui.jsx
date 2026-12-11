import { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, X } from 'lucide-react';
import { classifyJenisFormasi, cx, formatNumber, getProdiCompetition } from '../lib/utils';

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

export function Modal({ open, onClose, title, subtitle, logoUrl, size = 'lg', children, footer, headerExtra }) {
  useEscAndLock(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/35 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cx(
          'relative flex max-h-[92vh] w-full animate-slide-up flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-2xl',
          SIZES[size],
        )}
      >
        <div className="flex items-start gap-3.5 border-b border-slate-100 px-6 py-4">
          {logoUrl && <InstansiLogo src={logoUrl} alt={subtitle || title} className="h-11 w-11 rounded-full" />}
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold leading-snug text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {headerExtra}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-slate-100 bg-[#fafafa] px-6 py-3.5">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, subtitle, children, footer }) {
  useEscAndLock(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/30 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md animate-slide-left flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="scrollbar-thin flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-slate-100 bg-[#fafafa] px-6 py-3.5">{footer}</div>}
      </aside>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Logo & Minimal Tags (restrained monochrome + single accent)         */
/* ------------------------------------------------------------------ */

const ALLOWED_LOGO_PREFIX = 'https://sscasn.bkn.go.id/assets/logo/';

export function InstansiLogo({ src, alt = '', className = 'h-10 w-10 rounded-full' }) {
  const [failed, setFailed] = useState(false);
  const isAllowedSrc = typeof src === 'string' && src.startsWith(ALLOWED_LOGO_PREFIX);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className={cx(
        'flex shrink-0 items-center justify-center overflow-hidden border border-slate-200/90 bg-slate-50 p-1.5',
        className,
      )}
    >
      {!isAllowedSrc || failed ? (
        <Building2 className="h-4 w-4 text-slate-400" />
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

export function TagPill({ children, tone = 'neutral', dot = false, className }) {
  const tones = {
    neutral: 'border-slate-200 bg-white text-slate-600',
    subtle: 'border-slate-200/70 bg-slate-100/80 text-slate-600',
    blue: 'border-blue-200 bg-blue-50/70 text-blue-700',
    green: 'border-emerald-200 bg-emerald-50/70 text-emerald-700',
    amber: 'border-amber-200 bg-amber-50/70 text-amber-700',
    rose: 'border-rose-200 bg-rose-50/70 text-rose-700',
  };
  const dots = {
    neutral: 'bg-slate-400',
    subtle: 'bg-slate-400',
    blue: 'bg-blue-600',
    green: 'bg-emerald-600',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
  };
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium',
        tones[tone] || tones.neutral,
        className,
      )}
    >
      {dot && <span className={cx('h-1.5 w-1.5 rounded-full', dots[tone] || dots.neutral)} />}
      {children}
    </span>
  );
}

export function PengadaanBadge({ value }) {
  return <TagPill tone="subtle">{value}</TagPill>;
}

export function JenisFormasiBadge({ value, showUmum = false }) {
  if (!value) return null;
  const tag = classifyJenisFormasi(value);
  if (tag === 'UMUM' && !showUmum) return null;
  const labelMap = {
    UMUM: 'Umum',
    DISABILITAS: 'Disabilitas',
    CUMLAUDE: 'Lulusan Terbaik',
    PAPUA: 'Putra/Putri Papua',
  };
  return (
    <TagPill tone={tag === 'UMUM' ? 'neutral' : 'blue'}>
      {labelMap[tag] || value}
    </TagPill>
  );
}

export function ProdiCompetitionBadge({ formation }) {
  const c = getProdiCompetition(formation);
  const tone =
    c.key === 'exclusive'
      ? 'green'
      : c.key === 'low'
        ? 'blue'
        : c.key === 'medium'
          ? 'amber'
          : c.key === 'high'
            ? 'rose'
            : 'neutral';
  return (
    <TagPill tone={tone} dot>
      {c.displayMain}
    </TagPill>
  );
}

/** Teks status bawah kartu bergaya editorial bersih (seperti referensi Cadre) */
export function ProdiCompetitionCaption({ formation }) {
  const c = getProdiCompetition(formation);
  if (c.key === 'exclusive') {
    return (
      <span className="text-xs text-slate-600">
        0 prodi saingan · <span className="font-medium text-blue-600">Khusus 1 Prodi</span>
      </span>
    );
  }
  if (c.key === 'low') {
    return (
      <span className="text-xs text-slate-600">
        {c.displayMain} · <span className="font-medium text-blue-600">Minim saingan</span>
      </span>
    );
  }
  if (c.key === 'medium') {
    return (
      <span className="text-xs text-slate-500">
        {c.displayMain} · <span className="font-medium text-slate-700">{c.displaySub}</span>
      </span>
    );
  }
  if (c.key === 'high') {
    return (
      <span className="text-xs font-medium text-rose-600/90">
        {c.displayMain} · Lintas jurusan
      </span>
    );
  }
  return <span className="text-xs text-slate-400">{c.displaySub}</span>;
}

/* ------------------------------------------------------------------ */
/* Switch Pill (seperti `[ (o) Recently Hired ]` pada referensi)       */
/* ------------------------------------------------------------------ */

export function SwitchPill({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300"
    >
      <span
        className={cx(
          'relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-zinc-900' : 'bg-slate-300',
        )}
      >
        <span
          className={cx(
            'inline-block h-3 w-3 rounded-full bg-white transition-transform',
            checked ? 'translate-x-3.5' : 'translate-x-0.5',
          )}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Autocomplete                                                        */
/* ------------------------------------------------------------------ */

export function Autocomplete({
  value,
  onChange,
  options,
  counts,
  placeholder,
  icon: Icon,
  id,
  emptyText = 'Tidak ditemukan',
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
        <ul className="scrollbar-thin absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-xs text-slate-400">{emptyText}</li>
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
                      'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs',
                      i === active ? 'bg-slate-100 text-slate-900' : 'text-slate-700',
                    )}
                  >
                    <span className="truncate">{opt}</span>
                    {cnt !== undefined && (
                      <span className="shrink-0 text-[11px] font-medium tabular-nums text-slate-400">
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
/* Minimal Toast                                                       */
/* ------------------------------------------------------------------ */

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(onClose, toast.duration || 2800);
    return () => clearTimeout(t);
  }, [toast, onClose]);
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] flex justify-center px-4">
      <div className="pointer-events-auto flex max-w-md animate-slide-up items-center gap-3 rounded-xl border border-slate-200 bg-zinc-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg">
        <span>{toast.message}</span>
        <button type="button" onClick={onClose} className="text-slate-400 hover:text-white" aria-label="Tutup">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
