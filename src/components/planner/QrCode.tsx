/** A QR code drawn as SVG in the browser: nothing about the link is sent anywhere. */
import qrcode from "qrcode-generator";

export function QrCode({ text, label, size = 168 }: { text: string; label: string; size?: number }) {
  const qr = qrcode(0, "M");
  try {
    qr.addData(text);
    qr.make();
  } catch {
    return null; // longer than a QR code can hold
  }
  const n = qr.getModuleCount();
  let path = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`;
  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={`-4 -4 ${n + 8} ${n + 8}`} shapeRendering="crispEdges" className="bg-white">
      <path d={path} fill="#000" />
    </svg>
  );
}
