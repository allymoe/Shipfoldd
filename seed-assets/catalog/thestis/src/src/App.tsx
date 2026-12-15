import { useState } from "react";
import { MarkdownEditor } from "./MarkdownEditor";

const START = ["# Opening hours", "", "We're open **Monday to Saturday**, 8 am to 6 pm.", "", "## This week", "- New *seasonal* menu on Friday", "- Card and M-Pesa payments", "", "> Closed on public holidays.", "", "Questions? [Message us](https://example.com)."].join("\n");
export default function App() {
  const [md, setMd] = useState(START);
  return <MarkdownEditor value={md} onChange={setMd} />;
}
