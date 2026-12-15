import { Lightbox, type Photo } from "./Lightbox";

// Demo photos are generated SVG landscapes so the demo has no external image requests.
function scene(i: number, w: number, h: number) {
  const hue = (i * 47) % 360;
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='" + w + "' height='" + h + "'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='hsl(" + hue + ",70%,72%)'/><stop offset='1' stop-color='hsl(" + ((hue + 40) % 360) + ",80%,88%)'/></linearGradient></defs><rect width='100%' height='100%' fill='url(#s)'/><circle cx='" + w * 0.72 + "' cy='" + h * 0.3 + "' r='" + h * 0.09 + "' fill='hsl(" + ((hue + 180) % 360) + ",90%,92%)'/><path d='M0 " + h * 0.7 + " L" + w * 0.3 + " " + h * 0.42 + " L" + w * 0.55 + " " + h * 0.65 + " L" + w * 0.78 + " " + h * 0.48 + " L" + w + " " + h * 0.7 + " V" + h + " H0Z' fill='hsl(" + hue + ",35%,32%)'/><path d='M0 " + h * 0.85 + " Q" + w * 0.5 + " " + h * 0.7 + " " + w + " " + h * 0.86 + " V" + h + " H0Z' fill='hsl(" + hue + ",30%,20%)'/></svg>";
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}
const places = ["Lamu Old Town", "Hell's Gate", "Diani Beach", "Mount Longonot", "Lake Nakuru", "Chalbi Desert", "Kakamega Forest", "Tsavo East", "Amboseli", "Watamu", "Ngong Hills", "Lake Bogoria"];
const images: Photo[] = places.map((p, i) => ({ src: scene(i, 800, i % 3 === 0 ? 1000 : 560), alt: p, caption: p + " · Kenya" }));
export default function App() { return <Lightbox images={images} />; }
