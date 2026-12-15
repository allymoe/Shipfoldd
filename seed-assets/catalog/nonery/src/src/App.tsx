import { useCallback, useState } from "react";
import { FileTree, type TreeNode } from "./FileTree";

const data: TreeNode[] = [
  { name: "src", children: [
    { name: "components", children: [{ name: "Button.tsx", size: "2 KB" }, { name: "Modal.tsx", size: "5 KB" }, { name: "Table.tsx", size: "9 KB" }] },
    { name: "pages", children: [{ name: "index.tsx", size: "3 KB" }, { name: "checkout.tsx", size: "7 KB" }] },
    { name: "main.tsx", size: "1 KB" },
  ] },
  { name: "public", children: [{ name: "logo.svg", size: "4 KB" }, { name: "robots.txt", size: "1 KB" }] },
  { name: "package.json", size: "1 KB" },
  { name: "README.md", size: "2 KB" },
];
export default function App() {
  const [paths, setPaths] = useState<string[]>([]);
  const onSelect = useCallback((p: string[]) => setPaths(p), []);
  return <div><FileTree data={data} onSelect={onSelect} defaultOpen={["src"]} /><p className="paths">{paths.join(" · ")}</p></div>;
}
