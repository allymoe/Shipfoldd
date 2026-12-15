import { BarChart } from "./BarChart";

export default function App() {
  return (
    <BarChart title="Monthly revenue by channel (KES '000)" labels={["Jan", "Feb", "Mar", "Apr", "May", "Jun"]}
      series={[
        { name: "Shop", color: "var(--a)", values: [420, 380, 510, 560, 610, 690] },
        { name: "Online", color: "var(--b)", values: [180, 240, 260, 330, 410, 470] },
        { name: "Wholesale", color: "var(--c)", values: [90, 120, 110, 150, 140, 210] },
      ]} />
  );
}
