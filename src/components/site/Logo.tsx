/** The fold: a sheet with its corner turned — the turned corner is jade, the brand's buy colour. */
export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M5 4h22a1 1 0 0 1 1 1v14l-9 9H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" fill="var(--ink)" />
      <path d="M28 19h-7.5a1.5 1.5 0 0 0-1.5 1.5V28l9-9Z" fill="var(--accent)" />
      <rect x="9" y="10" width="13" height="2.6" rx="1.3" fill="var(--k2)" />
      <rect x="9" y="15.6" width="8" height="2.6" rx="1.3" fill="var(--bg)" />
    </svg>
  );
}

export function Logo({ name }: { name: string }) {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="font-display text-[1.12rem] tracking-[-0.04em]">{name}</span>
    </span>
  );
}
