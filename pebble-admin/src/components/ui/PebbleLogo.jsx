/** Three stacked pebbles: small amounts that add up */
export default function PebbleLogo({ onDark = false, className = "size-9" }) {
  const [bottom, middle, top] = onDark ? ["#F2F3F0", "#A9C4B2", "#F2C879"] : ["#1D5652", "#8FAF9A", "#E0BC78"];

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path fill={bottom} d="M9 48c0-7 10-11 23-11s23 4 23 10-9 11-22 11S9 55 9 48z" />
      <path fill={middle} d="M14 29c1-6 9-8 18-8s16 3 16 8-8 8-17 8-18-2-17-8z" />
      <path fill={top} d="M23 13c0-5 5-7 11-7s9 3 9 7-4 7-10 7-10-2-10-7z" />
    </svg>
  );
}
