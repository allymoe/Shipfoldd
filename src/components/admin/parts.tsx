import Link from "next/link";

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="font-display text-3xl font-bold">{title}</h1>{sub && <p className="mt-1 text-ink-2">{sub}</p>}</div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, children, actions, className = "" }: { title?: string; children: React.ReactNode; actions?: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-5 ${className}`}>
      {(title || actions) && <div className="mb-4 flex items-center justify-between gap-3">{title && <h2 className="font-semibold">{title}</h2>}{actions}</div>}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint, href }: { label: string; value: string; hint?: string; href?: string }) {
  const inner = (<><p className="text-sm text-ink-2">{label}</p><p className="mt-1 font-display text-3xl font-bold">{value}</p>{hint && <p className="mt-1 text-xs text-ink-3">{hint}</p>}</>);
  return href ? <Link href={href} className="card block p-5 hover:ring-2 hover:ring-accent">{inner}</Link> : <div className="card p-5">{inner}</div>;
}

export function Table({ head, children, empty }: { head: React.ReactNode[]; children: React.ReactNode; empty?: string }) {
  const hasRows = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return (
    <div className="overflow-x-auto rounded-2xl bg-surface hairline">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-line text-left text-ink-2">{head.map((h, i) => <th key={i} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line [&_td]:px-4 [&_td]:py-3">{children}</tbody>
      </table>
      {!hasRows && <p className="p-8 text-center text-ink-2">{empty ?? "Nothing here yet."}</p>}
    </div>
  );
}

/** Minimal, dependency-free bar chart (server-rendered SVG). */
export function BarChart({ data, format, height = 180 }: { data: { label: string; value: number }[]; format: (n: number) => string; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const w = 100 / Math.max(1, data.length);
  return (
    <figure>
      <svg viewBox={`0 0 100 ${height / 3}`} preserveAspectRatio="none" className="w-full" style={{ height }} role="img" aria-label="Bar chart">
        {data.map((d, i) => {
          const h = (d.value / max) * (height / 3 - 2);
          return <rect key={i} x={i * w + w * 0.15} y={height / 3 - h} width={w * 0.7} height={Math.max(h, d.value > 0 ? 0.6 : 0)} rx={0.6} fill="var(--accent)"><title>{`${d.label}: ${format(d.value)}`}</title></rect>;
        })}
      </svg>
      <figcaption className="mt-2 flex justify-between text-xs text-ink-3"><span>{data[0]?.label}</span><span>max {format(max)}</span><span>{data.at(-1)?.label}</span></figcaption>
    </figure>
  );
}
