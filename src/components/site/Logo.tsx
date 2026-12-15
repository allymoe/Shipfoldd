export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M4 6a2 2 0 0 1 2-2h20a2 2 0 0 1 2 2v13L19 28H6a2 2 0 0 1-2-2V6Z" fill="var(--ink)" />
      <path d="M28 19h-7a2 2 0 0 0-2 2v7l9-9Z" fill="var(--accent)" />
      <path d="M10 12h12M10 17h7" stroke="var(--bg)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ name }: { name: string }) {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="font-display text-[1.35rem] font-bold">{name}</span>
    </span>
  );
}
