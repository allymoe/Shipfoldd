const STYLES: Record<string, string> = {
  paid: "bg-ok/15 text-ok", succeeded: "bg-ok/15 text-ok", published: "bg-ok/15 text-ok", active: "bg-ok/15 text-ok",
  pending: "bg-[#f5a524]/15 text-[#b07400] dark:text-[#f5c45c]", awaiting_payment: "bg-[#f5a524]/15 text-[#b07400] dark:text-[#f5c45c]", initiated: "bg-[#f5a524]/15 text-[#b07400] dark:text-[#f5c45c]", draft: "bg-surface-2 text-ink-2", open: "bg-[#f5a524]/15 text-[#b07400] dark:text-[#f5c45c]",
  failed: "bg-hot/15 text-hot", cancelled: "bg-surface-2 text-ink-2", archived: "bg-surface-2 text-ink-2", disabled: "bg-hot/15 text-hot",
  refunded: "bg-accent-soft text-accent", partially_refunded: "bg-accent-soft text-accent", manual: "bg-accent-soft text-accent",
};
export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${STYLES[status] ?? "bg-surface-2 text-ink-2"}`}>{status.replace(/_/g, " ")}</span>;
}
