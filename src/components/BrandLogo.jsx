import { useId } from 'react';
import { cx } from '../lib/utils';

export function BrandLogo({ size = 'md', showWordmark = true, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const arcGradId = `casnhub-arc-${uid}`;
  const nodeGradId = `casnhub-node-${uid}`;

  const isSm = size === 'sm';
  const iconCls = isSm ? 'h-6 w-6' : 'h-[34px] w-[34px]';
  const wordmarkCls = isSm ? 'text-[15px] leading-none' : 'text-[20px] leading-none';
  const gapCls = isSm ? 'gap-2' : 'gap-2.5';

  return (
    <span className={cx('inline-flex items-center', gapCls, className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 40 40"
        className={cx(iconCls, 'shrink-0')}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={arcGradId} x1="5" y1="5" x2="30" y2="35" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="52%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
          <linearGradient id={nodeGradId} x1="29" y1="16" x2="37" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
        </defs>

        {/* Outer Sculpted C-Shield Arc */}
        <path
          d="M 26.61 8.84 A 13.8 13.8 0 1 0 26.61 31.16"
          fill="none"
          stroke={`url(#${arcGradId})`}
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Inner CPNS/PPPK Stream Convergence Hub */}
        <path
          d="M 15.4 14.8 L 21 20 L 15.4 25.2 M 21 20 L 33.2 20"
          fill="none"
          stroke="#172554"
          strokeWidth="2.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="15.4" cy="14.8" r="2.4" fill="#172554" />
        <circle cx="15.4" cy="25.2" r="2.4" fill="#172554" />
        <circle cx="21" cy="20" r="2.85" fill="#1e3a8a" />

        {/* Emerging Portal Lens Node */}
        <circle cx="33.2" cy="20" r="4.3" fill={`url(#${nodeGradId})`} />
        <circle cx="33.2" cy="20" r="1.65" fill="#ffffff" />
      </svg>

      {showWordmark && (
        <span className={cx('inline-flex items-baseline select-none', wordmarkCls)}>
          <span className="font-extrabold tracking-[-0.035em] text-[#172554]">CASN</span>
          <span className="ml-[1px] font-semibold tracking-[-0.02em] text-[#2563eb]">hub</span>
        </span>
      )}
    </span>
  );
}
