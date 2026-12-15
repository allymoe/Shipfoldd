import { useState } from "react";

export type Range = { start: Date | null; end: Date | null };
type Props = { value: Range; onChange: (r: Range) => void; today?: Date; min?: Date; max?: Date; locale?: string };

const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const same = (a: Date | null, b: Date | null) => !!a && !!b && day(a).getTime() === day(b).getTime();
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function DateRangePicker({ value, onChange, today = day(new Date()), min, max, locale = "en-GB" }: Props) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [hover, setHover] = useState<Date | null>(null);
  const fmt = (d: Date) => d.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  const label = value.start ? fmt(value.start) + (value.end ? " – " + fmt(value.end) : " – …") : "Choose dates";

  function pick(d: Date) {
    if (!value.start || value.end) onChange({ start: d, end: null });
    else if (d < value.start) onChange({ start: d, end: value.start });
    else onChange({ start: value.start, end: d });
  }
  function inRange(d: Date) {
    const end = value.end ?? (value.start && hover && hover > value.start ? hover : null);
    return !!value.start && !!end && d > value.start && d < end;
  }
  const presets: [string, () => Range][] = [
    ["Today", () => ({ start: today, end: today })],
    ["Last 7 days", () => ({ start: addDays(today, -6), end: today })],
    ["Last 30 days", () => ({ start: addDays(today, -29), end: today })],
    ["This month", () => ({ start: new Date(today.getFullYear(), today.getMonth(), 1), end: today })],
  ];

  function Month({ offset }: { offset: number }) {
    const m = new Date(view.getFullYear(), view.getMonth() + offset, 1);
    const lead = (m.getDay() + 6) % 7;
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(m.getFullYear(), m.getMonth(), i + 1))];
    return (
      <div className="drp-month">
        <h4>{m.toLocaleDateString(locale, { month: "long", year: "numeric" })}</h4>
        <div className="drp-grid">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((w) => <span key={w} className="drp-wd">{w}</span>)}
          {cells.map((d, i) => d ? (
            <button key={i} className={"drp-day" + (same(d, value.start) || same(d, value.end) ? " edge" : "") + (inRange(d) ? " mid" : "") + (same(d, today) ? " today" : "")}
              disabled={(!!min && d < day(min)) || (!!max && d > day(max))} onClick={() => pick(d)} onMouseEnter={() => setHover(d)} aria-label={fmt(d)} aria-pressed={same(d, value.start) || same(d, value.end)}>{d.getDate()}</button>
          ) : <span key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="drp">
      <button className="drp-trigger" onClick={() => setOpen(!open)} aria-expanded={open}>📅 <span className="drp-value">{label}</span></button>
      {open && (
        <div className="drp-pop" role="dialog" aria-label="Choose a date range">
          <div className="drp-presets">{presets.map(([l, f]) => <button key={l} onClick={() => onChange(f())}>{l}</button>)}</div>
          <div className="drp-cal">
            <div className="drp-nav">
              <button aria-label="Previous month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}>‹</button>
              <button aria-label="Next month" onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}>›</button>
            </div>
            <div className="drp-months"><Month offset={0} /><Month offset={1} /></div>
            <div className="drp-actions"><button onClick={() => onChange({ start: null, end: null })}>Clear</button><button className="drp-done" onClick={() => setOpen(false)}>Done</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
