import { forwardRef, useImperativeHandle, useRef, useState, type ReactNode } from "react";

export type VirtualListHandle = { scrollToIndex: (i: number) => void };
type Props = { count: number; rowHeight: number; height: number; overscan?: number; children: (index: number) => ReactNode };

export const VirtualList = forwardRef<VirtualListHandle, Props>(function VirtualList({ count, rowHeight, height, overscan = 6, children }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  useImperativeHandle(ref, () => ({ scrollToIndex: (i) => { if (box.current) box.current.scrollTop = Math.max(0, i * rowHeight - height / 2 + rowHeight / 2); } }), [rowHeight, height]);
  const first = Math.max(0, Math.floor(top / rowHeight) - overscan);
  const last = Math.min(count - 1, Math.ceil((top + height) / rowHeight) + overscan);
  const rows = [];
  for (let i = first; i <= last; i++) rows.push(<div key={i} className="vl-row" style={{ position: "absolute", top: i * rowHeight, height: rowHeight, left: 0, right: 0 }}>{children(i)}</div>);
  return (
    <div className="vl-list" ref={box} style={{ height, overflowY: "auto", position: "relative" }} onScroll={(e) => setTop(e.currentTarget.scrollTop)} role="list" aria-rowcount={count}>
      <div style={{ height: count * rowHeight, position: "relative" }}>{rows}</div>
    </div>
  );
});
