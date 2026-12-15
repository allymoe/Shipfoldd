"use client";
export function PrintButton() {
  return <button onClick={() => window.print()} className="btn btn-ink btn-sm">Print or save as PDF</button>;
}
