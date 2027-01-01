import QRCode from "qrcode";

/** Renders a crisp vector QR code without dangerouslySetInnerHTML */
export default function QrCode({ value, label, className = "size-40" }) {
  const { size, data } = QRCode.create(value, { errorCorrectionLevel: "M" }).modules;

  let path = "";
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (data[row * size + col]) path += `M${col},${row}h1v1h-1z`;
    }
  }

  return (
    <svg
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      role="img"
      aria-label={label}
      className={`rounded-2xl bg-white p-2 text-ink shadow-[0_1px_4px_rgba(30,38,36,0.06)] ${className}`}
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}
