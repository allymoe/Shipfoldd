import { DataTable, type Column } from "./DataTable";

type Order = { id: string; customer: string; city: string; total: number; status: string };
const CITIES = ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret", "Thika"];
const NAMES = ["Amina W.", "Otieno K.", "Njeri M.", "Baraka O.", "Zawadi A.", "Kiprop C.", "Fatuma H.", "Mwangi J."];
const rows: Order[] = Array.from({ length: 48 }, (_, i) => ({ id: "ORD-" + (1040 + i), customer: NAMES[(i * 5) % NAMES.length], city: CITIES[i % CITIES.length], total: 800 + ((i * 7919) % 46000), status: ["paid", "paid", "pending", "refunded"][i % 4] }));
const columns: Column<Order>[] = [
  { key: "id", label: "Order", sortable: true },
  { key: "customer", label: "Customer", sortable: true },
  { key: "city", label: "City", sortable: true },
  { key: "total", label: "Total (KES)", sortable: true, align: "right", render: (r) => r.total.toLocaleString("en") },
  { key: "status", label: "Status", render: (r) => <span className={"pill " + r.status}>{r.status}</span> },
];
export default function App() {
  return <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} searchKeys={["id", "customer", "city"]} />;
}
